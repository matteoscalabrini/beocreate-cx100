"""Unified CX100 speaker controller.

Owns:
- Single master volume knob (0..100, exact -60..0 dB law), synced between
  ADAU1451 DSP register 106, ALSA DSPVolume (Spotify + AirPlay), and the Web UI.
- Mute toggle (remembers pre-mute level).
- TV mode: when a listed TV/projector Bluetooth address is streaming and no music
  player is active, saves the music knob and sets master to 100% (so TV remote
  at ~50 is comfortable with PipeWire's +12 dB + limiter stage); restores saved
  knob when TV stops or music starts.
- Clean source handoff: starting Spotify pauses AirPlay/BT; starting AirPlay pauses
  Spotify/BT.
- Periodic DSP health monitoring and safe auto-recovery if the ADAU1451 ever resets.
- Debounced atomic state persistence (minimal SD wear).
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import secrets
import tempfile
import time
from pathlib import Path
from typing import Any, Awaitable, Callable

from .config import Config
from .dsp import Adau1451, DspError, HealthReport, percent_to_db
from .mixer import MixerBackend
from .players import PlayersSnapshot, SystemPlayers, TrackInfo

log = logging.getLogger("cx100d.controller")


class SpeakerController:
    def __init__(
        self,
        config: Config,
        dsp: Adau1451,
        mixer: MixerBackend,
        players: SystemPlayers,
    ) -> None:
        self.config = config
        self.dsp = dsp
        self.mixer = mixer
        self.players = players

        self.volume: int = 0
        self.muted: bool = False
        self._pre_mute_volume: int = config.initial_volume
        self.tv_mode: bool = False
        self._tv_saved_volume: int | None = None

        self.snapshot: PlayersSnapshot = PlayersSnapshot()
        self.health: HealthReport | None = None
        self._last_music_source: str = ""
        self._started_at: float = time.monotonic()

        self._subscribers: set[asyncio.Queue[dict]] = set()
        self._tasks: list[asyncio.Task] = []
        self._save_task: asyncio.Task | None = None
        self._state_path: Path = config.state_dir / "state.json"
        # barebone-ng web UI cover cache-busting: per-boot epoch + per-URL sequence
        self._cover_epoch: str = secrets.token_hex(4)
        self._cover_seq: int = 0
        self._cover_url: str = ""
        self._cover_cache: tuple[str, bytes, str] | None = None
        self._ignore_alsa_until: float = 0.0
        self._lock = asyncio.Lock()

    # -- Lifecycle ----------------------------------------------------------------

    async def start(self) -> None:
        saved = self._load_state()
        boot_vol = saved.get("volume", self.config.initial_volume)
        boot_vol = max(0, min(self.config.max_boot_volume, int(boot_vol)))
        self._pre_mute_volume = max(1, boot_vol or self.config.initial_volume)

        # Tweeter safety gate: verify & load full CX100 crossover before unmuting!
        try:
            await asyncio.to_thread(self.dsp.load_and_verify_crossover)
        except DspError as exc:
            log.critical("DSP VERIFICATION FAILED — HOLDING VOLUME AT 0: %s", exc)
            boot_vol = 0
            self.muted = True

        self.health = await asyncio.to_thread(self.dsp.check_health)
        actual = await asyncio.to_thread(self.dsp.set_volume, boot_vol)
        self.volume = actual
        self.muted = actual == 0

        await self.mixer.start(self.volume, self._on_alsa_volume)
        self._tasks = [
            asyncio.create_task(self._player_loop(), name="cx100-players"),
            asyncio.create_task(self._health_loop(), name="cx100-health"),
        ]
        self._notify()

    async def stop(self) -> None:
        for t in self._tasks:
            t.cancel()
        for t in self._tasks:
            try:
                await t
            except asyncio.CancelledError:
                pass
        self._tasks.clear()
        if self._save_task:
            self._save_task.cancel()
            try:
                await self._save_task
            except asyncio.CancelledError:
                pass
            self._write_state_sync()
        await self.mixer.stop()

    # -- State inspection & SSE pubsub --------------------------------------------

    def active_source(self) -> tuple[str, str, TrackInfo, bool]:
        """Return (source_id, label, track, can_control)."""
        s = self.snapshot
        if s.spotify_state == "playing":
            return "spotify", "SPOTIFY", s.spotify_track, True
        if s.airplay_active:
            return "airplay", "AIRPLAY", s.airplay_track, True
        active_bt = next((d for d in s.bt_devices if d.transport_state == "active"), None)
        if active_bt:
            label = f"BT · {active_bt.name}"
            return "bluetooth", label, TrackInfo(), bool(active_bt.player_path)
        if s.spotify_state == "paused":
            return "spotify", "SPOTIFY (PAUSED)", s.spotify_track, True
        if self.health and self.health.spdif_active:
            return "phono", "PHONO", TrackInfo(), False
        return "idle", "PHONO / IDLE", TrackInfo(), False

    def public_state(self) -> dict[str, Any]:
        src_id, src_label, track, can_ctrl = self.active_source()
        health_dict = (
            self.health.to_dict()
            if self.health
            else {"ok": False, "crossover_verified": False, "reason": "starting"}
        )
        return {
            "speaker": self.config.speaker_name,
            "volume": self.volume,
            "db": percent_to_db(self.volume),
            "muted": self.muted,
            "tv_mode": self.tv_mode,
            "source": {
                "id": src_id,
                "label": src_label,
                "playing": src_id in ("spotify", "airplay", "bluetooth")
                and not src_label.endswith("(PAUSED)"),
                "can_control": can_ctrl,
                "title": track.title,
                "artist": track.artist,
                "album": track.album,
            },
            "bluetooth": {
                "pairing": self.snapshot.bt_discoverable and self.snapshot.bt_pairable,
                "devices": [
                    {
                        "address": d.address,
                        "name": d.name,
                        "connected": d.connected,
                        "active": d.transport_state == "active",
                    }
                    for d in self.snapshot.bt_devices
                ],
            },
            "health": health_dict,
            "uptime_s": int(time.monotonic() - self._started_at),
        }

    def subscribe(self) -> asyncio.Queue[dict]:
        q: asyncio.Queue[dict] = asyncio.Queue(maxsize=16)
        self._subscribers.add(q)
        return q

    def unsubscribe(self, q: asyncio.Queue[dict]) -> None:
        self._subscribers.discard(q)

    def _notify(self) -> None:
        payload = self.public_state()
        for q in list(self._subscribers):
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            try:
                q.put_nowait(payload)
            except asyncio.QueueFull:
                pass

    # -- Volume & mute actions ----------------------------------------------------

    async def set_volume(self, percent: int, *, source: str = "ui") -> int:
        p = max(0, min(100, int(percent)))
        async with self._lock:
            applied = await asyncio.to_thread(self.dsp.set_volume, p)
            self.volume = applied
            self.muted = applied == 0
            if applied > 0:
                self._pre_mute_volume = applied
            if source != "alsa":
                self._ignore_alsa_until = time.monotonic() + 0.15
                await self.mixer.set_volume(applied)
            # If user manually adjusts volume while in TV mode, leave TV mode override
            if self.tv_mode and source == "ui" and applied != self.config.tv_volume:
                self._tv_saved_volume = None
                self.tv_mode = False
            if not self.tv_mode:
                self._schedule_save()
            self._notify()
            return applied

    async def toggle_mute(self) -> dict[str, Any]:
        if self.muted or self.volume == 0:
            target = max(1, min(100, self._pre_mute_volume or self.config.initial_volume))
            await self.set_volume(target, source="ui")
        else:
            self._pre_mute_volume = self.volume
            await self.set_volume(0, source="ui")
        return self.public_state()

    async def _on_alsa_volume(self, percent: int) -> None:
        if time.monotonic() < self._ignore_alsa_until and percent == self.volume:
            return
        if percent == self.volume:
            return
        log.debug("ALSA DSPVolume changed externally -> %d%%", percent)
        await self.set_volume(percent, source="alsa")

    # -- Playback & Bluetooth commands --------------------------------------------

    async def transport(self, action: str) -> bool:
        if action not in ("playpause", "play", "pause", "next", "prev"):
            return False
        src_id, _, _, _ = self.active_source()
        if src_id == "spotify":
            return await self.players.spotify_cmd(action)
        if src_id == "airplay":
            return await self.players.airplay_cmd(action)
        if src_id == "bluetooth":
            dev = next((d for d in self.snapshot.bt_devices if d.transport_state == "active"), None)
            if dev and dev.player_path:
                return await self.players.bluetooth_cmd(dev.player_path, action)
        return False

    # -- barebone-ng speaker API (the web UI's /api/speaker/*) -------------------

    def is_playing(self) -> bool:
        src_id, label, _, _ = self.active_source()
        s = self.snapshot
        if src_id == "spotify":
            return s.spotify_state == "playing"
        if src_id == "airplay":
            return s.airplay_playing
        return src_id == "bluetooth"

    def _current_cover_url(self) -> str:
        src_id, _, track, _ = self.active_source()
        url = track.cover_url if src_id in ("spotify", "airplay") else ""
        if url != self._cover_url:
            self._cover_url = url
            self._cover_seq += 1
        return url

    def speaker_status(self) -> dict[str, Any]:
        """State in barebone-ng's GET /api/speaker/status shape."""
        src_id, label, track, _ = self.active_source()
        s = self.snapshot
        title = track.title
        if not title and src_id in ("bluetooth", "phono"):
            title = label
        cover_url = self._current_cover_url()
        bt_active = any(d.transport_state == "active" for d in s.bt_devices)
        bt_connected = any(d.connected for d in s.bt_devices)
        network_streaming = s.spotify_state == "playing" or s.airplay_active
        aux_streaming = bool(self.health and self.health.spdif_active)
        active = {"spotify": "network", "airplay": "network", "bluetooth": "bluetooth",
                  "phono": "aux"}.get(src_id)
        if s.bt_discoverable and s.bt_pairable:
            bt_state = 2
        elif bt_active:
            bt_state = 4
        elif bt_connected:
            bt_state = 3
        else:
            bt_state = 0
        return {
            "title": title,
            "artist": track.artist,
            "album": track.album,
            "playing": self.is_playing(),
            "volume": self.volume,
            "muted": self.muted,
            "hasCover": bool(cover_url),
            "coverEpoch": self._cover_epoch,
            "coverSeq": self._cover_seq,
            "source": {
                "mode": "auto",
                "override": None,
                "active": active,
                "quiet": active is None,
                "sources": {
                    "network": {"available": True, "streaming": network_streaming},
                    "bluetooth": {"available": True, "streaming": bt_active},
                    "aux": {"available": True, "streaming": aux_streaming},
                },
                "bluetooth": {
                    "state": bt_state,
                    "connected": bt_connected,
                    "playing": bt_active,
                    "devices": [
                        {
                            "address": d.address,
                            "name": d.name,
                            "connected": d.connected,
                            "playing": d.transport_state == "active",
                        }
                        for d in s.bt_devices
                    ],
                },
            },
        }

    async def set_playing(self, playing: bool) -> bool:
        if playing == self.is_playing():
            return True
        ok = await self.transport("play" if playing else "pause")
        await self.poll_players_once()
        return ok

    async def skip(self, forward: bool) -> bool:
        ok = await self.transport("next" if forward else "prev")
        await self.poll_players_once()
        return ok

    async def cover(self) -> tuple[bytes, str] | None:
        url = self._current_cover_url()
        if not url:
            return None
        cached = self._cover_cache
        if cached and cached[0] == url:
            return cached[1], cached[2]
        got = await self.players.fetch_cover(url)
        if got is None:
            return None
        self._cover_cache = (url, got[0], got[1])
        return got

    async def bt_disconnect(self) -> bool:
        ok = True
        for dev in self.snapshot.bt_devices:
            if dev.connected:
                ok = await self.players.bluetooth_disconnect(dev.address) and ok
        await self.poll_players_once()
        return ok

    async def bt_remove(self, address: str) -> bool:
        address = address.upper()
        if address not in {d.address for d in self.snapshot.bt_devices}:
            return False
        ok = await self.players.bluetooth_remove(address)
        await self.poll_players_once()
        return ok

    async def set_bt_pairing(self, enabled: bool) -> bool:
        ok = await self.players.set_bluetooth_pairing(enabled, self.config.bt_pair_timeout_s)
        await self.poll_players_once()
        return ok

    # -- Background loops (players, TV mode, arbitration, DSP health) -------------

    async def poll_players_once(self) -> None:
        prev = self.snapshot
        snap = await self.players.poll()
        self.snapshot = snap

        # Clean handoff: if Spotify just started playing, pause AirPlay/BT
        if snap.spotify_state == "playing" and prev.spotify_state != "playing":
            self._last_music_source = "spotify"
            if snap.airplay_active:
                await self.players.airplay_cmd("pause")
        elif snap.airplay_active and not prev.airplay_active:
            self._last_music_source = "airplay"
            if snap.spotify_state == "playing":
                await self.players.spotify_cmd("pause")

        # TV mode logic (matches proven cx100-tvmode behavior):
        # Enter TV mode only when a listed TV/projector is actively streaming AND
        # neither Spotify nor AirPlay is playing.
        tv_set = {a.upper() for a in self.config.tv_devices}
        tv_streaming = any(
            d.address.upper() in tv_set and d.transport_state == "active"
            for d in snap.bt_devices
        )
        music_playing = snap.spotify_state == "playing" or snap.airplay_active

        if tv_streaming and not music_playing:
            if not self.tv_mode:
                self._tv_saved_volume = self.volume
                self.tv_mode = True
                log.info("Entering TV mode: saving %d%% -> setting %d%%", self.volume, self.config.tv_volume)
                await self.set_volume(self.config.tv_volume, source="tvmode")
        elif self.tv_mode:
            saved = self._tv_saved_volume
            self.tv_mode = False
            self._tv_saved_volume = None
            # If AirPlay took over and already set its own volume, keep it; otherwise restore saved
            if saved is not None and not snap.airplay_active:
                log.info("Exiting TV mode: restoring %d%%", saved)
                await self.set_volume(saved, source="tvmode")
            else:
                self._notify()

        if snap != prev:
            self._notify()

    async def check_health_once(self) -> HealthReport:
        report = await asyncio.to_thread(self.dsp.check_health)
        prev = self.health
        self.health = report

        if not report.ok:
            log.error("DSP health fault detected: %s", report.reason)
            if self.config.auto_recover_dsp:
                log.warning("Attempting automatic CX100 DSP crossover reload & verification...")
                try:
                    await asyncio.to_thread(self.dsp.load_and_verify_crossover)
                    restored = await asyncio.to_thread(self.dsp.set_volume, self.volume)
                    self.volume = restored
                    self.health = await asyncio.to_thread(self.dsp.check_health)
                    log.info("DSP recovery succeeded (volume=%d%%)", restored)
                except DspError as exc:
                    log.critical("DSP recovery FAILED — volume held at 0: %s", exc)
                    self.volume = 0
                    self.muted = True
                    await self.mixer.set_volume(0)
            self._notify()
        elif prev is None or prev.ok != report.ok or prev.spdif_active != report.spdif_active:
            self._notify()

        return self.health

    async def _player_loop(self) -> None:
        while True:
            try:
                await self.poll_players_once()
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                log.warning("Player poll error: %s", exc)
            await asyncio.sleep(self.config.player_poll_s)

    async def _health_loop(self) -> None:
        while True:
            await asyncio.sleep(self.config.health_interval_s)
            try:
                await self.check_health_once()
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                log.warning("Health poll error: %s", exc)

    # -- Atomic debounced persistence ---------------------------------------------

    def _load_state(self) -> dict:
        try:
            if self._state_path.exists():
                return json.loads(self._state_path.read_text())
        except Exception as exc:
            log.warning("Ignoring corrupt state file %s: %s", self._state_path, exc)
        return {}

    def _schedule_save(self) -> None:
        if self._save_task and not self._save_task.done():
            self._save_task.cancel()
        self._save_task = asyncio.create_task(self._debounced_save())

    async def _debounced_save(self) -> None:
        try:
            await asyncio.sleep(3.0)
            await asyncio.to_thread(self._write_state_sync)
        except asyncio.CancelledError:
            pass

    def _write_state_sync(self) -> None:
        try:
            self._state_path.parent.mkdir(parents=True, exist_ok=True)
            data = json.dumps({"volume": self.volume}, indent=2) + "\n"
            fd, tmp = tempfile.mkstemp(dir=str(self._state_path.parent), prefix=".state-")
            try:
                with os.fdopen(fd, "w") as f:
                    f.write(data)
                    f.flush()
                    os.fsync(f.fileno())
                os.replace(tmp, self._state_path)
            except Exception:
                try:
                    os.unlink(tmp)
                except OSError:
                    pass
                raise
        except Exception as exc:
            log.warning("State save skipped (%s): %s", self._state_path, exc)
