"""Thin, timeout-hardened adapters for Spotify (go-librespot), AirPlay 2 (shairport-sync),
and Bluetooth (BlueZ 5).

Every external call has a short hard timeout so a wedged player or BlueZ daemon
can never block cx100d or the DSP volume/health loop.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

log = logging.getLogger("cx100d.players")


@dataclass(frozen=True)
class TrackInfo:
    title: str = ""
    artist: str = ""
    album: str = ""
    cover_url: str = ""  # https:// (Spotify) or file:// (AirPlay cover-art cache)


@dataclass(frozen=True)
class BluetoothDevice:
    address: str
    name: str
    connected: bool
    transport_state: str = "idle"  # idle | pending | active
    player_path: str = ""


@dataclass(frozen=True)
class PlayersSnapshot:
    spotify_state: str = "stopped"  # playing | paused | stopped
    spotify_track: TrackInfo = field(default_factory=TrackInfo)
    airplay_active: bool = False
    airplay_track: TrackInfo = field(default_factory=TrackInfo)
    airplay_playing: bool = False
    bt_devices: tuple[BluetoothDevice, ...] = ()
    bt_discoverable: bool = False
    bt_pairable: bool = False


async def _run_cmd(args: list[str], timeout: float = 2.0) -> tuple[int, str, str]:
    proc = await asyncio.create_subprocess_exec(
        *args,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        out, err = await asyncio.wait_for(proc.communicate(), timeout=timeout)
        return proc.returncode or 0, out.decode(errors="replace"), err.decode(errors="replace")
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        return 124, "", "timeout"


def _http_json(url: str, method: str = "GET", body: dict | None = None, timeout: float = 1.5) -> Any:
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"} if data is not None else {}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        return json.loads(raw) if raw else None


# -- Parsing helpers (pure, unit-testable) ----------------------------------------

def parse_librespot_status(payload: dict | None) -> tuple[str, TrackInfo]:
    if not isinstance(payload, dict):
        return "stopped", TrackInfo()
    stopped = bool(payload.get("stopped", True))
    paused = bool(payload.get("paused", False))
    track_obj = payload.get("track") or {}
    if stopped or not track_obj:
        return "stopped", TrackInfo()
    state = "paused" if paused else "playing"
    artists = track_obj.get("artist_names") or []
    artist = ", ".join(str(a) for a in artists) if isinstance(artists, list) else str(artists)
    return state, TrackInfo(
        title=str(track_obj.get("name") or ""),
        artist=artist,
        album=str(track_obj.get("album_name") or ""),
        cover_url=str(track_obj.get("album_cover_url") or ""),
    )


COVER_MAX_BYTES = 4 * 1024 * 1024
AIRPLAY_COVER_DIR = Path("/tmp/shairport-sync")


def _image_type(data: bytes) -> str:
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return ""


def read_cover(url: str) -> tuple[bytes, str] | None:
    """Load a cover from Spotify's CDN (https) or shairport-sync's cache (file://).

    Local files are read only from inside shairport-sync's cover-art cache, and
    only bytes that look like an image are returned.
    """
    data = b""
    if url.startswith("file://"):
        path = Path(urllib.parse.unquote(url[len("file://"):])).resolve()
        if not path.is_relative_to(AIRPLAY_COVER_DIR) or not path.is_file():
            return None
        if path.stat().st_size > COVER_MAX_BYTES:
            return None
        data = path.read_bytes()
    elif url.startswith("https://"):
        req = urllib.request.Request(url, headers={"User-Agent": "cx100d"})
        try:
            with urllib.request.urlopen(req, timeout=4.0) as resp:
                data = resp.read(COVER_MAX_BYTES + 1)
        except Exception as exc:
            log.debug("Cover fetch failed for %s: %s", url, exc)
            return None
        if len(data) > COVER_MAX_BYTES:
            return None
    ctype = _image_type(data)
    return (data, ctype) if ctype else None


def _unwrap_dbus_variant(val: Any) -> Any:
    """Unwrap busctl --json=short variant objects {'type': '...', 'data': ...}."""
    if isinstance(val, dict) and set(val.keys()) == {"type", "data"}:
        return _unwrap_dbus_variant(val["data"])
    return val


def parse_bluez_objects(busctl_json: dict | None) -> tuple[list[BluetoothDevice], bool, bool]:
    """Parse `busctl --system call org.bluez / org.freedesktop.DBus.ObjectManager GetManagedObjects --json=short`."""
    if not isinstance(busctl_json, dict):
        return [], False, False
    data_list = busctl_json.get("data")
    if not isinstance(data_list, list) or not data_list or not isinstance(data_list[0], dict):
        return [], False, False
    objects: dict[str, dict[str, dict]] = data_list[0]

    discoverable = False
    pairable = False
    transports_by_dev: dict[str, str] = {}
    players_by_dev: dict[str, str] = {}
    devices: list[BluetoothDevice] = []

    for path, ifaces in objects.items():
        if not isinstance(ifaces, dict):
            continue
        adapter = ifaces.get("org.bluez.Adapter1")
        if isinstance(adapter, dict):
            discoverable = bool(_unwrap_dbus_variant(adapter.get("Discoverable", False)))
            pairable = bool(_unwrap_dbus_variant(adapter.get("Pairable", False)))
        transport = ifaces.get("org.bluez.MediaTransport1")
        if isinstance(transport, dict):
            dev_path = str(_unwrap_dbus_variant(transport.get("Device", "")))
            state = str(_unwrap_dbus_variant(transport.get("State", "idle")))
            if dev_path:
                # Prefer "active" if multiple transports exist on same device
                if transports_by_dev.get(dev_path) != "active":
                    transports_by_dev[dev_path] = state
        player = ifaces.get("org.bluez.MediaPlayer1")
        if isinstance(player, dict):
            dev_path = str(_unwrap_dbus_variant(player.get("Device", "")))
            if dev_path:
                players_by_dev[dev_path] = path

    for path, ifaces in objects.items():
        if not isinstance(ifaces, dict):
            continue
        dev = ifaces.get("org.bluez.Device1")
        if not isinstance(dev, dict):
            continue
        addr = str(_unwrap_dbus_variant(dev.get("Address", ""))).upper()
        if not addr:
            continue
        paired = bool(_unwrap_dbus_variant(dev.get("Paired", False)))
        connected = bool(_unwrap_dbus_variant(dev.get("Connected", False)))
        if not paired and not connected:
            continue
        name = str(_unwrap_dbus_variant(dev.get("Alias") or dev.get("Name") or addr))
        devices.append(
            BluetoothDevice(
                address=addr,
                name=name,
                connected=connected,
                transport_state=transports_by_dev.get(path, "idle"),
                player_path=players_by_dev.get(path, ""),
            )
        )

    devices.sort(key=lambda d: (not d.connected, d.name.lower()))
    return devices, discoverable, pairable


# -- Concrete system adapters -----------------------------------------------------

class SystemPlayers:
    """Queries and controls go-librespot, shairport-sync, and BlueZ."""

    def __init__(self, librespot_url: str = "http://127.0.0.1:3678") -> None:
        self._librespot = librespot_url.rstrip("/")

    async def poll(self) -> PlayersSnapshot:
        sp_res, ap_res, bt_res = await asyncio.gather(
            self._poll_spotify(),
            self._poll_airplay(),
            self._poll_bluetooth(),
            return_exceptions=True,
        )
        sp_state, sp_track = sp_res if isinstance(sp_res, tuple) else ("stopped", TrackInfo())
        ap_active, ap_track, ap_playing = (
            ap_res if isinstance(ap_res, tuple) else (False, TrackInfo(), False)
        )
        bt_devs, bt_disc, bt_pair = bt_res if isinstance(bt_res, tuple) else ([], False, False)
        return PlayersSnapshot(
            spotify_state=sp_state,
            spotify_track=sp_track,
            airplay_active=ap_active,
            airplay_track=ap_track,
            airplay_playing=ap_playing,
            bt_devices=tuple(bt_devs),
            bt_discoverable=bt_disc,
            bt_pairable=bt_pair,
        )

    async def _poll_spotify(self) -> tuple[str, TrackInfo]:
        try:
            payload = await asyncio.to_thread(_http_json, f"{self._librespot}/status")
            return parse_librespot_status(payload)
        except Exception:
            return "stopped", TrackInfo()

    async def _poll_airplay(self) -> tuple[bool, TrackInfo, bool]:
        rc, out, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "get-property",
                "--json=short",
                "org.gnome.ShairportSync",
                "/org/gnome/ShairportSync",
                "org.gnome.ShairportSync",
                "Active",
            ],
            timeout=1.5,
        )
        if rc != 0:
            return False, TrackInfo(), False
        try:
            active = bool(_unwrap_dbus_variant(json.loads(out)))
        except Exception:
            return False, TrackInfo(), False
        if not active:
            return False, TrackInfo(), False
        track, state = await asyncio.gather(
            self._poll_airplay_metadata(), self._airplay_remote_prop("PlayerState")
        )
        return True, track, state == "Playing"

    async def _airplay_remote_prop(self, name: str) -> Any:
        rc, out, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "get-property",
                "--json=short",
                "org.gnome.ShairportSync",
                "/org/gnome/ShairportSync",
                "org.gnome.ShairportSync.RemoteControl",
                name,
            ],
            timeout=1.5,
        )
        if rc != 0:
            return None
        try:
            return _unwrap_dbus_variant(json.loads(out))
        except Exception:
            return None

    async def _poll_airplay_metadata(self) -> TrackInfo:
        rc, out, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "get-property",
                "--json=short",
                "org.gnome.ShairportSync",
                "/org/gnome/ShairportSync",
                "org.gnome.ShairportSync.RemoteControl",
                "Metadata",
            ],
            timeout=1.5,
        )
        if rc != 0:
            return TrackInfo()
        try:
            meta = _unwrap_dbus_variant(json.loads(out))
            if not isinstance(meta, dict):
                return TrackInfo()
            title = str(_unwrap_dbus_variant(meta.get("xesam:title", "")))
            artists = _unwrap_dbus_variant(meta.get("xesam:artist", []))
            artist = ", ".join(str(a) for a in artists) if isinstance(artists, list) else str(artists)
            album = str(_unwrap_dbus_variant(meta.get("xesam:album", "")))
            cover = str(_unwrap_dbus_variant(meta.get("mpris:artUrl", "")) or "")
            return TrackInfo(title=title, artist=artist, album=album, cover_url=cover)
        except Exception:
            return TrackInfo()

    async def _poll_bluetooth(self) -> tuple[list[BluetoothDevice], bool, bool]:
        rc, out, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "call",
                "--json=short",
                "org.bluez",
                "/",
                "org.freedesktop.DBus.ObjectManager",
                "GetManagedObjects",
            ],
            timeout=2.0,
        )
        if rc != 0:
            return [], False, False
        try:
            return parse_bluez_objects(json.loads(out))
        except Exception:
            return [], False, False

    # -- Transport commands -------------------------------------------------------

    async def spotify_cmd(self, action: str) -> bool:
        path_map = {
            "playpause": "/player/playpause",
            "play": "/player/resume",
            "pause": "/player/pause",
            "next": "/player/next",
            "prev": "/player/prev",
        }
        endpoint = path_map.get(action)
        if not endpoint:
            return False
        try:
            await asyncio.to_thread(_http_json, f"{self._librespot}{endpoint}", "POST")
            return True
        except Exception as exc:
            log.debug("Spotify command %s failed: %s", action, exc)
            return False

    async def airplay_cmd(self, action: str) -> bool:
        method_map = {
            "playpause": "PlayPause",
            "play": "Play",
            "pause": "Pause",
            "next": "Next",
            "prev": "Previous",
        }
        method = method_map.get(action)
        if not method:
            return False
        rc, _, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "call",
                "org.gnome.ShairportSync",
                "/org/gnome/ShairportSync",
                "org.gnome.ShairportSync.RemoteControl",
                method,
            ],
            timeout=1.5,
        )
        return rc == 0

    async def bluetooth_cmd(self, player_path: str, action: str) -> bool:
        if not player_path:
            return False
        method_map = {
            "playpause": "Pause",
            "play": "Play",
            "pause": "Pause",
            "next": "Next",
            "prev": "Previous",
        }
        method = method_map.get(action)
        if not method:
            return False
        rc, _, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "call",
                "org.bluez",
                player_path,
                "org.bluez.MediaPlayer1",
                method,
            ],
            timeout=1.5,
        )
        return rc == 0

    async def bluetooth_disconnect(self, address: str) -> bool:
        if not re.fullmatch(r"[0-9A-F]{2}(:[0-9A-F]{2}){5}", address.upper()):
            return False
        dev_path = "/org/bluez/hci0/dev_" + address.upper().replace(":", "_")
        rc, _, _ = await _run_cmd(
            ["busctl", "--system", "call", "org.bluez", dev_path, "org.bluez.Device1", "Disconnect"],
            timeout=5.0,
        )
        return rc == 0

    async def bluetooth_remove(self, address: str) -> bool:
        """Forget a paired device (BlueZ Adapter1.RemoveDevice): unpairs and disconnects."""
        if not re.fullmatch(r"[0-9A-F]{2}(:[0-9A-F]{2}){5}", address.upper()):
            return False
        dev_path = "/org/bluez/hci0/dev_" + address.upper().replace(":", "_")
        rc, _, _ = await _run_cmd(
            ["busctl", "--system", "call", "org.bluez", "/org/bluez/hci0",
             "org.bluez.Adapter1", "RemoveDevice", "o", dev_path],
            timeout=5.0,
        )
        return rc == 0

    async def fetch_cover(self, url: str) -> tuple[bytes, str] | None:
        """Return (image bytes, content type) for a track's cover URL, or None."""
        return await asyncio.to_thread(read_cover, url)

    async def set_bluetooth_pairing(self, enabled: bool, timeout_s: int = 120) -> bool:
        val = "true" if enabled else "false"
        if enabled:
            await _run_cmd(
                [
                    "busctl",
                    "--system",
                    "set-property",
                    "org.bluez",
                    "/org/bluez/hci0",
                    "org.bluez.Adapter1",
                    "DiscoverableTimeout",
                    "u",
                    str(max(10, int(timeout_s))),
                ]
            )
            await _run_cmd(
                [
                    "busctl",
                    "--system",
                    "set-property",
                    "org.bluez",
                    "/org/bluez/hci0",
                    "org.bluez.Adapter1",
                    "PairableTimeout",
                    "u",
                    str(max(10, int(timeout_s))),
                ]
            )
        rc1, _, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "set-property",
                "org.bluez",
                "/org/bluez/hci0",
                "org.bluez.Adapter1",
                "Pairable",
                "b",
                val,
            ]
        )
        rc2, _, _ = await _run_cmd(
            [
                "busctl",
                "--system",
                "set-property",
                "org.bluez",
                "/org/bluez/hci0",
                "org.bluez.Adapter1",
                "Discoverable",
                "b",
                val,
            ]
        )
        return rc1 == 0 and rc2 == 0
