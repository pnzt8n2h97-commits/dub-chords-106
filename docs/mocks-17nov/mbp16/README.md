# MOCK-UP: MacBook Pro 16" full screen (1728x1117): effects folded, ONLY synth + keyboard open, synth in one row across the full width (17 Nov 2026)
Real app + injected CSS / calls (`tests/mocks-mbp16-17nov.js`); `index.html` NOT changed. Headless Chromium only.
Scale 0.755 (layout 2267 css px wide = the width at which all synth groups fit one row). Thicker faders. Two versions: pattern grid as a thin strip (264 px empty at the bottom), and pattern pads visible (165 px empty at the bottom).

## Effects opened (same mock, 0.755 scale, effects compact in 5 columns, Chorus first)
- `mbp16-effects-open-keyboard-folded.png`: synth + effects open, keyboard folded (KEYS bar): fits one screen (page 1120 px vs 1117 px screen).
- `mbp16-effects-open-with-keyboard.png` (+ `__scrolled-down`): keyboard also open at its smallest: page 1246 px, 129 px too tall, so the keyboard is below the fold.
Script: `tests/mocks-mbp16-effects-17nov.js`.
