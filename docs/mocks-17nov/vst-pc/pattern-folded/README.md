# MOCK-UP: plugin window, PATTERN folded entirely (step grid too) (17 Nov 2026)
Same as ../README.md but the step grid is hidden behind a STEPS bar (PLAY / REC / demo / A-D stay). Script `tests/mocks-vst-nopattern-17nov.js`. Window sizes are guesses; desktop + title bar drawn with PIL, not a real DAW. Headless Chromium only.
Finding: the STEPS bar costs about as much height as the thin step strip, so folding "entirely" gains nothing over the strip unless the toggle moves into the top row.
