# MOCK-UPS: synth fills the width, pattern grid folded to a thin step strip, no empty space (17 Nov 2026)
Real app + injected CSS / calls (`tests/mocks-fit-width-17nov.js`); `index.html` NOT changed. Pattern grid -> 18 px strip (playhead LED + step toggles kept). SYNTH always open, other bars folded.
Scale: the biggest at which the synth is ONE full row (balanced, last row >= 80% full). Leftover height -> the keyboard opens and stretches to fill it (needs >= 100 css px, else it stays folded). Laptops / 1920: page taller than the screen, so it scrolls (nothing to fill). Report: `report.json`.
Headless Chromium only.
