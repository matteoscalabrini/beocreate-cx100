"""Unit tests for the direct ADAU1451 SPI driver, safeload, and tweeter guard."""

from __future__ import annotations

import hashlib
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "appliance"))

from cx100d.dsp import (  # noqa: E402
    PROGRAM_ADDR,
    PROGRAM_END_SIGNATURE,
    REG_CORE_STATUS,
    REG_HIBERNATE,
    REG_KILLCORE,
    REG_PANIC_FLAG,
    REG_PLL_CTRL0,
    REG_PLL_LOCK,
    REG_PROGRAM_LEN_LOWER,
    REG_SPDIF_LOCK,
    REG_STARTCORE,
    REG_START_PULSE,
    SAFELOAD_COUNT_ADDR,
    SAFELOAD_DATA_ADDR,
    SAFELOAD_TARGET_ADDR,
    Adau1451,
    DspError,
    DspStateSpec,
    percent_to_db,
    percent_to_word,
    word_to_percent,
)


class FakeAdau1451Spi:
    """In-memory ADAU1451 SPI peripheral supporting DM0/DM1/PM, 16-bit regs, and safeload."""

    def __init__(self, program_bytes: bytes | None = None, *, safeload_enabled: bool = True) -> None:
        self.regs: dict[int, int] = {
            REG_PLL_CTRL0: 0x0060,
            REG_PLL_LOCK: 1,
            REG_START_PULSE: 2,  # 48 kHz
            REG_CORE_STATUS: 1,  # running
            REG_PANIC_FLAG: 0,
            0xF428: 0,
            0xF580: 0x81,
            REG_SPDIF_LOCK: 1,
            REG_HIBERNATE: 0,
            REG_STARTCORE: 1,
            REG_KILLCORE: 0,
        }
        self.mem: dict[int, int] = {}
        self.pm: bytearray = bytearray(program_bytes or (b"\xDE\xAD\xBE\xEF" * 16 + PROGRAM_END_SIGNATURE))
        self.regs[REG_PROGRAM_LEN_LOWER] = len(self.pm) // 4
        self.safeload_enabled = safeload_enabled
        self.corrupt_write_addrs: set[int] = set()
        self.closed = False

    def xfer(self, data: list[int]) -> list[int]:
        rw = data[0]
        addr = (data[1] << 8) | data[2]
        payload_len = len(data) - 3

        if rw == 1:  # READ
            out = bytearray()
            if addr >= 0xF000:
                val = self.regs.get(addr, 0)
                out.extend(val.to_bytes(2, "big"))
            elif PROGRAM_ADDR <= addr < 0xF000:
                byte_off = (addr - PROGRAM_ADDR) * 4
                chunk = self.pm[byte_off : byte_off + payload_len]
                out.extend(chunk)
                if len(out) < payload_len:
                    out.extend(b"\x00" * (payload_len - len(out)))
            else:
                nwords = payload_len // 4
                for i in range(nwords):
                    out.extend(self.mem.get(addr + i, 0).to_bytes(4, "big"))
            return [0, 0, 0] + list(out[:payload_len])

        if rw == 0:  # WRITE
            raw = bytes(data[3:])
            if addr >= 0xF000:
                val = int.from_bytes(raw[:2], "big")
                self.regs[addr] = val
            else:
                nwords = len(raw) // 4
                for i in range(nwords):
                    target = addr + i
                    word = int.from_bytes(raw[i * 4 : (i + 1) * 4], "big")
                    if target in self.corrupt_write_addrs:
                        word ^= 0x00000001
                    self.mem[target] = word
                # Emulate SigmaStudio software safeload copy on write to SAFELOAD_COUNT_ADDR
                if (
                    self.safeload_enabled
                    and addr <= SAFELOAD_COUNT_ADDR < addr + nwords
                    and self.mem.get(SAFELOAD_COUNT_ADDR, 0) > 0
                ):
                    count = self.mem[SAFELOAD_COUNT_ADDR]
                    dst = self.mem.get(SAFELOAD_TARGET_ADDR, 0)
                    for k in range(count):
                        w = self.mem.get(SAFELOAD_DATA_ADDR + k, 0)
                        if (dst + k) in self.corrupt_write_addrs:
                            w ^= 0x00000001
                        self.mem[dst + k] = w
                    self.mem[SAFELOAD_COUNT_ADDR] = 0
            return [0] * len(data)

        raise AssertionError(f"Unexpected SPI R/W byte {rw}")

    def close(self) -> None:
        self.closed = True


def _make_test_spec(program_bytes: bytes) -> DspStateSpec:
    real = DspStateSpec.load(ROOT / "appliance/data/cx100-dsp-state.json")
    return DspStateSpec(
        speaker=real.speaker,
        program_id=real.program_id,
        program_version=real.program_version,
        sample_rate=real.sample_rate,
        expected_md5=hashlib.md5(program_bytes).hexdigest().upper(),
        expected_sha1=hashlib.sha1(program_bytes).hexdigest().upper(),
        reg_volume=real.reg_volume,
        reg_mute=real.reg_mute,
        reg_enable_spdif=real.reg_enable_spdif,
        reg_read_spdif_on=real.reg_read_spdif_on,
        biquad_banks=real.biquad_banks,
        scalars=real.scalars,
        state_sha256=real.state_sha256,
    )


def test_volume_law_exact_db_and_words():
    assert percent_to_db(0) is None
    assert percent_to_word(0) == 0x00000000
    assert percent_to_db(1) == -59.4
    assert percent_to_db(50) == -30.0
    assert percent_to_db(90) == -6.0
    assert percent_to_db(100) == 0.0
    assert percent_to_word(100) == 0x01000000

    # Round-trip accuracy across every single step 0..100
    for pct in range(0, 101):
        assert word_to_percent(percent_to_word(pct)) == pct

    # Clamping
    assert percent_to_word(-10) == 0
    assert percent_to_word(150) == 0x01000000


def test_load_and_verify_crossover_succeeds_and_allows_unmute():
    prog = b"\x11\x22\x33\x44" * 32 + PROGRAM_END_SIGNATURE
    spi = FakeAdau1451Spi(prog)
    spec = _make_test_spec(prog)
    dsp = Adau1451(spi, spec)

    # Before verification, refusing to unmute (tweeter protection)
    assert dsp.set_volume(50) == 0
    assert spi.mem.get(spec.reg_volume, 0) == 0

    dsp.load_and_verify_crossover()
    assert dsp.crossover_verified is True
    # Leaves volume muted until caller explicitly restores it
    assert spi.mem[spec.reg_volume] == 0

    assert dsp.set_volume(55) == 55
    assert spi.mem[spec.reg_volume] == percent_to_word(55)

    health = dsp.check_health()
    assert health.ok is True
    assert health.crossover_verified is True
    assert health.pll_lock == 1


def test_wrong_program_checksum_fails_closed():
    prog = b"\xAA\xBB\xCC\xDD" * 16 + PROGRAM_END_SIGNATURE
    wrong_prog = b"\x99\x88\x77\x66" * 16 + PROGRAM_END_SIGNATURE
    spi = FakeAdau1451Spi(wrong_prog)
    spec = _make_test_spec(prog)
    dsp = Adau1451(spi, spec)

    with pytest.raises(DspError, match="DSP program mismatch"):
        dsp.load_and_verify_crossover()

    assert dsp.crossover_verified is False
    assert dsp.set_volume(60) == 0
    assert spi.mem[spec.reg_volume] == 0


def test_md5_stops_at_signature_and_sha1_uses_length_registers():
    to_signature = b"\x11\x22\x33\x44" * 32 + PROGRAM_END_SIGNATURE
    by_length = to_signature + b"\x55\x66\x77\x88" * 600  # crosses a 512-word read block
    dsp = Adau1451(FakeAdau1451Spi(by_length), _make_test_spec(to_signature))
    assert dsp.read_program_checksums() == (
        hashlib.md5(to_signature).hexdigest().upper(),
        hashlib.sha1(by_length).hexdigest().upper(),
    )


@pytest.mark.parametrize("words", [0, 0x2001])
def test_implausible_program_length_fails_closed(words):
    prog = b"\x11\x22\x33\x44" * 32 + PROGRAM_END_SIGNATURE
    spi = FakeAdau1451Spi(prog)
    spi.regs[REG_PROGRAM_LEN_LOWER] = words
    dsp = Adau1451(spi, _make_test_spec(prog))
    with pytest.raises(DspError, match="program length"):
        dsp.load_and_verify_crossover()
    assert dsp.set_volume(60) == 0


def test_corrupted_tweeter_biquad_readback_fails_closed():
    prog = b"\x12\x34\x56\x78" * 16 + PROGRAM_END_SIGNATURE
    spi = FakeAdau1451Spi(prog)
    spec = _make_test_spec(prog)
    # Corrupt first word of IIR_C (left tweeter crossover)
    iir_c_addr = next(addr for name, addr, _ in spec.biquad_banks if name == "IIR_C")
    spi.corrupt_write_addrs.add(iir_c_addr)
    dsp = Adau1451(spi, spec)

    with pytest.raises(DspError, match="readback verification failed"):
        dsp.load_and_verify_crossover()

    assert dsp.crossover_verified is False
    assert dsp.set_volume(40) == 0


def test_unlocked_pll_or_wrong_sample_rate_rejected():
    prog = b"\x01\x02\x03\x04" * 16 + PROGRAM_END_SIGNATURE
    spi = FakeAdau1451Spi(prog)
    spec = _make_test_spec(prog)
    dsp = Adau1451(spi, spec)

    spi.regs[REG_PLL_LOCK] = 0
    with pytest.raises(DspError, match="not locked"):
        dsp.verify_program()

    spi.regs[REG_PLL_LOCK] = 1
    spi.regs[REG_START_PULSE] = 3  # 96 kHz instead of 48 kHz
    with pytest.raises(DspError, match="START_PULSE"):
        dsp.verify_program()


def test_health_check_detects_mid_session_register_drift():
    prog = b"\x01\x02\x03\x04" * 16 + PROGRAM_END_SIGNATURE
    spi = FakeAdau1451Spi(prog)
    spec = _make_test_spec(prog)
    dsp = Adau1451(spi, spec)
    dsp.load_and_verify_crossover()

    assert dsp.check_health().ok is True

    # Simulate silent DSP brownout wiping channelSelectCRegister
    ch_c_addr = next(addr for name, addr, _ in spec.scalars if name == "channelSelectCRegister")
    spi.mem[ch_c_addr] = 0x00000001
    report = dsp.check_health()
    assert report.ok is False
    assert report.crossover_verified is False
    assert "drift:channelSelectCRegister" in report.reason
