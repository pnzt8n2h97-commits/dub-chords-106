# Dub Chords 106: handoff notes

Single-file Web Audio synth (`index.html`, no dependencies). Juno-106-style panel, dub-techno chord engine, arpeggiator + smart groove maker. This file is the **sound reference**: any port (Electron/Tauri standalone, JUCE/Faust AU) should be A/B'd against it.

## START HERE: where everything stands (updated 16 Nov 2026)
Read this, then CLAUDE.md "What already exists", then IDEAS.md (newest dated section first). Older sections below are history.

| Thing | State | Has the latest sound/features? |
|---|---|---|
| **Web app** (`index.html`, source of truth) | **Both sites live on `main` de0d85c (16 Nov), with the owner-approved layout fix (12b810f):** dub-chords.vercel.app (auto-deploy) and dub-chords-106.vercel.app (`dpl_47HpbBetRgwrM3LPRhp78fpkvWnT`). **Before any deploy: git fetch, deploy only a sha containing origin/main's tip.** Includes MIDI out, slots A-D + SONG, voicing, Human, launch extras, Studio rack effects, probability / ratchets, Euclid + progression picker. **Web Analytics ON in both projects (16 Nov)**, see the newest section at the bottom. | Yes |
| **GitHub** `main` | **15 Nov: branch claude/keen-edison-x9zccc (MIDI out, slots A-D + SONG, voicing, Human) fast-forwarded into `main` at 38f0aff on the owner's order; the old main (bb32f27) is kept as `backup/main-before-15nov-batch`. `dub-chords` auto-deploys; `dub-chords-106` deployed from main 52ac7de the same day (production READY).** Everything committed and pushed. No side branch holds unmerged work (`version/*`, `backup/*` are old snapshots from 8-12 Nov; keep them). | Yes |
| **Mac app** (`desktop/`, Electron) | Exists, works. `npm run dist` (this Mac's chip) or `npm run dist:universal` (Apple Silicon + Intel, set up 14 Nov, never built yet). | **No** until rebuilt (`npm run sync` then build) |
| **Linux app** (`desktop/`, same Electron code) | `npm run dist:linux` -> one `.AppImage` file (x86_64), double-click to run, backups in `~/Documents/Dub Chords`. Tested under Xvfb 14 Nov. Not made: ARM64, .deb, Ableton Link bridge, auto-update. | **No** until rebuilt |
| **AU/VST plugin** | **Mac only.** Working copy on the owner's Mac (`~/Desktop/dub-chords-plugin`). GitHub repo **`pnzt8n2h97-commits/dub-chords-106-plugin`** exists (private) but was last pushed 12 Nov, so it is behind the Mac copy (e.g. d40a946 from 13 Nov not pushed). auval PASS. | **No**: still 64 steps; no o1s/o2s/o3s, poly-mod, new reverb IR, Shimmer/Lush, looper stretch, 15 Nov changes |
| **Linux plugin** (VST3/LV2/CLAP) | **Does not exist, never planned.** See IDEAS.md "Apps and plugin". | - |
| **Windows app** | Not built (Electron could do it with an electron-builder target). | - |

**Tested by measurement only (headless Chromium), never by ear or on a real iPhone:** Echo styles (15 Nov), Bright Chord Stabs (15 Nov), loop/tempo pivot fix (15 Nov), phone scroll fix (15 Nov), Tape delay (stronger tuning), looper time stretch, 10 Poly-Mod presets, new reverb, Shimmer/Lush, Classic Pads, background audio on iPhone, sequencer playback past step 64.

**Waiting on the owner:** confirm on the iPhone that claps sit on the loop again (re-record the loop if it was made after 15 Nov ~11:00 UTC with the short-lived tight claps); listen to the list above; buy dubchords106.com; decide the phone layout for the REC | LOOP bar and FX displays; push the Mac plugin copy to GitHub (`dub-chords-106-plugin`) so it is current; owner wants **Windows VST3 + Linux VST3** alongside the Mac AU/VST3 (15 Nov), plan in IDEAS.md "Apps and plugin".

**Next session, in this order (agreed 15 Nov 2026, owner moving to the terminal on the Mac):**
1. Owner checks on iPhone: claps sit on the loop after tempo changes (fully close/reopen the app; re-record loops made 15 Nov ~11-12 UTC); phone scroll feels right.
2. ~~Small fixes~~ DONE 15 Nov, live on both sites (3a81963) (see "Reverb rebuild + late steps" at the bottom).
3. Hardware (owner keen, 15 Nov): M-VAVE FM-1 "Dub Chords" firmware and Akai MPC plugin / .xpm export - see IDEAS.md "Hardware platforms" (FM-1 screen mock-up approved as the starting design: docs/fm1-mockup.png). Needs: owner buys an FM-1; the shared C++ engine from the Mac plugin.
3b. Plugins: Mac AU/VST3 stays on the Mac (see IDEAS.md "Apps and plugin"); owner pushes the Mac plugin copy, then Linux + Windows VST3.
4. Owner listening session for the measured-only sounds (list above).
5. **Effects redesign: every effect to look like a premium plug-in** (owner wants it). Mock-ups A Studio rack / B Vintage hardware (VU needles) / C Graph-first / D Phone: **https://claude.ai/artifact/TwvdXYPU8G49E1jX4AtNA3** (15 Nov). **Owner chose A Studio rack (15 Nov 2026).** Details and what already exists: IDEAS.md "Effects redesign".
**PLAN for the Mac terminal session: see the last section of this file, "Plan for the Mac terminal session (15 Nov 2026)".**
**Mock-ups and designs live on claude.ai as artifacts, not in the repo.** When the owner mentions a mock-up, run the Artifact tool's `list` action before saying it doesn't exist.
**Tests:** `tests/` (README there): smoke, loop vs tempo, phone scroll, drums no strum, clap render. Run before deploying timing / looper / phone / drum changes.

**How to deploy:** see "Deploying the web app" below (push `main` -> `dub-chords` auto-deploys; deploy `dub-chords-106` from GitHub). Notes-only changes (.md) need no deploy; Vercel never publishes them.

### Original goals (6 Nov), for history
1. Standalone app: done (Mac app, then Linux app).
2. MIDI clock sync: done (`clockMsg`/`clockTick`; Ableton Link through `desktop/bridge/` on Mac).
3. AU/VST3 plugin: done for Mac (local repo); behind the web app (see table).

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
- MIDI in: `onMidi` (notes, bend, CC1, CC64). MIDI clock in is handled by `clockMsg`/`clockTick` (tempo, Start/Stop, arp and delay follow it).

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
- **Patch change cuts the old effect tails** (`fxFlush()`, called by every patch picker, the arrows and the USER list): delay output muted and feedback stopped for one delay time (+0.1 s, max 2.5 s), reverb faded out with its impulse response swapped, then both come back. Measured: old echoes after a switch drop from about -33 dB to -82 dB. Randomize / view switches do not flush.
- **MOTION tab (24 moving sounds):** source in tools/dub_patches.py (`mv()`, `MOTION`); trim_new.py levels M patches; tab wiring like KEYS (motSel / DUB_MOTION). Researched principles: resonance makes filter sweeps audible, filter envelope = one-shot "juu-wapp" (attack opens, decay closes), single LFO to filter / pitch / PWM (slow = breathe, fast = wobble, square = stutter, saw = ramps), layered detune + chorus for width, negative envelope amount = reversed sweep. Measured movement (spectral centroid swing): sweeps 3-9x, LFO filter patches 1.5-3x, pad drifts 1.3-2x. Single LFO, no wavetable, so no true Omnisphere-style morphing.
- **Bug sweep (2026-10-22):** all 290 patches load, sound and stay under clipping; layouts checked 320-1920 px; corrupt/hostile storage and imports survive. Fixed: a stored MIDI-map entry like '__proto__' crashed start-up (ctl lookups now own-keys only); VOICES readout counted finished notes (now allVoices.size); Mac window refuses new windows and non-file navigation. Known, left alone: 3 old Juno patches (Bell Keys o2o=3, Hat Tick hpf 3000, Dub Shaker hpf 2000) sit outside their slider range (they sound as intended, the slider just pins at its end).
- **AUTO preview button** next to the patch counter (id autoPrev, key dubChords106.autoPreview): off by default; when on, stepping patches (arrows, [ ], new tab) plays a note. Off = silent stepping.
- **Safety limiter** (n.limPre/n.lim/n.limPost, after the compressor): below 0.9 untouched, peaks above it rounded toward 1.0. Fixes digital clipping crackle: with Chords on and 3 keys, Submarine peaked 1.34, Dub Sub 1.15, Organ Fog 1.12, Synth Bass 1 1.09, Growl Bass 1.00 (now all <= 1.0). Chrome playbackStats showed 0 underruns on all 290 patches, so the crackle was clipping, not CPU.
- **PACK (sample pack)** next to REC: plays the current sound note by note straight to the voices (arp and sequencer must be off), records from the REC tap (after compressor + limiter), zips 24-bit stereo WAVs with the root note in a smpl chunk, named Name_C3.wav (C3=60), plus an SFZ map and README. Options: range, spacing, hold, effects (as heard / dry). Real time; one shared gain (peak -1 dB). zipStore() = uncompressed zip, no library. Whole-tab packs and MPC .xpm/.xpn NOT built (need a keygroup template from the user's MPC; see memory sample-pack-mpc-plan).
- **Phone: sequencer pinned** at the top while scrolling (CSS sticky); once its own place has scrolled out it shrinks to PLAY + step pads (class compact, margin keeps the page from jumping).
- **Simple view button** on computers (header, same button as Phone view/Full view): the phone layout in its landscape form, filling the window width (25-key keyboard, folded panels, pinned sequencer); html.simple class; remembered via dubChords106.view = phone.
- **ENVELOPE MANIAC patches live INSIDE the MOTION tab** (24, first in the list; Motion now has 48; there is no separate tab). Source tools/dub_patches.py (`em()`, `ENVMAN`); the generator prints ENVMAN first (trims prefix E), then MOTION (prefix M), all into DUB_MOTION. Long pads and sound design driven by the envelopes: slow filter open-and-close (up to 3 s attack, 4 s decay), reversed (negative) amounts, filter opening on release, high-resonance vowels, LFO on top, plus one-shot delay cannons. Measured brightness swing 5-13x on the sweeps.

- **Juno view in Simple view on a computer:** the whole Juno panel sits on ONE line (html.simple CSS, 'JUNO ONE LINE' block), HPF label shortened to 'HPF', darker panel look, and junoFit() zooms the panel down to the window width if it would not fit (resize and on switching views). iPhones keep the stacked wrapping layout; DeepMind view is unchanged (still wraps); the Juno MIDI-link box stays hidden in Simple view.

- **Step edit with the on-screen keyboard:** while EDIT is on, touching (or clicking) an on-screen key writes the note into the cursor step (same as computer keys / MIDI) instead of only playing it. On phones the button reads EDIT and stays visible in the compact pinned bar while editing.

- **Simple view on a computer now FILLS the screen (simpleFit):** the whole phone layout is scaled with CSS zoom on the body, as large as it can be while everything (pinned sequencer, panels, keyboard) still fits without scrolling; from 0.5x up to ~innerWidth/760. Re-fits on resize, on every click/change (opening a panel makes it zoom down), and after the Juno one-line panel's own junoFit (measured inside the search). Phones are untouched (class 'simple' only on non-phone devices). Needs the standardized CSS zoom (Chrome/Electron/current Safari/Firefox).

- **Full screen button after switching views:** the button's show/hide decision (installed app vs tab) is now re-made after load (800 ms, 2.5 s), on display-mode changes and on pageshow. Before, a tab that still reported display-mode 'fullscreen' for a moment right after the view-switch reload hid the button for good. Installed apps (standalone) still hide it.

- **TRANSPOSE in the step sequencer:** − / + next to OCT move every step (on or off) one scale degree up or down (one semitone in a chromatic mode), clamped to the sequencer range. REC records the sequencer output as usual.

- **UNDO (everything):** the button sits in the sequencer bar beside EDIT (also in the compact phone bar), plus Ctrl/Cmd+Z on a computer (not while typing in a text box). Every change to the sound, the arp/groove or the sequencer is kept once it settles (500 ms without change, so one knob drag is one step), up to 30 steps. Built on snapshot() / loadSnapshot(); the snapshot is checked every 150 ms. Not in the undo: PACK options, AUTO, MIDI map, the view. Redo: none.

- **Pinned phone sequencer under the notch (home screen app):** the sticky bar now sticks at env(safe-area-inset-top) instead of 0, so PLAY/EDIT/UNDO are not hidden under the status bar and notch when the app is opened from the home screen (black-translucent status bar). Tested with a simulated 59 px top inset.

- **FLANGER (BPM aware), off by default:** new Effects section after Reverb (desktop row B; phone Effects card). AudioWorklet 'dub-flanger' (stereo, 0.3-7.3 ms swept delay, feedback -0.9..0.9 with a hard clamp) as a wet path beside a new dry gain n.flDry (n.bus -> flDry -> master; exactly 1 when off, so the sound is unchanged). Sync: Free (Rate Hz) or 1/4 .. 8 bars, one up-and-back sweep per note length, phase locked to beatAnchor (re-sent every 500 ms and on tempo change via updDelay). Keys flSync/flRate/flDepth/flFb/flMix are in PERF, so the flanger survives patch changes; FLANGER ON restores Mix .6. Sends to delay/reverb stay pre-flanger. If the worklet can't load, the section is there but silent.

- **Flanger / Phaser (update):** the section is now 'Flanger / Phaser' with a Type switch (default Phaser), and the on/off button says SWEEP. Phaser = 6 swept first-order all-pass stages per side (150 Hz up to ~5 kHz by Depth) with feedback, in the same 'dub-flanger' worklet. The effect now sits BEFORE the delay and reverb: n.bus -> flDry (+ flNode -> flWet) -> n.post -> master, dSend and rSend. Off = flDry 1 and n.post 1, so the signal into master and both sends is unchanged. flMode is in PERF too.

- **Flanger / Phaser tamed (audible by default):** SWEEP ON now jumps to Mix 1 (square-root mix curve, 50/50 at Mix 1). Smooth raised-cosine sweep (slows at both ends) for both types. Phaser 200 Hz up to ~2.3 kHz (Depth 0.8 default); flanger 0.3-5 ms. Feedback limited to -0.7..0.7 (default 0.45), Rate 0.05-2 Hz, Sync default 1 bar. Measured on steady tones at the ON defaults: 11-18 dB dips as the sweep passes; worst peak 0.96 on loud bass chords at full depth/feedback/mix (limiter after). Test note: on a fresh throwaway profile with an older DUB_SYNC_DIR backup, the Mac app reloads the page once at start-up (newer extras), which can swallow a click made in the first seconds.

- **Full view on a computer: keyboard fills the spare height.** fit() still scales to the width (as before); any room left below (full screen on a 16:10 MacBook left ~180 px empty) goes to the keyboard via the --kbH CSS variable (white keys up to 160+260 px natural, black keys 61% of that). Tried reshaping the panel (tools row on two lines, fit width + height): it gained only ~2-10% text size on a MacBook and made 16:9 screens smaller, so it was dropped. The sequencer hint text now shows only with the ? help.

- **Big dropdowns on computers:** a capture-phase mousedown on any <select> (not on DEVICE_PHONE) opens #bigPick, a full-size list (20 px items, titled with the control's label) instead of the native popup, which inherits the shrunken Full-view type (~6 px on a MacBook). Picking sets sel.value and fires input + change, so every existing onchange works unchanged. Esc / backdrop closes; arrows move; keys typed in it never play notes. Keyboard-focused selects still use the browser's own behaviour.

- **Vestax lights when picked by hand:** choosing 'Vestax VCI-400' in the controller list runs vciGreet() (enables MIDI first if needed, then vciHello()). Picking it again while it's already selected also lights it, via a 'reselect' event the big dropdown fires when the same item is chosen. Auto-detect still runs its own sweep once.

- **MIDI input + channel pickers** (MIDI panel): 'All inputs' or one device (kept by name, shown '(not connected)' when unplugged) and 'Omni' or channel 1-16; localStorage dubChords106.midiIn / .midiCh. midiPass() in onMidi runs after clock (F8-FF) and SysEx, so tempo sync and the Juno link always listen to everything; a DeepMind's NRPN still reaches dmRecvCC. The channel filter is ignored with the Vestax VCI-400 setup (its pads use channels 3-6). Changing either releases held notes.

- **Quick auto-map + Impulse / MPC:** CC_TEMPLATES impulse and mpc have quick:true and an empty map; auto-detected by name (/impulse/i, /\bmpc\b/i). In onMidi, the first new CCs (not already mapped, not CC1 / CC64 / >=120, not during MIDI Learn) are assigned in QUICK_LIST order: fc, fq, famt, aA, aD, aS, aR, lfoR; saved like any map. quickHold keeps the assignment message on screen for 2.5 s. Launchkey Mini MK3 now maps its 8 pots to fc, fq, famt, ADSR, delay send; KeyStep Pro's 5 knobs to fc, fq, famt, attack, release. Impulse / MPC pad lights: no documented way, not built.
- Quick auto-map is silent: the note line only says '<device> ready'; each knob's own readout shows what it controls. MIDI Learn changes any of them.
- **Impulse screen hello:** impulseHello() sends F0 00 20 29 67 08 'DUB CHORDS' F7 (text display, from the reverse-engineered alsa-novation-impulse driver; unofficial, untested on hardware) to every output named Impulse, on detect, on picking it, and on picking it again. Needs SysEx permission (uses the Juno link's access if it has SysEx, else asks); refused = silently skipped.
- **M-VAVE FM-1 (MIDI only):** CC_TEMPLATES.fm1 (quick auto-map, like Impulse / MPC), detected by /\bfm[\s-]?1\b/i (not other M-VAVE products). Its keyboard plays the synth; nothing is sent to it.

- **Full view with Juno / DeepMind on = the Simple-view one-line look + folding:** <html> gets 'jline' (one-line panel styling; also always on in Simple view on a computer) and 'jfold' (Full view only) via updJline() from junoPanel / dmPanel. DeepMind is one line too (html.jline body.dm .jpanel.jdm nowrap). jfold folds every visible #rowC section and the Juno / DeepMind link box to its title; clicking a title toggles .open and re-fits. REC / PACK and the keyboard always stay. In Full view junoFit() measures the panel's content (width:max-content) and zooms it UP (to 1.8x) to fill the width while the page still fits the height (binary search with fit()). lockWidth measures without jline/jfold. Keyboard fill cap raised to 560 px natural, so the folded layout has no empty strip.
- **MIDI on at start:** the Mac app (Electron UA) calls enableMidi() at load; the web version does too when navigator.permissions.query({name:'midi'}) is already 'granted' (no surprise prompt). detectController: if your saved / chosen setup matches a newly seen device, it says '"<name>" connected' and runs its hello (Vestax sweep, Impulse screen text) instead of skipping it.
- **Hello on every re-plug:** detectController drops unplugged inputs (state !== 'connected') from seenIn, so a re-plugged controller is new again. greetSoon() waits 400 ms (the output port can appear after the input), clears vciLit, then runs the Vestax sweep / Impulse text.
- **A hello for every controller:** deviceHello(tpl) always runs screenHello() (a sweep across the on-screen keys) plus device lights where reachable: Vestax (tested), Impulse screen text, Launchkey MK3 / Mini MK3 (DAW mode 9F 0C 7F, Session pads 96-103 / 112-119 ch1 velocity = palette colour, then dark and 9F 0C 00), MiniLab 3 (temporary pad RGB SysEx, sent for user / Arturia / DAW modes, then black), nanoKONTROL2 (CC 127/0 on solo / mute / rec; only shows with LED Mode External). Runs on detect, re-plug, saved-device connect, picking and re-picking. All but the Vestax are untested on hardware.
- **NI Maschine (MIDI mode):** CC_TEMPLATES.maschine (quick auto-map), detected by /maschine/i; on-screen hello only (NI's light protocol is private).

- **Main full view redesign (computer, Juno / DeepMind off):** row A = synth (LFO, PWM, DCO 1-3, Sub / Noise, HPF, VCF, Filter env, VCA env), row B = effects (Chorus, Dub delay, Reverb, Flanger / Phaser, plus Sidechain moved in by placeSections; it goes back to row C for Juno / DeepMind view). Both are Juno-style panels (html.jfold:not(.jline) rules) with ONE zoom from mainFit(): as big as fills the grid width while the page fits the screen height; row B is spread (space-between) to the same width. jfold is now always on in the full view, so row C (Voice, Tune, Bender, Mod wheel, Out, Arp / Groove, MIDI, Audio out) folds to click-to-open titles; opening one re-runs mainFit. lockWidth measures without jline / jfold / zoom, then mainFit.
- **Presets tab: 5 'Exclusive' patches** showing what this engine does beyond a Juno-106: Supersaw Stack (3 saws, detuned + octave, sub), Split Envelopes (filter pluck, ringing amp), Octave Organ (sine / triangle / square in octaves, vibrato, chorus I+II), Reverse Bloom (negative filter env, slow amp swell), Quake Bass (two osc an octave down, sine sub, noise). Levelled to about -18 to -20 dB RMS on a chord, like the other presets.
- **Leaving Juno / DeepMind view puts the patch back:** junoApply / dmApply record what the view set (V.applied = viewSnap(V.base)); on leaving, viewRestore() returns every control that still matches what the view set to the patch's own value, while controls the player moved in the view keep their setting. Changing patch inside a view updates base and applied. Checked on all 319 patches in every bank (Juno, DeepMind, Juno -> DeepMind): all identical afterwards.
- **Juno view Gate trick:** junoTranslate gives the single ADSR to the FILTER and sets VCA = Gate when the patch's filter envelope is the point (split envelopes, |famt| >= 1, filter sustain well below amp or much faster decay) and the volume just opens and holds (aA <= 0.05, aS >= 0.6). Otherwise the ADSR follows the amp as before. 38 of 319 patches use it (incl. Split Envelopes, Supersaw Stack, Quake Bass); Reverse Bloom (slow swell) does not. The note line says what was dropped.

## Using it with a DAW (state 2026-11-06)
- Audio: Audio out panel -> BlackHole 2ch (works in the Mac app and Chrome via setSinkId); verified signal arrives, not yet tested into Logic / GarageBand / Ableton.
- Notes / CC in: DAW MIDI track -> IAC Driver -> synth MIDI input. Tempo + Start/Stop in: DAW MIDI clock, or Ableton Link through `desktop/bridge/link_clock.py` (aalink -> virtual port "Dub Chords Link Clock"). The synth itself has no Link code. GarageBand sends neither clock nor Link.
- No general MIDI note out yet (only VCI-400 / controller LEDs and Juno / DeepMind SysEx). Planned: output picker + channel, hook in `makeVoice`, timestamped sends, panic, block same port as input; optional clock out. Also planned: Sync source setting (Off / MIDI clock / Link), Link in the Mac app.
- AU / VST3 plugin: not planned for now; it would be a C++ (JUCE) rewrite of the DSP. (UPDATE: it was built later, Mac only, local repo; see START HERE.)

## Deploying the web app (2026-11-12)
- UPDATE 2026-11-14: pushing to `main` now deploys `dub-chords` automatically (Git-linked). `dub-chords-106` does not auto-deploy; deploy it from GitHub (Vercel create_deployment with gitSource main). `vercel.json` copies only the 7 site files into `public/` and serves that, so HANDOFF.md, IDEAS.md and desktop/ are never published. Changes must land on `main`, not a side branch.
- (Older note) `git push` does NOT deploy. `vercel --prod` from the repo root fails: `desktop/` (Electron build) is over Vercel's 100 MB file limit.
- Deploy from a temp folder holding only `index.html`, `drum-samples.js`, `sw.js`, `manifest.webmanifest`, `icons/`. For now deploy to BOTH Vercel projects: `dub-chords` (the repo's `.vercel` link, dub-chords.vercel.app) and `dub-chords-106` (`vercel link --yes --project dub-chords-106`, dub-chords-106.vercel.app).
- After a deploy the iPhone may show an old copy until the app/tab is fully closed and reopened.
- Phone layout: only the shrunk (.compact) sequencer bar is sticky. The full sequencer used to be sticky too, and with the sticky keyboard it covered the whole iPhone screen, so the Scale row could not be reached (fixed 97228ee, live on both).

## Keys light up for every sounding note (2026-11-13)
- Block "KEYS LIGHT UP" before `// ---------- playing`: once per frame, reads `liveNotes` (sequencer, arp, chords, MIDI in, touches) and puts `.lit` on those keys from note start to release (min 90 ms); notes off-screen light the same note name in the nearest visible octave. Separate from `.act` (press highlight). The clip code is untouched by this.

## Share link + 10-second clip (2026-11-13)
- Header buttons **Share** and **Clip 10s** (`#shareBtn`, `#clipBtn`); code is one block in `index.html` just before the `rotateHint` line ("SHARE + CLIP").
- Share: `sharePayload()` = only controls that differ from `DEFAULTS` + chordOn + arp groove + sequencer pattern (up to its length) + view, JSON, deflate-raw (CompressionStream) then base64url in `#p=`. Typical link about 700 characters. Uses the phone share sheet when there is one, else copies, else shows a box to copy from.
- Opening a link: `openShared()` loads it through `cleanPatch` + `loadSnapshot`, sets `window.__noSession` (the visitor's own saved session is not overwritten), and turns the existing `#start` screen into "TAP TO PLAY"; tapping starts audio and the sequencer.
- Clip: tap on the analyser (after limiter) into a `MediaStreamDestination`, a 720x1280 canvas (scope, spectrum, preset name, BPM, progress, site address) via `captureStream(30)`, `MediaRecorder` 10 s. mp4 (H.264/AAC) in current Chrome and Safari, else webm. Starts the sequencer if it is stopped and begins when sound appears; stops it again afterwards. Result shows a preview with Share / Download.
- Phones: the clip redraws the phone panel (`drawPhonePanel`: step pads with playhead, four knobs, keys that sound) from the live page, because iOS has no tab capture.
- Computers: the clip asks "share this tab" (getDisplayMedia, preferCurrentTab) and films the real synth panel into the middle of the frame, spectrum under it. Phones (no tab capture) or a "no" keep the scope + spectrum design.
- Watermark address: the current host, or `dub-chords-106.vercel.app` when run from a file or localhost (`SITE`).
- Tested headless (Playwright): link round trip (bpm + a knob), start screen, 10 s clip with audio. Not tested: real iPhone share sheet, Instagram in-app browser (MediaRecorder may be missing there; the clip button then says to open the page in the browser).

## Session 2026-11-14 (all live on both Vercel projects, pushed to GitHub up to ba8f857)
- **Looper** saves to IndexedDB (lpPersist / lpRestore) and the Phone/Full view button resumes it (sessionStorage `dubChords106.viewSwitch`, start screen says TAP TO CONTINUE on iPhone). Rides + Rides Kit, Big-view tempo-box fix.
- **Big view text size:** header A- / A+ and the `-` / `=` keys (SIZE_Z 80%-175%, `setSize`, localStorage `dubChords106.sizeLvl`). A level narrows the panel to PANEL_W/z and lets the scale go to 1.25*z. CSS `html.big:not(.phone)` rules make `.tg`, scope/meter, `.recbar` and the Juno/DeepMind panels wrap (no overflow at any size, checked 1440/1920/1024/820 wide, normal + Juno + DeepMind). Hidden on phones.
- **Sequencer snaps to the loop player:** seqTick starts step 1 at the loop's next cycle when a loop is playing; REC pressed while the pattern runs is ARMED (`seq.recArm`, button blinks, class `arm`) and starts at step 1.
- **"(synth)" drums** (DRUM_PATCH, drums built on the synth's own voice): Drum view macros Tune/Decay/Tone/Snap/Level now work on them (makeVoice `drumMacOn` wrapper; Drive unused). New SWEEP knob (pitch start, 0-24 st) in Drum view, stored per drum in `sdSweep` (localStorage `dubChords106.synthDrumSweep`, in syncKeys). Families: old drums / "(synth)" / "(voice)" - see memory note dub-chords-drum-families.
- **Phone bug (user's iPhone Safari):** works in Instagram's browser, not Safari; headless iPhone emulation could not reproduce it. Likely stale Safari site data (cleared via Settings > Apps > Safari > Advanced > Website Data). Not confirmed fixed; ask the user.
- Not done: Mac app (desktop/dist) rebuilt at c15db9b's page only, not at ba8f857; the plugin copy of these changes is local only (~/Desktop/dub-chords-plugin, uncommitted, AU installed + auval PASS, not heard in GarageBand).
- Backups: ~/Desktop/dub-chords-backup-2026-11-14-end-web and -plugin.

## Session 2026-11-13 late (all live on both Vercel projects, pushed)
- Fix: loading a non-drum demo while a "(synth)" drum was picked left the drum on, so every key played one note (demo loader now checks `drumPatch` too).
- `drum-samples.js` had never been deployed: sample drums (rides etc.) were silent and the service worker install failed (possible cause of the iPhone Safari problem, unconfirmed). Now in the deploy file list; SW cache bumped to v3.
- The 8 "(voice)" rides rebuilt from the ringing partials measured in the ride recordings (each partial = 2 slightly detuned sines; short noise only for the stick hit). Old ones sustained on filtered noise. Backup of the page before: ~/Desktop/dub-chords-index.html.bak-2026-11-13-before-ride-rebuild.
- Plugin (local repo, commit d40a946, not pushed): tone cap 4 -> 32, chain cap 12 -> 44 so it plays the new rides; AU installed, auval PASS, matches web within ~1-3 dB (DrumVoiceTest). Mac app rebuilt.
- Not heard yet: ask how the rides sound, and whether iPhone Safari works now.

## View switch without reload (2026-11-14)
- Phone/Simple <-> Full view (`viewBtn`, and the floating PHONE VIEW button) now switches in place: `PHONE` is a `let`, `phoneLayout(on)` moves panels between their rows and the phone cards (home markers are comment nodes), and labels/buttons are re-set by `seqEditLabel`, `jhpfLabel`, `ccTemplatesForView`, `shareBtnsForView`. No reload, so iPhone no longer asks for a tap and nothing resets.
- Old cause of the reset: after the reload, the carried sound was loaded and then `demoInit()` loaded Groove 04 over it. The CARRY_KEY / viewSwitch reload code is now unused but harmless.
- Backup of the page before: ~/Desktop/dub-chords-backup-2026-11-14-before-liveview.html
## Instagram link (2026-11-14)
`#igLink` (@dubchords106 → instagram.com/dubchords106) sits after the logo in the header on computers; on phones the PHONE branch moves it beside CLIP so it can be seen.

## Dark Rounded Keyboard (2026-11-14)
- New Keys-tab patch after Electric Grand (`DUB_KEYS['Dark Rounded Keyboard']`), from the user's written spec: one 8' saw, VCF 600 Hz at middle C with full keyboard tracking, Res 1.0, Env +0.3 oct, one shared ADSR 3 ms / 0.5 s / 0.55 / 1.2 s, no chorus, HPF Flat; delay 1/8 stereo, 12% fb, 6% send, 250 Hz-3 kHz; reverb 1.2 s, 20 ms pre-delay, 5 kHz damp, 9% send.
- Spec said cutoff 2/10; on our (estimated) Juno curve that is ~40 Hz, so 600 Hz was chosen by measurement (300 Hz was muffled). Level ~-23 dB RMS on a 7th chord, peak 0.19.
- Added by hand to index.html: if Keys are regenerated with tools/dub_patches.py on the Mac, add it there too or it will be lost.

## Dark Keys 06 demo (2026-11-14)
- New demo in the Demo menu: the Keys tab's Dark Rounded Keyboard patch (JUNO_BASE + DUB_KEYS) at 123 BPM, 20 steps of 1/8 (ten beats), gate 80%, swing 0.
- Chords (exact MIDI notes, all four on one trigger, every other 1/8): C 48 52 55 60 on steps 1/3/5, Dbmaj7 49 53 56 60 on 7/9/11, Cm/Eb 51 55 60 63 on 13/15/17/19. First hit of each chord accented.
- The sequencer's Steps menu now also offers 20.

## Resonant Motion Lead + Motion Lead 07 demo (2026-11-14)
- Keys tab patch after Dark Rounded Keyboard (`DUB_KEYS['Resonant Motion Lead']`), from the user's spec: one 8' saw, HPF Flat, VCF 500 Hz, Res 3.2, Env +2.4 oct, Kybd 0.5, shared ADSR 2 ms / 0.32 s / 0.2 / 0.2 s, triangle LFO 0.2 Hz -> cutoff 72 cents, Chorus I, delay dotted 1/8 stereo 30% fb 22% send 250 Hz-4.5 kHz, reverb 1.8 s / 25 ms / 6 kHz damp / 10%.
- Mapping: Res, Env, Kybd and LFO depth from the spec's x/10 on our Juno CC curves; the envelope uses the spec's time targets (the literal 4/10 decay would be 65 ms). The literal 4/10 cutoff is ~290 Hz; 500 Hz chosen (not yet heard by the user).
- Demo "Motion Lead 07": single notes, 32 steps of 1/16 at 128 BPM, gate 65%, no accents, key E minor pentatonic. Optional fifth layer (+7 semitones) not added. Level ~-29 dB RMS, peak 0.29 (Dark Keys 06: -28 dB, 0.22).
- Added by hand to index.html: if Keys are regenerated with tools/dub_patches.py on the Mac, add it there too.

## Resonant Rolling Lead + Rolling Lead 08 demo (2026-11-14)
- Keys tab patch after Resonant Motion Lead (`DUB_KEYS['Resonant Rolling Lead']`): two 8' saws 65% / 45%, second +5 cents, no chorus, HPF Flat, VCF 500 Hz, Res 1.8, Env +1.8 oct, Kybd 0.5, ADSR 3 ms / 0.32 s / 0.25 / 0.16 s, delay dotted 1/8 stereo 25% fb 20% send 250 Hz-4.5 kHz, reverb 1.5 s / 20 ms / 6 kHz / 8%.
- Demo "Rolling Lead 08": the user's supplied 2-bar melody (G# minor), single notes, 32 x 1/16 at 128 BPM, gate 45%, accents on steps 1 5 9 ... 29. The spec's softer steps (velocity 80) and its slow 16-bar cutoff sweep are not in it. Level ~-27 dB RMS, peak 0.26.
- Demo menu now: Groove 04, Demo 01, Bass 05, Dark Keys 06, Motion Lead 07, Rolling Lead 08, then the drum demos. Keep all of them when adding more (user's request).

## Xpander Supersaw + Xpander Chords 09 demo (2026-11-14)
- Keys tab patch after Resonant Rolling Lead (`DUB_KEYS['Xpander Supersaw']`): the sound of Sasha & Charlie May's "Xpander" chords (JP-8000 supersaw + Virus), not the riff. Three 8' saws -16 / 0 / +16 cents (55/55/45%) + Chorus II at 0.8 to fake the seven-saw stack, HPF 140 Hz Flat, VCF 1.4 kHz, Res 2.6, Env +1.3 oct, Kybd 0.4, filter ADSR 5 ms / 0.45 s / 0.4 / 0.4 s, amp 4 ms / 0.5 s / 0.75 / 0.45 s, triangle LFO 0.07 Hz -> cutoff 1100 cents (slow 8-bar-ish sweep), delay dotted 1/8 ping-pong 35% fb 22% send 300 Hz-4 kHz, reverb 4.5 s / 30 ms / 6.5 kHz / 30%. Built from what's known about the record (the YouTube breakdown itself couldn't be read). Unverified by ear.
- Demo "Xpander Chords 09": its own G minor progression Gm, Eb, Bb, F (half a bar each), 32 x 1/16 at 128 BPM, hits on steps 1/4/7 of each chord, gate 60%, first hit accented. Level ~-25 dB RMS, peak 0.44 (Rolling Lead 08: -25 dB, 0.33 in the same headless test).
- Added by hand to index.html: if Keys are regenerated with tools/dub_patches.py on the Mac, add it there too.
- v2 (same day, user: "good, but doesn't sound like Xpander" -> "darker / more filtered"): VCF 1.4 kHz -> 500 Hz, Res 2.6 -> 3, Env +1.3 -> +0.8 oct (5 ms / 0.4 s / 0.3), Kybd 0.4 -> 0.3, LFO depth 1100 -> 1800 cents (sweep tops out ~1.4 kHz), osc levels 62/62/50%, delay tone 4 -> 2.5 kHz, reverb damping 6.5 -> 4.5 kHz. Demo level ~-24.5 dB RMS, peak 0.52. v1 is commit aef2f79.
- v3 (user, with a screenshot): the patch now also sets Scale Natural minor, Key G, Size Triad, Free chord Fifth (`scale`, `rootKey`, `cSize`, `chType` in the patch), so picking it from the Keys tab or the demo gives that setup. Checked headless from a C major / 7th / Minor 7 start. Add to tools/dub_patches.py on the Mac too.

## Fix: REC with CHORDS on recorded single notes (2026-11-14)
- `seqRecNote` wrote only the pressed key into the step (`n:[midi]`), and steps with fixed notes play exactly those notes, so a chord played with CHORDS on came back as one note. It now writes `getNotes(midi)` (the chord actually heard; still the single key when the arpeggiator is on). Notes on the same step in the same pass still merge (max 8). Checked headless: E♭ key with Chords/Triad in G minor now records [63,67,70] (was [63]).
- Patterns recorded before this fix still hold single notes; re-record them.

## MIDI file import (2026-11-14)
- **MIDI IN** button in the sequencer bar (after CLEAR), plus drop a .mid anywhere on the page. `midiFileParse` (type 0/1 SMF, running status, note-on vel 0 = off, PPQ only; SMPTE refused) + `seqImportMidi`.
- Channel 10 (drums) skipped when there are other notes. Pattern starts on the bar of the first note. Notes starting together = one step's exact chord (`n`, max 8, loudest kept). Rate = coarsest of 1/4, 1/8, 1/16 where every onset is on the grid (off-grid playing rounds to 1/16); longer than 64 steps = cut to the first 64 (never squashed to a coarser rate). Note length -> HOLD (`l`, capped at the next chord); Gate = median length of the 1-step notes. Velocity 110+ = accent (unless every note is that loud). File's first tempo sets the BPM. Steps menu gets 40/56 added when needed. UNDO restores pattern and BPM (it's all in snapshot()).
- Messages show in a small toast (#seqMidiMsg). Tested headless: chords/skank file (1/8, accents, hold, 75 BPM), format-0 running-status melody (1/16, 128 BPM), 8-bar 16ths (cut to 64), garbage file (error), drag-drop, playback, undo, phone layout. Not in the Mac app until it's rebuilt. Export already existed before this: REC saves a .mid with the WAV (`encodeMidi`, recMid button); a REC .mid imports back as the same steps (round trip tested).

## Linux app (2026-11-14)
- `desktop/package.json`: `npm run dist:linux` builds `dist/Dub-Chords-106-<version>-x86_64.AppImage` (Electron, same main.js; sync now creates app/). publish: null (no auto-update), desktopName set. Tested under Xvfb: loads, MIDI IN present, Web MIDI available, backup sync writes ~/Documents/Dub Chords (DUB_SYNC_DIR in test). Not built: ARM64, .deb, the Link clock bridge for Linux. Mac build unchanged (`npm run dist`).

## Universal Mac build (2026-11-14, set up, not yet built)
- Mac app: `npm run dist:universal` in `desktop/` (on the Mac) makes one .dmg for Apple Silicon + Intel. Old `npm run dist` (--dir, this Mac's chip only) unchanged.
- Plugin (local repo, not in GitHub): build for both chips. CMake: `-DCMAKE_OSX_ARCHITECTURES="arm64;x86_64"`; Xcode/Projucer: Build Active Architecture Only = No for Release. Check with `lipo -archs <path>/Contents/MacOS/<name>` -> `x86_64 arm64`, then re-run auval. Rust engine: after launch, compiles universal too.

## Link previews + Vercel Web Analytics (2026-11-14)
- `<head>` now has a meta description, Open Graph tags and `twitter:card=summary_large_image`. Image `icons/og.png` (1200x630: title, tagline, crop of the LFO..SUB faders, made from a headless screenshot). URLs point at https://dub-chords-106.vercel.app (change og:url / og:image if a custom domain is added). `icons/` is already copied by vercel.json, so no build change.
- Vercel Web Analytics: inline script loads `/_vercel/insights/script.js` only on https and not in Electron (Mac/Linux app, plugin and file:// skip it). Needs Web Analytics switched on in each Vercel project's Analytics tab, otherwise the script 404s harmlessly.
- Tested: page loads in headless Chromium with no page errors; tags checked on the live deploy.

## Tape delay mode (2026-11-14)
- Fourth option in the delay Mode menu (main panel, Juno view, DeepMind view): **Tape**. Routing = Mono (left line, centred; Time R, R offset and Width do nothing).
- Each delay side now ends `hp -> clean -> sum` and `hp -> sat (tanh WaveShaper, 2x) -> wear (high shelf -2.5 dB at 2.8 kHz) -> tape -> sum`; `sum` feeds self / cross / out. `wob` (gain) feeds `del.delayTime` from three oscillators `nodes.dWow` (`TAPE_WOW`: 0.43 Hz 1 ms, 0.97 Hz 0.3 ms, 6.3 Hz 0.02 ms). `updDelay` sets clean 1 / tape 0 / wob 0 in the old modes (so they are unchanged) and 0 / 1 / 1 in Tape. Constants `TAPE_DRIVE=5` (clip ceiling 0.2), `TAPE_FB=1`.
- Old patches, share links and the randomizer never pick Tape by themselves; an older app version opening a Tape patch drops the unknown mode (`cleanPatch`).
- Tested (headless Chromium, analysers on `nodes.dOut` / `nodes.dSend`; note setters do not call `updDelay`, tests must): gains per mode as above; Tape at Feedbk 0.70 decays; Tape at 0.95 runs away and holds at about 0.14-0.17 peak for 25 s; `fxFlush` clears it; back to Ping-pong restores gains; menus show Tape on desktop and phone (390x844, touch) with no page errors. Wobble depth and the tone were not judged by ear.
- **Found, not changed:** in Mono / Stereo / Ping-pong, Feedbk above about 0.8 grows without limit (0.95: x1.2 per repeat, peak past 1.0 in ~9 s, also in the version before this change). Cause: the loop's low-pass and high-pass have the default Q (about +2 dB peak at the Tone frequency). Only the master limiter holds it. Delay Throw uses at least 0.88, so a held throw builds the same way.

## Tape Skank stab (2026-11-14)
- New Dub Stab **Tape Skank** (reggae organ skank: square + triangle an octave up + a little saw, short filter pluck, Tape delay at dotted 1/8, Feedbk 0.66, Tone 1900, Lo cut 220, light reverb). First entry in the Dub Stabs list (`stabOrder` puts it on top); `Object.keys(DUB_STABS)[0]` is still Dark Pluck, so the start-up sound is unchanged.
- It is added in index.html as `DUB_STABS['Tape Skank']=...` just before `stabOrder`, OUTSIDE the block that tools/apply_banks.py rewrites, because tools/ is not in git. If the generator's replace range reaches that line, add the patch to tools/dub_patches.py too or it will be lost.
- Tested headless: loads from the menu on desktop and phone with no page errors, sets Mode = Tape; dry level -19.9 dB RMS at `nodes.post` against Skank Organ -19.0 and Echo Skank -20.0 (same single note); echoes decay (peak 0.05 -> 0.003 over 6 s). Not judged by ear, not run through tools/trims.json.

## Tape delay made stronger (2026-11-14, later)
- The user could not hear Tape against Stereo on a phone. First version was too mild (drive 5, wobble 1 ms, high shelf -2.5 dB). Now: `TAPE_DRIVE=9` (clip ceiling 0.11), `TAPE_OUT=2.2` make-up on the left output only (outside the loop), wobble `TAPE_WOW` 0.43 Hz 2.2 ms / 1.1 Hz 0.6 ms / 6.3 Hz 0.06 ms (about 10 cents of drift per repeat plus a 6 Hz flutter), wear = low-pass 3 kHz then high-pass 120 Hz, both Q -3 dB so they add no loop gain. The earlier Tape section's numbers are superseded by these.
- Tape Skank: Feedbk 0.7, Tone 3400, Send 0.4 (the delay Tone was 1900, which hid the tape path's own darkening).
- Tested headless: Tape at 0.7 decays (echo peak 0.14 -> 0.006 in 5 s), at 0.95 holds at 0.14-0.17 for 10 s (Stereo at 0.95 passes 2.0), no page errors on desktop and phone, start-up stab unchanged. Not judged by ear.

## Looper follows the tempo: time stretch (2026-11-14)
- Before: a loop always played at its recorded tempo, so a tempo change left it out of step with the sequencer. Now every layer keeps its recording (`obuf`, tempo `obpm`) and plays a buffer made for the current tempo (`buf`, `pbpm`). Pitch-preserving only; the user did not want a tape-style (pitch follows speed) switch.
- `setters.bpm` calls `lpTempo(old,v,now)`. A change within `LOOP_NUDGE` (0.6 %) of every layer's `pbpm` is followed at once with `playbackRate` (= buffer length / loop period, about 10 cents at most), no re-stretch: this is what absorbs MIDI-clock wobble and small nudges. A bigger change sets `lp.tw` (where the loop would be had it followed at once) and waits.
- `lpFollow` (250 ms timer; also once after `lpRestore`) waits until the tempo has stood still for two polls (within 0.3 %), then re-stretches every layer FROM ITS ORIGINAL with `lpStretch` and calls `lpRetime`: old sources fade out, new ones fade in over `LOOP_XF` (30 ms) at the place `lp.tw` says, so the loop is back on the beat grid. `lp.busy` blocks + LAYER / PLAY while it works.
- `lpStretch(L,R,N2,sr)`: WSOLA on a loop (input and output wrap). 45 ms Hann grains at 50 % overlap, search +-10 ms on a 4x decimated mono sum (normalised cross-correlation against the natural continuation), refined at full rate; the last grain is forced to be the one that runs into the loop start so the downbeat is not doubled. Runs on the main thread in ~6 ms slices.
- `lp.bpm0` / `lp.period` now mean the tempo / length the loop plays at NOW. IndexedDB record is v2: original samples plus `bpm` per layer (v1 records load, their layers take `bpm0`). WAV / STEMS export what you hear, at the current tempo (`lpExact`). A saved loop is fitted to the page's tempo when it is restored.
- Tested headless (Chromium, 44.1 kHz): `lpStretch` on a 440 + 660 Hz loop at x1.15 / 0.87 / 1.5 / 0.7: exact length, no NaN, RMS unchanged, 440 Hz level 0.50 -> 0.45-0.50 and nothing at the pitch-shifted frequency, 20-100 ms per 2 s; 8 clicks stay 8, on their beats, including the one on the downbeat. In the app: 1-bar loop at 120 -> 132 (stretched after ~1 s, loop position against the beat grid 0.0 ms off), 132.5 (rate 1.0038, no re-stretch), back to 120 (plays the original buffer again), a fast drag ending at 100, WAV size right, + LAYER at 100 then 124 (two layers with different recorded tempos both fitted), reload (restored and fitted). Phone layout loads without errors. The console line "AudioContext encountered an error from the audio device" also appears on the version before this work (headless machine, no sound card).
- Not tested: by ear; MIDI clock from real hardware; the Mac app (needs a rebuild); loops longer than 1 bar in the app (the unit test covers 2 s of audio).

## Where things stand at the end of 2026-11-14
- (OUT OF DATE: superseded by START HERE at the top. Everything later on 14 Nov and on 15 Nov is also committed and live, web code at `af635e9`.)
- Live on both Vercel projects at commit 66fbe8e (web files): link previews + analytics script, Tape delay mode (second, stronger tuning), Tape Skank stab, looper time stretch. Later commits only change the .md files.
- Everything from this day was checked by measurement in headless Chromium, nothing by ear. The owner's first report on Tape ("can't hear the difference on my phone") led to the stronger tuning; no report yet on that or on the time stretch.
- Open items, owner decisions and follow-ups are in IDEAS.md under "From the 14 November 2026 session". Start there next session.
- Mac app, Linux app and the AU/VST plugin do not have any of this day's sound changes until they are rebuilt.

## Logo on the phone view (2026-11-14)
The phone layout's first screen had no name on it (the header logo sat below the keys, plain white). Now `.pbrand` (first child of `.seqtop`): "DUB CHORDS 106" in italics with the four-colour stripe under it, beside the Demo menu. It takes no extra row: the word "Demo" is hidden on phone / Simple view (`.phone .seqtop>.seqdemo{font-size:0}`) and the menu fills the rest of the row. `.phone header .logo` is hidden so the name isn't shown twice. Hidden in the shrunk (compact) pinned bar and in Full view (which keeps its header logo).
Tested (headless Chromium): iPhone 13 and iPhone SE sizes, scrolled (compact bar), Simple view on a computer, Full view and switching Full -> Simple in place; sequencer height unchanged (608 px on iPhone 13); no page errors. Not tested on a real iPhone.

## Sequencer up to 256 steps (2026-11-14, 8adcef3)
- `SEQ_STEPS` 64 -> 256; Steps menu adds 96/128/192/256; bar buttons show just numbers when >4 bars and wrap. MIDI import cuts only past 256 steps (toast uses SEQ_STEPS). Old saved patterns pad as before.
- Tested headless (playwright-core in scratchpad + chromium-1148): a 192-step 1/16 .mid imported fully (len 192, 12 bar buttons, last step correct, no page errors). NOT tested: playback past step 64, phone layout of 16 bar buttons, real iPhone.
- Plugin still 64 steps (to port later).

## House Organ Sine + per-osc semitone offset (2026-11-14)
- New KEYS patch **House Organ Sine** (90s house organ tutorial recipe: sine -1 oct + sine +19 semis, filter open, chorus I, 1/16 slap, rMix .4 short).
- New hidden params `o1s/o2s/o3s` (-24..24 semitones): setter + DEFAULTS + RANGE, no knob; applyParamsRaw resets to 0 when a patch sets that osc's wave/oct without it. Ignored by Juno/DeepMind translate. Not in plugin yet.
- Tested headless: C4 gives 131 Hz + 784 Hz peaks; next patch resets o3s to 0; no page errors. User listened locally: "not bad", fine for now. Possible later tweaks: narrow pulse on osc 2, key click, shorter decay, drier.

## Chord labels: flats + slash chords (2026-11-14)
- `useFlats()` (key signature from the scale's relative major via MODE_TO_MAJOR) and `pcName()`; used by chordName, midiName and the keyboard labels (replaced the old root-only flat rule).
- `chordName` matches CHORD_SHAPES (pitch-class sets), trying the bass as root first; other root -> slash chord. Unknown shapes fall back to `chordNameStacked` (the old logic).
- Tested headless: D F Bb in Eb = Bb/D, Eb triad in Eb major and C minor = Eb, C E G A = C6, Cmaj9, Am9, C5, dub stack = Am7, E major keeps sharps; no page errors. Display only.

## Poly-mod + 10 presets (2026-11-14)
- Section 'Poly-mod' (row A after VCA env): pmDest Pitch / Pitch+VCF / VCF, pmEnv -1..1 (filter-env shape via a per-voice ConstantSource; pitch depth sign*a^2*4800 cents, VCF a*2400), pmOsc 0..1 (DCO 2 -> DCO 1 linear FM, gain a^2*4*f1; to VCF a*3600 cents). DCO 2 is created for modulation even at Level 0. 0/0 = unchanged. Juno/DeepMind translations set both to 0. Not in plugin/Mac app.
- Presets (PRESETS tab): Poly-Mod · M1 House Organ, Glass Dub Bell, Tubular Chime, Steel Pan, Metal Clang, Laser Zap Stab, Rubber Swoop, Talking Lead, FM Dub Bass, Tine Keys. Delay/reverb sends <= .2. M1 recipe from research: root + octave + fifth, short filter click, dry.
- Tested headless: all 10 sound, peaks -12..-18 dB (like existing presets), bells show inharmonic sidebands, no page errors; layout checked desktop + phone width. NOT listened to by the user yet ("will evaluate later").

## Reverb fingerprint rebuilt (2026-11-14)
- `makeIR`: 12 early reflections per side (3-80 ms), dense tail building up over 15-40 ms, exponential decay (-60 dB at 0.85 x Size), 2-pole smoothing, darkening as before (rDamp). Scaled to the energy of the old plain-noise IR, so levels are unchanged. Same convolver, same CPU. Reverb low end deliberately NOT cut (user: people may use it creatively).
- A/B headless (delay off): start identical; tail fades more evenly, a few dB longer late on short reverbs (Glass Dub Bell -33 vs -37 dB at 1 s). No page errors. User OK'd push.

## Reverb Shimmer + Lush (2026-11-14)
- Reverb section: rShim, rLush (0..1, default 0 = unchanged). Worklets in SH_SRC (`loadShine`, `updShine`), loaded like the flanger.
- Graph: conv -> rDry -> rAir (highshelf 7 kHz, +3 dB x Lush) -> rOut; conv -> dub-lush (3 drifting taps per side, 11-29 ms, +-1.5 ms) -> rLushG -> rAir; conv -> dub-shimmer (octave-up 2-head pitch shifter, HP 300 Hz, LP 8 kHz, tanh) -> rShimFb (SHIM_FB .5 x sqrt) -> rIn (loop through rPre) and -> rShimOut (.7 x sqrt) -> rOut.
- Tested headless: worst case Shimmer+Lush 100%, Size 8: tail always dies away. Sine test at 1.5 s: octave -19 dB under the note at 50%, equal at 100%. Layout fits desktop + phone. Not listened to; phone CPU not measured.

## Looper time stretch fixed (2026-11-14 night, 90a3c35; pushed, live on both sites since 15 Nov)
- User: "time stretch a bit wonky". Measured the old lpStretch offline (node, synthetic loops 120 -> 100/114/126/140 BPM): hits up to 18 ms off (10 ms tolerance),
  clicks down to 1/3 level / doubled, 4 of 16 bass hits dropped at 140, loop join dipped 3-6 dB (forced unmatched last grain).
- New lpStretch: hits detected (energy or sample-difference jump), each placed exactly at its new time and copied once (flat-start grain); WSOLA between hits
  with 1.5 ms tolerance, never reading past the next hit; 3 ms equal-gain joins before each hit (loop end included). Result: hits within 0-2 ms at full level,
  no dips; pads/chords unchanged. 8-bar loop ~0.6 s. Checked in headless Chrome (no page errors). Backup: ~/Desktop/dub-chords-index.html.bak-2026-11-14-before-stretch-fix.
- Not heard by the user yet. Plugin looper has no stretch (follows host PPQ).

## 2026-11-15 session (owner's list of ten)
- **Tempo:** the sequencer and sidechain now skip steps by step *number* (`seq.lastN`, `sc.lastN`), and a tempo change re-anchors the beat grid at the last step already scheduled. Before, slowing down fired the same step twice (7 doubles in a 40-change sweep; 0 after). Tested with a Playwright sweep (124 -> 64 -> 142 BPM), checking every step interval and index.
- **Demos keep your tempo:** `demoLoad(name,keepTempo)`; only the opening load takes the demo's own BPM. Tested: BPM 100 stays 100 across 6 demos.
- **Count-in + click:** every recording has a full 4-beat count-in (grid re-anchors when nothing is running so it starts at once). Sequencer REC now counts in too (`seq.recAt`, `seq.minStart`). Tested: at 150 BPM the first step landed 4 beats after the press; countdown text 4,3,2,1,GO.
- **REC and LOOP merged** into one bar with a REC | LOOP switch (remembered in `dubChords106.recMode`); CLICK toggle (`dubChords106.click`). Tested button visibility per mode. Phone Simple view not designed for it (see IDEAS.md).
- **Reverb:** new generated IR (early reflections, bloom, shimmer, darker tail, seeded), `REV_OUT` 0.8 -> 1.7. Measured: wet +6 dB at the start, +3 dB at 2-3 s, wider (L/R correlation 0.14).
- **Displays:** canvases in the Dub delay and Reverb sections (`fxvAdd`), drawn from the real IR and the real echo times / feedback; cursor follows `lastNoteStart`. Screenshot-checked at 1600 wide.
- **Demos from the Reels:** Dancefloor 10, Arpeggiato Dreams 11 (arp, groove, `press`), Skyline 12, Tape Dub 13, generated from the share links in /tmp/t/v*/hash.txt. Loaded and played, peak 0.29-0.86.
- **Classic Pads:** 18 patches, level-matched (RMS 0.10-0.16 vs 0.12-0.15 for existing pads). By measurement, not by ear.
- **Background audio:** see CLAUDE.md. Headless test only.
- **Visual upgrade:** CSS block at the end of the style sheet (brushed panel, wood side panels, buttons, glass meters).
- **Not tested on:** a real iPhone, by ear. (Committed as `1cdf3a4`, merged in `af635e9`, live on both Vercel projects since 15 Nov ~05:20.)

## 15 Nov 2026 phone drum view fix
- `.phone body.dv/.kv` hides `.seq.compact .fun`, shortens `.keys` (84-110 px), hides `.phoneOct`. Before this the Drum/Kit editor was cramped, not missing. Tested: iPhone 13 emulation (DRUM VIEW macros visible; KIT VIEW editor 542 px tall; Simple view OK), no JS errors. Not tested on a real iPhone.
- Rest of the 15 Nov session (count-in/metronome, merged REC|LOOP bar, tempo changes keep groove, demos keep tempo, lush reverb + plugin-style FX displays, 4 Reel demos, 18 Classic Pads, background audio, visual polish) is in the sections above. Background audio untested on a real iPhone; sound judged by measurement only.

## Phone: smoother shrink / grow of the pinned sequencer (15 Nov 2026)
- Owner: "on iPhone, scrolling up and down is a bit wonky". Measured on iPhone 13 emulation: the page itself never jumped, but at the swap the whole top of the screen changed in one frame (big knobs -> PLAY + pads + small knobs, bar edge jumping ~45 px), and the swap point moved: the old rule used the knob row's height, which shrinks with the bar, so it needed a 120 px dead zone and swapped at different places going down (496) and up (424).
- Now: swap when the bottom of the full sequencer reaches the bottom of the shrunk bar (bar edge and page stay put; pads move ~45 px, knobs shrink). Fixed heights (full measured while full; shrunk height per view in `compHs`, normal 178 / drum-kit 112), 12 px hysteresis. `overflow-anchor:none` on `.phone .seq`: in drum view Chrome's scroll anchoring threw the page to the top at the swap. Shrunk height re-checked on scroll so switching drum view while shrunk doesn't jump.
- Tested (headless, iPhone 13 + iPhone SE): 2 px steps down and up, +-6 px jitter at the threshold x40 (1 toggle, no flicker), 150 px flicks, drum and kit view (3 passes), drum view on/off while shrunk, Full view and back: content never moves by more than 1 px against the scroll, no page errors. Before/after picture: phone-scroll-before-after.png (scratchpad, not in repo). NOT tested on a real iPhone (momentum scrolling, Safari toolbar showing/hiding).
- Possible next step if it still feels off: keep full-size knobs in the shrunk bar (then pads and knobs both stay put; costs ~56 px more pinned bar).

## Claps land on the beat (15 Nov 2026) - REVERTED the same day, see "Claps don't land on the loop" below
- Owner: "the claps don't snap on rhythm when played from a demo". Scheduling was already exact (logged: clap and kick on the same step, same audio time, Strum 0 in every demo). The sound was late: three thin noise ticks (11 ms apart, decaying to 5% in ~3 ms, about 11 dB under the kick) and the clap body only at 33 ms, loudest at 35-45 ms. Measured by offline render: energy centre 36-40 ms.
- Fix, all three clap engines: bursts 6 ms apart, each decays to 30% with tau 6 ms, body starts at 18 ms. `dvClap` (kit pads + "(voice)" claps; also the BURSTS / SPACING knob defaults in Drum view), `clap()` in `drumHit` (Drums-tab 808 / 909 Clap), `dClap` (the "(synth)" claps). After: full level from the first 5 ms (-10..-13 dB per 5 ms, no gaps), energy centre 23-29 ms, about +1 dB overall. Kits saved with an edited clap voice keep their own burst settings.
- Also: drums never strum. `seqVoices`, live `press` and PACK used Strum on every extra note in a step, so with Strum left over from a patch (e.g. Warm pad 30 ms) a kick + clap step played the clap late. Now 0 whenever a drum / kit is selected; synth chords still strum (tested: Strum 60 -> kit 36@0, 39@0; synth chord 0/60/120 ms).
- Tested headless: offline renders of every clap, the four clap demos + Full drums + 4/4 Master House play with no errors. NOT listened to by the owner yet. Plugin claps unchanged (port later).

## Claps still "off" on iPhone: test links (15 Nov 2026) - removed, cause found, see below
- Owner after the clap fix: "still not right". Answered: a Clap demo, on iPhone, just pressing play, the claps sound off.
- Checked and NOT the cause (headless, iPhone 13 emulation): scheduling (every clap scheduled 90-117 ms ahead, also right after switching demos, also with CPU slowed 4-6x); clock rate 1.00; the background stream (`bgKeepAlive`) only plays a -74 dB 40 Hz tone, the music never goes through it. Found: two ~300 ms long tasks (4x CPU) in the first 0.7 s after a demo loads (likely `makeIR`), harmless in emulation.
- Test switches in the URL (default behaviour unchanged): `?bg=0` no background-audio stream (iOS might re-clock the AudioContext while an <audio> MediaStream plays), `?look=300` schedule 300 ms ahead instead of 120 (covers main-thread stalls on a real phone), `?clap=1` single-hit claps (no bursts: tells whether the 909-style flam itself is what sounds off). `TESTQ`, `LOOK_VIS`. Tested headless: each switch takes effect, no errors.
- Waiting on the owner: which link (if any) fixes it on the iPhone. Then make that the default and remove the switch.

## Claps don't land on the loop: tempo pivot fix (15 Nov 2026)
- Owner: "it was fine two or three hours ago" + "it doesn't land on the loop". The looper, not the clap sound.
- Cause (regression from the 15 Nov session, af635e9): a tempo change re-anchors the beat grid at the last step already scheduled (`pv`, ~0.1 s ahead), but `lpTempo` still re-anchored the loop at `ctx.currentTime`. Every tempo change slid the loop against the pattern by (pv-now) x (1 - old/new) beats; dragging the BPM adds it up. Fix: the bpm setter computes `pv` once and passes it to `lpTempo`; `lp.tw` fractions kept in 0..1.
- Measured (headless, real looper recording a 1-bar loop of a clap demo): pattern step 1 vs loop start after 124->118->110->100: 8.1 ms before, 0 after (43b3ea5, the version from before the session: 0). Dragging 124->104 in 0.5 steps: 7.1 ms before, 0 after; back up to 124: 0. Demo switch while playing, stop/start, tempo change while stopped: 0. Recorded claps sit 8.9 ms into their beat in the loop buffer in old and new code alike (recording path unchanged).
- The tighter-clap change from earlier today was a misdiagnosis and is reverted (claps are byte-identical to 43b3ea5 again; a loop recorded with the old claps would otherwise sit ~15 ms later than new live claps). Kept: drums never strum. Removed: the ?bg / ?look / ?clap test switches.

## Bright Chord Stabs: patch + 4-bar demo (15 Nov 2026)
- From the owner's sheet. Patch `PRESETS['Bright Chord Stabs']` (Presets tab): 8' saw only, HPF flat at 20 Hz, VCF 800 Hz (panel 5 on the app's log slider), Res 2.1 (1 of 10), Env +3.6 oct (6 of 10, positive half), Kybd .4, VCA Env, Level .7, one envelope A .001 / D .39 / S 0 / R .05, chorus I, no delay / reverb / flanger.
- Envelope times: the app's ADSR sliders are linear in seconds, so a straight 40% / 20% would give D 1.2 s and R 1 s (a slow tail). Used the Juno-style curve from Electro Pluck (D 3 = .14 s, R 2 = .05 s -> D 4 = .39 s) to match "short, punchy stab". If the owner wants the literal proportional version: aD/fD 1.21, aR/fR 1.01.
- HPF "lowest setting": read as no high-pass (mode Flat, 20 Hz). The real 106's position 0 is a bass boost (mode Boost) - one change if wanted.
- Demo `DEMOS['Bright Chord Stabs']` (in the Demo menu after Tape Dub 13): 64 steps, 1/16, gate .5 (61 ms at 122 BPM), swing 50 (= straight), exact chords per step (`n`), normal steps = velocity 100, chord mode off, strum 0. `ownTempo:true`: the only demo that sets its own tempo when picked from the menu (the other demos still keep the current tempo; tested).
- No monophonic fallback needed: the sequencer plays exact chords per step.
- Tested headless: grid = sheet (X..X ..X. ..X. .X.. / X..X ..X. ..X. ..X. x2), chords per bar 59 62 66 / 57 61 66 / 57 60 64 / 55 59 64; 1.84 loops played: 38 hits, every hit = 3 voices at the same instant, 0 off-grid, only on grid steps (rests silent), gate 61 ms everywhere, same level every hit, loop seam 49,52,55,59,63 -> 1,4,7,11,14; output peak .22 (no clipping); every other demo's pattern unchanged; tests/smoke.js: 44 demos, 163 patches, no errors (computer + iPhone 13). Not listened to by the owner yet.

## Delay times + Echo styles (15 Nov 2026)
- Owner: "do we have all the classic delay timings (3/4...)? presets so people can play on their phones: reggae, dub, techno, house".
- Had 6 times (1/2, 1/4, Dotted 1/8 = the classic 3/16, 1/8, 1/8 triplet, 1/16). `DIVS` now 13, longest first: 1 bar, dotted 1/2, 1/2, dotted 1/4, 1/4, dotted 1/8, 1/4 triplet, 1/8, dotted 1/16, 1/8 triplet, 1/16, 1/16 triplet, 1/32. Old names unchanged (saved patches / share links fine). Delay line max 5 s, times clamp at 4.9 s (1 bar below ~49 BPM).
- `DELAY_STYLES` (12 styles + Off) set dMode, div, divR, dFb (<= .75), dHp, dTone, dMix, dSpread, dWidth. Menus made by `dStyleMake` (Style, top of the Dub delay section; ECHO STYLE under the four phone knobs, hidden in the shrunk bar). `dStyleSync` (called from wrapped delay setters) shows the matching style or Custom. Also in the Juno view and DeepMind view Delay panels (`jstyle`, Style first; `dStyleSet` calls `junoSync` so their Mode / Time menus follow; Style menu 104 px wide there, the other compact menus unchanged). Big view and Simple view on a computer: same menus as Full view / phone. Not in the plugin.
- Tested headless (computer 1600x1000): Full, Juno, DeepMind, Big and Simple view each show one Style menu; picking Dub techno sets Stereo / Dotted 1/8 / 1/4 and that view's own menus show it; moving Send -> Custom; no page errors.
- Tested headless: each style sets exactly its values and both menus follow; new times at 120 BPM (1 bar 2000 ms, dotted 1/4 750, dotted 1/16 188, 1/16 triplet 83, 1/32 63); Time menus offer the new times; no page errors, no sideways scroll on iPhone 13; tests/phone-scroll.js unchanged results (shrink point 438 -> 482 because the knob card is taller), tests/smoke.js 44 demos / 163 patches no errors. Styles judged by recipe, not by ear.

## Reverb rebuild + late steps (15 Nov 2026, live on both sites since 3a81963)
- `makeIR(flush)`: the impulse is cached by sample rate + Size + Damp (`irKey`, `irCache`). `queueIR` (settings / patch / demo change) does nothing when they are unchanged; `fxFlush` (demo / patch switch) still swaps the buffer to empty the tail, but from a copy of the cache instead of generating it. Pre-delay is a separate node and was never part of the IR.
- `seqTick`: the step loop starts at `max(seq.startN, ceil((now - .15 - beatAnchor)/stepDur))`, so a step the timer was late for (up to .15 s) plays late (at now+2 ms, as the code already clamped) instead of being dropped. Later than .15 s (tab asleep) still skips, to stay in phase. `lastN` still stops repeats.
- Tested (`tests/reverb-late-step.js`, headless): same-settings rebuilds 6 -> 0; Size or Damp change rebuilds once each; flush 102 ms -> 38 ms; demo load 2 -> 1 buffer swaps (the flush copy); main thread blocked 200 ms six times while the sequencer plays: skipped steps 2 -> 0. tests/smoke.js (44 demos, 163 patches, computer + iPhone 13) no errors; tests/loop-tempo.js plain / tempo / drag / switch all 0. Not tested on a real iPhone. Collapsing risk: after a long stall at very fast tempos two late steps can land together (<= .15 s window).

## Phone level meter (15 Nov 2026, live on both sites since 3a81963)
- `#pmeter` canvas in `.seqtop` (phone only): thin L/R LED row under the logo + Demo menu; in the shrunk bar it fills the space right of PLAY / UNDO. Drawn in `drawMeter` from the same levels as the computer's `#meter` (peak hold, clip lamp); 20 LEDs when narrower than 150 px (iPhone SE), else 32. Full bar is 14 px taller.
- Tested headless (iPhone 13 + SE): lights with sound, dark in silence, visible in drum view shrunk bar, no sideways scroll, no errors.
- tests/phone-scroll.js: maxJump 1, jitter toggles 1 (iPhone 13 + SE); phone-scroll-drumview.js: maxJump 0, maxGap 24 (drum + kit); smoke.js: 44 demos, 163 patches, no errors (computer + iPhone 13). All pass. Not tested on a real iPhone.
- Owner chose "both": LED meter now, analog VU needles (like mockup B) later with the effect redesign. Mockups: https://claude.ai/artifact/TwvdXYPU8G49E1jX4AtNA3

## Plan for the Mac terminal session (15 Nov 2026)
Written in the cloud session before the owner moved to the terminal on the Mac. Nothing here has been started. Order = the agreed list in START HERE; this adds the concrete commands and the open decisions.

**0. Start**
- `git pull` (web app on `main` = `bb32f27`, both Vercel sites have the latest `index.html`). Read START HERE, CLAUDE.md, then this section.

**1. Owner checks on the iPhone (owner only, no code)**
- Fully close and reopen the app; re-record loops made 15 Nov ~11-12 UTC. Check claps sit on the loop after tempo changes, and that the phone scroll feels right. Report back; if claps still sound off, next suspects are listed under "Claps still off on iPhone".

**2. Rebuild the apps that lag the web app**
- Mac app: `cd desktop && npm run sync && npm run dist` (or `npm run dist:universal`, set up 14 Nov, never built yet).
- Linux app: `npm run dist:linux` (AppImage, x64).
- Update the START HERE table afterwards.

**3. Mac plugin (lives on the Mac only)**
- In `~/Desktop/dub-chords-plugin`: check `git status`, push to `pnzt8n2h97-commits/dub-chords-106-plugin` so GitHub matches the Mac copy (d40a946 from 13 Nov is not pushed).
- Then port the web changes it lacks: 256 steps (it has 64), o1s/o2s/o3s, poly-mod, new reverb IR, Shimmer/Lush, looper stretch, 15 Nov changes. Run `auval` after.
- Then Windows VST3 + Linux VST3 (plan in IDEAS.md "Apps and plugin").

**4. Listening session (owner)**
- Echo styles, Bright Chord Stabs, Tape delay, looper time stretch, 10 Poly-Mod presets, new reverb, Shimmer/Lush, Classic Pads, claps on the loop. Note what is wrong; fix by ear, not by measurement.

**5. Effects redesign: every effect like a premium plug-in**
- Mock-ups A Studio rack / B Vintage hardware (VU needles) / C Graph-first / D Phone: https://claude.ai/artifact/TwvdXYPU8G49E1jX4AtNA3. **Style not chosen: ask the owner first.** Owner already chose LED meter now, VU needles later. Details in IDEAS.md "Effects redesign".

**6. Hardware (owner keen)**
- M-VAVE FM-1 "Dub Chords" firmware and Akai MPC plugin / .xpm export: IDEAS.md "Hardware platforms"; FM-1 screen mock-up approved (`docs/fm1-mockup.png`). Needs the owner to buy an FM-1 and the shared C++ engine from the Mac plugin (so step 3 comes first).

**Open decisions for the owner**
- Effects style A / B / C / D.
- Phone layout for the REC | LOOP bar and FX displays.
- ~~Enable Web Analytics in both Vercel projects~~ DONE 16 Nov; buy dubchords106.com.

**Rules that still apply:** run `tests/` before deploying timing / looper / phone / drum changes; deploy by pushing `main`; never force-push; update CLAUDE.md "What already exists" and add a dated section when done.

## MIDI out, pattern slots, voicing, Human (15 Nov 2026, on branch claude/keen-edison-x9zccc, NOT merged to main, NOT deployed)
- Owner picked these four from the brainstorm (IDEAS.md "Brainstorm 15 Nov 2026"). Controller LED / hello MIDI out (VCI-400, Impulse, Launchkey, nanoKONTROL) already existed and is untouched; this adds the synth's own notes + clock.
- **MIDI out:** `mo`, `moOn`, `moTs` (audio time -> MIDI timestamp via `ctx.getOutputTimestamp`, one fixed offset), hook in `makeVoice` (after the drum early-returns, so drums are never sent; "(synth)" drums excluded with `!drumPatch`). Sequenced / arp notes send Note On + Off up front; held keys send Off in `release()` / `kill()`. Clock: 25 ms timer, 24 ppq from `beatAnchor + startN*stepDur`, Start at that time, Stop when the sequencer stops; sequencer only (arp-only playing sends no clock). Picker + channel + Send clock remembered in localStorage (`dubChords106.midiOut`). Output list filled when MIDI is enabled.
- **Slots / SONG:** `seq.slots`, `slotGo` re-anchors `seq.startN` at the pass boundary so a slot of another length stays in phase. A new slot starts as a copy of the current pattern. Session only: not saved, not in the backup bundle, not in share links.
- **Voicing:** `voiceLead(prev,notes,mode)` pure function; smooth = least movement from the previous chord, kept within 9 semitones of the written chord; open = triad middle note up an octave, 4+ notes drop-2. Sub follows the chord's real root. Exact per-step chords are left as written. Saved with the pattern only when not Normal (`vo`), Human only when > 0 (`hum`), so old patterns / share links are unchanged.
- **Tested headless (`tests/seq-extras.js`):** Human 0 = exact 0 ms offsets, Human 100 max 21.3 ms (limit 23); smooth chord-to-chord movement 12 vs 62 semitones on I-vi-IV-V-I; open voicings [60,67,76] / [55,60,64,71]; one root flagged, = real root; queued B switches exactly at A's last step (B 8 steps -> A 16 steps, 0 bad steps); SONG AB alternates (4 switches, 0 bad steps); MIDI fake port: seq note ch 3 / note 60 / vel 100 / 250 ms, held key Off only after release, Start 1 / Stop 1, 95 ticks, mean 20.83 ms at 120 BPM (exact), first tick on Start (-0.01 ms), max jitter 0.14 ms, notes on = off. Existing tests all pass: smoke (44 demos, 163 patches, computer + iPhone 13), loop-tempo plain / tempo / drag / switch all 0, drums-no-strum, reverb-late-step (0 skipped), phone-scroll (maxJump 0-1, 1 toggle), phone-scroll-drumview.
- **Phone cost:** the A-D row makes the full bar taller: shrink point iPhone 13 482 -> 560, SE 638 (Voicing / Human / SONG hidden on the phone; showing them made it 588). Owner to decide if A-D belong on the phone.
- **NOT tested:** real MIDI hardware or a DAW (fake port only: the Note-Off-after-release and clock lock should be checked with a real synth), a real iPhone, by ear. Not in the Mac app / Linux app / plugin until rebuilt.
- **Still open from the brainstorm:** probability, ratchets, Euclid control, progression picker, XY pad / tilt, patch morph, aftertouch / MPE, dub mixer, spring reverb / bit-crusher, audio input, themes, community patches, live jam. Slots in the backup bundle.


## Plan after the 15 Nov feature batch (15 Nov 2026)
Written in a cloud session on branch `claude/keen-edison-x9zccc` (tip 2dcd51d + this note; `origin/main` is still `bb32f27`, so the branch is 4 commits ahead). Nothing here is built. Every to-do below was checked against `index.html` (by UI words and ids) and this file on 15 Nov; things that already exist are listed under "Already exists" so nobody offers them again. Owner's answers are in "Decisions" at the end of this section.

**1. Owner tests the preview (owner only)**
- Preview of the branch: https://dub-chords-aare6gyvi-acm-corp.vercel.app (commit 2dcd51d). Try, in this order (details in "MIDI out, pattern slots, voicing, Human"):
  1. **A-D slots + SONG:** write something in A, tap B (it starts as a copy), edit it, tap A/B while playing: the switch must wait for the end of the bar. SONG AB should alternate. On the phone only A-D are shown.
  2. **Voicing** Normal / Smooth / Open on a scale-chord pattern: Smooth should move little between chords, Open should sound wider.
  3. **Human** slider: 0 = exact, up = looser timing + loudness.
  4. **MIDI OUT** (needs a MIDI device or a DAW's virtual port, desktop Chrome / Mac app): pick output + channel, play a pattern, check notes stop (Note Off) when keys are released; **Send clock** on: a drum machine / DAW should follow Start / Stop and tempo. Fake-port tested only.
  5. Phone: does the pinned bar still feel right with the A-D row (it is about 78 px taller, see Decision 2).
- Report what is wrong; fix by ear.

**2. Get the branch onto main and deployed (after step 1, see Decision 4)**
- Run the tests first (`tests/README.md`; one-time `cd tests && npm init -y && npm i playwright && npx playwright install chromium` on the Mac): from the repo root
  `for t in smoke drums-no-strum reverb-late-step phone-scroll phone-scroll-drumview seq-extras; do node tests/$t.js "$PWD/index.html"; done` and `for m in plain tempo drag switch; do node tests/loop-tempo.js "$PWD/index.html" $m; done` (good results in the README table). All of these passed on 15 Nov on the branch.
- **Option A, pull on the Mac:** `git fetch origin && git checkout main && git pull && git merge --no-ff origin/claude/keen-edison-x9zccc && git push origin main` (push to `main` deploys `dub-chords` automatically).
- **Option B, PR:** open a PR from `claude/keen-edison-x9zccc` into `main` on GitHub, merge it there (squash is fine; history stays in git, never force-push).
- Then deploy `dub-chords-106` from GitHub (see "Deploying the web app"; Vercel dashboard -> project dub-chords-106 -> Deploy from `main`). Open both sites, hard reload, check the A-D row and that the page shows no console errors.
- Afterwards update START HERE (web app line, branch no longer ahead) and CLAUDE.md is already current for these features.

**3. Rebuild the apps and plugin (owner on the Mac)**
- Mac app: `cd desktop && npm run sync && npm run dist` (or `npm run dist:universal`, never built yet). Linux app: `npm run dist:linux`. Both bundle their own copy of `index.html`, so they lack everything since 14 Nov incl. MIDI out. Mac app has real Web MIDI, so it is the best place for the MIDI out test with real hardware.
- Plugin: in `~/Desktop/dub-chords-plugin` run `git status`, then push to `pnzt8n2h97-commits/dub-chords-106-plugin` (d40a946 from 13 Nov is not on GitHub; **ask the owner whether this was done, see Decision 6**). Catch-up list (plugin lacks): 256 steps, o1s/o2s/o3s, chord labels, poly-mod, reverb IR (14+15 Nov), Shimmer/Lush, looper stretch, count-in/click, Classic Pads, Reel demos, no strum on drums, delay times + Echo styles, Bright Chord Stabs, **and now pattern slots A-D, voicing, Human** (MIDI out is not needed in a plugin; the host does that). Run `auval` after.
- After that: Windows VST3 (GitHub Actions) + Linux VST3 (plan in IDEAS.md "Apps and plugin").

**4. Open brainstorm ideas (IDEAS.md "Brainstorm 15 Nov 2026"), re-checked in index.html**
Still not built (0 matches for ratchet / probability / devicemotion / morph / getUserMedia / bit-crush / crackle / theme / wakeLock / beforeinstallprompt / xpm / jam; nothing for MPE or channel aftertouch in `onMidi`):
- Per-step **probability** and **ratchets** (retrigger rolls). Small, sequencer only. Extends `seq` steps.
- **Euclid control**: the `euclid(k,n)` helper exists only inside RANDOM (~line 5074). Add hits / steps / rotate controls that write into the pattern. Small.
- **Chord progression picker** (circle-of-fifths wheel or mood -> 4 bars). Harmonic suggestions (click a step's pitch bar) and RANDOM exist; the picker does not.
- **XY pad / tilt** (no devicemotion code; tilt needs an iOS permission prompt). **Patch morph** (A <-> B knob interpolation). **Aftertouch / MPE**. **Spring reverb / bit-crusher / vinyl crackle** (tape hiss too). **Audio input** (no getUserMedia anywhere). **Themes** (only a `theme-color` meta tag). **Community patches**, **live jam** (big).
- **Dub mixer**: partly different from what exists. Drum **kit pads** have MUTE / SOLO in Kit view (`p.mute` / `p.solo`, ~line 2625), but there are no big mute buttons for chords / drums / bass as groups, no drop-into-the-delay behaviour and no siren control (a "Dub Siren" *patch* exists). Build as an addition, not a rebuild.
- Cheap launch items (all still 0 in code): welcome screen, install prompt, screen wake lock, analytics events, donation button, app download links (IDEAS.md "Launch").
- Small follow-ups from this batch: slots saved + in backups / share links (Decision 3); MIDI out for drums (not sent today); arp-only playing sends no clock.

**5. Effects redesign and hardware (already agreed, unchanged)**
- Effects: every effect like a premium plug-in. Mock-ups https://claude.ai/artifact/TwvdXYPU8G49E1jX4AtNA3. Reverb + Delay live displays and the phone LED meter exist; the rest (Chorus, Flanger/Phaser, Sidechain, Shimmer/Lush, compressor/limiter, VU needles later, phone version) waits for the style choice (Decision 1).
- Hardware: M-VAVE FM-1 firmware and Akai MPC plugin / `.xpm` export in PACK (`.xpm` not built: 0 matches). Both hang on the shared C++ engine from the Mac plugin, so the plugin push comes first. FM-1 screen mock-up `docs/fm1-mockup.png` approved.

**Already exists (do not offer):** STEMS export (`#loopStems`) and WAV mix; controller-light / hello MIDI out (VCI-400, Impulse, Launchkey, nanoKONTROL; untouched by the new note + clock MIDI out); drum-pad MUTE / SOLO in Kit view; Euclidean rhythm inside RANDOM; harmonic suggestions per step; reverb / delay plug-in displays; phone level meter; Echo styles; looper time stretch; pattern slots, voicing, Human, MIDI out notes + clock (on the branch).

**Decisions (owner's answers)**

- **15 Nov, owner said "push everything, back up first, push to the normal website":** tests passed (smoke, drums-no-strum, reverb-late-step, phone-scroll x2, seq-extras), backup branch made, `main` pushed (38f0aff). Slots / effects style / plugin questions are still unanswered. `dub-chords-106` was deployed afterwards (52ac7de, READY); Mac/Linux apps + plugin unchanged.

## Effects displays kept growing on desktop (15 Nov 2026, fixed)
- **Bug (owner):** on desktop the Reverb / Delay displays (`.fxview` canvases) "stretch forever": the canvas pixel buffer (`cv.width`, = CSS width x device pixel ratio) counted as its intrinsic width inside the shrink-to-fit `.sec` flex column, so each redraw read a bigger `clientWidth` and made a bigger buffer (reverb 491 -> 520 px and rising in 2 s at dpr 2, 1920 wide).
- **Fix:** CSS only: `.fxview{width:240px;min-width:100%;max-width:100%}` (the old `.sec.d .fxview{min-width:240px}` rule is gone). Width now constant 472 / 416 px at every size, also after a window resize. New test `tests/fx-size.js` (growth 0). smoke, phone-scroll x2, seq-extras re-run: pass. Not checked on the Mac app / real hardware. Mac / Linux apps need a rebuild to get it.
1. **Effects style: A Studio rack** (dark metal, ring knobs). Restyle Reverb + Delay first, then Chorus, Flanger / Phaser, Sidechain, Shimmer / Lush, compressor / limiter; phone version = board D; VU needles (board B) stay "later".
2. **A-D slots stay on the phone** (taller pinned bar accepted; iPhone 13 shrink point 560).
3. **Slots saved everywhere:** persisted, in the JSON backup bundle AND in SHARE links (`#p=`). Build note: keep old patterns / links loading unchanged (add a `slots` field only when more than one slot is used); links get longer, so check the link length limit.
4. **Merge:** done early on the owner's order (main at 38f0aff on 15 Nov, then the desktop display fix f66a6a3); both sites deployed.
5. **Build next, in this order:** (a) cheap launch items first: **welcome screen + install prompt**, **screen wake lock**; (b) **probability + ratchets**; (c) **Euclid control + chord progression picker**; (d) **XY pad / tilt + patch morph**. Not chosen (stay open): aftertouch / MPE, dub mixer + siren, spring reverb / bit-crusher, audio input, themes, community patches, live jam. Slots-saved-everywhere (3) and the effects restyle (1) are agreed too: suggested order for the next session = 3, launch items, then (b)-(d), restyle alongside.
6. **Mac plugin: NOT pushed yet.** Owner pushes `~/Desktop/dub-chords-plugin` to `pnzt8n2h97-commits/dub-chords-106-plugin` from the Mac before any plugin / FM-1 / MPC / Windows + Linux VST3 work.

## Slots saved + in backups + share links (15 Nov 2026)
- `seqCore()` = the live pattern (old `seqState`); `seqState()` adds `sl` ({cur, list[4], song, chain}) only when a slot other than A is live or any slot holds a pattern, so one-pattern states, demos, old links are unchanged. `seqClean` validates `sl`; `seqApply` -> `slotsLoad(sl)` replaces the slots (a pattern without `sl` leaves them alone, as before). SONG toggle / order saved too. SHARE links carry each slot cut to its length (test link 717 characters for A + B).
- Backup / user patches carry `sl` automatically (they store `snapshot().seq`). Note: the app still opens on the opening pattern each visit; slots come back through backup restore, a patch, or a link, not on a plain reload.
- Test: `tests/slots-save.js` (plain state has no `sl`; state; restore into a fresh page; switch after restore; share link round trip; no page errors) OK. smoke, seq-extras, fx-size, phone-scroll re-run OK.

## BUILD QUEUE (owner said "do it", 15 Nov 2026): one feature at a time, each: build -> test -> notes (CLAUDE.md "What already exists" + dated HANDOFF section) -> push main -> deploy BOTH sites
Deploy dub-chords-106 with the Vercel tool `create_deployment` (project prj_2KvMdXs3K6qLHLNqR1NZzL6iEZKg, team team_5HIK8vpZJt01oTUwDPmcD5XL, gitSource github main + sha, target production) or from the Vercel dashboard; `dub-chords` deploys by itself on a push to `main`.
| # | Item | State |
|---|---|---|
| 0 | Display growth bug on desktop | DONE f66a6a3, live |
| 1 | Slots saved + backup + share links | DONE 2995e65, live (106 deploy started) |
| 2 | **Effects restyle, A Studio rack** | FIRST PASS DONE 15 Nov on branch `claude/effects-studio-rack` (preview only, NOT merged until the owner approves): all five effect sections as rack modules, desktop + phone. Not done: round ring knobs (they are faders), compressor/limiter has no section, REC\|LOOP bar in phone Simple view |
| 3 | Welcome screen + install prompt | DONE 15 Nov (see "Launch extras") |
| 4 | Screen wake lock | DONE 15 Nov (same section) |
| 5 | Probability + ratchets | DONE 15 Nov (see "Probability + ratchets") |
| 6 | Euclid control + chord progression picker | DONE 15 Nov (see "BUILD panel") |
| 7 | XY pad / tilt + patch morph | DONE 16 Nov, live on both sites (main b01f617) (see "XY pad, tilt, patch morph") |
| 8 | Shorter share links (owner said yes 16 Nov) | DONE 16 Nov, live on both sites (main b01f617) (see "Shorter share links (v2)") |
| 9 | REC: WET / DRY toggle next to WAV (dry = tap before chorus / flanger / delay / reverb; WET default; .mid unchanged) | queued (owner, 16 Nov) |
| 10 | Loop WAV / STEMS: WET / DRY toggle; dry copy recorded per new layer, stretched with it, saved in IndexedDB; old layers export wet quietly | queued (owner, 16 Nov) |
Owner-only: push Mac plugin; rebuild Mac / Linux apps; listen to the measured-only sounds.

## Launch extras: welcome line, install banner, screen wake lock (15 Nov 2026)
- **Welcome:** first visit only (`localStorage dubChords106.welcomed`), the start screen adds "A free Juno-style chord synth for dub techno. Tap, then press PLAY." Not shown on shared links, after a Phone / Full view switch, in the Mac / Linux app or the plugin.
- **Install banner:** 25 s after the first tap, once per 14 days (`dubChords106.installSeen`), bottom of the screen, 20 s or x to close. Chrome / Edge / Android: INSTALL button through `beforeinstallprompt`. iPhone / iPad: tells people Share -> Add to Home Screen (or to open Safari first). Never in an installed app, in-app browsers (Instagram, Facebook, TikTok...) or on file://.
- **Wake lock:** `navigator.wakeLock` while the sequencer, arp, loop or a recording runs; released when they stop; asked for again when the tab comes back (polled every 1.5 s). Not supported -> silently nothing.
- **Tested** (`tests/launch-extras.js`, headless, fake wake lock object): welcome on 1st visit only, flag saved, no lock idle / lock on PLAY / released on stop, banner after 25 s + INSTALL calls prompt(), no banner on the second visit, shared link keeps its own text, no page errors. smoke, seq-extras, slots-save, fx-size, phone-scroll, drums-no-strum re-run OK.
- **NOT tested:** a real iPhone / Android (the iOS banner text, real wake lock, whether Safari keeps the screen on with the lock-screen audio), the real install prompt. Mac / Linux apps unchanged.
- **Share links and loops (owner asked 15 Nov):** a link carries every changed control at exact values + chord switch + groove + pattern + slots; **recorded loops are audio kept only in the browser (IndexedDB) and are NOT in links**; sharing them exactly needs a server (short links). Packing the pattern as numbers (row 8) is lossless and would come with a test that the decoded state equals the original.

## SONG on the phone (15 Nov 2026)
- Phone shows a compact SONG button in the A-D row (`.songx`; the typed order box stays hidden). On the phone, turning SONG on plays every slot that holds a pattern, A to D (chain rebuilt at the toggle). Same row, iPhone 13 shrink point still 560 (SE 646). smoke, phone-scroll, seq-extras, slots-save OK. Not tested on a real iPhone.
## Effects restyle: Studio rack, first pass (15 Nov 2026, branch claude/effects-studio-rack, NOT merged)
- **Looks only, CSS + one JS line.** `.sec.rack` is added (end of the SECTIONS build, next to `fxvAdd`) to Chorus, Dub delay, Reverb, Flanger / Phaser, Sidechain: dark-metal module, rounded, lit LED beside the title in the module colour (Reverb teal, Delay + Flanger amber, Chorus coral, Sidechain blue), fader caps and readouts in that colour (mono), recessed bezel round the Reverb / Delay displays. Shimmer / Lush live inside Reverb so they are covered.
- **Phone:** inside the Effects card each module is full width and the display sits right under the title (CSS `order`). The displays were never zero-size when the card is open; they are only hidden while the card is folded (`offsetParent` null), by design.
- `.fxview` sizing untouched (472 / 416 px, growth 0).
- **Not done (decide with the owner):** round ring knobs (the effects are vertical faders; ring knobs would replace the controls, so I left them), a compressor / limiter panel (no such section exists; the limiter is internal), the REC | LOOP bar in phone Simple view, mock-up details like the Mono/Stereo/Ping-pong/Tape segmented switch.
- **Tests (all pass):** smoke, fx-size, phone-scroll, phone-scroll-drumview, seq-extras, slots-save, reverb-late-step. Screenshots checked: desktop 1440x900 @2, iPhone 13 @3 (Effects card, Reverb). Not seen on a real device.

### Update, same day: ring knobs + mock-up layout (owner: "I WANT round", "exactly like the mockups")
- Each fader in the five rack sections is replaced by a **ring knob** (`.rk`, built after the SECTIONS loop): drag up/down (Shift = fine, arrow keys, double-click = default). It drives the hidden real slider's `oninput`, so P, presets, MIDI, saving are unchanged; a 120 ms poll keeps rings in step with presets/MIDI. Big knobs: Size, Send (reverb), Feedbk, Send (delay).
- Layout like board A: title + subtitle, ON/OFF switch top right (`.fxon` restyled), display directly under the title (176 px tall), then knobs with value and name under each; Delay Mode is a Mono / Stereo / Ping-pong / Tape switch (drives the real menu). Phone: same, display under the title.
- Differences from the mock-up that remain: titles are still Reverb / Dub delay (not "Dub Space" / "Dub Echo": the phone card matching reads the heading text), no reverb preset menu (none exists), Time L / R are still menus, not chips. Chorus / Flanger / Sidechain have no mock-up; same style.
- New test `tests/rack-knobs.js` (drag, setter -> ring, Tape switch). All other tests pass; fx-size growth 0 (widths now 604 / 328).

## Probability + ratchets (15 Nov 2026)
- Each step may carry `p` (0-100, chance it plays; absent = always) and `r` (2-4 hits evenly inside the step; absent = 1). Set from the step popup (tap a step's pitch bar): RATCH off/2/3/4 and PROB 100/75/50/25/10 chips sit at the top, above the harmonic suggestions (digit shortcuts 1-9 still pick suggestions). The pad shows a badge such as "×3 50%".
- `seqStep` / `seqClean` write / read them only when set, so old patterns, share links, slots (`sl`), backups and demos are unchanged; clamped on load (p 0-100, r 1-4). Share links carry them (steps travel as objects).
- `seqFire`: chance test first (`seqRnd()`, uses `window.__seqRand` if a test sets it), then r calls of `seqVoices` at t + k*stepDur/r, each held `gate` of its sub-step; accent only on the first hit. A HOLD step (l>1) stays one note and ignores r. Ratchets go through `makeVoice`, so Human, Voicing, MIDI out all apply.
- RANDOM / REC / MIDI IN build fresh steps, so they clear p and r. SHIFT moves them with the steps.
- **Tested** (`tests/prob-ratchet.js`, headless): nothing extra saved for plain steps, round trip + clamps, slots, share link, p with fixed random (50% at .25 plays, .75 skips, 0 never, none always), ratchet timing 2/3/4, HOLD ignores r, 3 MIDI note-ons through a fake port, popup chips write / clear, badge. smoke, fx-size, phone-scroll (iPhone 13 still 560, SE 646), phone-scroll-drumview, drums-no-strum, reverb-late-step, seq-extras, slots-save, launch-extras all OK. iPhone 13 emulation screenshot at 2x checked.
- **NOT tested:** by ear, a real iPhone, real MIDI hardware, the Mac / Linux apps and plugin (not rebuilt).

## BUILD panel: Euclid control + chord progression picker (15 Nov 2026)
- New button **BUILD** (`#seqGen`) on the EDIT row (phone: no extra row, pinned-bar shrink point still iPhone 13 = 560, SE 646). Opens `.genpanel`: under the grid on desktop, a **bottom sheet** on the phone (fixed, so it stays when the bar shrinks while scrolling); x / Escape / tap outside closes. RANDOM and the harmonic suggestions are untouched.
- **EUCLID tab:** Hits, Steps (cell length, up to 64 and the pattern length), Rotate. Every move writes into the live pattern (`genEuclid`) from the pattern as it was when the panel opened (or last edited by hand), so sliding back restores the old steps; UNDO also works. A step that was sounding keeps its chord, accent, ratchet and probability; a new hit takes the chord of the nearest sounding step before it (accent on the cell's first hit); steps that go off lose p / r / l. A cell shorter than the pattern repeats. Uses the existing `euclid(k,n)`.
- **CHORDS tab:** `GEN_MOODS` (Dub techno i-bVII-bVI-bVII, Deep house, Melancholy, Hopeful, Sunrise, Dark, Rolling, Dreamy, Turnaround, Drift) as scale degrees; moods written for the other major / minor type are dimmed (they use the scale's own chords). The **wheel** has the seven chords of the key in fifths order (I V ii vi iii vii IV), tap four to write them (each tap is heard). `genProgWrite`: 4 bars (Steps becomes 4 bars at the current Rate), one chord per bar, octaves picked nearest the previous chord; bar 1's rhythm is kept (or one held chord, accent, per bar when the pattern is empty); chord mode off writes root notes; Free (fixed chord) scale uses semitone templates. Replaces the pattern (UNDO to go back). Not slot-aware: it writes the live slot.
- **Tested** (`tests/euclid-progression.js`): panel opens without writing, Euclid 5/16 equals the cell, keeps notes, rotate, slide away and back restores, 5 in 8 repeats, p / r kept on kept hits and absent on off steps, moods + wheel count, Hopeful length / chord names, held chord, rhythm kept, wheel writes, state round trip, 1/4 rate (16 steps), Free scale, Escape. Full suite (smoke, fx-size, phone-scroll, drumview, drums-no-strum, reverb-late-step, seq-extras, slots-save, launch-extras, rack-knobs, prob-ratchet) OK. iPhone 13 emulation screenshots at 2x checked (both tabs).
- **NOT tested:** by ear / real iPhone (bottom sheet over the keyboard, slider drag with a thumb); Euclid while the sequencer plays on hardware; the wheel for 5/6-note scales beyond "it writes something"; Mac / Linux apps and plugin not rebuilt.

## Web Analytics on + dub-chords-106 brought up to main (16 Nov 2026)
- **Owner enabled Web Analytics** in both Vercel projects (dashboard, Analytics tab; the Vercel MCP tools can read analytics but cannot switch it on). Both production deployments were then redeployed unchanged so `/_vercel/insights/script.js` is served (dub-chords `dpl_9kYuLKb8w5JMs51fChmPcwv7tN86`, dub-chords-106 `dpl_GJqCjoic4S7z1jGdx97LuYHL6fas`).
- **Checked via the Vercel API (`count_pageviews`):** dub-chords-106 records visits (2 visitors / 6 page views on 16 Nov). dub-chords showed 0 at the time, most likely not visited since the redeploy (same page code); re-check before assuming it is broken. The page code itself is unchanged since 14 Nov (index.html line ~29, https only, skipped in Electron / file://).
- **MISTAKE, fixed the same night:** this session deployed dub-chords-106 from 2022627 (`dpl_66iRyRxkkZp6MbUDvYrW1nno2sam`) about 3 minutes AFTER another session had put the owner-approved layout fix (12b810f / f2d0b18 / de0d85c) live there, so dub-chords-106 went back to the old layout. The owner noticed. **Restored: dub-chords-106 redeployed from main de0d85c (`dpl_47HpbBetRgwrM3LPRhp78fpkvWnT`, READY).** Both sites serve de0d85c. **Rule from this: before any deploy, `git fetch` and deploy only a sha that contains origin/main's tip (`git merge-base --is-ancestor origin/main <sha>`), never an older one.**
- **Tests run on 2022627 before that (wrong) deploy, all pass:** smoke (44 demos, 163 patches, computer + iPhone 13, no errors), seq-extras, prob-ratchet, euclid-progression, launch-extras, drums-no-strum, loop-tempo plain / tempo / drag / switch (all 0), phone-scroll (iPhone 13 shrink 560, SE 646, maxJump 0, 1 toggle), phone-scroll-drumview (maxJump 0, maxGap 25), reverb-late-step (0 skipped).
- Still open from the launch list: analytics **events** (PLAY / SHARE / CLIP / REC), not only page views (IDEAS.md "Launch").


## XY pad, tilt, patch morph (16 Nov 2026, live on both sites from main b01f617)
- **Where:** two buttons **XY PAD** and **MORPH** in the tools row after DELAY THROW (phone: the same row in the body, below the pinned bar). Both open one floating panel `#xyPanel` with two tabs: bottom-right on desktop, a bottom sheet on the phone (`position:fixed`, so it stays put while the pinned bar shrinks). x / Escape closes; closing also switches TILT off.
- **XY PAD:** X = filter cutoff (`P.fc`, log over the knob's 40-16000 Hz), Y = delay send (`P.dMix` 0-1). The top 12% is a **DELAY THROW** strip: while the finger is in it, `setThrow(true)` (same as the V key / button), off on release or leaving the strip. Values stay where you let go; **RETURN** on = filter and send spring back to where they were at touch-down. Moves go through `setters` + `updCut` / `updDelay`, so the knobs move, UNDO gets one step per drag (snapshot poll), SHARE / saving / MIDI CC see normal knob values. The dot follows presets / MIDI / undo (150 ms poll while open).
- **TILT:** `deviceorientation`; on iPhone `DeviceOrientationEvent.requestPermission()` is asked from the TILT tap. The first reading is the middle (= the current dot): left / right tilt = filter, tilt forward / back = send, 50 degrees = the whole pad; landscape swaps axes via `screen.orientation.angle`. Tilting into the top strip throws the delay. Message in the panel if permission is refused or no readings come in 1.5 s.
- **MORPH:** A and B menus list every bank (Presets, Juno 106, Dub Stabs / Pads, Bass, Keys, Motion; drums left out), USER patches, and "Sound as it is now" (captured when picked; A starts as the current sound). Slider A..B: numbers blend (log knobs like cutoff / delay tone geometrically, integer knobs like octaves rounded), choices (waveforms, chorus / delay mode, delay times, HPF mode) switch at 50%. Never touches PERF keys (tempo, arp, voice mode, flanger, sidechain...), scale / key / chord size / chord type, volume. A / 50/50 / B buttons jump. Picking the side you hear now cuts old echoes like a patch load (fxFlush); sliding does not. Works in Juno / DeepMind view (goes through `applyParams`).
- **Tested** (`tests/xy-morph.js`, headless desktop): drag sets cutoff / send to the expected values and the knob follows, throw strip on / off on release, values stay, one UNDO step goes back, RETURN springs back, TILT asks permission once (fake iOS API), +25 degrees = half the pad on X, forward tilt raises Y, TILT off stops, MORPH at 0 = A and at 1 = B on every morphed key, 50% cutoff = geometric middle, waveform switches at 50 not 49, tempo / arp / scale / voice mode unchanged, Juno view no errors, SHARE link carries the XY / morphed cutoff into a fresh page, MIDI out note + VCI-400 lights through a fake port after XY moves, Escape closes, no page errors. phone-scroll: iPhone 13 still 560, SE 646, maxJump 0. Screenshots: iPhone 13 (bottom sheet) and desktop 1440x900 checked.
- **NOT tested:** a real phone (tilt feel, iOS permission prompt, thumb drag over the sheet), by ear (zipper noise on fast cutoff moves; the filter uses the existing 15 ms smoothing), real MIDI hardware. Mac / Linux apps and the plugin not rebuilt.

## Shorter share links (v2) (16 Nov 2026, live on both sites from main b01f617)
- **How:** `sharePayload()` (the old v1 object) is unchanged; `makeLink` now packs `shToV2(v1)` (same deflate + base64url, same `#p=`). `openShared` turns `{v:2}` back into the exact v1 object with `shFromV2` and goes on through the old code; **v1 links (and older links without v) open exactly as before** (decoder untouched).
- **v2 fields:** `b` = base sound, the one with the fewest differences: a bank patch (`P:` Presets, `J:` Juno 106, `S:` Dub Stabs, `D:` Dub Pads, `B:` Bass, `K:` Keys, `M:` Motion; USER patches never, others don't have them) or a demo's own sound (`X:Demo name`), or none = the opening sound. `s` = only the values that differ from `b`. `q` = pattern: `'X:Demo name'` when it is that demo's pattern unchanged (no slots), else the pattern with steps as numbers (0 = empty step, `[s,d]`, `[s,d,[notes]]`, extras `{l,p,r}` last). `g` = arp groove only when not the default (`'X:Demo'` for an arp demo's groove, else `[motif, [[on,vel,len,oct,n?]...]]`). `c:0` only when Chords is off, `w` only for Juno / DeepMind view. Values stay exact (no rounding).
- **Lengths** on https://dub-chords.vercel.app (`tests/share-v2.js`): unchanged demos 637-749 -> 74-132 characters (~85% shorter); a preset 568 -> 140; preset + 2 knobs 566 -> 174; Juno patch 574 -> 156; edited pattern with prob / ratchet / hold / slot B / groove / chords off / Juno view 778 -> 538; drum demos ~350 -> ~270. All 46 cases: 20502 -> 6837 (67% shorter).
- **Caveat:** a v2 link built on a bank patch or demo sounds different if that patch / demo is later renamed (it falls back to the opening sound + the sent differences) or retuned. Keep names stable, or bump to v3 if banks are reworked. (v1 links have the same issue with the opening sound.)
- **Tested** (`tests/share-v2.js`): every demo, a preset, preset + knobs, a Juno patch and an all-extras case: decode(v2) equals v1 after cleanPatch / seqClean / cleanGroove; every v2 is shorter; an old v1 link and a new v2 link (with slots, Juno view, groove edit, chords off) open in a fresh page with the same sound / pattern / slot; a demo link opens with the same steps; no page errors. slots-save, prob-ratchet, launch-extras, xy-morph, seq-extras and the rest of the suite re-run (see below).
- **NOT tested:** real phones / messaging apps (link previews still come from the page's og tags, unchanged); the Mac / Linux apps and plugin (not rebuilt; they don't make links anyway).
- **Not in links (unchanged):** recorded loops. Whatever v1 carried, v2 carries; nothing was added (e.g. the selected drum sound is not part of `sharePayload` and still isn't).
## Layout clean-up on every screen size (16 Nov 2026, branch claude/effects-studio-rack, NOT merged)
Owner: "big view and simple view look disorganized; simple view is tiny". Checked 13" laptop 1280x800, 1440x900, 1920x1080, iPad portrait + landscape, iPhone 13, iPhone 15 upright + sideways.
- **Simple view is real size now** (`simpleFit`): it used to zoom the whole page down until it fitted one screen (63-78%, 50% with a card open). Now never below 100%, up to 125% on wide windows, and the page scrolls.
- **Simple view Effects card:** the Juno / DeepMind view's own Chorus + Reverb mini panels ("J ..." sections) were pulled into the card twice; `phoneLayout` now skips them. On screens >= 760 px the modules sit in a grid (Delay + Reverb side by side, Chorus / Flanger / Sidechain below), Time L / R no longer stretch.
- **Full view effects row:** Big view lays `#rowB` out as a 6-column grid (Delay + Reverb 3 each on top, the other three 2 each below), equal heights; the one-line view stretches modules to equal height. The delay's menu row wraps.
- **iPad Full view was cut off on both sides:** the panel made the page wider than the screen (945 px on an 810 screen) and `fit()` / `lockWidth()` measured that. New `viewW()` uses the screen width when innerWidth is more than a scrollbar wider than clientWidth (computers unchanged). Full view on iPad now fits (62% portrait, 83% landscape).
- **Phone sideways** (iPhone 15, 343 px tall): the pinned bar + keyboard filled the screen. In landscape under 500 px tall the pinned bar drops its knob row and the keys / wheels are lower: about 125 px of working room instead of none.
- Not changed: Full view on a phone stays a tiny overview (it is the 1280 px panel); Phone view is the way on phones. The "Effects as tabs" idea was not built: on wide screens the grid shows them all; on phones the modules stay stacked.
- **New test `tests/screens.js`** (7 sizes x both views: no sideways overflow, Simple never shrunk, effect labels >= 9 px, displays >= 200 px, no errors). All tests pass (screens, rack-knobs, smoke, fx-size, phone-scroll x2, seq-extras, slots-save, reverb-late-step). Emulation only, not on real devices.

### Live (16 Nov 2026)
- Owner said "push it, I want to see": branch merged with main (main had launch extras, probability + ratchets, BUILD panel from another session; HANDOFF / tests README conflicts kept both sides), all 12 tests pass after the merge (screens, rack-knobs, smoke, fx-size, phone-scroll x2, seq-extras, slots-save, reverb-late-step, euclid-progression, prob-ratchet, launch-extras). main fast-forwarded to f2d0b18 (dub-chords auto-deploys); dub-chords-106 production deploy dpl_ANjcjAz7noHzjiEyvPqiE4YgwbQ9 from f2d0b18. Mac / Linux apps need a rebuild to get it.

## #7 + #8 deployed (16 Nov 2026)
- Owner said "push and deploy both sites". main merged into the branch first (Studio rack, layout clean-up, tests/screens.js; notes conflicts only), full suite re-run on the merge: all OK (smoke 44 demos / 163 patches, xy-morph, share-v2 67% shorter, phone-scroll 560 / 646, drumview, rack-knobs, fx-size growth 0, slots-save, prob-ratchet, seq-extras, euclid-progression, launch-extras, drums-no-strum, reverb-late-step 0 skipped, loop-tempo all 0, screens.js OK). main fast-forwarded to b01f617; dub-chords auto-deployed READY; dub-chords-106 deployed from GitHub main b01f617.
- Queued next (relayed from the owner by the coordinating session): #9 REC WET / DRY toggle, #10 loop WAV / STEMS WET / DRY. Not started in code.
- **Follow-up (not deployed yet):** in Simple view on a big screen the XY / MORPH panel was a full-width sheet covering the keyboard; now a 420 px panel bottom-right (`html.simple .xypanel`). Real phones keep the full-width bottom sheet. xy-morph, phone-scroll (560 / 646), screens.js re-run OK; screenshot checked at 1440x900 Simple view.

## Welcome line reworded (16 Nov 2026)
- Owner found "A free Juno-style chord synth for dub techno" tacky ("dub techno is kind of irrelevant") and asked for something about making music on the phone. First-visit line is now: **phone** "Make music on your phone. Tap, then press PLAY."; **computer** "A free Juno-style chord synth. Click, then press PLAY." Still first visit only, still not on shared links. Do not bring back the dub techno wording or expand it.
- Tested: tests/launch-extras.js (regexes updated: welcome on 1st visit, not on 2nd, not on a shared link), start screen text checked headless on iPhone 13 + 1400x900.

## XY pad axes swapped (16 Nov 2026, owner; branch only, NOT deployed)
- Owner: "swap the axes". Now **up / down = filter cutoff (up = open)**, **left / right = delay send (right = more)**, the DELAY THROW strip is the right-hand 12% (it was the top). TILT follows: tilt the top away = filter opens, tilt right = more send (the dot moves the way you would drag it); landscape handling unchanged (`xyOrient`). Inside the code x / y still mean cutoff / send; only `xyPt` (pointer -> value), `xyDraw` (dot / crosshair), the tilt formula, labels and help text changed. An inversion of both axes was tried first from an earlier relayed message and undone before commit.
- Tested: `tests/xy-morph.js` updated (dot at the top for open filter, at the right for full send, throw strip on the right edge, drag / throw / RETURN / undo / tilt directions, share, MIDI out + lights) OK; smoke, phone-scroll (560 / 646), screens.js, share-v2, launch-extras, slots-save OK. iPhone 13 screenshot of the pad checked. Not tried on a real phone.

## Screen-size ideas (discussion, 16 Nov 2026)
Owner asked: "What else can be done visually for resizing - any screen, any resolution". Discussion session only: index.html NOT changed, nothing deployed. Base = layout 12b810f (live; owner loves it: refine, never redesign it away). Pictures: https://claude.ai/artifact/PXAy8v2F8wmxCVoMLx1wW2 (private).

**Audit (headless Chromium, live code at main ccfa05a, 23 sizes: 320x568 ... 3840x2160, phones sideways, iPad mini / iPad / Pro both ways, fold 280 wide; modes Phone / Full / Simple / Big / Juno / DeepMind / Drum / Kit / XY / BUILD; browser zoom 80-200%; text x1.3 emulated).** Not on real devices. Safe-area insets and Dynamic Type can't be emulated headless (CSS already uses env(safe-area-inset-*) and viewport-fit=cover).
Held up fine: no sideways scroll anywhere, zoom 80 / 125 / 150 / 200% (falls into Big view), bigger text (no clipped buttons), Simple view at real size, fxview displays use devicePixelRatio, pmeter uses it.
Problems found (numbers = measured):
1. **Small phones / phones sideways: first screen is all sequencer.** SE 375x667, SE1 320x568, Android 360x800, fold 280, all landscape phones: pinned full sequencer fills the screen, keys + knobs below the fold (keyboard top 414-668 px but covered by sequencer rows at scroll 0 on <= 800 px tall). iPhone 13 / 430 wide fine.
2. **1920x1080 and 2560x1440 (computer default = Big view):** synth ~1250 px wide centred, dark sides, page 3170 px tall, keyboard ~3 screens down. 3440 / 3840 switch to the one-screen fit: whole synth on a screen but tiny writing (p5 font 9 px at 3440), knobs strung across 2200 px. A cliff between 2560 and 3440.
3. **Upright iPad (744 / 810 / 834): Full view scaled to 62%**, writing ~5.6 px; Simple view is fine (real size). iPad landscape 83%.
4. **Phone targets:** buttons 31-38 px tall (PLAY / REC 36, rate / steps selects 31, transpose / oct 34-37, BPM +/- 32 wide), step pads 20x26. Apple 44 px. (Pads can't grow: 16 across 390 px.)
5. **XY / BUILD sheets cover the keyboard and the pinned bar on a phone while open** (by design; fine on 13 and up, covers everything on SE and sideways).
6. **Canvas sharpness:** scope + level meter (`#scope`, `#meter`) are fixed 340x300 / 300x? pixel buffers, ~1.5x at dpr 2 (soft); fxview and pmeter are dpr-correct.
7. Simple view on 3440 / 4K: capped at 125% zoom, tiny on that screen, 25 keys each ~220 px wide.
8. Already exists, don't rebuild: A- / A+ size buttons (`SIZE_Z`, `sizeLvl`) but only in Big view on a computer; `viewW()`; `simpleFit`; landscape under 500 px tall drops the knob row.

**Owner's choices (AskUserQuestion, 16 Nov):**
- **Small phones: "Start already shrunk"** (YES). On short screens the pinned sequencer starts in its small form so keys + knobs show at once; tap the bar to open it. Phones >= iPhone 13 size unchanged. Effort S-M, risk low-medium (touches `compHs` / the shrink-grow logic: re-run tests/phone-scroll.js + phone-scroll-drumview.js; iPhone 13 numbers 560 / 646 must not move).
- **Big monitors: "Fill the screen, keep it readable"** (YES). Scale the synth up on 1920+ (about 1.5-2x), keep the wide dark-side look, keyboard room so keys + knobs share a screen; laptops and Simple view unchanged. Effort M, risk medium (Big view / `fit()` / `mainFit` / `BIG` + `SIZE_Z`; tests/screens.js must still pass at 1280, 1440).
- **UI size: "A- / A+ everywhere"** (YES, not the high-contrast switch). Same buttons in Phone view and Simple view, remembered; the bigger setting makes phone buttons >= 44 px tall. Effort M, risk low-medium (phone bar height changes `compHs`: re-test scroll).
- **Extras chosen:** iPad upright opens Simple view (Full one tap away); more keys on wide screens (3-4 octaves instead of stretching); sharper meter + scope (dpr-correct buffers, tiny fix).
- **Not chosen (parked, not rejected):** KEYS jump button, only-Big-view-bigger, high-contrast mode, TV / stage mode, 256-step grid on wide screens, split-screen / iPad multitasking fit, foldable-specific layout.
- Build order suggested: sharper meter/scope (S) -> iPad upright Simple (S) -> small-phone start shrunk (S-M) -> A-/A+ everywhere (M) -> big-monitor scale-up + more keys (M). Another session builds these later; run tests/screens.js (add 1920x1080, 2560x1440, 3440x1440, 375x667 to it) plus the phone-scroll tests before deploy.
- Scratch files (audit script, screenshots) were in the session scratchpad, not in the repo.
