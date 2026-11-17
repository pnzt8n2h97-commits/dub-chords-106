# Visual plan, 17 Nov 2026 (design first, MacBook Pro 16" first)

Status: PLAN ONLY. Nothing here is built in `index.html`. Nothing is pushed to main. Screens: `docs/screens-17nov/` (start with `contact-sheet-mbp16-1728x1117.jpg`). Mocks: `docs/mocks-17nov/`. All seen only in headless Chromium.

## 1. Goals, in the owner's words
- "On BIG screens everything folds by default and the main SYNTH bar looks GLORIOUS" (top priority, "more important than anything").
- Faders "too small / not friendly enough": thicker, easier to grab. NOT stretched to fill height ("looks like empty rails").
- Every view should try to show the first synth row.
- "It looks perfect on the MacBook Pro 16 screen, full screen": that look is the baseline and must not get worse. No tiny zoomed labels, no ultrawide that "looks like shit".
- Brand: bg #15161a, panels #2c2f35 / #23262b, gold #f2b632, orange #e8672a, red #d6372f, blue #2f7fc1, teal #4fe3d6, italic DUB CHORDS 106 with the four-colour stripe.

## 2. Honest review of today's screens (what is weak)
- **MacBook 16" (1728x1117):** opens with SOUND open and SYNTH folded, so the first screen shows no synth at all (the thing the owner wants first). SYNTH folded is a plain grey bar like SOUND / EFFECTS / RECORD: nothing marks it as the main instrument. Opening SYNTH makes the page ~1870 px tall: keyboard is two screens away, the first synth row starts at y~830 of 1117. Between the pad grid (~330 px) and the fold bars there are ~230 px for logo + tempo with a lot of empty space right of the tempo box.
- **14" / 13" / 1440:** everything folded, so the first screen is pads + logo + 6 grey bars + keyboard: tidy, but no sound controls visible; opening SYNTH pushes the keyboard off screen. Same plain bars.
- **1920x1080:** same as above; a clean first screen but the page is wider than useful, bars are just text on grey.
- **2560x1440 and 4K:** open SOUND + RECORD + SYNTH + EFFECTS: page is 2962 px (2560) / 3274 px (4K at 1x) tall on a 1440 / 2160 screen, the keyboard is far below. This is the opposite of the owner's "everything folds" order (known, HANDOFF TOP PRIORITY). At 4K the labels are small relative to the screen (the Big layout scales ~1-1.1x only).
- **Ultrawide 3440x1440:** WIDE layout fits one screen-ish but the faders and labels are small, a big dead gap beside the logo stripe, and the keyboard is below the fold (page 1713 on 1440). This is what the owner disliked.
- **iPad 1024x1366:** opens SOUND + RECORD + SYNTH, long page, keyboard below the fold.
- **iPhone 15 (393 wide) and sideways:** folds to SCOPE only (folded cards work); not part of the big-screen goal; leave alone.
- **Everywhere:** fader rails are 6 px with a 16x32 cap; value text is ~11 px grey; the tick marks are faint. The hit area is the cap, easy to miss.
- **Juno / DeepMind views:** see `...__4-juno-view` / `5-deepmind-view`; not reviewed in detail, only captured.

## 3. Design pieces (shared by all options)
### 3.1 SYNTH header ("glorious")
Rack faceplate, 72 px tall (SOUND / EFFECTS etc. stay 44 px so SYNTH is clearly the main one): metal gradient with a top highlight; four-colour stripe (gold / orange / red / blue) down the left edge as in the logo; **SYNTH** in 30 px italic 900 with a slight glow; summary line in wide-tracked small caps; a big LED (16 px) that glows gold when open; delay-amber / reverb-teal accents reserved for the EFFECTS bar. Mock: `A-faceplate-*`.
### 3.2 Faders
- Visible: rail 6 -> 12 px with an inner shadow, cap 16x32 -> 26x46 with a grip line; stronger tick marks; value readout 11 -> 13 px, brighter, shown bigger while dragging.
- Hit area: an invisible 44 px wide column per fader (cap + rail), so a miss is hard.
- Behaviour: click on the rail jumps there (then drags); double-click resets to the patch / default value; mouse wheel = fine step, Shift+wheel = finer; arrow keys when focused.
- Fader HEIGHT does NOT grow with the screen (owner: empty rails). Bigger screens get scale (`bigK`), not longer rails.
- Mock shows the thicker look only; the extra hit area and click-to-jump are behaviour and are not in the mock.
### 3.3 Folding per screen class
| class | open on start | folded | keyboard | notes |
|---|---|---|---|---|
| MacBook 16" (>=1700 wide, ~1100 tall) | SYNTH | SOUND, EFFECTS, PATTERN tools, RECORD | slide-up drawer (see option C) or stays at page end (A/B) | first synth row must be on the first screen |
| 14" / 13" / 1440 / 1920 | none (first screen = pads + bars + keys), SYNTH opens on tap | all | stays visible, as today | no change except the new SYNTH bar |
| 2560 / 3440 ultrawide / 4K (big screens) | **everything folded** (owner order) | all five | stays visible | scale up with `bigK` so bars are readable; tap SYNTH -> it fits the screen |
| iPad | as today | | | not in the owner's brief; leave |
| phone | as today | | | leave |
Remembering taps per class stays as is (`dubChords106.fold.<class>`).
### 3.4 First synth row without tiny text
Never zoom the synth down. Instead (a) compact pattern strip: pads ~110 px instead of ~230 when SYNTH is the open bar, (b) logo + tempo + buttons on one row at >=1700 px (today the tempo box is on its own row), (c) keyboard into a drawer. That frees ~350 px: first synth row (LFO..HPF) fits on 1117 px tall with room.
### 3.5 Optional graphic panels (from the backup branch idea)
Small live graphics in the SYNTH header: waveform (from DCO waves), filter curve (from cutoff / res), envelope shape (from ADSR). Mock `B-...` uses drawn stand-ins. Real version reads `P` and redraws on change only (no 30 fps loop).

## 4. Options for the owner to pick
- **A, Faceplate only (smallest change).** New SYNTH header + thicker faders. Folding as in 3.3, keyboard stays at page end, no graphics. Mocks `A-faceplate-screen`, `A-faceplate-folded-header`, `A-faceplate-fullpage`. Risk: lowest. Does NOT solve "first synth row on first screen" on the 16" (SYNTH row starts at y~830).
- **B, Faceplate + live graphics.** A + three small graphics in the header (wave / filter / envelope), which also make the folded SYNTH bar look alive. Mock `B-faceplate-graphics-*`. Risk: low-medium (new canvas code, must follow patch changes, one more thing to draw on 4K).
- **C, Synth-first (B + layout).** B + compact pattern strip + one-row logo/tempo + keyboard drawer, so the first synth row is on the first screen on the 16". Mock `C-synth-first-screen` only shows B with the drawer handle (compact strip NOT mocked yet). Risk: highest: moves the keyboard (used constantly; drawer must open on a key press / tap and not break MIDI / computer-keyboard play), touches the layout the owner called "perfect".
Recommendation: A first (ships fast, visible), then B, and decide C after looking at A/B on the owner's own screen.

## 5. Risks
- Owner already rejected stretched faders, one-row zoomed synth, and the ultrawide result: each step is small and shown first.
- Fold rules are shared by 5 screen classes and by `fitting` code (`foldView`, `mainFit`, `midPlan`, `bigK`, WIDE): changing the default folding needs a screen-by-screen check, not just the 16".
- Thicker faders change widths: row packing in the Juno / DeepMind views and the phone must be checked.
- Keyboard drawer: focus, computer-keyboard play, MIDI, touch on iPad.
- Not tested on real hardware: only headless Chromium here.

## 6. What to test
- `tests/screens.js` (7+ sizes, overflow / label size) and `tests/wide-layout.js` before / after each step; `node tests/shots-17nov.js` for the before / after pictures at all sizes.
- **Stale tests to update first** (reported in the session brief; I have NOT re-run them today): `tests/fold-computer.js` and `tests/fold-phone.js` time out on the TAP TO START overlay (the page now re-adds `#start` when headless audio is not running; hide it with CSS as `tests/shots-17nov.js` does) and `fold-computer.js` expects the old 4K rule (SYNTH + EFFECTS open). New rule: big screens all folded.
- New checks: fader hit area (click 10 px beside the rail moves it), click-to-jump, double-click reset, wheel step; keyboard drawer plays notes when open and closed; header graphics follow a patch change.

## 7. Rollout (one small visible change at a time; each shown as a screenshot BEFORE it goes live)
1. Fix `fold-computer.js` / `fold-phone.js` (no visible change).
2. SYNTH faceplate header (option A part 1). Screenshot on MBP 16 + 14 + 4K -> owner OK -> main.
3. Fader look (thicker rail / cap, bigger numbers). Screenshot of all synth rows + Juno + DeepMind views -> OK -> main.
4. Fader behaviour (hit area, click-to-jump, double-click, wheel). Tested, no new look.
5. Big screens fold everything by default (2560 / ultrawide / 4K), scaled readable. Screenshots at those sizes -> OK -> main.
6. Header graphics (option B).
7. Option C pieces one at a time: one-row logo / tempo, compact pattern strip, keyboard drawer.
Every step: work on a branch, owner sees screenshot, then merge to main and deploy (HANDOFF "Deploying the web app"). Nothing goes to main before the owner approves the screenshot.
