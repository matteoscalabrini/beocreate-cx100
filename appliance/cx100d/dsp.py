"""Direct ADAU1451 SPI driver, crossover loader, and hardware health verifier.

Protocol facts verified against HiFiBerry's MIT-licensed hifiberry-dsp
(hardware/spi.py and hardware/adau145x.py) and Analog Devices ADAU1451 datasheet:
- SPI bus 0, CS 0, mode 0, 8 bits/word, 1 MHz.
- Packet format: [R/W (0=write, 1=read), addr_hi, addr_lo, payload...]
- DM0/DM1/PM (< 0xF000): 4-byte big-endian words (8.24 signed fixed point for audio params).
- Hardware registers (>= 0xF000): 2-byte big-endian unsigned integers.
- Software safeload window at DM1 0x6000..0x6006 (5 data words, target addr, count).
- Program memory checksum: kill core -> read 0xC000 up to PROGRAM_END_SIGNATURE -> start core.

Safety invariant: never writes EEPROM; mutes volumeControlRegister (106) before
loading or verifying; refuses to unmute if program checksum or any crossover/channel
register fails readback verification.
"""

from __future__ import annotations

import hashlib
import json
import logging
import math
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

log = logging.getLogger("cx100d.dsp")

# ADAU1451 address space & control registers
MIN_REGISTER = 0xF000
PROGRAM_ADDR = 0xC000
PROGRAM_MAX_WORDS = 0x2000
PROGRAM_END_SIGNATURE = b"\x02\xc2\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00"

REG_PLL_CTRL0 = 0xF000
REG_PLL_LOCK = 0xF004
REG_HIBERNATE = 0xF400
REG_START_PULSE = 0xF401
REG_STARTCORE = 0xF402
REG_KILLCORE = 0xF403
REG_CORE_STATUS = 0xF405
REG_PANIC_FLAG = 0xF427
REG_PANIC_CODE = 0xF428
REG_ASRC_LOCK = 0xF580
REG_ASRC_MUTE = 0xF581
REG_SPDIF_LOCK = 0xF600
REG_PROGRAM_LEN_UPPER = 0xF463
REG_PROGRAM_LEN_LOWER = 0xF464
REG_SOFT_RESET = 0xF890

# Software safeload window (DM1)
SAFELOAD_DATA_ADDR = 0x6000
SAFELOAD_TARGET_ADDR = 0x6005
SAFELOAD_COUNT_ADDR = 0x6006
SAFELOAD_MAX_WORDS = 5
SAFELOAD_TIMEOUT_S = 0.02
SAFELOAD_POLL_S = 0.001

# One volume law: 0% = mute (0.0); 1..100% = -60 dB + 0.6 dB * percent
VOLUME_MIN_DB = -60.0
VOLUME_SPAN_DB = 60.0
FIXED_SCALE = 1 << 24


class DspError(RuntimeError):
    """Raised when the ADAU1451 fails verification or SPI communication."""


class SpiTransport(Protocol):
    def xfer(self, data: list[int]) -> list[int]: ...
    def close(self) -> None: ...


class LinuxSpiTransport:
    """Real /dev/spidevX.Y transport using spidev."""

    def __init__(self, bus: int = 0, device: int = 0, max_speed_hz: int = 1_000_000) -> None:
        import spidev  # type: ignore

        spi = spidev.SpiDev()
        spi.open(bus, device)
        spi.bits_per_word = 8
        spi.max_speed_hz = max_speed_hz
        spi.mode = 0
        self._spi = spi

    def xfer(self, data: list[int]) -> list[int]:
        return self._spi.xfer2(data)

    def close(self) -> None:
        self._spi.close()


def percent_to_db(percent: int) -> float | None:
    """Return attenuation in dB for 0..100, or None for mute (0)."""
    p = max(0, min(100, int(percent)))
    if p == 0:
        return None
    return round(VOLUME_MIN_DB + (VOLUME_SPAN_DB / 100.0) * p, 2)


def percent_to_word(percent: int) -> int:
    """Convert 0..100 volume percent into an ADAU1451 8.24 fixed-point linear gain word."""
    db = percent_to_db(percent)
    if db is None:
        return 0
    if db >= 0.0:
        return FIXED_SCALE  # exact 0x01000000 (+1.0)
    linear = math.pow(10.0, db / 20.0)
    return max(1, min(FIXED_SCALE, round(linear * FIXED_SCALE)))


def word_to_percent(word: int) -> int:
    """Inverse of percent_to_word (for diagnostics/readback)."""
    w = word & 0xFFFFFFFF
    if w == 0:
        return 0
    linear = min(1.0, w / FIXED_SCALE)
    db = 20.0 * math.log10(linear)
    pct = round((db - VOLUME_MIN_DB) * 100.0 / VOLUME_SPAN_DB)
    return max(1, min(100, pct))


def cell_width(addr: int) -> int:
    return 2 if addr >= MIN_REGISTER else 4


@dataclass(frozen=True)
class DspStateSpec:
    speaker: str
    program_id: str
    program_version: int
    sample_rate: int
    expected_md5: str
    expected_sha1: str
    reg_volume: int
    reg_mute: int
    reg_enable_spdif: int
    reg_read_spdif_on: int
    biquad_banks: tuple[tuple[str, int, tuple[int, ...]], ...]
    scalars: tuple[tuple[str, int, int], ...]
    state_sha256: str

    @classmethod
    def load(cls, path: Path) -> "DspStateSpec":
        raw = json.loads(path.read_text())
        recorded_sha = raw.get("stateSha256", "")
        without_sha = {k: v for k, v in raw.items() if k != "stateSha256"}
        computed_sha = hashlib.sha256(
            json.dumps(without_sha, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
        if recorded_sha != computed_sha:
            raise DspError(
                f"DSP state file integrity check failed: {recorded_sha} != {computed_sha}"
            )
        banks = tuple(
            (b["name"], int(b["addr"]), tuple(int(w, 16) for w in b["words"]))
            for b in raw["biquadBanks"]
        )
        scalars = tuple(
            (s["name"], int(s["addr"]), int(s["value"], 16))
            for s in raw["scalars"]
        )
        prog = raw["program"]
        regs = raw["registers"]
        return cls(
            speaker=raw["speaker"],
            program_id=prog["id"],
            program_version=int(prog["version"]),
            sample_rate=int(prog["sampleRate"]),
            expected_md5=prog["md5"].upper(),
            expected_sha1=prog["sha1"].upper(),
            reg_volume=int(regs["volumeControl"]),
            reg_mute=int(regs["mute"]),
            reg_enable_spdif=int(regs["enableSPDIF"]),
            reg_read_spdif_on=int(regs["readSPDIFOn"]),
            biquad_banks=banks,
            scalars=scalars,
            state_sha256=recorded_sha,
        )

    def sentinel_words(self) -> list[tuple[str, int, int]]:
        """Fast subset of crossover + channel-side words checked periodically."""
        sentinels: list[tuple[str, int, int]] = []
        for name, addr, words in self.biquad_banks:
            if name.startswith("IIR_") and words:
                sentinels.append((f"{name}[0]", addr, words[0]))
                sentinels.append((f"{name}[2]", addr + 2, words[2]))
        for name, addr, val in self.scalars:
            if name.startswith("channelSelect") or name in ("enableSPDIFRegister", "muteRegister"):
                sentinels.append((name, addr, val))
        return sentinels


@dataclass(frozen=True)
class HealthReport:
    ok: bool
    crossover_verified: bool
    pll_lock: int
    core_status: int
    panic_flag: int
    panic_code: int
    asrc_lock: int
    spdif_lock: int
    spdif_active: int
    master_word: int
    reason: str = ""

    def to_dict(self) -> dict:
        return {
            "ok": self.ok,
            "crossover_verified": self.crossover_verified,
            "pll_lock": self.pll_lock,
            "core_running": self.core_status in (1, 3),
            "core_status": self.core_status,
            "panic_flag": self.panic_flag,
            "panic_code": self.panic_code,
            "asrc_lock": self.asrc_lock,
            "spdif_lock": self.spdif_lock,
            "spdif_active": self.spdif_active,
            "master_word": f"0x{self.master_word:08x}",
            "reason": self.reason,
        }


class Adau1451:
    """Thread-safe ADAU1451 driver with boot crossover verification and fail-closed safety."""

    def __init__(self, transport: SpiTransport, spec: DspStateSpec) -> None:
        self._spi = transport
        self.spec = spec
        self._lock = threading.RLock()
        self.crossover_verified = False
        self._last_volume = 0

    def close(self) -> None:
        with self._lock:
            self._spi.close()

    # -- Low-level SPI primitives -------------------------------------------------

    def read_bytes(self, addr: int, nbytes: int) -> bytes:
        with self._lock:
            req = [0x01, (addr >> 8) & 0xFF, addr & 0xFF] + [0x00] * nbytes
            resp = self._spi.xfer(req)
            return bytes(resp[3 : 3 + nbytes])

    def write_bytes(self, addr: int, data: bytes) -> None:
        with self._lock:
            # Stay safely under Linux spidev default 4096-byte buffer limit
            max_chunk = 2048
            offset = 0
            cur_addr = addr
            width = cell_width(addr)
            while offset < len(data):
                chunk = data[offset : offset + max_chunk]
                req = [0x00, (cur_addr >> 8) & 0xFF, cur_addr & 0xFF] + list(chunk)
                self._spi.xfer(req)
                offset += len(chunk)
                cur_addr += len(chunk) // width

    def read_reg(self, addr: int) -> int:
        if addr < MIN_REGISTER:
            raise ValueError(f"0x{addr:04x} is not a hardware register (>= 0xF000)")
        return int.from_bytes(self.read_bytes(addr, 2), "big")

    def write_reg(self, addr: int, value: int) -> None:
        if addr < MIN_REGISTER:
            raise ValueError(f"0x{addr:04x} is not a hardware register (>= 0xF000)")
        self.write_bytes(addr, int(value).to_bytes(2, "big"))

    def read_word(self, addr: int) -> int:
        if addr >= MIN_REGISTER:
            raise ValueError(f"0x{addr:04x} is a hardware register, not DM0/DM1/PM")
        return int.from_bytes(self.read_bytes(addr, 4), "big")

    def read_words(self, addr: int, count: int) -> list[int]:
        out: list[int] = []
        chunk_words = 256
        pos = 0
        while pos < count:
            n = min(chunk_words, count - pos)
            raw = self.read_bytes(addr + pos, n * 4)
            out.extend(int.from_bytes(raw[i : i + 4], "big") for i in range(0, len(raw), 4))
            pos += n
        return out

    def write_word(self, addr: int, word: int) -> None:
        if addr >= MIN_REGISTER:
            raise ValueError(f"0x{addr:04x} is a hardware register, not DM0/DM1/PM")
        self.write_bytes(addr, (word & 0xFFFFFFFF).to_bytes(4, "big"))

    def write_words(self, addr: int, words: list[int] | tuple[int, ...]) -> None:
        if addr >= MIN_REGISTER:
            raise ValueError(f"0x{addr:04x} is a hardware register, not DM0/DM1/PM")
        payload = b"".join((w & 0xFFFFFFFF).to_bytes(4, "big") for w in words)
        self.write_bytes(addr, payload)

    # -- Core control & checksum --------------------------------------------------

    def wake_spi(self) -> None:
        """Toggle CS three times (harmless reads) so ADAU1451 selects SPI slave mode."""
        with self._lock:
            for _ in range(3):
                self.read_reg(REG_PLL_LOCK)

    def _kill_core(self) -> None:
        self.write_reg(REG_HIBERNATE, 1)
        time.sleep(0.0002)
        self.write_reg(REG_KILLCORE, 0)
        time.sleep(0.0002)
        self.write_reg(REG_KILLCORE, 1)

    def _start_core(self) -> None:
        self.write_reg(REG_KILLCORE, 0)
        time.sleep(0.0002)
        self.write_reg(REG_STARTCORE, 0)
        time.sleep(0.0002)
        self.write_reg(REG_STARTCORE, 1)
        time.sleep(0.0002)
        self.write_reg(REG_HIBERNATE, 0)

    def read_program_checksums(self) -> tuple[str, str]:
        """Return (MD5, SHA1) of program memory, each over the span its reference uses.

        HiFiBerry defines the two over different spans of the same program: MD5 runs up
        to and including the end signature (classic-checksum.txt), SHA1 covers the word
        count in the DSP's program length registers (checksum_sha1 in the profile XML).
        """
        with self._lock:
            self._kill_core()
            try:
                buf = bytearray()
                block_words = 512
                words_read = 0
                end_index = -1
                while words_read < PROGRAM_MAX_WORDS:
                    n = min(block_words, PROGRAM_MAX_WORDS - words_read)
                    chunk = self.read_bytes(PROGRAM_ADDR + words_read, n * 4)
                    buf.extend(chunk)
                    words_read += n
                    idx = buf.find(PROGRAM_END_SIGNATURE)
                    if idx >= 0:
                        end_index = idx + len(PROGRAM_END_SIGNATURE)
                        break
                if end_index < 0:
                    if not any(buf):
                        raise DspError("SPI returned all zeros reading program memory")
                    raise DspError("ADAU1451 program end signature not found")
                length = (self.read_reg(REG_PROGRAM_LEN_UPPER) << 16) | self.read_reg(
                    REG_PROGRAM_LEN_LOWER
                )
                if not 1 <= length <= PROGRAM_MAX_WORDS:
                    raise DspError(f"Implausible DSP program length: {length} words")
                while words_read < length:
                    n = min(block_words, length - words_read)
                    buf.extend(self.read_bytes(PROGRAM_ADDR + words_read, n * 4))
                    words_read += n
                return (
                    hashlib.md5(buf[:end_index]).hexdigest().upper(),
                    hashlib.sha1(buf[: length * 4]).hexdigest().upper(),
                )
            finally:
                self._start_core()

    def safeload_words(self, target_addr: int, words: list[int] | tuple[int, ...]) -> bool:
        """Atomically write up to 5 words via SigmaStudio software safeload."""
        if not (1 <= len(words) <= SAFELOAD_MAX_WORDS):
            raise ValueError(f"safeload expects 1..{SAFELOAD_MAX_WORDS} words, got {len(words)}")
        with self._lock:
            self.write_words(SAFELOAD_DATA_ADDR, words)
            self.write_word(SAFELOAD_TARGET_ADDR, target_addr)
            self.write_word(SAFELOAD_COUNT_ADDR, len(words))
            deadline = time.monotonic() + SAFELOAD_TIMEOUT_S
            while time.monotonic() < deadline:
                if self.read_word(SAFELOAD_COUNT_ADDR) == 0:
                    return True
                time.sleep(SAFELOAD_POLL_S)
            return self.read_word(SAFELOAD_COUNT_ADDR) == 0

    # -- Boot initialization & tweeter protection ---------------------------------

    def verify_program(self) -> None:
        """Verify ADAU1451 PLL lock, SPI communication, and beocreate-universal v11 checksum."""
        with self._lock:
            self.wake_spi()
            pll_ctrl = self.read_reg(REG_PLL_CTRL0)
            pll_lock = self.read_reg(REG_PLL_LOCK)
            if pll_ctrl == 0 or pll_lock != 1:
                raise DspError(
                    f"ADAU1451 not locked (PLL_CTRL0=0x{pll_ctrl:04x}, PLL_LOCK=0x{pll_lock:04x})"
                )
            # Hold volume at 0 before stopping core for PM read
            self.write_word(self.spec.reg_volume, 0)
            md5, sha1 = self.read_program_checksums()
            if md5 != self.spec.expected_md5 or sha1 != self.spec.expected_sha1:
                raise DspError(
                    f"DSP program mismatch: got md5={md5} sha1={sha1}, "
                    f"expected md5={self.spec.expected_md5} sha1={self.spec.expected_sha1}"
                )
            start_pulse = self.read_reg(REG_START_PULSE)
            if start_pulse != 2:  # 2 == 48 kHz on ADAU1451
                raise DspError(f"Unexpected DSP START_PULSE={start_pulse} (expected 2 = 48 kHz)")

    def load_and_verify_crossover(self) -> None:
        """Load every CX100 crossover biquad & channel register, then bit-verify all 642 words.

        Always mutes volumeControlRegister (106) first and leaves it muted on return;
        the caller restores volume only after this succeeds without raising DspError.
        """
        with self._lock:
            self.crossover_verified = False
            self.verify_program()
            self.write_word(self.spec.reg_volume, 0)

            # Write biquad banks (5 words = 1 biquad via safeload when running; fallback direct while muted)
            for name, base_addr, words in self.spec.biquad_banks:
                for offset in range(0, len(words), 5):
                    slot = words[offset : offset + 5]
                    if not self.safeload_words(base_addr + offset, slot):
                        log.warning(
                            "Safeload timeout on %s+%d while muted; falling back to direct DM0 write",
                            name,
                            offset,
                        )
                        self.write_words(base_addr + offset, slot)

            for name, addr, val in self.spec.scalars:
                self.write_word(addr, val)

            # Full readback verification of EVERY single written word
            mismatches = self.verify_loaded_parameters()
            if mismatches:
                self.write_word(self.spec.reg_volume, 0)
                sample = "; ".join(mismatches[:5])
                raise DspError(
                    f"Crossover readback verification failed ({len(mismatches)} mismatches): {sample}"
                )

            self.crossover_verified = True
            log.info(
                "CX100 DSP verified: %s v%d (md5=%s), %d banks + %d scalars matched bit-for-bit",
                self.spec.program_id,
                self.spec.program_version,
                self.spec.expected_md5[:8],
                len(self.spec.biquad_banks),
                len(self.spec.scalars),
            )

    def verify_loaded_parameters(self) -> list[str]:
        """Read back all biquad banks and scalar registers; return list of mismatch strings."""
        mismatches: list[str] = []
        with self._lock:
            for name, base_addr, expected in self.spec.biquad_banks:
                actual = self.read_words(base_addr, len(expected))
                for idx, (got, exp) in enumerate(zip(actual, expected)):
                    if got != exp:
                        mismatches.append(
                            f"{name}[{idx}]@0x{base_addr + idx:04x}: got 0x{got:08x} != 0x{exp:08x}"
                        )
            for name, addr, expected in self.spec.scalars:
                got = self.read_word(addr)
                if got != expected:
                    mismatches.append(f"{name}@0x{addr:04x}: got 0x{got:08x} != 0x{expected:08x}")
        return mismatches

    # -- Live volume & health monitoring ------------------------------------------

    def set_volume(self, percent: int) -> int:
        """Write master volume (0..100) to DSP register 106. Refuses non-zero if unverified."""
        p = max(0, min(100, int(percent)))
        with self._lock:
            if p > 0 and not self.crossover_verified:
                log.error("Refusing to unmute DSP to %d%%: crossover not verified!", p)
                self.write_word(self.spec.reg_volume, 0)
                return 0
            word = percent_to_word(p)
            self.write_word(self.spec.reg_volume, word)
            self._last_volume = p
            return p

    def get_volume_word(self) -> int:
        with self._lock:
            return self.read_word(self.spec.reg_volume)

    def check_health(self) -> HealthReport:
        """Read hardware status + crossover sentinels without interrupting audio."""
        with self._lock:
            try:
                pll_lock = self.read_reg(REG_PLL_LOCK)
                core_status = self.read_reg(REG_CORE_STATUS)
                panic_flag = self.read_reg(REG_PANIC_FLAG)
                panic_code = self.read_reg(REG_PANIC_CODE)
                asrc_lock = self.read_reg(REG_ASRC_LOCK)
                spdif_lock = self.read_reg(REG_SPDIF_LOCK)
                spdif_active = self.read_word(self.spec.reg_read_spdif_on)
                master_word = self.read_word(self.spec.reg_volume)

                reasons: list[str] = []
                if pll_lock != 1:
                    reasons.append(f"pll_lock=0x{pll_lock:x}")
                if core_status not in (1, 3):
                    reasons.append(f"core_status=0x{core_status:x}")
                if panic_flag != 0:
                    reasons.append(f"panic=0x{panic_flag:x}(code=0x{panic_code:x})")

                sentinels_ok = True
                for name, addr, expected in self.spec.sentinel_words():
                    got = self.read_word(addr)
                    if got != expected:
                        sentinels_ok = False
                        reasons.append(f"drift:{name}=0x{got:08x}!=0x{expected:08x}")
                        break

                if not sentinels_ok:
                    self.crossover_verified = False

                ok = self.crossover_verified and not reasons
                return HealthReport(
                    ok=ok,
                    crossover_verified=self.crossover_verified,
                    pll_lock=pll_lock,
                    core_status=core_status,
                    panic_flag=panic_flag,
                    panic_code=panic_code,
                    asrc_lock=asrc_lock,
                    spdif_lock=spdif_lock,
                    spdif_active=spdif_active,
                    master_word=master_word,
                    reason=", ".join(reasons),
                )
            except Exception as exc:
                self.crossover_verified = False
                return HealthReport(
                    ok=False,
                    crossover_verified=False,
                    pll_lock=0,
                    core_status=0,
                    panic_flag=0,
                    panic_code=0,
                    asrc_lock=0,
                    spdif_lock=0,
                    spdif_active=0,
                    master_word=0,
                    reason=f"spi_error: {exc}",
                )
