"""Integrity tests for appliance/data/cx100-dsp-state.json against golden/ captures."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "appliance"))
sys.path.insert(0, str(ROOT))

from cx100d.dsp import DspStateSpec  # noqa: E402
from scripts.build_dsp_state import build_state  # noqa: E402
from tools import dsp_compare as dc  # noqa: E402


def test_committed_dsp_state_matches_generator_and_sha256():
    state_path = ROOT / "appliance/data/cx100-dsp-state.json"
    committed = json.loads(state_path.read_text())
    generated = build_state(ROOT)
    assert committed == generated

    spec = DspStateSpec.load(state_path)
    assert spec.expected_md5 == "97C9C5A88582888D111259BF70D6D79E"
    assert spec.expected_sha1 == "E9C0BF069CC96EA37EDF7E8DEC0720F969EE0D66"
    assert spec.sample_rate == 48000
    assert len(spec.biquad_banks) == 8
    assert len(spec.scalars) == 22


def test_committed_dsp_state_matches_cx100_preset_and_classic_sides():
    state_path = ROOT / "appliance/data/cx100-dsp-state.json"
    spec = DspStateSpec.load(state_path)

    # Reconstruct DM0 dump dict from cx100-dsp-state.json and run dsp_compare.compare_preset
    reconstructed: dict[int, int] = {}
    for _, base_addr, words in spec.biquad_banks:
        for i, w in enumerate(words):
            reconstructed[base_addr + i] = w
    for _, addr, val in spec.scalars:
        reconstructed[addr] = val

    profile = dc.parse_profile(ROOT / "golden/classic-profile.xml")
    preset = json.loads((ROOT / "pi/speaker-presets/beovox-cx100-stereo-classic-sides.json").read_text())
    diffs = dc.compare_preset(profile, reconstructed, preset)
    assert diffs == []

    scalars = {name: val for name, _, val in spec.scalars}
    # Classic hand-set sides: A=R(1), B=L(0), C=L(0), D=R(1)
    assert scalars["channelSelectARegister"] == 1
    assert scalars["channelSelectBRegister"] == 0
    assert scalars["channelSelectCRegister"] == 0
    assert scalars["channelSelectDRegister"] == 1
    # Phono optical input enabled, unmuted, unity input trims
    assert scalars["enableSPDIFRegister"] == 1
    assert scalars["muteRegister"] == 0
    assert scalars["volumeLimitPiRegister"] == 0x01000000
    assert scalars["volumeLimitSPDIFRegister"] == 0x01000000
