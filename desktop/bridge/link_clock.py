"""Ableton Link -> MIDI clock bridge for Dub Chords 106.

Joins the Link session that djay Pro (or any Link app) is on, and sends 24 PPQN MIDI clock
with Start/Stop on a virtual MIDI port. Dub Chords 106 listens to every MIDI input, so the port
shows up there as a clock source.

  ./.venv/bin/python link_clock.py                      # virtual port "Dub Chords Link Clock"
  ./.venv/bin/python link_clock.py --port "IAC Driver Bus 1"   # an existing port instead
"""
import argparse
import asyncio
import math

import rtmidi
from aalink import Link

PPQN = 24
CLOCK, START, STOP = 0xF8, 0xFA, 0xFC
BAR_TICKS = PPQN * 4  # 4/4, bar boundary = Link beat multiple of 4
PORT_NAME = "Dub Chords Link Clock"


def open_out(name):
    out = rtmidi.MidiOut()
    ports = out.get_ports()
    if name in ports:
        out.open_port(ports.index(name))
    else:
        out.open_virtual_port(name)
    return out


async def run(port=PORT_NAME, bpm=120.0, on_status=print, stop=None):
    """Bridge until `stop` (an asyncio.Event) is set. on_status(dict) reports tempo, peers and transport."""
    stop = stop or asyncio.Event()
    link = Link(bpm)
    link.enabled = True
    link.start_stop_sync_enabled = True
    out = open_out(port)
    on_status({"port": port, "running": True})

    state = {"playing": False, "pending_start": False}

    def on_start_stop(playing):
        if playing and not state["playing"]:
            state["pending_start"] = True       # Start goes out on the next bar line
        if not playing and state["playing"]:
            out.send_message([STOP])
        state["playing"] = playing
        on_status({"transport": "playing" if playing else "stopped"})

    link.set_start_stop_callback(on_start_stop)

    while not math.isfinite(link.beat):        # Link needs a moment to join the session before its beat is valid
        await asyncio.sleep(0.05)
    tick = math.floor(link.beat * PPQN) + 1     # first tick strictly after now
    last_report = 0.0
    try:
        while not stop.is_set():
            await link.sync(tick / PPQN)       # wakes on Link's beat grid
            if tick % BAR_TICKS == 0 and state["pending_start"]:
                out.send_message([START])
                state["pending_start"] = False
            out.send_message([CLOCK])
            if tick % PPQN == 0 and link.beat - last_report > 2:
                last_report = link.beat
                on_status({"bpm": link.tempo, "beat": link.beat, "peers": link.num_peers})
            tick += 1
    finally:
        if state["playing"]:
            out.send_message([STOP])
        out.close_port()
        link.enabled = False
        on_status({"running": False})


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--port", default=PORT_NAME, help="MIDI output name")
    ap.add_argument("--bpm", type=float, default=120.0, help="tempo if no Link session is running")
    args = ap.parse_args()

    def show(s):
        if "bpm" in s:
            print(f"{s['bpm']:.1f} BPM, beat {s['beat']:.2f}, peers {s['peers']}", flush=True)
        elif "transport" in s:
            print("transport", s["transport"], flush=True)
        elif s.get("running") is True:
            print(f"Link on, MIDI out: {s['port']}. Ctrl+C to quit.", flush=True)

    try:
        asyncio.run(run(args.port, args.bpm, show))
    except KeyboardInterrupt:
        print("bye")


if __name__ == "__main__":
    main()
