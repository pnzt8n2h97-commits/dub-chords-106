"""Dub Chords Link Clock: a menu-bar app that runs the bridge.

The bridge runs in a child process (this same program, started with --bridge), so the clock
timing is not shared with the menu-bar event loop. The menu shows the Link tempo in the menu bar,
peers and transport in the menu, and has Quit. Built into a .app with PyInstaller (see build_app.sh).
"""
import os
import re
import signal
import subprocess
import sys
import threading

import rumps

import link_clock

BRIDGE_FLAG = "--bridge"
_activity = None


def keep_awake():
    """macOS App Nap throttles the timers of a windowless background app (the clock came out at a third of its rate): opt out."""
    global _activity
    try:
        from Foundation import NSProcessInfo
        user_initiated, latency_critical = 0x00FFFFFF, 0xFF00000000
        _activity = NSProcessInfo.processInfo().beginActivityWithOptions_reason_(user_initiated | latency_critical, "Link to MIDI clock")
    except Exception:
        pass
BPM_RE = re.compile(r"^([\d.]+) BPM, beat [\d.]+, peers (\d+)")
TRANSPORT_RE = re.compile(r"^transport (playing|stopped)")


def run_bridge():
    """Child-process mode: the Link to MIDI bridge, with its status on stdout."""
    sys.argv = sys.argv[:1]                  # link_clock's own parser does not know --bridge
    keep_awake()
    link_clock.main()


class LinkClockApp(rumps.App):
    def __init__(self):
        super().__init__("Link Clock", title="♩ …", quit_button=None)
        self.info = {
            "status": rumps.MenuItem("Starting…"),
            "peers": rumps.MenuItem("Link peers: –"),
            "transport": rumps.MenuItem("Transport: –"),
            "port": rumps.MenuItem(f"MIDI out: {link_clock.PORT_NAME}"),
        }
        self.menu = [self.info["status"], None, self.info["peers"], self.info["transport"], self.info["port"],
                     None, rumps.MenuItem("Quit", callback=self.quit_app)]
        # from source the child needs this script; in the frozen .app, sys.executable is already the program
        script = [] if getattr(sys, "frozen", False) else [os.path.abspath(__file__)]
        self.proc = subprocess.Popen([sys.executable, *script, BRIDGE_FLAG], stdout=subprocess.PIPE,
                                     stderr=subprocess.STDOUT, text=True, bufsize=1)
        threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        for line in self.proc.stdout:
            line = line.strip()
            if m := BPM_RE.match(line):
                self._set(lambda: self._show_tempo(m.group(1), m.group(2)))
            elif m := TRANSPORT_RE.match(line):
                self._set(lambda t=m.group(1): self._show_transport(t))
            elif line.startswith("Link on"):
                self._set(lambda: self._show_status("Waiting for Link…"))
            elif line:
                self._set(lambda t=line: self._show_status(t))
        self._set(lambda: self._show_status("Bridge stopped"))

    def _set(self, fn):
        # rumps objects are touched on the main thread only; a timer applies the queued updates
        self._pending = getattr(self, "_pending", [])
        self._pending.append(fn)

    @rumps.timer(0.2)
    def _apply(self, _):
        for fn in getattr(self, "_pending", []):
            fn()
        self._pending = []

    def _show_tempo(self, bpm, peers):
        self.title = f"♩ {float(bpm):.1f}"
        self.info["status"].title = "Running"
        self.info["peers"].title = f"Link peers: {peers}"

    def _show_transport(self, state):
        self.info["transport"].title = f"Transport: {state}"

    def _show_status(self, text):
        self.info["status"].title = text

    def quit_app(self, _):
        if self.proc.poll() is None:
            self.proc.send_signal(signal.SIGINT)     # the bridge sends Stop and closes its MIDI port on SIGINT
            try:
                self.proc.wait(timeout=3)
            except subprocess.TimeoutExpired:
                self.proc.kill()
        rumps.quit_application()


if __name__ == "__main__":
    if BRIDGE_FLAG in sys.argv:
        run_bridge()
    else:
        keep_awake()
        LinkClockApp().run()
