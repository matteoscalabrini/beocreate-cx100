#!/usr/bin/env python3
"""Build the CX100 web UI from barebone-ng's speaker UI.

The page is barebone-ng's own `speaker` bundle, assembled by barebone-ng's bundler
(tools/fw/fwlib/webui.py), then trimmed for the CX100:

- the DIYR logo, icons and manifest are dropped (barebone identity, not the speaker's);
- the device-admin pages (Wi-Fi, MQTT, OTA, pairing, dev, charger) and the
  barebone core/message panels are hidden: the Pi has none of those;
- the speaker's EQ/config page is hidden (no EQ on the CX100 DSP path);
- the inputs page shows which input plays, with no manual switch;
- appliance/webui/cx100-*.js add-ons are appended to app.js (paired Bluetooth devices).

cx100d (web.py) serves the result and speaks barebone's /api/speaker/* contract.

Usage: python3 appliance/scripts/build_webui.py [--barebone PATH]
Writes appliance/cx100d/static/{index.html,app.js,app.css}. Commit the output:
the Pi installs it as-is and never needs the barebone-ng repo.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "appliance/cx100d/static"
TITLE = "Beovox CX100"
ADDONS_DIR = ROOT / "appliance/webui"

HIDDEN = (
    "#barebone-core-panel",
    "#barebone-message-panel",
    ".sync-indicator",
    "#connection-status",
    ".diyr-logo",
    "#charger-config-page",
    "#devices-page",
    "#wifi-page",
    "#matter-page",
    "#mqtt-page",
    "#ota-page",
    "#dev-page",
    "#spk-config-page",
    "#spk-inputs-content .button-row",
)


def _sub_once(pattern: str, repl: str, text: str) -> str:
    new, n = re.subn(pattern, repl, text, count=1, flags=re.M)
    if n != 1:
        raise SystemExit(f"build_webui: template changed, pattern not found: {pattern!r}")
    return new


def build(barebone: Path) -> None:
    sys.path.insert(0, str(barebone / "tools/fw"))
    from fwlib import webui  # type: ignore  # noqa: E402

    commit = subprocess.run(
        ["git", "-C", str(barebone), "rev-parse", "--short", "HEAD"],
        capture_output=True, text=True, check=False,
    ).stdout.strip() or "unknown"

    with tempfile.TemporaryDirectory() as tmp:
        bundle = Path(webui.assemble_bundle(barebone, "speaker", Path(tmp)))
        html = (bundle / "index.html").read_text(encoding="utf-8")
        app_js = (bundle / "app.js").read_text(encoding="utf-8")
        app_css = (bundle / "app.css").read_text(encoding="utf-8")

    html = _sub_once(r"<title>[^<]*</title>", f"<title>{TITLE}</title>", html)
    html = _sub_once(r'^\s*<img src="DIYR_Logo\.svg"[^>]*>\n', "", html)
    html = re.sub(r'^\s*<link rel="(apple-touch-icon|icon|shortcut icon|manifest)"[^>]*>\n', "", html, flags=re.M)
    html = _sub_once(r">IOT DEVICE<", f">{TITLE.upper()}<", html)
    hide = ",\n".join(HIDDEN)
    style = (
        f"  <!-- CX100: built from barebone-ng {commit} by appliance/scripts/build_webui.py -->\n"
        f"  <style>\n{hide} {{ display: none !important; }}\n"
        ".cx100-bt-row { display: flex; align-items: center; justify-content: space-between;"
        " gap: 0.5rem; min-height: 44px; }\n  </style>\n"
    )
    for addon in sorted(ADDONS_DIR.glob("cx100-*.js")):
        app_js += "\n" + addon.read_text(encoding="utf-8")
    html = _sub_once(r"^</head>", style + "</head>", html)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "index.html").write_text(html, encoding="utf-8")
    (OUT_DIR / "app.js").write_text(app_js, encoding="utf-8")
    (OUT_DIR / "app.css").write_text(app_css, encoding="utf-8")
    print(f"Wrote {OUT_DIR.relative_to(ROOT)}/{{index.html,app.js,app.css}} from barebone-ng {commit}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--barebone", type=Path, default=ROOT.parent / "barebone-ng")
    args = ap.parse_args()
    build(args.barebone.resolve())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
