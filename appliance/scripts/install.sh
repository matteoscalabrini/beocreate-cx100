#!/usr/bin/env bash
# Idempotent installer for the CX100 Hardened Appliance on Raspberry Pi OS Lite (trixie arm64).
# Run on the Pi as root:
#   sudo bash /tmp/cx100-appliance/scripts/install.sh
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
    echo "Please run as root: sudo bash $0" >&2
    exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
# Site settings (all optional except the user):
#   CX100_USER                  login user that runs the players (default: the sudo user)
#   CX100_TV_DEVICES            Bluetooth sources that get TV mode, comma-separated MACs:
#                               while one streams, the master goes to 100 % and the
#                               device's own volume is the control
#   CX100_TV_LIMITER_DEVICES    Bluetooth sources routed through the +12 dB TV limiter
#                               (TVs that turn their own signal far down), comma-separated
TARGET_USER="${CX100_USER:-${SUDO_USER:-}}"
if [[ -z "$TARGET_USER" || "$TARGET_USER" == root ]] || ! id "$TARGET_USER" >/dev/null 2>&1; then
    echo "Set CX100_USER to the Pi's login user (got '${TARGET_USER}')." >&2
    exit 1
fi
MAC_RE='^([0-9A-F]{2}:){5}[0-9A-F]{2}$'
mac_list() {  # normalise "aa:bb:..,CC:.." -> one upper-case MAC per line; reject junk
    local m
    for m in ${1//,/ }; do
        m="$(tr '[:lower:]' '[:upper:]' <<<"$m")"
        [[ "$m" =~ $MAC_RE ]] || { echo "Not a Bluetooth MAC: $m" >&2; return 1; }
        echo "$m"
    done
}
# Validate here, in the main shell: a failure inside $(...) or a pipe would not stop
# the install and would write an empty device list.
mac_list "${CX100_TV_DEVICES:-}" >/dev/null || exit 1
mac_list "${CX100_TV_LIMITER_DEVICES:-}" >/dev/null || exit 1
INSTALL_DIR="/opt/cx100"
GO_LIBRESPOT_VERSION="v0.10.8"
GO_LIBRESPOT_URL="https://github.com/devgianlu/go-librespot/releases/download/${GO_LIBRESPOT_VERSION}/go-librespot_linux_arm64.tar.gz"
BUILD_TMP="/tmp/cx100-build"

echo "=== [1/8] Updating apt & installing minimal runtime + build packages ==="
export DEBIAN_FRONTEND=noninteractive
# man-db rebuilds its index after every package step: minutes each on a slow USB stick,
# and a speaker never reads man pages.
if command -v debconf-set-selections >/dev/null; then
    echo "man-db man-db/auto-update boolean false" | debconf-set-selections
fi
rm -f /var/lib/man-db/auto-update
apt-get update
apt-get install -y --no-install-recommends eatmydata
eatmydata apt-get install -y --no-install-recommends \
    pipewire pipewire-alsa pipewire-pulse wireplumber \
    libspa-0.2-bluetooth swh-plugins \
    bluez avahi-daemon avahi-utils \
    alsa-utils libasound2-dev \
    python3 python3-spidev python3-dbus python3-gi \
    iw rfkill curl ca-certificates git \
    build-essential autoconf automake libtool pkg-config xxd \
    libpopt-dev libconfig-dev libssl-dev libsoxr-dev \
    libplist-dev libplist-utils libsodium-dev libgcrypt20-dev \
    libavutil-dev libavcodec-dev libavformat-dev \
    libogg-dev libvorbis-dev libflac-dev libmpg123-dev \
    uuid-dev libavahi-client-dev libglib2.0-dev libsystemd-dev

# Ensure target user is in all required hardware groups and has lingering enabled
usermod -aG audio,spi,i2c,bluetooth,netdev "$TARGET_USER"
loginctl enable-linger "$TARGET_USER"

echo "=== [2/8] Installing /opt/cx100 daemon, data, and native ALSA bridge ==="
install -d -m 755 "$INSTALL_DIR" /etc/cx100 /var/lib/cx100 /var/lib/go-librespot
rm -rf "$INSTALL_DIR/cx100d" "$INSTALL_DIR/data" "$INSTALL_DIR/scripts"
cp -r "$SRC_DIR/cx100d" "$SRC_DIR/data" "$SRC_DIR/scripts" "$INSTALL_DIR/"
chmod +x "$INSTALL_DIR/scripts/"*.sh "$INSTALL_DIR/cx100d/bt_agent.py"
chown -R "$TARGET_USER:$TARGET_USER" /var/lib/cx100 /var/lib/go-librespot

echo "Compiling cx100-alsa-ctl..."
gcc -O2 -Wall -Wextra -Werror "$SRC_DIR/native/cx100-alsa-ctl.c" -lasound -o /usr/local/bin/cx100-alsa-ctl
chmod 755 /usr/local/bin/cx100-alsa-ctl

cat >/usr/local/bin/cx100d <<'EOF'
#!/usr/bin/env bash
export PYTHONPATH=/opt/cx100
exec /usr/bin/python3 -m cx100d "$@"
EOF
chmod 755 /usr/local/bin/cx100d

if [[ ! -f /etc/cx100/config.json ]]; then
    cat >/etc/cx100/config.json <<'EOF'
{
  "speaker_name": "Beovox CX100",
  "http_port": 80,
  "alsa_card": "hw:CARD=sndrpihifiberry",
  "alsa_control": "DSPVolume",
  "initial_volume": 40,
  "max_boot_volume": 65,
  "tv_devices": [],
  "tv_volume": 100
}
EOF
fi

if [[ -n "${CX100_TV_DEVICES:-}" ]]; then
    mac_list "$CX100_TV_DEVICES" | python3 -c '
import json, sys
path = "/etc/cx100/config.json"
cfg = json.load(open(path))
cfg["tv_devices"] = [line.strip() for line in sys.stdin if line.strip()]
json.dump(cfg, open(path, "w"), indent=2)
'
fi

echo "=== [3/8] Installing go-librespot ${GO_LIBRESPOT_VERSION} (Spotify Connect) ==="
mkdir -p "$BUILD_TMP"
# go-librespot has no --version flag: record the installed release next to it.
GO_LIBRESPOT_STAMP=/usr/local/share/cx100/go-librespot.version
if [[ ! -x /usr/local/bin/go-librespot ]] || [[ "$(cat "$GO_LIBRESPOT_STAMP" 2>/dev/null)" != "$GO_LIBRESPOT_VERSION" ]]; then
    curl -fsSL "$GO_LIBRESPOT_URL" -o "$BUILD_TMP/go-librespot.tar.gz"
    tar -xzf "$BUILD_TMP/go-librespot.tar.gz" -C "$BUILD_TMP" go-librespot
    install -m 755 "$BUILD_TMP/go-librespot" /usr/local/bin/go-librespot
    install -d -m 755 "$(dirname "$GO_LIBRESPOT_STAMP")"
    echo "$GO_LIBRESPOT_VERSION" > "$GO_LIBRESPOT_STAMP"
fi
install -m 644 -o "$TARGET_USER" -g "$TARGET_USER" \
    "$SRC_DIR/system/go-librespot/config.yml" /var/lib/go-librespot/config.yml

echo "=== [4/8] Building & installing nqptp + shairport-sync (AirPlay 2) ==="
if [[ ! -x /usr/local/bin/nqptp ]]; then
    rm -rf "$BUILD_TMP/nqptp"
    git clone --depth 1 https://github.com/mikebrady/nqptp.git "$BUILD_TMP/nqptp"
    (
        cd "$BUILD_TMP/nqptp"
        autoreconf -fi
        ./configure --with-systemd-startup
        make -j"$(nproc)"
        make install
    )
fi
systemctl enable --now nqptp

if [[ ! -x /usr/local/bin/shairport-sync ]] || ! /usr/local/bin/shairport-sync -V 2>&1 | grep -q "AirPlay2"; then
    rm -rf "$BUILD_TMP/shairport-sync"
    git clone --depth 1 https://github.com/mikebrady/shairport-sync.git "$BUILD_TMP/shairport-sync"
    (
        cd "$BUILD_TMP/shairport-sync"
        autoreconf -fi
        ./configure \
            --sysconfdir=/etc \
            --with-alsa \
            --with-soxr \
            --with-avahi \
            --with-ssl=openssl \
            --with-metadata \
            --with-dbus-interface \
            --with-airplay-2
        make -j"$(nproc)"
        make install
    )
fi
install -m 644 "$SRC_DIR/system/shairport-sync/shairport-sync.conf" /etc/shairport-sync.conf
sed "s/@CX100_USER@/$TARGET_USER/" "$SRC_DIR/system/dbus/shairport-sync-dbus.conf" > /etc/dbus-1/system.d/shairport-sync-dbus.conf
chmod 644 /etc/dbus-1/system.d/shairport-sync-dbus.conf
sed "s/@CX100_USER@/$TARGET_USER/" "$SRC_DIR/system/dbus/cx100-bluez.conf" > /etc/dbus-1/system.d/cx100-bluez.conf
chmod 644 /etc/dbus-1/system.d/cx100-bluez.conf

echo "=== [5/8] Installing PipeWire, WirePlumber, and Bluetooth configs ==="
install -d -m 755 /etc/pipewire/pipewire.conf.d /etc/pipewire/client.conf.d /etc/wireplumber/wireplumber.conf.d
install -m 644 "$SRC_DIR/system/pipewire/10-cx100-clock.conf" /etc/pipewire/pipewire.conf.d/
install -m 644 "$SRC_DIR/system/pipewire/20-cx100-tv-limiter.conf" /etc/pipewire/pipewire.conf.d/
install -m 644 "$SRC_DIR/system/pipewire/10-cx100-resample.conf" /etc/pipewire/client.conf.d/
install -m 644 "$SRC_DIR/system/wireplumber/50-cx100-alsa.conf" /etc/wireplumber/wireplumber.conf.d/
install -m 644 "$SRC_DIR/system/wireplumber/51-cx100-bluetooth.conf" /etc/wireplumber/wireplumber.conf.d/
if [[ -n "${CX100_TV_LIMITER_DEVICES:-}" ]]; then
    {
        echo "# Generated by install.sh from CX100_TV_LIMITER_DEVICES: these Bluetooth sources"
        echo "# play through the +12 dB TV limiter (20-cx100-tv-limiter.conf)."
        echo "monitor.bluez.rules = ["
        echo "  {"
        echo "    matches = ["
        for m in $(mac_list "$CX100_TV_LIMITER_DEVICES"); do
            echo "      { node.name = \"~bluez_input\\\\.${m//:/_}\\\\..*\" }"
        done
        echo "    ]"
        echo "    actions = { update-props = { target.object = \"cx100_tv_limiter\" } }"
        echo "  }"
        echo "]"
    } > /etc/wireplumber/wireplumber.conf.d/52-cx100-tv-limiter.conf
    chmod 644 /etc/wireplumber/wireplumber.conf.d/52-cx100-tv-limiter.conf
fi

if [[ -f /etc/bluetooth/main.conf && ! -f /etc/bluetooth/main.conf.orig-cx100 ]]; then
    cp /etc/bluetooth/main.conf /etc/bluetooth/main.conf.orig-cx100
fi
install -m 644 "$SRC_DIR/system/bluetooth/main.conf" /etc/bluetooth/main.conf

# Raspberry Pi OS ships the Bluetooth radio soft-blocked, and systemd-rfkill restores
# the saved block at every boot: unblock it now and in the saved state.
for r in /sys/class/rfkill/rfkill*; do
    if [[ "$(cat "$r/type" 2>/dev/null)" == bluetooth ]]; then echo 0 > "$r/soft"; fi
done
for f in /var/lib/systemd/rfkill/*:bluetooth; do
    if [[ -e "$f" ]]; then echo 0 > "$f"; fi
done

echo "=== [6/8] Applying OS hardening (watchdog, Wi-Fi power_save, volatile journald, card pin) ==="
install -d -m 755 /etc/NetworkManager/conf.d /etc/systemd/system.conf.d /etc/systemd/journald.conf.d /etc/modprobe.d
install -m 644 "$SRC_DIR/system/hardening/10-wifi-powersave-off.conf" /etc/NetworkManager/conf.d/
install -m 644 "$SRC_DIR/system/hardening/10-watchdog.conf" /etc/systemd/system.conf.d/
install -m 644 "$SRC_DIR/system/hardening/10-volatile-journal.conf" /etc/systemd/journald.conf.d/
install -m 644 "$SRC_DIR/system/hardening/cx100-audio.conf" /etc/modprobe.d/

# Ensure boot config.txt has Beocreate overlay & hardware watchdog enabled
BOOT_CFG="/boot/firmware/config.txt"
if [[ -f "$BOOT_CFG" ]]; then
    python3 - "$BOOT_CFG" "$SRC_DIR/system/boot/config.txt.snippet" <<'PY'
import re, sys
from pathlib import Path
cfg = Path(sys.argv[1])
snip = Path(sys.argv[2]).read_text().strip()
text = cfg.read_text()
text = re.sub(r"^\s*dtparam=audio=on\s*$", "# dtparam=audio=on (disabled for Beocreate)", text, flags=re.M)
text = re.sub(r"^\s*dtoverlay=vc4-kms-v3d\s*$", "dtoverlay=vc4-kms-v3d,noaudio", text, flags=re.M)
s, e = "# --- CX100 Beocreate appliance ---", "# --- end CX100 ---"
if s in text and e in text:
    text = re.sub(re.escape(s) + r".*?" + re.escape(e), snip, text, flags=re.S)
else:
    text = text.rstrip("\n") + "\n\n" + snip + "\n"
cfg.write_text(text)
PY
fi

# Disable unattended upgrades so upstream packages never surprise-break audio
systemctl disable --now unattended-upgrades apt-daily.timer apt-daily-upgrade.timer 2>/dev/null || true

echo "=== [7/8] Installing systemd services ==="
sed "s/@CX100_USER@/$TARGET_USER/g" \
    "$SRC_DIR/system/systemd/cx100d.service" > /etc/systemd/system/cx100d.service
chmod 644 /etc/systemd/system/cx100d.service
install -m 644 "$SRC_DIR/system/systemd/cx100-bt-agent.service" /etc/systemd/system/
install -m 644 "$SRC_DIR/system/systemd/cx100-netwatch.service" /etc/systemd/system/
install -m 644 "$SRC_DIR/system/systemd/cx100-netwatch.timer" /etc/systemd/system/

USER_UNIT_DIR="/home/${TARGET_USER}/.config/systemd/user"
install -d -m 755 -o "$TARGET_USER" -g "$TARGET_USER" "$USER_UNIT_DIR"
install -m 644 -o "$TARGET_USER" -g "$TARGET_USER" \
    "$SRC_DIR/system/systemd/go-librespot.service" "$USER_UNIT_DIR/"
install -m 644 -o "$TARGET_USER" -g "$TARGET_USER" \
    "$SRC_DIR/system/systemd/shairport-sync.service" "$USER_UNIT_DIR/"

systemctl reload dbus || true
systemctl daemon-reload
systemctl enable bluetooth avahi-daemon cx100d cx100-bt-agent cx100-netwatch.timer
# BlueZ names the adapter after the hostname; the alias is what a TV lists.
systemctl restart bluetooth && sleep 2 && bluetoothctl system-alias "Beovox CX100" || true

# Enable user services for the lingering target user's session
USER_UID="$(id -u "$TARGET_USER")"
su - "$TARGET_USER" -c "XDG_RUNTIME_DIR=/run/user/${USER_UID} systemctl --user daemon-reload && XDG_RUNTIME_DIR=/run/user/${USER_UID} systemctl --user enable pipewire pipewire-pulse wireplumber go-librespot shairport-sync" || true

rm -rf "$BUILD_TMP"

echo "=== [8/8] Done! ==="
echo "Reboot now so config.txt (hifiberry-dac, spi, watchdog, no HDMI audio) takes effect:"
echo "  sudo reboot"
echo "After reboot, verify the DSP crossover gate:"
echo "  sudo cx100d --verify-only"
