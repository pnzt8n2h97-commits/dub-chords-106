# Dub Chords 106: handoff notes

Single-file Web Audio synth (`index.html`, no dependencies). Juno-106-style panel, dub-techno chord engine, arpeggiator + smart groove maker. This file is the **sound reference**: any port (Electron/Tauri standalone, JUCE/Faust AU) should be A/B'd against it.

## Goal for the next session
1. Wrap the page as a standalone Mac/Windows app (Electron or Tauri), offline.
2. Add MIDI clock sync (follow a DAW's tempo + start/stop). Desktop Chrome/Electron only, since Safari/iPad has no Web MIDI.
3. Later, optional: AU/VST3 plugin (JUCE C++ or Faust), which means rewriting the DSP. Needs macOS to build/test.

## Signal flow
per note: 3 oscillators (+ sub on chord root, + noise) -> per-voice 24 dB Juno-style VCF (AudioWorklet `juno-vcf`, TPT ladder, tanh input, self-oscillates; fallback = two chained biquads) -> amp ADSR -> synth bus -> global HPF -> double chorus (two BBD-style engines) -> bus -> stereo delay (Mono/Stereo/Ping-pong) + convolver reverb (generated IR) -> master -> compressor -> analyser -> out.

Squares are band-limited pulses: saw minus a delayed copy (delay = width / frequency). The PWM Width slider and LFO act on every "square" wave, like the real Juno.

## Code map (all in the one HTML file)
- `TOPDEFS`, `SECTIONS`, `ARPDEFS`: control definitions; UI is generated from them (`addControl`). `P` = live params, `setters` = programmatic setters, `PERF` = params patches never overwrite.
- Presets: `PRESETS` (5), `JUNO_BANK` (33), user patches in localStorage (`dubChords106.userPatches.v1`), sanitised by `cleanPatch`.
- `makeVoice(midi,t0,scale,isRoot,fromMidi,accOct,gateAt,lfoStart)`: one note. `gateAt` = pre-scheduled release (used by the arp).
- Playing: `press`/`release`/`trigger`; voice modes Poly 1 / Poly 2 / Unison; sustain pedal; `VOICE_CAP=48`.
- Arp: `arp` state, `arpRun` (25 ms timer, schedules 120 ms ahead on the audio clock), `arpFire`, `makeGroove` (house/techno templates + syncopation + motif), `mutateGroove`.
- Tempo: big BPM control in the header (`setBpm`, drag/click-to-type/tap/hold +/-), range 40-200, shared with delay and arp.
- MIDI in: `onMidi` (notes, bend, CC1, CC64). No MIDI clock yet.

## Known approximations / caveats
- Unison = mono last-note priority with widened detune, not a 6-voice stack. Poly 2 = re-press cuts own tail, not exact Juno allocation.
- Juno bank = approximations of the classic categories, not a factory dump. SysEx/patch sheet would allow exact values.
- HPF is a smooth slider; the real Juno has a 4-step switch (position 0 = bass boost).
- VCF LFO amount lives in the LFO section ("To VCF"); the real Juno has it in the VCF section. Envelope polarity is a negative Env amount, not a switch.
- Sound has been verified by measurement (headless Chromium + analyser), not by ear.
- Artifact page: downloads, MIDI and localStorage may be blocked by the iframe; the standalone file works.

## Testing
Playwright (python, headless Chromium) with analyser-based checks: pitch, bend, vibrato, LFO delay, portamento, gate mode, voice modes, voice cap, patch memory, simulated MIDI, filter slope/self-oscillation, arp timing/swing/hold/groove generator, tempo control, layout scaling (desktop/iPad). Run with `python3 -I`.

## Deployment state
- Source of truth: `index.html` at the repo root (web version, hosted on Vercel). `desktop/` is the Electron Mac app; `npm run sync` copies `../index.html` into it.
- Desktop extras: `desktop/bridge/` (Ableton Link to MIDI clock menu-bar app), `desktop/sysex/` (Juno-106 SysEx codec + tests).
- iOS/iPad: pinch-zoom is allowed, safe-area padding, audioSession 'playback' so sound plays with the silent switch on, audio resumes after interruptions. Web MIDI does not exist in iOS Safari (the synth plays by touch there).
