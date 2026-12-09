"""Sanity checks on OS hardening, PipeWire, WirePlumber, Bluetooth, and player configs."""

from __future__ import annotations

from pathlib import Path

import pytest

APPLIANCE = Path(__file__).resolve().parents[1]


@pytest.mark.skipif(not (APPLIANCE / "system/cloud-init").is_dir(), reason="first-boot files not shipped")
def test_cloud_init_has_no_leaked_psk_and_unblocks_trixie_wifi():
    net = (APPLIANCE / "system/cloud-init/network-config.template").read_text()
    assert 'password: "__PSK__"' in net
    ud = (APPLIANCE / "system/cloud-init/user-data").read_text()
    assert "WirelessEnabled=true" in ud
    assert "rfkill unblock wifi" in ud
    assert "default_state=1" in ud
    assert "nmcli radio wifi on" in ud


def test_audio_stack_locked_48khz_no_suspend_and_limiter_present():
    clock = (APPLIANCE / "system/pipewire/10-cx100-clock.conf").read_text()
    assert "48000" in clock

    alsa = (APPLIANCE / "system/wireplumber/50-cx100-alsa.conf").read_text()
    assert "session.suspend-timeout-seconds = 0" in alsa
    assert '"S32LE"' in alsa

    limiter = (APPLIANCE / "system/pipewire/20-cx100-tv-limiter.conf").read_text()
    assert "fast_lookahead_limiter_1913" in limiter
    assert '"Input gain (dB)"  = 12.0' in limiter
    assert '"Limit (dB)"       = -1.0' in limiter


def test_players_and_bt_target_beocreate_card_and_dspvolume():
    sp = (APPLIANCE / "system/go-librespot/config.yml").read_text()
    assert 'mixer_device: "hw:CARD=sndrpihifiberry"' in sp
    assert "mixer_control_name: DSPVolume" in sp
    assert "external_volume: false" in sp

    ap = (APPLIANCE / "system/shairport-sync/shairport-sync.conf").read_text()
    assert 'mixer_device = "hw:CARD=sndrpihifiberry"' in ap
    assert 'mixer_control_name = "DSPVolume"' in ap
    assert 'volume_control_profile = "flat"' in ap
    assert "volume_range_db = 60" in ap

    bt = (APPLIANCE / "system/bluetooth/main.conf").read_text()
    assert "Class = 0x240414" in bt


def test_os_hardening_configs_present():
    assert "wifi.powersave = 2" in (APPLIANCE / "system/hardening/10-wifi-powersave-off.conf").read_text()
    assert "RuntimeWatchdogSec=1min" in (APPLIANCE / "system/hardening/10-watchdog.conf").read_text()
    assert "Storage=volatile" in (APPLIANCE / "system/hardening/10-volatile-journal.conf").read_text()
    boot = (APPLIANCE / "system/boot/config.txt.snippet").read_text()
    assert "dtoverlay=hifiberry-dac" in boot
    assert "dtparam=watchdog" not in boot  # systemd arms it; firmware must not
    assert "dtparam=audio=off" in boot
