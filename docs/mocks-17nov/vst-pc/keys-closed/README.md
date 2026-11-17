# MOCK-UP: plugin window 2400x1000, steps open, effects closed, KEYS CLOSED (17 Nov 2026)
Result: scale rises to 1.01 (natural one-row width) and the page fits (993 px of 1000 px), so there is no leftover for longer faders (fader length search ended at 144 px vs 140 px). Longer faders would need a taller window. Script `tests/mocks-vst-keysclosed-17nov.js` (`long` = fader-length search). Headless Chromium only; window size is a guess.

## Steps hidden too (2400x1000, keys closed, effects closed)
`*-STEPS-HIDDEN.png`: normal fader length leaves 134 px empty at the bottom (scale 1.05). `*-STEPS-HIDDEN-LONG-FADERS.png`: the faders grow from 140 to 264 css px and the window fits exactly (996 of 1000 px). Script `tests/mocks-vst-stepshidden-17nov.js`. Step grid hidden with no bar (the toggle would live in the PATTERN button, not mocked).
