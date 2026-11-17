# MOCK-UP: MacBook Pro 16" full screen (1728x1117): effects folded, ONLY synth + keyboard open, synth in one row across the full width (17 Nov 2026)
Real app + injected CSS / calls (`tests/mocks-mbp16-17nov.js`); `index.html` NOT changed. Headless Chromium only.
Scale 0.755 (layout 2267 css px wide = the width at which all synth groups fit one row). Thicker faders. Two versions: pattern grid as a thin strip (264 px empty at the bottom), and pattern pads visible (165 px empty at the bottom).

## Effects opened (same mock, 0.755 scale, effects compact in 5 columns, Chorus first)
- `mbp16-effects-open-keyboard-folded.png`: synth + effects open, keyboard folded (KEYS bar): fits one screen (page 1120 px vs 1117 px screen).
- `mbp16-effects-open-with-keyboard.png` (+ `__scrolled-down`): keyboard also open at its smallest: page 1246 px, 129 px too tall, so the keyboard is below the fold.
Script: `tests/mocks-mbp16-effects-17nov.js`.

## Shorter Delay card (owner: "too much height")
In the delay card the mode switch (MONO / STEREO / PING-PONG / TAPE) moves up into the title line next to ON; Style, Time L and Time R sit on ONE row; smaller labels (the "DUB DELAY" subtitle is hidden). Files: `*-TIGHT*.png` (`-closeup` = the effects row). Result: page 1147 px with keyboard (30 px over the 1117 px screen), 1021 px with keyboard folded (96 px spare). Known: the title "DUB DELAY" touches the mode switch. Script: `tests/mocks-mbp16-effects-17nov.js ... keys|nokeys tight`.
