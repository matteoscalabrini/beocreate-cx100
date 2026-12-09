/*
 * cx100-alsa-ctl — Honest ALSA user-space mixer control bridge for CX100.
 *
 * Creates (or replaces) a stereo integer MIXER control on the Beocreate ALSA
 * card (default hw:0, "DSPVolume") with:
 *   - range: 0..100
 *   - TLV:   SNDRV_CTL_TLVT_DB_SCALE, min = -60.00 dB, step = 0.60 dB,
 *            raw 0 = mute (matches ADAU1451 master law: dB = -60 + 0.6 * pct)
 *
 * Protocol (line-buffered stdin/stdout):
 *   stdout -> "READY <vol>\n"   once control is created and initialized
 *   stdout -> "VOL <vol>\n"     whenever ALSA control value changes (0..100)
 *   stdin  <- "SET <vol>\n"     update ALSA control value (notifies Spotify/AirPlay)
 *   stdin  <- "QUIT\n"          clean shutdown
 *
 * Build:
 *   gcc -O2 -Wall -Wextra -Werror cx100-alsa-ctl.c -lasound -o /usr/local/bin/cx100-alsa-ctl
 */

#define _POSIX_C_SOURCE 200809L

#include <alloca.h>
#include <alsa/asoundlib.h>
#include <errno.h>
#include <poll.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#ifndef SNDRV_CTL_TLVT_DB_SCALE
#define SNDRV_CTL_TLVT_DB_SCALE 1
#endif
#ifndef SNDRV_CTL_TLVD_DB_SCALE_MUTE
#define SNDRV_CTL_TLVD_DB_SCALE_MUTE 0x10000
#endif

static volatile sig_atomic_t g_stop = 0;

static void on_signal(int sig) {
    (void)sig;
    g_stop = 1;
}

static int clamp_vol(long v) {
    if (v < 0) return 0;
    if (v > 100) return 100;
    return (int)v;
}

static int ensure_control(snd_ctl_t *ctl, const char *name, int initial_vol,
                          snd_ctl_elem_id_t *id) {
    snd_ctl_elem_id_clear(id);
    snd_ctl_elem_id_set_interface(id, SND_CTL_ELEM_IFACE_MIXER);
    snd_ctl_elem_id_set_name(id, name);

    /* Remove any pre-existing user control (e.g. stale TLV from asound.state)
     * so the exact -60..0 dB scale is always installed cleanly. */
    snd_ctl_elem_info_t *info = NULL;
    snd_ctl_elem_info_alloca(&info);
    snd_ctl_elem_info_set_id(info, id);
    if (snd_ctl_elem_info(ctl, info) == 0) {
        if (snd_ctl_elem_info_is_user(info)) {
            int rm = snd_ctl_elem_remove(ctl, id);
            if (rm < 0) {
                fprintf(stderr, "cx100-alsa-ctl: warn remove existing %s: %s\n",
                        name, snd_strerror(rm));
            }
        }
    }

    int err = snd_ctl_elem_add_integer(ctl, id, 2, 0, 100, 1);
    if (err < 0 && err != -EEXIST) {
        fprintf(stderr, "cx100-alsa-ctl: add_integer(%s) failed: %s\n",
                name, snd_strerror(err));
        return err;
    }

    /* Exact TLV: DB_SCALE, length 8 bytes, min=-6000 (-60.00 dB),
     * step=60 (0.60 dB) | MUTE at raw 0. */
    unsigned int tlv[4] = {
        SNDRV_CTL_TLVT_DB_SCALE,
        2 * sizeof(unsigned int),
        (unsigned int)(-6000),
        (unsigned int)(60 | SNDRV_CTL_TLVD_DB_SCALE_MUTE),
    };
    err = snd_ctl_elem_tlv_write(ctl, id, tlv);
    if (err < 0) {
        fprintf(stderr, "cx100-alsa-ctl: tlv_write(%s) failed: %s\n",
                name, snd_strerror(err));
        return err;
    }

    snd_ctl_elem_value_t *val = NULL;
    snd_ctl_elem_value_alloca(&val);
    snd_ctl_elem_value_set_id(val, id);
    int v = clamp_vol(initial_vol);
    snd_ctl_elem_value_set_integer(val, 0, v);
    snd_ctl_elem_value_set_integer(val, 1, v);
    err = snd_ctl_elem_write(ctl, val);
    if (err < 0) {
        fprintf(stderr, "cx100-alsa-ctl: initial write(%s) failed: %s\n",
                name, snd_strerror(err));
        return err;
    }

    /* The kernel locks a user control to the handle that added it: any other
     * process (Spotify, AirPlay, amixer) gets EPERM writing it. Release it. */
    err = snd_ctl_elem_unlock(ctl, id);
    if (err < 0) {
        fprintf(stderr, "cx100-alsa-ctl: unlock(%s) failed: %s\n",
                name, snd_strerror(err));
        return err;
    }
    return 0;
}

static int read_vol(snd_ctl_t *ctl, const snd_ctl_elem_id_t *id, int *out_vol) {
    snd_ctl_elem_value_t *val = NULL;
    snd_ctl_elem_value_alloca(&val);
    snd_ctl_elem_value_set_id(val, id);
    int err = snd_ctl_elem_read(ctl, val);
    if (err < 0) return err;
    long v0 = snd_ctl_elem_value_get_integer(val, 0);
    long v1 = snd_ctl_elem_value_get_integer(val, 1);
    *out_vol = clamp_vol((v0 + v1 + 1) / 2);
    return 0;
}

static int write_vol(snd_ctl_t *ctl, const snd_ctl_elem_id_t *id, int vol) {
    snd_ctl_elem_value_t *val = NULL;
    snd_ctl_elem_value_alloca(&val);
    snd_ctl_elem_value_set_id(val, id);
    int v = clamp_vol(vol);
    snd_ctl_elem_value_set_integer(val, 0, v);
    snd_ctl_elem_value_set_integer(val, 1, v);
    return snd_ctl_elem_write(ctl, val);
}

int main(int argc, char **argv) {
    const char *card = (argc > 1) ? argv[1] : "hw:0";
    const char *name = (argc > 2) ? argv[2] : "DSPVolume";
    int initial_vol = (argc > 3) ? clamp_vol(strtol(argv[3], NULL, 10)) : 0;

    setvbuf(stdout, NULL, _IOLBF, 0);
    setvbuf(stderr, NULL, _IOLBF, 0);
    signal(SIGTERM, on_signal);
    signal(SIGINT, on_signal);
    signal(SIGPIPE, SIG_IGN);

    snd_ctl_t *ctl = NULL;
    int err = snd_ctl_open(&ctl, card, SND_CTL_NONBLOCK);
    if (err < 0) {
        fprintf(stderr, "cx100-alsa-ctl: open(%s) failed: %s\n", card, snd_strerror(err));
        return 1;
    }

    snd_ctl_elem_id_t *id = NULL;
    snd_ctl_elem_id_alloca(&id);
    if (ensure_control(ctl, name, initial_vol, id) < 0) {
        snd_ctl_close(ctl);
        return 2;
    }

    err = snd_ctl_subscribe_events(ctl, 1);
    if (err < 0) {
        fprintf(stderr, "cx100-alsa-ctl: subscribe_events failed: %s\n", snd_strerror(err));
        snd_ctl_close(ctl);
        return 3;
    }

    int last_vol = initial_vol;
    printf("READY %d\n", last_vol);

    int ctl_nfds = snd_ctl_poll_descriptors_count(ctl);
    if (ctl_nfds <= 0 || ctl_nfds > 16) {
        fprintf(stderr, "cx100-alsa-ctl: unexpected poll fd count %d\n", ctl_nfds);
        snd_ctl_close(ctl);
        return 4;
    }

    struct pollfd pfds[17];
    char linebuf[256];
    size_t linepos = 0;

    while (!g_stop) {
        pfds[0].fd = STDIN_FILENO;
        pfds[0].events = POLLIN;
        pfds[0].revents = 0;

        int filled = snd_ctl_poll_descriptors(ctl, &pfds[1], (unsigned int)ctl_nfds);
        if (filled <= 0) {
            fprintf(stderr, "cx100-alsa-ctl: poll_descriptors failed (%d)\n", filled);
            break;
        }
        int rc = poll(pfds, (nfds_t)(1 + filled), 5000);
        if (rc < 0) {
            if (errno == EINTR) continue;
            perror("cx100-alsa-ctl: poll");
            break;
        }
        if (rc == 0) continue;

        /* Handle commands from cx100d on stdin */
        if (pfds[0].revents & (POLLIN | POLLHUP | POLLERR)) {
            char tmp[128];
            ssize_t n = read(STDIN_FILENO, tmp, sizeof(tmp));
            if (n <= 0) break; /* parent closed pipe -> exit cleanly */
            for (ssize_t i = 0; i < n; i++) {
                if (tmp[i] == '\n' || linepos >= sizeof(linebuf) - 1) {
                    linebuf[linepos] = '\0';
                    linepos = 0;
                    if (strncmp(linebuf, "SET ", 4) == 0) {
                        int target = clamp_vol(strtol(linebuf + 4, NULL, 10));
                        if (write_vol(ctl, id, target) == 0) {
                            last_vol = target;
                            printf("VOL %d\n", last_vol);
                        }
                    } else if (strcmp(linebuf, "QUIT") == 0) {
                        g_stop = 1;
                        break;
                    }
                } else if (tmp[i] != '\r') {
                    linebuf[linepos++] = tmp[i];
                }
            }
        }

        /* Handle ALSA control change notifications (Spotify, AirPlay, amixer) */
        unsigned short revents = 0;
        if (snd_ctl_poll_descriptors_revents(ctl, &pfds[1], (unsigned int)filled, &revents) == 0 &&
            (revents & POLLIN)) {
            snd_ctl_event_t *ev = NULL;
            snd_ctl_event_alloca(&ev);
            while (snd_ctl_read(ctl, ev) > 0) {
                if (snd_ctl_event_get_type(ev) != SND_CTL_EVENT_ELEM) continue;
                unsigned int mask = snd_ctl_event_elem_get_mask(ev);
                if (mask == SND_CTL_EVENT_MASK_REMOVE) continue;
                const char *ev_name = snd_ctl_event_elem_get_name(ev);
                if ((mask & SND_CTL_EVENT_MASK_VALUE) &&
                    ev_name != NULL && strcmp(ev_name, name) == 0) {
                    int cur = last_vol;
                    if (read_vol(ctl, id, &cur) == 0 && cur != last_vol) {
                        last_vol = cur;
                        printf("VOL %d\n", last_vol);
                    }
                }
            }
        }
    }

    snd_ctl_close(ctl);
    return 0;
}
