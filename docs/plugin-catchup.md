# Plugin catch-up spec (written 16 Nov 2026, for a Mac terminal session)

Goal: the Mac AU/VST3 plugin (`~/Desktop/dub-chords-plugin`, repo `pnzt8n2h97-commits/dub-chords-106-plugin`) matches the web app (`index.html` in this repo, source of truth) as of main `180232d`.
Read first: CLAUDE.md "What already exists" and HANDOFF.md START HERE. This file is a plan, not a record of work done. Nothing here has been built or tested yet.

## Step 0 (owner, 5 minutes, before anything else)
- In `~/Desktop/dub-chords-plugin`: `git status`, commit, push to `pnzt8n2h97-commits/dub-chords-106-plugin` (d40a946 from 13 Nov was never pushed). Make a backup copy of the folder first.
- Then start the session in that folder with the web repo cloned next to it (`../dub-chords-106`) so the web code is the reference.

## Step 1 (first thing in the session): inventory, no code changes
- List how the plugin is built (UI toolkit, DSP language, parameter list, state save, step count 64, drum voices, looper). The web notes do not say how the plugin's UI is made; do not assume.
- Produce a table: web feature -> exists in plugin yes / no / partly. Start from the catch-up list below. Show the table to the owner before porting.

## Catch-up list (what the plugin lacks, from the HANDOFF notes)
Group A, parameters and data only (mechanical, low risk):
1. 256 steps (plugin is 64): pattern storage, UI scroll / bar buttons, state save.
2. Hidden per-oscillator semitone offsets `o1s/o2s/o3s` (patch-only, no knob).
3. Chord labels, Classic Pads (18), Bright Chord Stabs, the 4 Reel demos, Poly-Mod presets (10).
4. Pattern slots A-D + SONG order, voicing menu (Normal / Smooth / Open), Human slider, probability + ratchets per step.
5. Echo style menu (`DELAY_STYLES`), reverb style menu (`REVERB_STYLES`), 13 delay times, Tape delay mode.
6. Drums never strum while a drum / kit is selected; kit demos; Gated 80s Kit.
Group B, DSP (needs measuring against the web app, medium risk):
7. POLY-MOD (pmDest / pmEnv / pmOsc): filter env + DCO 2 into DCO 1 pitch / VCF.
8. New lush reverb IR (`makeIR`, `REV_OUT`) + SHIMMER (octave-up feedback) + LUSH (drifting delays).
9. Gate on the reverb return (`rGate`, worklet `dub-gate`): opens 1.5 ms on a hit above 0.25, holds, closes 20 ms.
10. Flanger / Phaser POSITION switch (Before / After delay), click-free 30 ms ramps.
11. Count-in + click, looper time stretch (WSOLA, `lpStretch`) and loop follows tempo (plugin looper currently follows host PPQ with no stretch).
Not for the plugin: MIDI out (the host does it), SHARE links, PWA / install banner, folding bars and every screen-size layout, XY pad / TILT (maybe later), WET / DRY take recording (the host records).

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
