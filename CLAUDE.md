# Dub Chords 106 — read this first, every session

Every Claude session starts with no memory of earlier sessions. This file and HANDOFF.md are the memory. The user should never have to remind you that something exists or was already tested.

## Rules
1. **Before building anything**, check "What already exists" below and HANDOFF.md for it. Search index.html for the feature by *behaviour and UI words* (button labels, ids, titles), not only by file-format strings: code often writes formats as raw bytes (the .mid export writes its header as 0x4D,0x54,0x68,0x64, not "MThd"). If it exists, say so and offer to extend it instead of rebuilding it.
2. **Before testing**, check HANDOFF.md (Testing + the dated sections) for what was already tested. Don't repeat a test unless the code it covers changed since; say "already tested on <date>" instead.
3. **Before suggesting a "next step"**, check that it doesn't already exist (rule 1). Never offer to build something that's already in the app.
4. **After finishing**, add the feature to "What already exists" below (one line) and a dated section to HANDOFF.md with what was tested.
5. Deploy: see HANDOFF.md "Deploying the web app". Push to `main` (deploys `dub-chords`), then deploy `dub-chords-106` from GitHub. Keep every version (git history; never force-push).

## What already exists (one line each — keep this list up to date)
- **Sound:** 3 osc + sub + noise, PWM, Juno 24 dB filter (AudioWorklet), filter/amp ADSR, HPF, Poly 1/2/Unison, portamento, chords (scale-aware), strum, arp + groove maker, Drift NOT built (IDEAS.md).
- **Patches:** ~340 in tabs (JUNO tab opens on **Classic Pads**, 18 Juno-106-style pads, `CLASSIC_PADS`) (Dub Stabs starts with **Tape Skank**, hand-added outside the generated block; Presets incl. Exclusive, Dub Stabs, Dub Pads, BASS, KEYS, Organs, MOTION incl. Envelope Maniac), USER patches, AUTO preview, Demo menu (pattern + sound per demo; **picking a demo keeps your tempo**; Dancefloor 10, Arpeggiato Dreams 11, Skyline 12, Tape Dub 13 are the Reel patterns).
- **Effects:** **lush stereo reverb IR (`makeIR`, `REV_OUT`) and plugin-style Reverb / Delay displays (`fxvReverb`, `fxvDelay`)**, dual chorus, dub delay (throw, modes Mono / Stereo / Ping-pong / **Tape**), reverb, flanger/phaser, sidechain, safety limiter.
- **Sequencer:** up to 64 steps, rate/gate/swing/oct, accents, HOLD steps, exact chords per step, TRANSPOSE, SHIFT, RANDOM (theory-based), harmonic suggestions, keyboard/MIDI step EDIT (Tab), REC into steps (records the heard chord), START HERE, UNDO (everything, Ctrl/Cmd+Z), **MIDI IN: import .mid files** (button or drop).
- **Recording/export:** **one bar, REC | LOOP switch (`#recBarBox`, `recModeSet`)**; every recording (REC, LOOP, + LAYER, sequencer REC) starts after a 4-beat count-in with a big 4-3-2-1-GO overlay (`cdPlan`/`cdBegin`/`#countIn`); CLICK button = metronome while recording (`metroTick`). **REC (4–32 bars) saves a 24-bit WAV AND a .mid** (`encodeMidi`, the recMid button). PACK = sample pack (WAVs + SFZ zip). CLIP = 10 s video for Instagram. SHARE = link with the patch + pattern (`#p=`).
- **Looper** (saved in IndexedDB, sequencer snaps to it). **The loop follows the tempo: time stretch at the same pitch** (`lpStretch` WSOLA, `lpTempo`, `lpFollow`); originals are kept per layer.
- **MIDI:** input with device/channel pickers, CC learn/map, clock sync, controller templates (Akai MPK/MPC, Arturia, Novation, Korg, M-Audio, NI, Alesis, Nektar, M-VAVE, Vestax VCI-400) with lights/hellos, quick auto-map.
- **Hardware views:** Juno view + Send to Juno 106 (SysEx, untested on hardware), DeepMind view (NRPN).
- **Background audio:** hidden audio stream + Media Session (lock-screen controls) + 1.5 s scheduling while hidden (`bgKeepAlive`, `LOOK`); untested on a real iPhone.
- **Phone drum/kit view** has room: knobs hidden + shorter keys while `body.dv`/`body.kv` (15 Nov).
- **Layouts:** Full view, Simple view, phone layout (pinned sequencer), PWA, full screen **Phone / Simple view show the logo with the colour stripe beside the Demo menu** (`.pbrand`); Instagram link `#igLink`.
- **Backup/sync:** one JSON bundle (patches + pattern + MIDI map); Mac app syncs via iCloud Drive folder.
- **Other apps:** Mac (Electron) app in `desktop/` (rebuild to get web changes); **Linux app** from the same code (`npm run dist:linux` in `desktop/` -> AppImage, x64; backups go to ~/Documents/Dub Chords); AU/VST plugin (separate local repo).
- **Link preview + analytics:** og/twitter meta tags with `icons/og.png` (1200x630), meta description; Vercel Web Analytics script (web only, skipped in Electron/file://).
- **Not built yet:** see IDEAS.md (Drift, Poly-mod, chord-label fixes, MPC .xpm export, phone LOOP button, welcome screen, analytics events, install prompt, donation button, app download links, screen wake lock, tape hiss). IDEAS.md "From the 14 November 2026 session" also lists what is waiting on the owner (enable Analytics in Vercel, buy dubchords106.com, listen to Tape mode and the time stretch) and decisions already made (looper is pitch-preserving only; runaway feedback in the clean delay modes left as is).
