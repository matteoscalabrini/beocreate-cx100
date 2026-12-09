"""Integration tests for the zero-dependency HTTP + SSE web UI server."""

from __future__ import annotations

import asyncio
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "appliance"))

from cx100d.players import BluetoothDevice, PlayersSnapshot, TrackInfo  # noqa: E402
from cx100d.web import WebServer  # noqa: E402
from tests.test_controller import _make_controller  # noqa: E402


def _req(url: str, method: str = "GET", body: dict | None = None) -> tuple[int, str]:
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"} if data is not None else {}
    r = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=3) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def _form(url: str, body: str) -> tuple[int, str]:
    headers = {"Content-Type": "application/x-www-form-urlencoded"}
    r = urllib.request.Request(url, data=body.encode(), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(r, timeout=3) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def test_web_ui_api_and_sse(tmp_path: Path):
    async def run():
        ctrl, _, _, _, players = _make_controller(tmp_path)
        await ctrl.start()
        web = WebServer(ctrl, host="127.0.0.1", port=0)
        port = await web.start()
        base = f"http://127.0.0.1:{port}"
        try:
            # 1. barebone-ng speaker UI bundle, trimmed for the CX100
            code, html = await asyncio.to_thread(_req, f"{base}/")
            assert code == 200
            assert "BEOVOX CX100" in html and 'id="spk-ring"' in html
            assert "DIYR_Logo" not in html and "#wifi-page" in html  # logo gone, admin hidden
            for asset in ("app.js", "app.css"):
                code, _ = await asyncio.to_thread(_req, f"{base}/{asset}")
                assert code == 200
            code, body = await asyncio.to_thread(_req, f"{base}/api/status")
            assert json.loads(body)["speakerFeatureEnabled"] is True

            # 2. Initial state
            code, body = await asyncio.to_thread(_req, f"{base}/api/state")
            assert code == 200
            st = json.loads(body)
            assert st["volume"] == 45
            assert st["db"] == -33.0
            assert st["health"]["ok"] is True

            # 3. Absolute & delta volume + mute
            code, body = await asyncio.to_thread(_req, f"{base}/api/volume", "POST", {"volume": 60})
            assert code == 200 and json.loads(body)["volume"] == 60
            code, body = await asyncio.to_thread(_req, f"{base}/api/volume", "POST", {"delta": -5})
            assert code == 200 and json.loads(body)["volume"] == 55
            code, body = await asyncio.to_thread(_req, f"{base}/api/mute", "POST", {})
            assert code == 200 and json.loads(body)["muted"] is True
            code, body = await asyncio.to_thread(_req, f"{base}/api/mute", "POST", {})
            assert code == 200 and json.loads(body)["volume"] == 55

            # 4. Transport skips active Spotify track
            players.snap = PlayersSnapshot(
                spotify_state="playing",
                spotify_track=TrackInfo(
                    "Paranoid Android", "Radiohead", cover_url="https://i.scdn.co/image/x"
                ),
            )
            await ctrl.poll_players_once()
            code, body = await asyncio.to_thread(_req, f"{base}/api/transport", "POST", {"action": "next"})
            assert code == 200 and json.loads(body)["ok"] is True
            assert ("spotify", "next") in players.commands

            # 5. Bluetooth pairing toggle
            code, body = await asyncio.to_thread(
                _req, f"{base}/api/bluetooth/pair", "POST", {"enabled": True}
            )
            assert code == 200 and json.loads(body)["state"]["bluetooth"]["pairing"] is True

            # 6. Validation errors
            code, _ = await asyncio.to_thread(_req, f"{base}/api/volume", "POST", {"bogus": 1})
            assert code == 400
            code, _ = await asyncio.to_thread(_req, f"{base}/api/transport", "POST", {"action": "explode"})
            assert code == 400

            # 7. barebone-ng speaker API (form-encoded, like the UI sends it)
            code, body = await asyncio.to_thread(_form, f"{base}/api/speaker/set", "volume=40")
            assert code == 200 and json.loads(body)["volume"] == 40
            code, body = await asyncio.to_thread(_req, f"{base}/api/speaker/status")
            spk = json.loads(body)
            assert spk["title"] == "Paranoid Android" and spk["playing"] is True
            assert spk["hasCover"] is True and spk["source"]["active"] == "network"
            code, body = await asyncio.to_thread(_req, f"{base}/api/speaker/cover")
            assert code == 200 and body.startswith("\ufffd")  # JPEG magic, not text
            code, _ = await asyncio.to_thread(_form, f"{base}/api/speaker/set", "play=0")
            assert code == 200 and ("spotify", "pause") in players.commands
            code, _ = await asyncio.to_thread(_form, f"{base}/api/speaker/skip", "dir=prev")
            assert code == 200 and ("spotify", "prev") in players.commands
            code, _ = await asyncio.to_thread(_form, f"{base}/api/speaker/skip", "dir=up")
            assert code == 400
            code, _ = await asyncio.to_thread(_req, f"{base}/api/speaker/eq")
            assert code == 404  # hides the EQ section
            players.snap = PlayersSnapshot(
                spotify_state="playing",
                spotify_track=TrackInfo("Paranoid Android", "Radiohead"),
                bt_devices=(BluetoothDevice("AA:BB:CC:00:00:02", "XM03U", True),),
            )
            await ctrl.poll_players_once()
            code, body = await asyncio.to_thread(_req, f"{base}/api/speaker/status")
            devs = json.loads(body)["source"]["bluetooth"]["devices"]
            assert devs == [{"address": "AA:BB:CC:00:00:02", "name": "XM03U",
                             "connected": True, "playing": False}]
            code, _ = await asyncio.to_thread(
                _form, f"{base}/api/speaker/bluetooth", "action=remove&address=11:22:33:44:55:66")
            assert code == 404  # only paired devices can be removed
            code, _ = await asyncio.to_thread(
                _form, f"{base}/api/speaker/bluetooth", "action=remove&address=aa:bb:cc:00:00:02")
            assert code == 200 and ("bt-remove", "AA:BB:CC:00:00:02") in players.commands
            code, body = await asyncio.to_thread(_req, f"{base}/api/sync")
            assert code == 200 and json.loads(body) == {}
            await ctrl.set_volume(55, source="ui")

            # 8. SSE live push
            reader, writer = await asyncio.open_connection("127.0.0.1", port)
            writer.write(b"GET /api/events HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n")
            await writer.drain()
            head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=2)
            assert b"text/event-stream" in head
            first = await asyncio.wait_for(reader.readuntil(b"\n\n"), timeout=2)
            assert json.loads(first.decode().removeprefix("data: ").strip())["volume"] == 55

            await ctrl.set_volume(62, source="ui")
            second = await asyncio.wait_for(reader.readuntil(b"\n\n"), timeout=2)
            assert json.loads(second.decode().removeprefix("data: ").strip())["volume"] == 62

            writer.close()
            await writer.wait_closed()
        finally:
            await web.stop()
            await ctrl.stop()

    asyncio.run(run())
