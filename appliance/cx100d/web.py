"""Zero-dependency asyncio HTTP/1.1 + SSE server for cx100d."""

from __future__ import annotations

import asyncio
import json
import logging
import socket
import urllib.parse
from pathlib import Path
from typing import Any

from .controller import SpeakerController

log = logging.getLogger("cx100d.web")

STATIC_DIR = Path(__file__).resolve().parent / "static"
MAX_BODY_BYTES = 8192

# The barebone-ng speaker UI bundle (scripts/build_webui.py writes these).
STATIC_FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/index.html": ("index.html", "text/html; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
    "/app.css": ("app.css", "text/css; charset=utf-8"),
}

# Calls the shared barebone frame makes for device-admin pages the CX100 hides.
# They get an empty object, so the frame renders defaults instead of erroring.
BAREBONE_ADMIN_STUBS = frozenset(
    {
        "/api/sync",
        "/api/wifi/status",
        "/api/mqtt/status",
        "/api/ota/status",
        "/api/dev/status",
        "/api/matter/status",
        "/api/charger/config",
    }
)


def _http_response(
    status: int,
    reason: str,
    body: bytes,
    content_type: str = "application/json; charset=utf-8",
    extra_headers: dict[str, str] | None = None,
) -> bytes:
    headers = {
        "Content-Type": content_type,
        "Content-Length": str(len(body)),
        "Cache-Control": "no-store",
        "Connection": "close",
    }
    if extra_headers:
        headers.update(extra_headers)
    head = [f"HTTP/1.1 {status} {reason}"]
    head.extend(f"{k}: {v}" for k, v in headers.items())
    return ("\r\n".join(head) + "\r\n\r\n").encode() + body


class WebServer:
    def __init__(self, controller: SpeakerController, host: str = "0.0.0.0", port: int = 80) -> None:
        self.controller = controller
        self.host = host
        self.port = port
        self._server: asyncio.Server | None = None
        self._static = {
            route: ((STATIC_DIR / name).read_bytes(), ctype)
            for route, (name, ctype) in STATIC_FILES.items()
        }
        self._sse_tasks: set[asyncio.Task] = set()

    async def start(self) -> int:
        self._server = await asyncio.start_server(self._handle_client, self.host, self.port)
        sock = self._server.sockets[0]
        bound_port = int(sock.getsockname()[1])
        log.info("Web UI listening on http://%s:%d/", self.host, bound_port)
        return bound_port

    async def stop(self) -> None:
        for t in list(self._sse_tasks):
            t.cancel()
        if self._sse_tasks:
            await asyncio.gather(*list(self._sse_tasks), return_exceptions=True)
            self._sse_tasks.clear()
        if self._server:
            self._server.close()
            await self._server.wait_closed()
            self._server = None

    async def _handle_client(
        self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter
    ) -> None:
        try:
            raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=5.0)
        except Exception:
            writer.close()
            return

        try:
            lines = raw_head.decode("latin-1").split("\r\n")
            parts = lines[0].split(" ")
            if len(parts) < 2:
                writer.write(_http_response(400, "Bad Request", b'{"error":"bad request"}'))
                await writer.drain()
                return
            method = parts[0].upper()
            path = parts[1].split("?", 1)[0]

            headers: dict[str, str] = {}
            for line in lines[1:]:
                if ":" in line:
                    k, v = line.split(":", 1)
                    headers[k.strip().lower()] = v.strip()

            body = b""
            cl = int(headers.get("content-length", "0") or "0")
            if cl < 0 or cl > MAX_BODY_BYTES:
                writer.write(_http_response(413, "Payload Too Large", b'{"error":"too large"}'))
                await writer.drain()
                return
            if cl > 0:
                body = await asyncio.wait_for(reader.readexactly(cl), timeout=5.0)

            if method == "GET" and path == "/api/events":
                cur = asyncio.current_task()
                if cur is not None:
                    self._sse_tasks.add(cur)
                try:
                    await self._handle_sse(writer)
                finally:
                    if cur is not None:
                        self._sse_tasks.discard(cur)
                return

            resp = await self._dispatch(method, path, body)
            writer.write(resp)
            await writer.drain()
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            log.warning("HTTP handler error: %s", exc)
            try:
                err = json.dumps({"error": "internal error"}).encode()
                writer.write(_http_response(500, "Internal Server Error", err))
                await writer.drain()
            except Exception:
                pass
        finally:
            try:
                writer.close()
                await writer.wait_closed()
            except Exception:
                pass

    async def _handle_sse(self, writer: asyncio.StreamWriter) -> None:
        head = (
            "HTTP/1.1 200 OK\r\n"
            "Content-Type: text/event-stream; charset=utf-8\r\n"
            "Cache-Control: no-cache\r\n"
            "Connection: keep-alive\r\n"
            "X-Accel-Buffering: no\r\n\r\n"
        ).encode()
        writer.write(head)
        await writer.drain()

        q = self.controller.subscribe()
        try:
            # Send initial state immediately
            initial = json.dumps(self.controller.public_state(), separators=(",", ":"))
            writer.write(f"data: {initial}\n\n".encode())
            await writer.drain()
            while True:
                try:
                    payload = await asyncio.wait_for(q.get(), timeout=15.0)
                    msg = json.dumps(payload, separators=(",", ":"))
                    writer.write(f"data: {msg}\n\n".encode())
                except asyncio.TimeoutError:
                    writer.write(b": keepalive\n\n")
                await writer.drain()
        except (ConnectionError, BrokenPipeError, asyncio.CancelledError):
            pass
        finally:
            self.controller.unsubscribe(q)

    async def _dispatch(self, method: str, path: str, body: bytes) -> bytes:
        if method == "GET" and path in self._static:
            content, ctype = self._static[path]
            return _http_response(200, "OK", content, ctype)

        if method == "GET" and path == "/api/status":
            return _json_ok(self._device_status())

        if method == "GET" and path in BAREBONE_ADMIN_STUBS:
            return _json_ok({})

        if method == "GET" and path == "/api/speaker/status":
            return _json_ok(self.controller.speaker_status())

        if method == "GET" and path == "/api/speaker/cover":
            got = await self.controller.cover()
            if got is None:
                return _http_response(404, "Not Found", b'{"error":"no cover"}')
            data, ctype = got
            return _http_response(
                200, "OK", data, ctype, {"Cache-Control": "private, max-age=86400"}
            )

        if method == "POST" and path == "/api/speaker/set":
            form = _parse_form(body)
            if "volume" in form:
                try:
                    target = round(float(form["volume"]))
                except ValueError:
                    return _json_err(400, "volume must be a number")
                await self.controller.set_volume(max(0, min(100, target)), source="ui")
            if "play" in form:
                if form["play"] not in ("0", "1"):
                    return _json_err(400, "play must be 0 or 1")
                await self.controller.set_playing(form["play"] == "1")
            return _json_ok(self.controller.speaker_status())

        if method == "POST" and path == "/api/speaker/skip":
            direction = _parse_form(body).get("dir")
            if direction not in ("next", "prev"):
                return _json_err(400, "dir must be next or prev")
            ok = await self.controller.skip(direction == "next")
            return _json_ok({"ok": ok})

        if method == "POST" and path == "/api/speaker/bluetooth":
            form = _parse_form(body)
            action = form.get("action")
            if action == "remove":
                ok = await self.controller.bt_remove(form.get("address", ""))
                if not ok:
                    return _json_err(404, "no such paired device")
                return _json_ok({"ok": True})
            if action == "pair":
                ok = await self.controller.set_bt_pairing(True)
            elif action == "disconnect":
                ok = await self.controller.bt_disconnect()
            else:
                return _json_err(400, "action must be pair, disconnect or remove")
            return _json_ok({"ok": ok})

        if method == "GET" and path == "/api/state":
            return _json_ok(self.controller.public_state())

        if method == "POST" and path == "/api/volume":
            data = _parse_json(body)
            if data is None:
                return _json_err(400, "invalid json")
            if "delta" in data:
                try:
                    delta = int(data["delta"])
                except (TypeError, ValueError):
                    return _json_err(400, "delta must be integer")
                target = max(0, min(100, self.controller.volume + delta))
            elif "volume" in data:
                try:
                    target = int(data["volume"])
                except (TypeError, ValueError):
                    return _json_err(400, "volume must be integer")
            else:
                return _json_err(400, "missing volume or delta")
            await self.controller.set_volume(target, source="ui")
            return _json_ok(self.controller.public_state())

        if method == "POST" and path == "/api/mute":
            state = await self.controller.toggle_mute()
            return _json_ok(state)

        if method == "POST" and path == "/api/transport":
            data = _parse_json(body)
            if not data or not isinstance(data.get("action"), str):
                return _json_err(400, "missing action")
            action = data["action"]
            if action not in ("playpause", "pause", "next", "prev"):
                return _json_err(400, "unsupported action")
            ok = await self.controller.transport(action)
            return _json_ok({"ok": ok, "state": self.controller.public_state()})

        if method == "POST" and path == "/api/bluetooth/pair":
            data = _parse_json(body)
            if not data or not isinstance(data.get("enabled"), bool):
                return _json_err(400, "missing boolean enabled")
            ok = await self.controller.set_bt_pairing(data["enabled"])
            return _json_ok({"ok": ok, "state": self.controller.public_state()})

        if method == "POST" and path == "/api/dsp/recover":
            await self.controller.check_health_once()
            return _json_ok(self.controller.public_state())

        if path.startswith("/api/"):
            return _json_err(404, "not found")
        return _http_response(404, "Not Found", b'{"error":"not found"}')


    def _device_status(self) -> dict[str, Any]:
        """The shared barebone frame's GET /api/status, for the fields it reads."""
        name = self.controller.config.speaker_name
        return {
            "status": "ok",
            "statusMessage": "",
            "deviceName": name,
            "hostName": socket.gethostname(),
            "speakerFeatureEnabled": True,
            "wifiConnected": True,
            "ip": _local_ip(),
            "syncEnabled": False,
            "mqttEnabled": False,
            "matterFeatureEnabled": False,
        }


def _local_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))  # no packet is sent; picks the LAN route
            return s.getsockname()[0]
    except OSError:
        return ""


def _parse_form(body: bytes) -> dict[str, str]:
    try:
        pairs = urllib.parse.parse_qsl(body.decode("utf-8"), keep_blank_values=True)
    except UnicodeDecodeError:
        return {}
    return dict(pairs)


def _parse_json(body: bytes) -> dict[str, Any] | None:
    if not body:
        return {}
    try:
        parsed = json.loads(body.decode("utf-8"))
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


def _json_ok(payload: dict[str, Any]) -> bytes:
    return _http_response(200, "OK", json.dumps(payload, separators=(",", ":")).encode())


def _json_err(status: int, message: str) -> bytes:
    reason = {400: "Bad Request", 404: "Not Found", 405: "Method Not Allowed"}.get(status, "Error")
    return _http_response(status, reason, json.dumps({"error": message}).encode())
