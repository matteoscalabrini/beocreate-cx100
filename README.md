# beocreate-cx100

Turn a **Raspberry Pi 4 + HiFiBerry Beocreate 4-Channel Amplifier** inside a pair of
**Beovox CX100** speakers into a small, boring, reliable network speaker, on top of a stock
**Raspberry Pi OS Lite** instead of HiFiBerryOS.

- **Spotify Connect** (go-librespot), **AirPlay 2** (shairport-sync), **Bluetooth A2DP** sink
  (TVs, projectors, phones), the **optical input** stays live for a turntable or CD player.
- **One volume knob**: the DSP's own master, moved by Spotify, AirPlay, the web page and
  Bluetooth remotes alike, with a real −60…0 dB scale.
- **TV mode**: for listed Bluetooth sources the master parks at 100 % and the TV's or
  projector's own remote is the volume (AVRCP absolute volume).
- A small web page (`http://<pi>/`): particle volume ring, album cover, play/pause/skip,
  input status, paired Bluetooth devices with Remove.
- **Tweeter protection**: nothing unmutes until the CX100 crossover is verified in the DSP.

Not affiliated with Bang & Olufsen or HiFiBerry.

## Safety first: the tweeters

The CX100 pair is actively bi-amped: channels A/B drive the woofers, C/D the tweeters.
Without the crossover a tweeter gets full-range signal and dies. The daemon (`cx100d`)
therefore, at every start:

1. mutes the DSP;
2. checks the running program is **beocreate-universal v11** (MD5 `97C9C5A8…`, SHA1
   `E9C0BF06…`) — if not, it stays muted;
3. writes the CX100 crossover (642 parameter words) and **reads every word back**;
4. only then unmutes, at a capped boot volume.

It **never writes the Beocreate EEPROM**. Your DSP keeps whatever program the EEPROM holds
(it must already be beocreate-universal v11, as HiFiBerryOS installs it), so going back to
HiFiBerryOS is just swapping the SD card back.

Check the state at any time with `sudo cx100d --verify-only` (`parameter_mismatches: 0`).

After a cold power-up the DSP runs the EEPROM defaults for the ~20 s until `cx100d` has
started: don't feed the optical input loud music in that window.

## Install

1. Flash **Raspberry Pi OS Lite (64-bit, trixie)** with Raspberry Pi Imager: set hostname,
   user, SSH key and Wi-Fi there. Boot it and SSH in.
2. Run the installer (built for each [release](../../releases)):

   ```bash
   curl -fsSL https://github.com/matteoscalabrini/beocreate-cx100/releases/latest/download/cx100-install.sh \
     | sudo bash -s -- --reboot
   ```

   With TV mode for your TV/projector (find addresses with `bluetoothctl devices`):

   ```bash
   curl -fsSL .../cx100-install.sh | sudo CX100_TV_DEVICES=AA:BB:CC:DD:EE:FF bash -s -- --reboot
   ```

   | Setting | Meaning |
   |---|---|
   | `CX100_USER` | login user that runs the players (default: the user who ran `sudo`) |
   | `CX100_TV_DEVICES` | Bluetooth MACs for TV mode, comma-separated |
   | `CX100_TV_LIMITER_DEVICES` | Bluetooth MACs routed through a +12 dB look-ahead limiter, for TVs that turn their own output far down |

   The install runs as a detached systemd unit (log: `/var/log/cx100-install.log`); an SSH
   drop doesn't kill it. On a slow USB stick it takes 30–60 min; on a good SD card or SSD
   far less. Rerunning it is safe. Later changes go in `/etc/cx100/config.json`.

3. After the reboot: `sudo cx100d --verify-only`, then play something quietly.

The installer is self-contained (the tree below, tarred, checksummed, base64 in a shell
script); build it yourself with `bash appliance/scripts/make-installer.sh` → `dist/`.

## What's inside

| Path | What |
|---|---|
| `appliance/cx100d/` | the daemon: DSP verify/load (SPI), volume, player state, Bluetooth, web API, web page |
| `appliance/native/cx100-alsa-ctl.c` | creates the ALSA `DSPVolume` control the players drive |
| `appliance/data/cx100-dsp-state.json` | the CX100 crossover as exact DSP words, with checksums |
| `appliance/system/` | PipeWire, WirePlumber, BlueZ, go-librespot, shairport-sync, systemd, hardening |
| `appliance/scripts/install.sh` | the installer proper |
| `golden/`, `pi/speaker-presets/`, `tools/` | the sources `build_dsp_state.py` regenerates the crossover data from, and the comparison tools |

Tests: `python3 -m pytest appliance/tests`.

The web page is the speaker UI of barebone-ng, a separate project; `appliance/cx100d/static/`
holds the built bundle.

## Traps we hit, so you don't have to

- **ADAU1451 checksums**: HiFiBerry's MD5 covers program memory up to the end signature,
  the SHA1 covers the word count in registers `0xF463/0xF464`. Same data, two spans.
- **ALSA user controls are locked to their creator**: every other process gets `EPERM`
  writing them (AirPlay: "Could not set playback dB volume"). `snd_ctl_elem_unlock` fixes it.
- **WirePlumber's default sink volume is 0.4**: cubic, so −24 dB; 100 % was quiet.
- **go-librespot 0.10.7**: zeroconf login from an iPhone fails with `INVALID_CREDENTIALS`;
  0.10.8 fixes it.
- **Bluetooth invisible**: Pi OS ships the radio soft-blocked and systemd-rfkill restores
  the block each boot. The adapter alias defaults to the hostname.
- **No A2DP sink on a headless box**: WirePlumber only runs the BlueZ monitor for an
  active logind seat; a lingering user has none (`monitor.bluez.seat-monitoring = disabled`).
- **Projector volume ignored** until `bluez5.enable-hw-volume = true`.
- **Don't build custom first-boot images**: stock Imager output + this installer over SSH
  worked first time where hand-made cloud-init cards did not.

## Licence

GPL-3.0, see `LICENSE`. The Beocreate DSP profile in `golden/` comes from Bang & Olufsen's
[create](https://github.com/bang-olufsen/create) (MIT). The installer downloads
[go-librespot](https://github.com/devgianlu/go-librespot) (GPL-3.0) and builds
[shairport-sync](https://github.com/mikebrady/shairport-sync) and nqptp from source.
