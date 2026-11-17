# MOCK-UPS: "everything folds, SYNTH always open, keyboard if there is room, thicker faders" (17 Nov 2026)
Real app in headless Chromium + injected CSS / calls (`tests/mocks-fold-all-17nov.js`). `index.html` is NOT changed; nothing is built.
Rules used: SOUND / EFFECTS / PATTERN tools / RECORD folded; SYNTH has no fold bar and is always open; thicker faders (12 px rail, 26x46 cap); WIDE layout off on the ultrawide.
Keyboard: shown when the page still ends inside the screen, otherwise hidden behind a "KEYS" handle. On screens >= 2400 px the scale is the biggest at which synth + keyboard fit.
Images: `contact-sheet-fold-all.jpg` (all sizes) and one file per size; `__fullpage` = the whole scrolling page where it is taller than the screen.
Seen only in a headless browser. Pattern pads / logo / tempo are unchanged, which is why smaller screens run out of height.
