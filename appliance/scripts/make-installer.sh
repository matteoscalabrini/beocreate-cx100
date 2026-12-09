#!/usr/bin/env bash
# Build dist/cx100-install.sh: one self-contained installer for a stock Raspberry Pi OS
# Lite (64-bit, trixie) Pi 4. The appliance tree is embedded as a checksummed tarball,
# so the file can be served from anywhere and needs nothing else:
#
#   curl -fsSL <url>/cx100-install.sh | sudo bash                 # install, no reboot
#   curl -fsSL <url>/cx100-install.sh | sudo bash -s -- --reboot  # install, then reboot
#   sudo CX100_USER=pi bash cx100-install.sh                       # other login user
#
# Run from anywhere: bash appliance/scripts/make-installer.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
APP="$ROOT/appliance"
OUT_DIR="$ROOT/dist"
OUT="$OUT_DIR/cx100-install.sh"

for f in cx100d/static/index.html cx100d/static/app.js cx100d/static/app.css scripts/install.sh; do
    [[ -f "$APP/$f" ]] || { echo "missing $APP/$f (run scripts/build_webui.py first?)" >&2; exit 1; }
done

rev="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo unknown)"
if [[ -n "$(git -C "$ROOT" status --porcelain -- appliance 2>/dev/null)" ]]; then
    rev="$rev+uncommitted"
fi
built="$(date -u +%Y-%m-%dT%H:%MZ)"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
# Only what the Pi needs: no tests, no Windows flasher, no first-boot files, no caches.
COPYFILE_DISABLE=1 tar -C "$ROOT" -czf "$tmp/payload.tgz" \
    --exclude '__pycache__' --exclude '.pytest_cache' --exclude '.DS_Store' \
    --exclude 'appliance/tests' --exclude 'appliance/win-flasher' \
    --exclude 'appliance/system/cloud-init' --exclude 'appliance/webui' \
    appliance
sha="$(shasum -a 256 "$tmp/payload.tgz" | cut -d' ' -f1)"

mkdir -p "$OUT_DIR"
{
cat <<EOF
#!/usr/bin/env bash
# CX100 appliance installer (Beovox CX100 / Beocreate 4CA on a Raspberry Pi 4).
# Built from cx100-ng $rev on $built. Self-contained: the appliance tree is embedded.
#
# On a stock Raspberry Pi OS Lite 64-bit (trixie):
#   curl -fsSL <url>/cx100-install.sh | sudo bash                 # install, no reboot
#   curl -fsSL <url>/cx100-install.sh | sudo bash -s -- --reboot  # install, then reboot
#   curl -fsSL <url>/cx100-install.sh | sudo CX100_TV_DEVICES=AA:BB:CC:DD:EE:FF bash
#
# Settings (environment, all optional):
#   CX100_USER                login user that runs the players (default: the sudo user)
#   CX100_TV_DEVICES          Bluetooth MACs that get TV mode (master at 100 % while they
#                             stream, their own remote is the volume), comma-separated
#   CX100_TV_LIMITER_DEVICES  Bluetooth MACs routed through the +12 dB TV limiter
#
# After the reboot the speaker only unmutes once the CX100 crossover is verified;
# check with: sudo cx100d --verify-only
set -euo pipefail

PAYLOAD_SHA256="$sha"
BUILD="$rev $built"
EOF
cat <<'EOF'

main() {
    local reboot=0 arg
    for arg in "$@"; do
        case "$arg" in
            --reboot) reboot=1 ;;
            -h|--help) sed -n '2,20p' "$0" 2>/dev/null || true; return 0 ;;
            *) echo "unknown option: $arg" >&2; return 2 ;;
        esac
    done

    [[ $EUID -eq 0 ]] || { echo "Run as root: curl ... | sudo bash" >&2; return 1; }
    [[ "$(uname -m)" == aarch64 ]] || { echo "Needs 64-bit Raspberry Pi OS (aarch64)." >&2; return 1; }
    # shellcheck disable=SC1091
    . /etc/os-release
    [[ "${VERSION_CODENAME:-}" == trixie ]] \
        || { echo "Needs Raspberry Pi OS trixie, found ${PRETTY_NAME:-unknown}." >&2; return 1; }
    local model
    model="$(tr -d '\0' < /proc/device-tree/model 2>/dev/null || true)"
    [[ "$model" == *"Raspberry Pi 4"* ]] || echo "Warning: built for a Pi 4, this is: ${model:-unknown}" >&2
    local user="${CX100_USER:-${SUDO_USER:-}}"
    if [[ -z "$user" || "$user" == root ]] || ! id "$user" >/dev/null 2>&1; then
        echo "Run with sudo from the Pi's login user, or set CX100_USER (got '${user}')." >&2
        return 1
    fi

    echo "CX100 installer ($BUILD) for user '$user' on: $model"

    local src=/opt/cx100-src tmp
    tmp="$(mktemp)"
    base64 -d > "$tmp" <<'PAYLOAD'
EOF
base64 -b 76 < "$tmp/payload.tgz"
cat <<'EOF'
PAYLOAD
    local got
    got="$(sha256sum "$tmp" | cut -d' ' -f1)"
    if [[ "$got" != "$PAYLOAD_SHA256" ]]; then
        rm -f "$tmp"
        echo "Payload checksum mismatch ($got): truncated download? Nothing installed." >&2
        return 1
    fi
    rm -rf "$src"
    mkdir -p "$src"
    tar -xzf "$tmp" -C "$src" --strip-components=1 --no-same-owner
    rm -f "$tmp"

    # Run detached: a slow USB stick takes 30-60 min and an SSH drop must not kill it.
    local log=/var/log/cx100-install.log unit="cx100-install-$$"
    : > "$log"
    systemd-run --quiet --unit="$unit" --collect \
        -p StandardOutput="file:$log" -p StandardError=inherit \
        -E CX100_USER="$user" \
        -E CX100_TV_DEVICES="${CX100_TV_DEVICES:-}" \
        -E CX100_TV_LIMITER_DEVICES="${CX100_TV_LIMITER_DEVICES:-}" \
        bash -c "bash $src/scripts/install.sh; echo CX100_INSTALL_EXIT=\$?"
    echo "Installing (log: $log; safe to disconnect, it keeps going)..."
    tail -n +1 -f "$log" &
    local tail_pid=$!
    while systemctl is-active --quiet "$unit"; do sleep 3; done
    sleep 1
    kill "$tail_pid" 2>/dev/null || true
    wait "$tail_pid" 2>/dev/null || true

    if ! grep -q '^CX100_INSTALL_EXIT=0$' "$log"; then
        echo "Install FAILED; see $log. Rerunning this installer is safe." >&2
        return 1
    fi
    echo "Install finished. Reboot to load the Beocreate overlay; the speaker stays muted"
    echo "until the CX100 crossover is verified (check: sudo cx100d --verify-only)."
    if [[ $reboot -eq 1 ]]; then
        echo "Rebooting..."
        systemctl reboot
    else
        echo "Then: sudo reboot"
    fi
}

main "$@"
EOF
} > "$OUT"
chmod 755 "$OUT"
bash -n "$OUT"
echo "Wrote ${OUT#"$ROOT"/} ($(du -h "$OUT" | cut -f1), payload sha256 ${sha:0:12}, build $rev)"
