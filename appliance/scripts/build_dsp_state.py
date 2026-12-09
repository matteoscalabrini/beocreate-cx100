#!/usr/bin/env python3
"""Generate appliance/data/cx100-dsp-state.json from verified golden/ captures.

This freezes the exact ADAU1451 DM0 parameter words verified in Stage 1 (G1)
against classic HiFiBerryOS and pi/speaker-presets/beovox-cx100-stereo-classic-sides.json,
so the standalone appliance never depends on HiFiBerryOS NG or sigmatcpserver.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from tools import dsp_compare as dc  # noqa: E402

EXPECTED_PROGRAM_MD5 = "97C9C5A88582888D111259BF70D6D79E"
EXPECTED_PROGRAM_SHA1 = "E9C0BF069CC96EA37EDF7E8DEC0720F969EE0D66"

# Storable DM0 registers applied at every boot (in explicit, auditable order).
# volumeControlRegister (106) is controlled live by cx100d and excluded here.
BIQUAD_BANKS = (
    "IIR_A",
    "IIR_B",
    "IIR_C",
    "IIR_D",
    "customFilterRegisterBankLeft",
    "customFilterRegisterBankRight",
    "toneControlLeftRegisters",
    "toneControlRightRegisters",
)

SCALAR_REGISTERS = (
    "channelSelectARegister",
    "channelSelectBRegister",
    "channelSelectCRegister",
    "channelSelectDRegister",
    "invertARegister",
    "invertBRegister",
    "invertCRegister",
    "invertDRegister",
    "delayARegister",
    "delayBRegister",
    "delayCRegister",
    "delayDRegister",
    "levelsARegister",
    "levelsBRegister",
    "levelsCRegister",
    "levelsDRegister",
    "balanceRegister",
    "muteInvertRegister",
    "enableSPDIFRegister",
    "volumeLimitPiRegister",
    "volumeLimitSPDIFRegister",
)


def build_state(root: Path = ROOT) -> dict:
    profile_path = root / "golden/classic-profile.xml"
    ng_dump_path = root / "golden/ng-dsp.txt"
    preset_path = root / "pi/speaker-presets/beovox-cx100-stereo-classic-sides.json"
    checksum_path = root / "golden/classic-checksum.txt"

    checksum = checksum_path.read_text().strip().upper()
    if checksum != EXPECTED_PROGRAM_MD5:
        raise ValueError(f"golden/classic-checksum.txt mismatch: {checksum} != {EXPECTED_PROGRAM_MD5}")

    profile = dc.parse_profile(profile_path)
    dump = dc.parse_dump(ng_dump_path)
    preset = json.loads(preset_path.read_text())

    preset_diffs = dc.compare_preset(profile, dump, preset)
    if preset_diffs:
        raise ValueError("golden/ng-dsp.txt failed preset verification:\n" + "\n".join(preset_diffs))

    banks: list[dict] = []
    for name in BIQUAD_BANKS:
        reg = profile[name]
        words = [dump[reg.addr + i] for i in range(reg.length)]
        if len(words) % 5 != 0:
            raise ValueError(f"{name} length {len(words)} is not a multiple of 5 (biquad slots)")
        banks.append(
            {
                "name": name,
                "addr": reg.addr,
                "words": [f"0x{w:08x}" for w in words],
            }
        )

    scalars: list[dict] = []
    for name in SCALAR_REGISTERS:
        reg = profile[name]
        if reg.length != 1:
            raise ValueError(f"{name} expected scalar length 1, got {reg.length}")
        scalars.append(
            {
                "name": name,
                "addr": reg.addr,
                "value": f"0x{dump[reg.addr]:08x}",
            }
        )

    # Also ensure unmuted register (not marked storable in XML, verified 0x00000000 in ng-dsp.txt)
    if dump[4834] != 0:
        raise ValueError(f"muteRegister (4834) unexpected value 0x{dump[4834]:08x}")
    scalars.append({"name": "muteRegister", "addr": 4834, "value": "0x00000000"})

    payload = {
        "schemaVersion": 1,
        "speaker": "Beovox CX100 Stereo (classic C/D sides)",
        "program": {
            "id": "beocreate-universal",
            "version": 11,
            "sampleRate": 48000,
            "md5": EXPECTED_PROGRAM_MD5,
            "sha1": EXPECTED_PROGRAM_SHA1,
        },
        "registers": {
            "volumeControl": 106,
            "mute": 4834,
            "enableSPDIF": 4841,
            "readSPDIFOn": 93,
            "volumeLimitPi": 74,
            "volumeLimitSPDIF": 77,
        },
        "biquadBanks": banks,
        "scalars": scalars,
    }
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    payload["stateSha256"] = hashlib.sha256(canonical).hexdigest()
    return payload


def main() -> int:
    out = ROOT / "appliance/data/cx100-dsp-state.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    state = build_state()
    out.write_text(json.dumps(state, indent=2) + "\n")
    total_words = sum(len(b["words"]) for b in state["biquadBanks"]) + len(state["scalars"])
    print(f"Wrote {out.relative_to(ROOT)} ({len(state['biquadBanks'])} banks, {len(state['scalars'])} scalars, {total_words} words, sha256={state['stateSha256'][:12]}…)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
