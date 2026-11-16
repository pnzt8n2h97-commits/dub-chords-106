# Plugin catch-up spec (written 16 Nov 2026, for a Mac terminal session)

Goal: the Mac AU/VST3 plugin (`~/Desktop/dub-chords-plugin`, repo `pnzt8n2h97-commits/dub-chords-106-plugin`) matches the web app (`index.html` in this repo, source of truth) as of main `180232d`.
Read first: CLAUDE.md "What already exists" and HANDOFF.md START HERE. This file is a plan, not a record of work done. Nothing here has been built or tested yet.

## FOUND 16 Nov by reading the GitHub copy of the plugin repo (its state is 12 Nov, 006c296): this changes the plan
- **The plugin's window IS the web page.** `tools/make_plugin_ui.py` builds `UI/index.html` from the web app's `index.html` (reads `~/Desktop/dub-chords/index.html`: pull the web repo's `main` there first, or edit the path) and swaps the audio engine for a silent stand-in plus the JUCE bridge. So everything that is only interface (menus, folding bars, layouts, WIDE, demo list, Classic Pads in the menu, the drum demos) arrives by **regenerating the UI**, then testing it in GarageBand. New web code may touch audio objects the shim does not stub: run it and look for errors.
- **But the sound and the sequencer are C++** (`Source/*.h`, `DubSeq.cpp` reads patterns, `Params.cpp` registers every parameter by the web's key; the page only sends params the plugin announced). A control with no matching C++ parameter shows up and does nothing. `grep` finds none of `rGate`, `o1s`, `pmDest`, shimmer / lush or `flPos` in `Params.cpp` yet, so each needs a parameter AND the DSP, as listed below.
- **Presets:** `tools/gen_presets.py` -> `Source/PresetData.h` (319 programs on 12 Nov; the web has ~340 now). Regenerate after adding params.
- **Windows VST3 already exists** (workflow + pluginval pass + crash fix fc935b5); it only needs the same catch-up and a check on a real PC. **Linux VST3 does not** (`CMakeLists.txt` treats every non-Apple build as Windows + WebView2): needs WebKitGTK or similar, separate work.
- The plugin repo has its own planning files: `PLUGIN_PLAN.md` (the 11-step history, models per step), `PORT_MAP.md` (JS function -> C++ class, params, WebAudio quirks), `NOTES-where-we-are.md`. Read these before porting; the rules there (compare to the web per step, ask before installs / pushes, `/clear` between steps) still apply.
- Items below marked **[UI only]** need nothing but the regenerated page; the others need C++.

## Step 0 (owner, 5 minutes, before anything else)
- In `~/Desktop/dub-chords-plugin`: `git status`, commit, push to `pnzt8n2h97-commits/dub-chords-106-plugin` (d40a946 from 13 Nov was never pushed). Make a backup copy of the folder first.
- Then start the session in that folder with the web repo cloned next to it (`../dub-chords-106`) so the web code is the reference.

## Step 1 (first thing in the session): inventory, no code changes
- List how the plugin is built (UI toolkit, DSP language, parameter list, state save, step count 64, drum voices, looper). The web notes do not say how the plugin's UI is made; do not assume.
- Produce a table: web feature -> exists in plugin yes / no / partly. Start from the catch-up list below. Show the table to the owner before porting.

## Catch-up list (what the plugin lacks, from the HANDOFF notes)
Group A, parameters and data only (mechanical, low risk):
1. 256 steps (plugin is 64; the page shows 256 after regeneration, but `DubSeq.cpp` stops at 64 and saved state has 64): pattern storage, UI scroll / bar buttons, state save. **[Sonnet medium: touches state save, easy to break old projects]**
2. Hidden per-oscillator semitone offsets `o1s/o2s/o3s` (patch-only, no knob). **[Sonnet low]**
3. Chord labels, Classic Pads (18), Bright Chord Stabs, the 4 Reel demos, Poly-Mod presets (10). **[UI only for labels + demos; presets: rerun `gen_presets.py`; Sonnet low]**
4. Pattern slots A-D + SONG order, voicing menu (Normal / Smooth / Open), Human slider, probability + ratchets per step. **[Sonnet medium: sequencer timing]**
5. Echo style menu (`DELAY_STYLES`), reverb style menu (`REVERB_STYLES`), 13 delay times, Tape delay mode. **[Sonnet low for the menus, medium for Tape mode]**
6. Drums never strum while a drum / kit is selected; kit demos; Gated 80s Kit. **[web kits are bigger than the plugin's 33 one-shot drums (`DubDrums.h`); kit demos and the strum rule: check what the page sends; Sonnet low-medium]**
Group B, DSP (needs measuring against the web app, medium risk):
7. POLY-MOD (pmDest / pmEnv / pmOsc): filter env + DCO 2 into DCO 1 pitch / VCF. **[Sonnet high or Opus medium]**
8. New lush reverb IR (`makeIR`, `REV_OUT`) + SHIMMER (octave-up feedback) + LUSH (drifting delays). **[Opus medium: biggest sound change]**
9. Gate on the reverb return (`rGate`, worklet `dub-gate`): opens 1.5 ms on a hit above 0.25, holds, closes 20 ms. **[Sonnet high]**
10. Flanger / Phaser POSITION switch (Before / After delay), click-free 30 ms ramps. **[Sonnet medium]**
11. Count-in + click, looper time stretch (WSOLA, `lpStretch`) and loop follows tempo (plugin looper currently follows host PPQ with no stretch). **[Opus high; count-in + click alone: Sonnet low]**
Not for the plugin (or already arrives with the regenerated UI, nothing to port): MIDI out (the host does it; the plugin already sends keys out as MIDI on Mac), SHARE links, PWA / install banner, folding bars and every screen-size layout (UI only; the plugin window opens screen-sized, test it), XY pad / TILT (maybe later), WET / DRY take recording (the host records).

## How to check each DSP item (do not trust by ear alone)
- The web repo has measurement tools: `tools/measure_patch.js`, `tests/*.js` (offline renders). Render the same patch + notes in the web app and in the plugin and compare level, spectrum and tail (the earlier plugin work matched the web within about 1-3 dB, see HANDOFF "DrumVoiceTest").
- Run `auval -v aumu <code> <mfr>` after every build; it must stay PASS.
- Load in GarageBand / Logic: play, save and reload a project, check the state restores (256 steps!).

## Suggested order and effort
| Step | Work | Model / effort |
|---|---|---|
| 0 | Push the Mac copy, backup | owner |
| 1 | Inventory + the table | Sonnet, medium (needs careful reading) |
| 2 | Group A items 1-6 | Sonnet, low-medium: copy data and logic from index.html, one item at a time |
| 3 | Group B items 7-10 | Sonnet, medium-high, or Opus: DSP ports where a small mistake is silent or clicks; each needs a measured A/B vs the web app |
| 4 | Item 11, looper stretch | Opus / high: the most involved port (WSOLA, tempo follow, state) |
| 5 | auval, DAW state test, version tag | Sonnet, low |
| 6 | Windows + Linux VST3 via GitHub Actions | after steps 1-5, new session |

Rules for every session: one item per commit, A/B number in the commit message, update HANDOFF START HERE plugin row, never overwrite the Mac copy without a backup.

## Planning in the terminal session (can it plan like the cloud session?)
- Yes. Claude Code on the Mac reads CLAUDE.md + HANDOFF.md the same way, has plan mode (`/plan` or Shift+Tab) and can write dated notes into the repo. It does NOT have this cloud session's extras by default (Vercel deployment tools, GitHub connector, headless-browser screenshots): deploys and the web repo stay here, the plugin build / auval / DAW checks stay on the Mac.
- Plan quality follows effort: at low effort the plans are shorter and skip checks. Use medium or higher for step 1 (inventory + the table) and for every plan before a Group B item; low is fine for executing an already-written plan item.
- Habit that makes it work: end every session by adding a dated section to HANDOFF.md (what was ported, the A/B numbers, what is untested) and updating the plugin row in START HERE, so the next session, on any model, starts from the notes.
