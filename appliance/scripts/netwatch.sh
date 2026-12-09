#!/usr/bin/env bash
# CX100 network connectivity watchdog (runs every 60s via cx100-netwatch.timer).
# - Checks reachability of the default gateway.
# - After 3 consecutive misses: bounces Wi-Fi (nmcli radio wifi off/on) + disables power_save.
# - After 10 consecutive misses (~10 min offline): triggers a clean reboot.
set -euo pipefail

STATE_FILE="/run/cx100-netwatch-fails"
BOUNCE_AT=3
REBOOT_AT=10

gw="$(ip route show default | awk 'NR==1 {print $3}')"
if [[ -n "$gw" ]] && ping -c 2 -W 2 "$gw" >/dev/null 2>&1; then
    rm -f "$STATE_FILE"
    # Keep Broadcom Wi-Fi power_save off in case driver reloaded
    if command -v iw >/dev/null 2>&1 && ip link show wlan0 >/dev/null 2>&1; then
        iw dev wlan0 set power_save off >/dev/null 2>&1 || true
    fi
    exit 0
fi

fails=0
if [[ -f "$STATE_FILE" ]]; then
    fails="$(cat "$STATE_FILE" 2>/dev/null || echo 0)"
fi
fails=$((fails + 1))
echo "$fails" > "$STATE_FILE"
logger -t cx100-netwatch "Default gateway (${gw:-none}) unreachable (consecutive misses: $fails)"

if (( fails == BOUNCE_AT || fails == 6 )); then
    logger -t cx100-netwatch "Bouncing NetworkManager Wi-Fi radio..."
    nmcli radio wifi off || true
    sleep 3
    nmcli radio wifi on || true
    sleep 5
    iw dev wlan0 set power_save off >/dev/null 2>&1 || true
elif (( fails >= REBOOT_AT )); then
    logger -t cx100-netwatch "Offline for $fails checks — triggering recovery reboot"
    rm -f "$STATE_FILE"
    systemctl reboot
fi
