# How to fix the 3D studio (for any helper: Claude, the local model, the free brain)

Open it: `python3 -m http.server 8823` in this repo, then http://localhost:8823/3d.html
Test it: `node tests/studio-3d.js` (about 40 seconds, must end with ALL GOOD). Run it BEFORE and AFTER every change.

## The one idea
The normal page (`index.html`) runs hidden beside the picture. The 3D objects are a copy of what is on it.
- A mouse press on a 3D object is sent to the REAL button behind it. The real page makes the sound, saves, undoes.
- When the real page changes, the 3D copy is redrawn.

So: **sound, songs, saving wrong -> fix `index.html`. Looks or mouse wrong -> fix `studio3d/`.** Never write sound code here.

## Which file
| File | Job |
|---|---|
| `host.js` | opens the real page, keeps all panels unfolded, CSS for the hidden page and for the 3D menus |
| `scan.js` | READS a panel: which texts, lines and controls are on it. `RULES` at the top says what becomes a 3D object |
| `parts.js` | BUILDS one 3D object: `make.button`, `make.fader`, `make.knob`, `make.key`... and the colours (`look`) |
| `gear.js` | one machine (case + all its panels), keeps it in step with the page |
| `hands.js` | mouse, touch, wheel |
| `studio.js` | the room: light, camera, which machine shows which panels, bottom remote, menus, pop-ups |
| `three.module.min.js`, `RoundedBoxGeometry.js` | the 3D library. Do not edit |

## Common jobs
- **Move a panel to another machine**: `studio.js`, the lines `const synth = add(...)`, `rack`, `drums`... Move its name (`#rowC`) from one `roots` list to another.
- **Move or turn a machine on the desk**: `studio.js`, function `stand()`. `set(machine, x, y, z, tilt, turn, size)`.
- **Camera angle of one machine**: the `tilt:` number in its `add(...)` line.
- **New kind of control stays flat**: add its CSS name to `RULES` in `scan.js`, e.g. `['button', '..., .myThing']`.
- **A panel the page opens on top of itself lies flat on the keys**: add its CSS name to `FLOAT` in `scan.js`.
- **New button on the bottom remote**: `studio.js`, the line `make('div', 's3nav', ...)`.
- **Colours**: `look` in `parts.js`; fader colours: `faderColour` in `scan.js`.
- **Drum page layout**: it is the normal page's own drum machine (`index.html`, "THE DRUM MACHINE"). 3D only shows it.

## Faults and where to look
| What you see | Look here |
|---|---|
| A control does nothing | Works on the normal page? No -> `index.html`. Yes -> `pointerdown` in `hands.js`, and `live()` there |
| The mouse hits the thing next to it | `toPage` / `toPanel` in `gear.js` |
| Empty buttons, text missing | the last value of `f.draw(..., q.r)` in `parts.js` (where the element is NOW) |
| 3D shows an old value | `poll()` in `gear.js`, or the class/attribute is missing in `attributeFilter` in `studio.js` |
| Drum machine or synth looks scrambled on the desk | both share PLAY, steps and keys. Only the one in use may be `live` (see `flush()` in `studio.js`) |
| Panel folded or the wrong size | CSS and `hold()` in `host.js` |
| Slow in Safari | the frame must stay at `left: -3000px` in `host.js`; no big page canvases |
| "Building the studio..." never ends | a typing mistake in a file: `node --check studio3d/<file>.js` |

## Find out more in the browser console (on 3d.html)
- `studio.stats()` : all machines and how many objects they have
- `studio.go('drums', true)` : walk to `synth rack drums mix arr tape`, or `desk`
- `studio.where(studio.host.doc.querySelector('#seqPlay'))` : where a real button is on the screen
- `studio.hands.find(x, y).el` : which real element is under that spot
- `3d.html?view=drums&still` : opens at one machine without motion (good for screenshots)

## Rules
1. Change one thing, run the test, look at the page.
2. Small, plain code. No new libraries, nothing loaded from other websites.
3. New file? Add it to the list in `deploy/build.sh` (the `for (const f of [...])` line).
4. Never push or publish without the owner's OK.

## Presets on the synth (24 Dec)
On the 3D page the preset name, arrows and tabs sit top right on the synth. `host.js` moves that block (`#s3pick`) out of the SOUND row into the synth header; its place and size are the `#s3pick` lines in the CSS at the top of `host.js`. The normal page is not changed.
