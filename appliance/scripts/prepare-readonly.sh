#!/usr/bin/env bash
# Toggle Raspberry Pi OS read-only overlayroot on the CX100 appliance.
# Once enabled, pulling the power cord can never corrupt the OS rootfs.
#
# Note: Pair your TV/projector and verify Spotify/AirPlay BEFORE enabling!
# Any future config change (or new Bluetooth pairing) should either temporarily
# disable overlayroot or mount a dedicated /data partition.
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
    echo "Run as root: sudo $0 --enable | --disable | --status" >&2
    exit 1
fi

case "${1:---status}" in
    --enable)
        echo "Enabling read-only root filesystem (overlayfs)..."
        raspi-config nonint do_overlayfs 0
        echo "Enabled. Reboot to activate read-only root: sudo reboot"
        ;;
    --disable)
        echo "Disabling read-only root filesystem (overlayfs)..."
        raspi-config nonint do_overlayfs 1
        echo "Disabled. Reboot to return to writable root: sudo reboot"
        ;;
    --status)
        if raspi-config nonint get_overlay_now | grep -q '^0$'; then
            echo "overlayfs: ACTIVE (root is read-only in RAM)"
        else
            echo "overlayfs: INACTIVE (root is writable)"
        fi
        ;;
    *)
        echo "Usage: sudo $0 --enable | --disable | --status" >&2
        exit 2
        ;;
esac
