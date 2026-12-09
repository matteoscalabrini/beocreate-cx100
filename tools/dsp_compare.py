#!/usr/bin/env python3
"""Compare ADAU145x DSP states by profile register name, or a state against a speaker preset.

Dumps are in HiFiBerryOS NG's scripts/dump-dsp-params.py format (tools/sigmatcp_dump.py
writes the same format for classic). Registers are the profile XML's storable metadata,
so two systems running different profile versions (different addresses) still compare.
"""

import argparse
import json
import re
import sys
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from typing import NamedTuple

if __package__ in (None, ""):
    sys.path.insert(0, __file__.rsplit("/tools/", 1)[0])
from tools.fixedpoint import to_float

LSB = 2 ** -24
_CELL = re.compile(r"^0x([0-9a-f]{4})\s+0x([0-9a-f]{8})")
_REGISTER_TEXT = re.compile(r"^(\d+)(?:/(\d+))?$")
_BIQUAD_MEMORY_ORDER = ("b2", "b1", "b0", "-a2", "-a1")
_TRANSPARENT = {"b0": 1.0, "b1": 0.0, "b2": 0.0, "a1": 0.0, "a2": 0.0}


class Register(NamedTuple):
    name: str
    addr: int
    length: int


class Diff(NamedTuple):
    name: str
    index: int
    a: int
    b: int


@dataclass
class CompareResult:
    diffs: list[Diff] = field(default_factory=list)
    missing: list[str] = field(default_factory=list)
    lsb_matches: int = 0


def parse_profile(path) -> dict[str, Register]:
    regs: dict[str, Register] = {}
    for el in ET.parse(path).getroot().iter("metadata"):
        if el.get("storable") != "yes":
            continue
        m = _REGISTER_TEXT.match((el.text or "").strip())
        if not m:
            continue
        name = el.get("type")
        regs[name] = Register(name, int(m.group(1)), int(m.group(2) or 1))
    return regs


def parse_dump(path) -> dict[int, int]:
    cells: dict[int, int] = {}
    with open(path) as f:
        for line in f:
            m = _CELL.match(line)
            if m:
                cells[int(m.group(1), 16)] = int(m.group(2), 16)
    return cells


def _lsb_distance(a: int, b: int) -> int:
    return abs(round((to_float(a) - to_float(b)) / LSB))


def compare(profile_a: dict, dump_a: dict, profile_b: dict, dump_b: dict) -> CompareResult:
    result = CompareResult()
    for name in sorted(set(profile_a) ^ set(profile_b)):
        result.missing.append(name)
    for name in sorted(set(profile_a) & set(profile_b)):
        ra, rb = profile_a[name], profile_b[name]
        for i in range(min(ra.length, rb.length)):
            wa, wb = dump_a.get(ra.addr + i), dump_b.get(rb.addr + i)
            if wa is None or wb is None:
                result.missing.append(f"{name}[{i}]")
                continue
            distance = _lsb_distance(wa, wb)
            if distance == 0:
                continue
            # 1-LSB rounding tolerance only inside multi-word banks (filter coefficients);
            # a single-word register is a flag, selector or gain and must match exactly.
            if distance == 1 and ra.length > 1:
                result.lsb_matches += 1
            else:
                result.diffs.append(Diff(name, i, wa, wb))
        if ra.length != rb.length:
            result.missing.append(f"{name}[length {ra.length} vs {rb.length}]")
    return result


def decode_bank(words: list[int]) -> list[dict[str, float]]:
    biquads = []
    for s in range(0, len(words) - len(words) % 5, 5):
        raw = dict(zip(_BIQUAD_MEMORY_ORDER, (to_float(w) for w in words[s : s + 5])))
        biquads.append(
            {"b0": raw["b0"], "b1": raw["b1"], "b2": raw["b2"], "a1": -raw["-a1"], "a2": -raw["-a2"]}
        )
    return biquads


def _normalized(f: dict) -> dict[str, float]:
    a0 = float(f.get("a0", 1.0))
    return {k: float(f[k]) / a0 for k in ("b0", "b1", "b2", "a1", "a2")}


def compare_preset(profile: dict, dump: dict, preset: dict, tol: float = 2 ** -22) -> list[str]:
    lines: list[str] = []
    for ch, spec in sorted(preset.get("channels", {}).items()):
        bank_name = f"IIR_{ch.upper()}"
        bank = profile.get(bank_name)
        if bank is None:
            lines.append(f"{bank_name} not in profile")
            continue
        cells = [dump.get(bank.addr + i) for i in range(bank.length)]
        if None in cells:
            lines.append(f"{bank_name}[{cells.index(None)}] missing from dump")
            continue
        slots = decode_bank(cells)
        wanted = [_normalized(f) for f in spec.get("filters", [])]
        if len(wanted) > len(slots):
            lines.append(f"{bank_name} holds {len(slots)} slots, preset needs {len(wanted)}")
        for s, got in enumerate(slots):
            expect = wanted[s] if s < len(wanted) else _TRANSPARENT
            for k in ("b0", "b1", "b2", "a1", "a2"):
                if abs(got[k] - expect[k]) > tol:
                    lines.append(f"{bank_name} slot {s} {k}: dsp {got[k]:+.9f} preset {expect[k]:+.9f}")
        if "level" in spec:
            reg = profile.get(f"levels{ch.upper()}Register")
            if reg is None:
                lines.append(f"levels{ch.upper()}Register not in profile")
            elif reg.addr not in dump:
                lines.append(f"{reg.name} missing from dump")
            elif abs(to_float(dump[reg.addr]) - float(spec["level"])) > tol:
                lines.append(
                    f"{reg.name}: dsp {to_float(dump[reg.addr]):+.9f} preset {float(spec['level']):+.9f}"
                )
    return lines


def _fmt(word: int) -> str:
    return f"0x{word:08x}({to_float(word):+.9f})"


def report(result: CompareResult) -> str:
    out = [f"{d.name}[{d.index}]  a={_fmt(d.a)}  b={_fmt(d.b)}" for d in result.diffs]
    out += [f"missing: {m}" for m in result.missing]
    out.append(f"{result.lsb_matches} cells matched within 1 LSB")
    return "\n".join(out)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="mode", required=True)
    d = sub.add_parser("dumps", help="compare two DSP states by register name")
    for side in ("a", "b"):
        d.add_argument(f"--profile-{side}", required=True)
        d.add_argument(f"--dump-{side}", required=True)
    p = sub.add_parser("preset", help="check a DSP state against a schema-2 speaker preset")
    p.add_argument("--profile", required=True)
    p.add_argument("--dump", required=True)
    p.add_argument("--preset", required=True)
    args = ap.parse_args(argv)

    if args.mode == "dumps":
        result = compare(
            parse_profile(args.profile_a), parse_dump(args.dump_a),
            parse_profile(args.profile_b), parse_dump(args.dump_b),
        )
        print(report(result))
        return 0 if not result.diffs and not result.missing else 1

    with open(args.preset) as f:
        preset = json.load(f)
    lines = compare_preset(parse_profile(args.profile), parse_dump(args.dump), preset)
    print("\n".join(lines) if lines else f"matches preset {preset.get('id', args.preset)}")
    return 0 if not lines else 1


if __name__ == "__main__":
    sys.exit(main())
