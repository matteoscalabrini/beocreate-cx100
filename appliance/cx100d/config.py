"""Configuration for cx100d."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

DEFAULT_STATE_DIR = Path("/var/lib/cx100")
DEFAULT_DSP_STATE_FILE = Path("/opt/cx100/data/cx100-dsp-state.json")
DEFAULT_CONFIG_FILE = Path("/etc/cx100/config.json")


@dataclass(frozen=True)
class Config:
    speaker_name: str = "Beovox CX100"
    http_host: str = "0.0.0.0"
    http_port: int = 80
    dsp_state_file: Path = DEFAULT_DSP_STATE_FILE
    state_dir: Path = DEFAULT_STATE_DIR
    alsa_card: str = "hw:CARD=sndrpihifiberry"
    alsa_control: str = "DSPVolume"
    alsa_helper: str = "/usr/local/bin/cx100-alsa-ctl"
    spi_bus: int = 0
    spi_device: int = 0
    spi_speed_hz: int = 1_000_000
    initial_volume: int = 40
    max_boot_volume: int = 65
    tv_devices: tuple[str, ...] = ()  # set per site in /etc/cx100/config.json
    tv_volume: int = 100
    librespot_url: str = "http://127.0.0.1:3678"
    health_interval_s: float = 5.0
    player_poll_s: float = 1.0
    bt_pair_timeout_s: int = 120
    auto_recover_dsp: bool = True
    extra: dict = field(default_factory=dict)

    @classmethod
    def load(cls, path: Path | None = None) -> "Config":
        cfg_path = path or DEFAULT_CONFIG_FILE
        if not cfg_path.exists():
            return cls()
        raw = json.loads(cfg_path.read_text())
        kwargs: dict = {}
        for k in (
            "speaker_name",
            "http_host",
            "http_port",
            "alsa_card",
            "alsa_control",
            "alsa_helper",
            "spi_bus",
            "spi_device",
            "spi_speed_hz",
            "initial_volume",
            "max_boot_volume",
            "tv_volume",
            "librespot_url",
            "health_interval_s",
            "player_poll_s",
            "bt_pair_timeout_s",
            "auto_recover_dsp",
        ):
            if k in raw:
                kwargs[k] = raw[k]
        if "dsp_state_file" in raw:
            kwargs["dsp_state_file"] = Path(raw["dsp_state_file"])
        if "state_dir" in raw:
            kwargs["state_dir"] = Path(raw["state_dir"])
        if "tv_devices" in raw:
            kwargs["tv_devices"] = tuple(str(a).upper() for a in raw["tv_devices"])
        return cls(**kwargs)
