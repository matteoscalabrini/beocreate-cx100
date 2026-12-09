"""Unit tests for SpeakerController, TV mode, player parsers, and auto-recovery."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "appliance"))

from cx100d.config import Config  # noqa: E402
from cx100d.controller import SpeakerController  # noqa: E402
from cx100d.dsp import PROGRAM_END_SIGNATURE, Adau1451, percent_to_word  # noqa: E402
from cx100d.players import (  # noqa: E402
    BluetoothDevice,
    PlayersSnapshot,
    TrackInfo,
    parse_bluez_objects,
    parse_librespot_status,
)
from tests.test_dsp import FakeAdau1451Spi, _make_test_spec  # noqa: E402


class FakeMixer:
    def __init__(self) -> None:
        self.volume = 0
        self.on_change = None
        self.started = False
        self.stopped = False

    async def start(self, initial_volume: int, on_change) -> None:
        self.started = True
        self.volume = initial_volume
        self.on_change = on_change

    async def set_volume(self, percent: int) -> None:
        self.volume = percent

    async def stop(self) -> None:
        self.stopped = True

    async def simulate_external(self, percent: int) -> None:
        self.volume = percent
        if self.on_change:
            await self.on_change(percent)


class FakePlayers:
    def __init__(self) -> None:
        self.snap = PlayersSnapshot()
        self.commands: list[tuple[str, str]] = []
        self.pairing: bool = False

    async def poll(self) -> PlayersSnapshot:
        return self.snap

    async def spotify_cmd(self, action: str) -> bool:
        self.commands.append(("spotify", action))
        return True

    async def airplay_cmd(self, action: str) -> bool:
        self.commands.append(("airplay", action))
        return True

    async def bluetooth_cmd(self, player_path: str, action: str) -> bool:
        self.commands.append(("bluetooth", action))
        return True

    async def fetch_cover(self, url: str):
        self.commands.append(("cover", url))
        return (b"\xff\xd8\xff\xe0fakejpeg", "image/jpeg")

    async def bluetooth_remove(self, address: str) -> bool:
        self.commands.append(("bt-remove", address))
        self.snap = PlayersSnapshot(
            bt_devices=tuple(d for d in self.snap.bt_devices if d.address != address)
        )
        return True

    async def bluetooth_disconnect(self, address: str) -> bool:
        self.commands.append(("bt-disconnect", address))
        return True

    async def set_bluetooth_pairing(self, enabled: bool, timeout_s: int = 120) -> bool:
        self.pairing = enabled
        self.snap = PlayersSnapshot(
            spotify_state=self.snap.spotify_state,
            spotify_track=self.snap.spotify_track,
            airplay_active=self.snap.airplay_active,
            airplay_track=self.snap.airplay_track,
            bt_devices=self.snap.bt_devices,
            bt_discoverable=enabled,
            bt_pairable=enabled,
        )
        return True


def _make_controller(tmp_path: Path, *, corrupt_program: bool = False):
    prog = b"\xAA\xBB\xCC\xDD" * 16 + PROGRAM_END_SIGNATURE
    spi_prog = (b"\x00\x11\x22\x33" * 16 + PROGRAM_END_SIGNATURE) if corrupt_program else prog
    spi = FakeAdau1451Spi(spi_prog)
    spec = _make_test_spec(prog)
    dsp = Adau1451(spi, spec)
    mixer = FakeMixer()
    players = FakePlayers()
    cfg = Config(
        state_dir=tmp_path,
        initial_volume=45,
        max_boot_volume=65,
        tv_devices=("AA:BB:CC:00:00:01",),
        tv_volume=100,
        health_interval_s=3600,
        player_poll_s=3600,
    )
    ctrl = SpeakerController(cfg, dsp, mixer, players)
    return ctrl, spi, dsp, mixer, players


def test_parse_librespot_and_bluez():
    state, track = parse_librespot_status(
        {
            "stopped": False,
            "paused": False,
            "track": {"name": "Nude", "artist_names": ["Radiohead"], "album_name": "In Rainbows"},
        }
    )
    assert state == "playing"
    assert track == TrackInfo(title="Nude", artist="Radiohead", album="In Rainbows")

    devs, disc, pair = parse_bluez_objects(
        {
            "data": [
                {
                    "/org/bluez/hci0": {
                        "org.bluez.Adapter1": {
                            "Discoverable": {"type": "b", "data": True},
                            "Pairable": {"type": "b", "data": True},
                        }
                    },
                    "/org/bluez/hci0/dev_1C_D6_BE_B0_36_02": {
                        "org.bluez.Device1": {
                            "Address": {"type": "s", "data": "aa:bb:cc:00:00:01"},
                            "Alias": {"type": "s", "data": "TV soggiorno"},
                            "Paired": {"type": "b", "data": True},
                            "Connected": {"type": "b", "data": True},
                        }
                    },
                    "/org/bluez/hci0/dev_1C_D6_BE_B0_36_02/sep1/fd0": {
                        "org.bluez.MediaTransport1": {
                            "Device": {"type": "o", "data": "/org/bluez/hci0/dev_1C_D6_BE_B0_36_02"},
                            "State": {"type": "s", "data": "active"},
                        }
                    },
                }
            ]
        }
    )
    assert disc is True and pair is True
    assert len(devs) == 1
    assert devs[0].address == "AA:BB:CC:00:00:01"
    assert devs[0].transport_state == "active"


def test_boot_volume_sync_mute_and_tv_mode(tmp_path: Path):
    async def run():
        ctrl, spi, dsp, mixer, players = _make_controller(tmp_path)
        await ctrl.start()
        try:
            assert ctrl.volume == 45
            assert mixer.volume == 45
            assert spi.mem[dsp.spec.reg_volume] == percent_to_word(45)

            # External Spotify/AirPlay change via ALSA syncs straight to DSP
            await mixer.simulate_external(58)
            assert ctrl.volume == 58
            assert spi.mem[dsp.spec.reg_volume] == percent_to_word(58)

            # Mute & unmute remembers 58%
            await ctrl.toggle_mute()
            assert ctrl.muted is True and ctrl.volume == 0
            await ctrl.toggle_mute()
            assert ctrl.muted is False and ctrl.volume == 58

            # Unlisted phone on BT does NOT enter TV mode
            players.snap = PlayersSnapshot(
                bt_devices=(BluetoothDevice("AA:BB:CC:DD:EE:FF", "iPhone", True, "active"),)
            )
            await ctrl.poll_players_once()
            assert ctrl.tv_mode is False
            assert ctrl.volume == 58

            # Listed Sony TV streaming -> enters TV mode, raises knob to 100%
            players.snap = PlayersSnapshot(
                bt_devices=(BluetoothDevice("AA:BB:CC:00:00:01", "TV soggiorno", True, "active"),)
            )
            await ctrl.poll_players_once()
            assert ctrl.tv_mode is True
            assert ctrl.volume == 100
            assert spi.mem[dsp.spec.reg_volume] == 0x01000000

            # TV stops -> restores saved 58%
            players.snap = PlayersSnapshot(
                bt_devices=(BluetoothDevice("AA:BB:CC:00:00:01", "TV soggiorno", True, "idle"),)
            )
            await ctrl.poll_players_once()
            assert ctrl.tv_mode is False
            assert ctrl.volume == 58
        finally:
            await ctrl.stop()

    asyncio.run(run())


def test_source_arbitration_and_dsp_auto_recovery(tmp_path: Path):
    async def run():
        ctrl, spi, dsp, mixer, players = _make_controller(tmp_path)
        await ctrl.start()
        try:
            # AirPlay active, then Spotify starts -> AirPlay paused
            players.snap = PlayersSnapshot(airplay_active=True)
            await ctrl.poll_players_once()
            players.snap = PlayersSnapshot(airplay_active=True, spotify_state="playing")
            await ctrl.poll_players_once()
            assert ("airplay", "pause") in players.commands

            # Simulate DSP register drift -> health loop auto-recovers & restores volume
            ch_a_addr = next(addr for name, addr, _ in dsp.spec.scalars if name == "channelSelectARegister")
            spi.mem[ch_a_addr] = 0xDEADBEEF
            report = await ctrl.check_health_once()
            assert report.ok is True
            assert spi.mem[ch_a_addr] == 1
            assert spi.mem[dsp.spec.reg_volume] == percent_to_word(ctrl.volume)
        finally:
            await ctrl.stop()

    asyncio.run(run())


def test_boot_fails_closed_on_dsp_mismatch(tmp_path: Path):
    async def run():
        ctrl, spi, dsp, mixer, players = _make_controller(tmp_path, corrupt_program=True)
        await ctrl.start()
        try:
            assert ctrl.volume == 0
            assert ctrl.muted is True
            assert ctrl.health is not None and ctrl.health.ok is False
            # Attempting to raise volume from UI refuses to unmute
            await ctrl.set_volume(50, source="ui")
            assert ctrl.volume == 0
            assert spi.mem[dsp.spec.reg_volume] == 0
        finally:
            await ctrl.stop()

    asyncio.run(run())


def test_read_cover_only_from_airplay_cache_and_only_images(tmp_path: Path, monkeypatch):
    from cx100d import players as pl

    cache = tmp_path / "shairport-sync"
    cache.mkdir()
    (cache / "cover.jpg").write_bytes(b"\xff\xd8\xff\xe0jpeg")
    (cache / "notes.txt").write_bytes(b"not an image")
    (tmp_path / "secret.jpg").write_bytes(b"\xff\xd8\xff\xe0outside")
    monkeypatch.setattr(pl, "AIRPLAY_COVER_DIR", cache.resolve())

    assert pl.read_cover(f"file://{cache}/cover.jpg") == (b"\xff\xd8\xff\xe0jpeg", "image/jpeg")
    assert pl.read_cover(f"file://{cache}/notes.txt") is None
    assert pl.read_cover(f"file://{cache}/../secret.jpg") is None
    assert pl.read_cover("http://example.invalid/x.jpg") is None
