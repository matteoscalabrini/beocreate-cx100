#!/usr/bin/env python3
"""Minimal headless BlueZ NoInputNoOutput pairing agent for CX100.

BlueZ only accepts new pairings while the adapter is explicitly set Pairable=true
(triggered for 120 s by the web UI). Once paired, A2DP services from trusted/paired
devices are authorized automatically so Android TVs reconnect silently on boot.
"""

from __future__ import annotations

import logging
import signal
import sys

import dbus
import dbus.mainloop.glib
import dbus.service
from gi.repository import GLib

log = logging.getLogger("cx100-bt-agent")

AGENT_PATH = "/cx100/bt_agent"
AGENT_IFACE = "org.bluez.Agent1"


class HeadlessAgent(dbus.service.Object):
    @dbus.service.method(AGENT_IFACE, in_signature="", out_signature="")
    def Release(self) -> None:
        log.info("BlueZ agent released")

    @dbus.service.method(AGENT_IFACE, in_signature="os", out_signature="")
    def AuthorizeService(self, device: str, uuid: str) -> None:
        log.info("Authorizing service %s for %s", uuid, device)

    @dbus.service.method(AGENT_IFACE, in_signature="o", out_signature="s")
    def RequestPinCode(self, device: str) -> str:
        log.info("PIN request for %s -> 0000", device)
        return "0000"

    @dbus.service.method(AGENT_IFACE, in_signature="o", out_signature="u")
    def RequestPasskey(self, device: str) -> dbus.UInt32:
        log.info("Passkey request for %s -> 0", device)
        return dbus.UInt32(0)

    @dbus.service.method(AGENT_IFACE, in_signature="ouq", out_signature="")
    def DisplayPasskey(self, device: str, passkey: int, entered: int) -> None:
        log.info("DisplayPasskey %s: %06d", device, passkey)

    @dbus.service.method(AGENT_IFACE, in_signature="os", out_signature="")
    def DisplayPinCode(self, device: str, pincode: str) -> None:
        log.info("DisplayPinCode %s: %s", device, pincode)

    @dbus.service.method(AGENT_IFACE, in_signature="ou", out_signature="")
    def RequestConfirmation(self, device: str, passkey: int) -> None:
        log.info("Auto-confirming pairing for %s (passkey %06d)", device, passkey)
        self._trust_device(device)

    @dbus.service.method(AGENT_IFACE, in_signature="o", out_signature="")
    def RequestAuthorization(self, device: str) -> None:
        log.info("Auto-authorizing %s", device)
        self._trust_device(device)

    @dbus.service.method(AGENT_IFACE, in_signature="", out_signature="")
    def Cancel(self) -> None:
        log.info("Pairing request cancelled")

    def _trust_device(self, device_path: str) -> None:
        try:
            props = dbus.Interface(
                self.connection.get_object("org.bluez", device_path),
                "org.freedesktop.DBus.Properties",
            )
            props.Set("org.bluez.Device1", "Trusted", dbus.Boolean(True))
        except Exception as exc:
            log.warning("Could not mark %s trusted: %s", device_path, exc)


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    dbus.mainloop.glib.DBusGMainLoop(set_as_default=True)
    bus = dbus.SystemBus()
    HeadlessAgent(bus, AGENT_PATH)
    mgr = dbus.Interface(bus.get_object("org.bluez", "/org/bluez"), "org.bluez.AgentManager1")
    mgr.RegisterAgent(AGENT_PATH, "NoInputNoOutput")
    mgr.RequestDefaultAgent(AGENT_PATH)
    log.info("Registered default BlueZ NoInputNoOutput agent at %s", AGENT_PATH)

    loop = GLib.MainLoop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        GLib.unix_signal_add(GLib.PRIORITY_DEFAULT, sig, loop.quit)
    loop.run()
    return 0


if __name__ == "__main__":
    sys.exit(main())
