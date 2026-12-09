"""Event-driven ALSA DSPVolume mixer bridge via cx100-alsa-ctl."""

from __future__ import annotations

import asyncio
import logging
from typing import Awaitable, Callable, Protocol

log = logging.getLogger("cx100d.mixer")


class MixerBackend(Protocol):
    async def start(self, initial_volume: int, on_change: Callable[[int], Awaitable[None]]) -> None: ...
    async def set_volume(self, percent: int) -> None: ...
    async def stop(self) -> None: ...


class AlsaCtlMixer:
    """Supervises the native cx100-alsa-ctl helper for instant ALSA poll() events."""

    def __init__(self, helper_path: str, card: str = "hw:0", control: str = "DSPVolume") -> None:
        self._helper = helper_path
        self._card = card
        self._control = control
        self._proc: asyncio.subprocess.Process | None = None
        self._task: asyncio.Task | None = None
        self._on_change: Callable[[int], Awaitable[None]] | None = None
        self._stop = False
        self._current_vol = 0
        self._ready = asyncio.Event()

    async def start(
        self, initial_volume: int, on_change: Callable[[int], Awaitable[None]]
    ) -> None:
        self._stop = False
        self._current_vol = max(0, min(100, int(initial_volume)))
        self._on_change = on_change
        self._ready.clear()
        self._task = asyncio.create_task(self._supervise(), name="cx100-alsa-ctl")
        try:
            await asyncio.wait_for(self._ready.wait(), timeout=5.0)
        except asyncio.TimeoutError:
            log.warning("cx100-alsa-ctl did not emit READY within 5 s; continuing with supervision")

    async def set_volume(self, percent: int) -> None:
        p = max(0, min(100, int(percent)))
        self._current_vol = p
        proc = self._proc
        if proc and proc.stdin and proc.returncode is None:
            try:
                proc.stdin.write(f"SET {p}\n".encode())
                await proc.stdin.drain()
            except Exception as exc:
                log.warning("Failed writing SET %d to cx100-alsa-ctl: %s", p, exc)

    async def stop(self) -> None:
        self._stop = True
        proc = self._proc
        if proc and proc.returncode is None:
            try:
                if proc.stdin:
                    proc.stdin.write(b"QUIT\n")
                    await proc.stdin.drain()
                await asyncio.wait_for(proc.wait(), timeout=2.0)
            except Exception:
                proc.kill()
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass

    async def _supervise(self) -> None:
        while not self._stop:
            try:
                proc = await asyncio.create_subprocess_exec(
                    self._helper,
                    self._card,
                    self._control,
                    str(self._current_vol),
                    stdin=asyncio.subprocess.PIPE,
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                )
                self._proc = proc
                assert proc.stdout is not None
                stderr_task = asyncio.create_task(self._drain_stderr(proc.stderr))
                try:
                    async for raw in proc.stdout:
                        line = raw.decode(errors="replace").strip()
                        if line.startswith("READY "):
                            self._ready.set()
                            log.info("ALSA mixer ready: %s (%s) = %s%%", self._control, self._card, line[6:])
                        elif line.startswith("VOL "):
                            try:
                                val = max(0, min(100, int(line[4:])))
                            except ValueError:
                                continue
                            self._current_vol = val
                            if self._on_change:
                                await self._on_change(val)
                finally:
                    stderr_task.cancel()
                    await proc.wait()
                    self._proc = None
                if not self._stop:
                    log.error("cx100-alsa-ctl exited (%s); restarting in 1 s", proc.returncode)
                    await asyncio.sleep(1.0)
            except FileNotFoundError:
                log.error("cx100-alsa-ctl binary not found at %s", self._helper)
                await asyncio.sleep(5.0)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                log.error("cx100-alsa-ctl supervisor error: %s", exc)
                await asyncio.sleep(2.0)

    @staticmethod
    async def _drain_stderr(stream: asyncio.StreamReader | None) -> None:
        if stream is None:
            return
        try:
            async for raw in stream:
                msg = raw.decode(errors="replace").strip()
                if msg:
                    log.warning("cx100-alsa-ctl: %s", msg)
        except asyncio.CancelledError:
            pass
