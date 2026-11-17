# MOCK-UPS: synth fills the width, pattern grid folded to a thin step strip (17 Nov 2026)
Real app + injected CSS / calls (`tests/mocks-fit-width-17nov.js`); `index.html` NOT changed. Headless Chromium only. `report.json` has the numbers.
- Pattern grid -> thin strip (playhead LED + step toggles kept). SYNTH always open, other bars folded, thicker faders.
- Scale: the biggest at which the page fits the height with the keyboard at its smallest (150 css px). The keyboard then grows to fill the rest, never taller than ~3.5x a key width (iPad portrait fix: keys no longer look like planks).
- Laptops / 1920: the page is taller than the screen, so it scrolls and the keyboard stays folded.
- Known: 2560x1440 and 4K leave ~240 / ~370 px empty at the bottom (keyboard cap); iPad portrait wraps the synth into 3 rows with sparse rows 2-3.
