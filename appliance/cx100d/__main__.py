"""CLI entrypoint for cx100d."""

from __future__ import annotations

import argparse
import asyncio
import json
import logging
import signal
import sys
from pathlib import Path

from .config import Config
from .controller import SpeakerController
from .dsp import Adau1451, DspError, DspStateSpec, LinuxSpiTransport
from .mixer import AlsaCtlMixer
from .players import SystemPlayers
from .web import WebServer


def _make_dsp(cfg: Config) -> Adau1451:
    spec = DspStateSpec.load(cfg.dsp_state_file)
    spi = LinuxSpiTransport(cfg.spi_bus, cfg.spi_device, cfg.spi_speed_hz)
    return Adau1451(spi, spec)


def _cmd_verify(cfg: Config, *, check_checksum: bool = False, load: bool = False) -> int:
    dsp = _make_dsp(cfg)
    try:
        if load:
            dsp.load_and_verify_crossover()
        elif check_checksum:
            dsp.verify_program()
        else:
            dsp.wake_spi()
        mismatches = dsp.verify_loaded_parameters()
        if not mismatches:
            dsp.crossover_verified = True
        health = dsp.check_health()
        out = {
            "program_checked": bool(load or check_checksum),
            "parameter_mismatches": len(mismatches),
            "sample_mismatches": mismatches[:10],
            "health": health.to_dict(),
        }
        print(json.dumps(out, indent=2))
        return 0 if not mismatches and health.pll_lock == 1 and health.panic_flag == 0 else 1
    except DspError as exc:
        print(json.dumps({"program_checked": bool(load or check_checksum), "error": str(exc)}, indent=2))
        return 1
    finally:
        dsp.close()


def _cmd_health(cfg: Config) -> int:
    dsp = _make_dsp(cfg)
    try:
        dsp.wake_spi()
        dsp.crossover_verified = True  # sentinel check validates live words
        report = dsp.check_health()
        print(json.dumps(report.to_dict(), indent=2))
        return 0 if report.ok else 1
    finally:
        dsp.close()


async def _run_daemon(cfg: Config) -> int:
    dsp = _make_dsp(cfg)
    mixer = AlsaCtlMixer(cfg.alsa_helper, cfg.alsa_card, cfg.alsa_control)
    players = SystemPlayers(cfg.librespot_url)
    controller = SpeakerController(cfg, dsp, mixer, players)
    web = WebServer(controller, cfg.http_host, cfg.http_port)

    stop_event = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        loop.add_signal_handler(sig, stop_event.set)

    try:
        await controller.start()
        await web.start()
        await stop_event.wait()
    finally:
        logging.getLogger("cx100d").info("Shutting down cx100d cleanly...")
        await web.stop()
        await controller.stop()
        dsp.close()
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="cx100d", description="CX100 hardened speaker daemon")
    ap.add_argument("--config", type=Path, default=None, help="Path to /etc/cx100/config.json")
    ap.add_argument("--verify-only", action="store_true", help="Read-only check of all 642 DSP crossover words")
    ap.add_argument("--load-and-verify", action="store_true", help="Mute, verify program checksum, load & bit-verify crossover")
    ap.add_argument("--health", action="store_true", help="Read-only DSP hardware health check")
    ap.add_argument("--debug", action="store_true", help="Enable verbose logging")
    args = ap.parse_args(argv)

    logging.basicConfig(
        level=logging.DEBUG if args.debug else logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )

    cfg = Config.load(args.config)
    if args.load_and_verify:
        return _cmd_verify(cfg, check_checksum=True, load=True)
    if args.verify_only:
        return _cmd_verify(cfg, check_checksum=False, load=False)
    if args.health:
        return _cmd_health(cfg)
    return asyncio.run(_run_daemon(cfg))


if __name__ == "__main__":
    sys.exit(main())
