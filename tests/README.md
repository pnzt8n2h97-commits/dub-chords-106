# Tests (headless Chromium via Playwright)

Not published (vercel.json copies only the site files). Written 15 Nov 2026. Run them before deploying a change to timing, the looper, the phone layout or drums.

Setup once (on the Mac): `cd tests && npm init -y && npm i playwright && npx playwright install chromium`
(In a Claude cloud session Playwright + Chromium are already installed.)

Every script takes the path to index.html: `node tests/<script> "$PWD/index.html" [args]`

| Script | What it checks | Good result |
|---|---|---|
| `smoke.js` | Computer + iPhone 13: page errors, all demos load and play, every patch in the tabs loads, view switch | `errors: none`, `demoErrors: []`, `patchErrors: []` |
| `loop-tempo.js <plain\|tempo\|drag\|switch>` | Records a real 1-bar loop of a clap demo, then: tempo changes / BPM drag / demo switch + stop/start | every `...Ms` value 0 (or the loop length, e.g. 1935.48 = 0 folded) |
| `phone-scroll.js` | Pinned sequencer on iPhone 13 + SE: slow scroll, jitter at the switch point, flicks | `maxJump` 0-1, jitter `toggles: 1` |
| `phone-scroll-drumview.js` | Same in Drum / Kit view | `maxJump: 0`, `maxGap` <= 26, no toggle at y=0 |
| `preset-keeps-scale.js` | Every sound in every tab (computer, phone, Juno view) leaves scale / key / chord settings alone; with the old html as 2nd argument also checks each sound still loads the same | `OK` |
| `drums-no-strum.js` | Strum 60 ms: kit kick + clap together, synth chord still strums | `36@0.0ms 39@0.0ms`, `0,60,120` |
| `reverb-late-step.js` | Reverb impulse rebuilt only when Size / Damp change (flush copies the cache); sequencer plays late steps instead of dropping them (main thread blocked 200 ms x6) | `sameSettingsRebuilds: 0`, `skippedSteps: 0` |
| `clap-render.js` | Offline render of each clap / kick: where the sound starts and peaks | reference numbers in HANDOFF "Claps land on the beat" |

Headless Chromium logs "The AudioContext encountered an error from the audio device" (no sound card): harmless.
| `seq-extras.js` | Human, Voicing, pattern slots + SONG, MIDI OUT (fake port: notes, Note Off on release, clock / Start / Stop timing) | see HANDOFF "MIDI out, pattern slots, voicing, Human" |
| `fx-size.js` | Reverb / Delay displays keep a constant width (no feedback from the canvas pixel buffer), also after a window resize | `growth 0`, `OK` |
| `slots-save.js` | Slots A-D + SONG in snapshot / restore / SHARE link | `OK` |
| `launch-extras.js` | Welcome line, install banner, wake lock (~35 s) | `OK` |
| `prob-ratchet.js` | Per-step probability + ratchets: save / clean / slots / share link, seeded chance, ratchet timing, MIDI out, popup chips | `OK` |
| `euclid-progression.js` | BUILD panel: Euclid hits / steps / rotate, moods + wheel progression, rhythm kept, state round trip | `OK` |
| `xy-morph.js` | XY pad (cutoff / send / throw strip, RETURN), TILT with a fake deviceorientation + iOS permission, patch MORPH (A / B / log middle / choices at 50% / PERF kept), UNDO, SHARE, MIDI out + VCI lights | `OK` |
| `share-v2.js` | Shorter SHARE links: v2 decodes to the same v1 payload for every demo / preset / extras case, old v1 links and new v2 links open in a fresh page, prints v1 vs v2 lengths | `OK`, total ~67% shorter |

- `screens.js`: 7 screen sizes (13" laptop, 1440, 1920, iPad both ways, iPhone 13, iPhone 15 sideways) in both views: nothing off the side, Simple view never shrunk, readable effect labels.
- `rack-knobs.js`: the Studio rack ring knobs drive the real controls; the delay mode switch.
- `drum-demos.js`: every drum demo loads with Kit view / Drum view open, plays, no errors; kit demos carry slots A-D + SONG, chance, ratchets, Human; SONG switches only at a pattern's end; DRUM SOUNDS button; synth demo afterwards clears demo slots. Computer + iPhone 13. Good result: `OK`.
| `rec-wetdry.js` | REC WET / DRY: 4-bar take of one chord with heavy delay + reverb; dry tail silent, wet rings, same length, file names | `OK` |
| `loop-wetdry.js` | Loop WAV / STEMS WET / DRY: dry copy per new layer, old layer falls back to wet, tempo change, IndexedDB round trip with / without dry | `OK` |
| `fold-phone.js` | Folding bars on phones: folded on opening, SHARE visible, drawers open on tap and are remembered, Full view / computers untouched | `OK` |
| `flanger-position.js` | Flanger POSITION switch: default Before, gain routing both ways, echoes only pass through the flanger in After, toggling while playing stays finite | `OK` |
- `screens.js` now also covers MacBook Pro 14" (1512x982), 16" (1728x1117), 2560x1440 and 4K 3840x2160 (16 Nov).
| `fold-computer.js` | Folding bars on computers: laptop windows folded, page short, keyboard not pinned, bars open / remembered per screen class, Juno panel in SYNTH, 4K unchanged | `OK` |
| `reverb-styles.js` | Reverb style menu: every style matches itself, Custom when moved, Off, shimmer cleared, delay / tempo untouched, menus in section / Juno / DeepMind / phone row; computer + iPhone 13 | `OK` |
| `reverb-gate.js` | GATED reverb: Gate off renders bit-identical to the build without it (pass the old html as 2nd argument), Gate on cuts the tail at the hold time (offline render, seeded), no click, no runaway; gated styles in the menu, old patch / share link, the 80s demo; computer + iPhone 13 | `OK` |
| `wide-layout.js` | WIDE layout on ultrawide / big screens: auto on at >= 2.1:1, off on 16:9, WIDE button flips + is remembered, Synth and Effects side by side, no overflow / errors; phone hidden | `OK` |
| `effects-leak.js` | Effects stay inside the panel with SYNTH folded (Big view off + on, at load and after a resize / full screen) on MBP 14 / 16 / 13 + 1920 | `OK` |
