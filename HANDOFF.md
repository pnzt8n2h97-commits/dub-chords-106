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

## Juno view and "Send to Juno 106" (experimental)
- JUNO VIEW (button next to RANDOM SCALE) re-plays the current patch inside Juno-106 limits (`junoTranslate`) and swaps the sound panel for a 106-ordered one (`#junoRow`). `juno.base` holds the untranslated patch; `applyParams` translates everything loaded while it is on.
- SEND TO JUNO 106 (bottom of the Juno panel): Web MIDI with sysex, live control changes only (`F0 41 32 0n cc vv F7`, cc 0-15 faders, 16/17 bit-masked switches). Bit layout is from the MIDI implementation text the user pasted (see `desktop/sysex/juno106_sysex.py`). `junoValues()` maps our units to 0-127: **all curves are estimates, never measured on hardware**. Tested only against a fake MIDI output; byte-identical to the Python codec.
- Known open points: the spec's example disagrees with its own control table by one (a "+1" diagnostic is in the panel); receiving is implied, not specified; I+II chorus is sent as II; delay/reverb/our chorus model do not transfer.
- Next step if the friend reports back: record cutoff / envelope / LFO sweeps from the real 106, compare with the app, adjust the curves in `junoValues()`.
- **Receive** (`junoRecv`, `junoApplyControl`): the Connect button in the Juno link panel opens Web MIDI with sysex and listens on all inputs. A real 106's fader/switch SysEx (`F0 41 32 0n cc vv F7`) and patch messages (`F0 41 30 0n pp dd*18 F7`) drive the Juno panel (turning JUNO VIEW on first). Inverse of `junoValues()`, same estimated curves. Tested with injected messages only. In PWM=LFO mode the 106 has no manual width, so width goes back to 50% on a round trip. Notes, bender, mod (CC1), hold (CC64) and clock already worked through the normal MIDI path.

## BASS tab and DeepMind view
- **BASS tab** (`DUB_BASSES`, 24 patches, source `tools/dub_patches.py` -> `python3 tools/dub_patches.py js`): single-note, dry. Entering the tab turns Chords off (`bassChords`), leaving restores the previous setting. Levels matched with `MONO=1 node tools/measure_patch.js` (single note, target about -22 dB RMS); trims in `tools/trims.json` (keys `B <name>`). Oscillator level is capped at 1.0 in `trimmed()`, so quiet patches need a second oscillator, not a bigger trim.
- **DEEPMIND VIEW** (button next to JUNO VIEW; `dm`, `dmTranslate`, `dmApply`, `dmSet`): same idea as the Juno view with the DeepMind's rules. OSC 1 = saw + pulse (our o1 / o3), OSC 2 = our o2 modelled as a SAW (its waveform is not in the NRPN table I found), no sub, separate filter and amp envelopes, effects left as they are. Both views set `body.juno`; DM also sets `body.dm` (the DM panel `.jdm` wraps onto two rows so the page width does not grow). One link panel serves both synths (`linkMode`).
- **Send** (`dmValues`, `dmNrpn`): NRPN per parameter (CC99/98 select, CC6 = high bits, CC38 = low 7 bits of a 0-255 value). Numbers are from the DeepMind 12 NRPN table (third-party transcription; check against Behringer's manual). Units (Hz, seconds) are ESTIMATES. OSC 2 pitch is not sent (range unknown). No App Notify is sent: the user sets MIDI Control = NRPN on the synth.
- **Receive** (`dmRecvCC`): NRPN from the synth moves the panel. CC6/CC38 are only taken after a CC99/98 select, so plain CCs are untouched.
- Never tried on a real DeepMind.
- **Phone bug fixed (8b01196):** the phone layout used to delete every `.srow`, including `#junoRow`; the Juno panel code then threw at load and nothing after it ran on phones (live from the first Juno push until the fix). Now `#junoRow` is kept and the Juno / DeepMind view buttons plus their controller entries are hidden on phones. Check phone with CDP: `Emulation.setDeviceMetricsOverride` 390x844 + `setTouchEmulationEnabled`, and listen for `Runtime.exceptionThrown`.
- **Hardware keyboard on the main page:** picking Roland Juno-106 or Behringer DeepMind in the controller list calls `hardwareConnect` (Web MIDI with sysex). Notes work as before and the faders (Juno SysEx / DeepMind NRPN) now move the normal controls; they no longer force a view on. Receive ON/OFF is the link panel's button.
- **Dub Stabs pruned:** the 13 stabs that came before the Dark Pluck family (Dub Chord … Wide Triad) were deleted, 16 new pluck-family patches added (Moss … Haze Pluck). The app opens with the same sound as before; `Basic stab` now copies the first remaining stab (`Object.keys(DUB_STABS)[0]`). Generator backup before the change: `tools/dub_patches.backup5.py`, `tools/trims.backup5.json` (tools/ is gitignored).
- **Bigger text (desktop):** the panel used to be ~2700 px wide and was scaled to ~0.5 to fit the window, so the text was ~6 px. Now the rows wrap inside a fixed `PANEL_W=1560` (see `lockWidth`), desktop font sizes are 1.25x, `.sl` is 64 px wide, and the page scrolls vertically. Effective label size: ~15 px at 1728 wide, ~12.6 px at 1280. Phone CSS (`.phone` rules) is untouched.
- **Mac app:** opens full screen (`fullscreen:true`) and skips "CLICK / TAP TO START" (`autoplayPolicy: no-user-gesture-required`; index.html hides `#start` when the user agent has `Electron/`).
- **Sequencer keyboard edit:** Tab (or the EDIT button) turns it on. Arrows move the cursor, piano keys write the note and advance, Up/Down nudge pitch, Enter = off/on/accent, Backspace clears, `/` opens the harmonic suggestions, digits 1-9 pick one, Esc leaves. Mouse suggestions unchanged.
- **Text size control (replaces the fixed-width idea above):** header `Fit  A-  A+` and the `-` / `=` keys. Level 0 = Fit: the whole app on one screen (`autoFit` picks the panel width 1800-3200 that gives the biggest scale, checked across normal / Juno / DeepMind views; ~7.7 px text on a 1728x1084 window). Levels 1-4 use fixed panel widths 1900 / 1560 / 1300 / 1100 (text ~14 / 17 / 20 / 24 px) and the page scrolls. Choice is remembered in localStorage `dubChords106.size`. Phone ignores it.
- **Sizing reverted:** the bigger-text / Fit / A- A+ experiment (commits 2fb0448, ca24cc2) was undone at the user's request; the page is scaled to the window width as before (natural width ~2776). Kept from that work: sequencer keyboard edit (Tab), Mac app full screen, no start tap on the Mac. The earlier HANDOFF lines about PANEL_W / text size levels no longer apply. Copy of the big-text version: not kept in git except in those two commits.
- **Help text under the keyboard** is hidden by default; the ? button in the header (next to the title) toggles it (class showhelp on body). Phone unchanged.
- **Phone keyboard:** one octave + top C (13 keys) when the phone is upright, two octaves (25) sideways; rebuilt on resize (`keysFor`, `buildKeys`). Desktop stays 37.
- **Juno view no longer switches delay / reverb off** (your sends stay as they are); the note text says so.
- **Edit mode note names:** while keyboard edit is on (body.editing) the step note names are bigger, the cursor step's is biggest and blue, off steps dimmed.
- **MIDI keyboard into the sequencer:** in keyboard edit mode (Tab) a MIDI note-on writes into the cursor step (`seqEditNote`, shared with the computer piano keys), velocity 110+ makes it an accent, then the cursor moves on. Outside edit mode MIDI plays live as before. VCI-400 pads go through the same path.
- **Dub Stabs list order** is newest first (reggae stabs, then Moss..Haze Pluck, then the rest) via `stabOrder`; `DUB_STABS` key order unchanged so the start-up stab is still Dark Pluck.
- **USER tab no longer loads the first saved patch when opened** (it used to wipe a just-randomized sound before it could be saved); picking from the list or Load still loads.
- **Mac app CPU readout** next to the level meter: CPU (share of one core, whole app), MEM, VOICES. Page asks the app through `desktop/preload.js` (`window.dubMetrics.get()`, main.js `dub-metrics` handler; preload added to package.json files). Web / phone show nothing. Idea not built: glitch light for web / phone.
- **Leaving Juno / DeepMind view keeps the sliders** (no more restoring the pre-view patch). Entering a view still snaps values to what that hardware can do (Juno 7-bit steps, 4-position HPF, one envelope).
- **Fixed: dropdowns in Juno / DeepMind view did nothing** (delay mode, times, voice, LFO shape, sub wave...): the panel's input listener ran junoSync() on the select's input event, before its change event, which put the old value back. Now it skips selects, and the select's change handler syncs itself.
- **Backup / sync of everything:** one JSON file (patches + sequencer pattern + MIDI map + rec length; `syncBundle`). Mac app keeps it in iCloud Drive/Dub Chords/dub-chords-backup.json (falls back to ~/Documents/Dub Chords; env DUB_SYNC_DIR overrides, used for tests) via preload `dubSync` + main.js handlers. Start-up: patches missing locally are added (never overwrites or deletes), a newer sequencer / MIDI map file replaces local once (one reload, `dubChords106.syncStamp`); every save backs up after 1.5 s. Deleting a patch does not delete it from other devices' copies. Web / phone: the download button now exports the full bundle and Import (Files app) reads it, asking before replacing the sequencer / MIDI map. Not real iCloud sync (CloudKit needs a paid developer account).
- **KEYS tab (24 electric pianos)**, source in tools/dub_patches.py (`ks()`, `KEYS`; `python3 tools/apply_banks.py` rewrites the DUB_STABS..DUB_KEYS block; trims via tools/trim_new.py, which now also levels K patches). Rhodes (Mk I, Suitcase, Bark, Mellow, Bell Tine, Stage 73, Dub, Lofi Tape, Neo Soul, Lovers, Balearic), Wurlitzer (200A, Bark, Tremolo, Dub Chop, Pianet Soft), DX-style (Tines, Bell, Silk), Electric Grand, 2 Clavs, Vibes Motor, Music Box Tine. Built from research (Rhodes = tine over tonebar + bark; Wurli = reed/odd harmonics; DX EP = 14x FM modulator with short envelope; clav = plucked string through pickups); the engine has no FM and no tremolo-to-volume so tremolo patches move the filter. Unverified by ear.
- **Organs added:** KEYS tab: DX Organ, DX Perc Organ, DX Pipe Organ, DX Jazz Organ, DX Rock Organ (additive sines at pipe lengths, sub = 16') and House Organ + House Organ Stab; BASS tab: House Organ Bass (the Show Me Love style organ, built from the published recipe, not from any factory data). KEYS now 31 patches.
- **House organ redone (dry / hollow):** House Organ, House Organ Reed, House Organ Stab (KEYS) and House Organ Bass (BASS) are now square / narrow-pulse based with no chorus and almost no reverb, because the original is a looped organ recording on a Korg M1 (sample based, not FM) and a chorused triangle recipe did not sound like it. Still an imitation, tuned without hearing it; KEYS = 32 patches.
- **KEYS warmer:** most KEYS patches have VCF freq x0.72 and HPF x0.8 (min 60) applied in tools/dub_patches.py (`KEYS_BRIGHT` lists the ones left bright: DX Tines, DX Bell EP, Music Box Tine, Rhodes Bell Tine, both Clavs, Vibes Motor); re-leveled.
- **House organs warmer again:** KEYS House Organ / Reed / Stab fc = 1325 / 1613 / 1498 (x0.8 on top of the keys warm-up); House Organ Bass (BASS bank, which the keys warm-up did not cover) fc 950 -> 684.
- **House organs at ~500 Hz VCF:** House Organ 500, Reed 560, Stab 520 (KEYS), House Organ Bass 500 (BASS), set explicitly in tools/dub_patches.py.
- **Dub Stabs warmer:** 32 stabs whose VCF was above 400 Hz now have fc x0.72 and HPF x0.8 (min 40), re-leveled; Dark Pluck family and other dark ones unchanged (so the start-up stab is the same), clavs / Radio Stab / Dancehall Digital kept bright (`STABS_BRIGHT`, `STABS_WARMED` in tools/dub_patches.py).
- **Dub Stabs decay:** every stab has amp decay (aD) of at least 1.5 s (50% of the D slider, which runs 0.01-3 s), set in tools/dub_patches.py (`STAB_DECAY_MIN`); filter decay (fD) not touched; all 81 re-leveled. This includes the start-up stab (Dark Pluck), so the opening sound rings longer than before.
