# Demo levels: PARKED 16 Nov 2026 (owner: folding first). Not merged, not deployed.
Measured with tests/demo-levels.js (new): each demo one pass (4-20 s) at its own tempo; "into limiter" = after Volume/Boost + compressor, the limiter rounds above -0.9 dBFS.
Before (worst of 2 runs, dBFS / samples >= 1.0): Skyline 12 +1.5 / 102, Groove 04 -0.4 / 0 (9 over 0.9), Dancefloor 10 -0.1 / 0 (22 over), Tape Dub 13 -0.2 / 0,
  Full drums house -0.6, Steppers dub kit -0.8, Dub techno minimal -0.6; single-drum demos (vol 1): Hats 808 swing +4.3 / 16, Hats 909 16ths +2.7 / 24, Hats shuffle +2.5 / 20,
  Hats closed 8ths +2.2 / 14, Kick stutter +1.9 / 335, Snare roll +1.2 / 10, Kick driving +0.6 / 13, Kick breakbeat +0.6 / 6, Ride quarter +0.6, Ride bell +0.6 / 6, Clap syncopated +0.6 / 6,
  Hats open offbeat +0.6 / 4, Snare snappy backbeat +0.4 / 2, Clap double tap +0.4 / 6, Snare pickup +0.3, Kick hard 4otf 0.0, most other 909 singles -0.2..-1.0. Synth demos without Boost are fine (-4..-13).
Changed (index.html): DEMO_TRIM_DB table after DEMOS = per-demo Volume trim in dB (params wrapped; sound + timing unchanged). Trims over 3 dB: Hats 808 swing -6.5, Hats 16ths -5,
  Hats closed 8ths -4.5, Hats shuffle -4.5, Kick stutter -4, Skyline 12 -3.5, Snare roll -3.5.
After (1 run): 37 of 45 under -1 dBFS; still over: Skyline 12 -0.1 (needs ~-2 dB more), Hats 909 offbeat +0.7, Hats 909 open on the and +0.6 (not trimmed yet), Hats 16ths -0.9,
  808 swing -0.6, closed 8ths -0.5, shuffle -0.4 (the hat demos vary run to run: chance steps + Human loudness).
Left: hats need about 2 dB more (or trim the hat voice level instead of the demo, to keep them audible: their RMS is already -34..-37 dB), Skyline 12 -2 dB more; re-run
  tests/demo-levels.js twice (variation); add it to tests/README.md; run the suite (smoke, share-v2: demo params are v2 link bases, drum-demos, loop-tempo claps); notes + CLAUDE.md line.
