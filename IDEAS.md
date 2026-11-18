# Dub Chords 106 — Ideas

Ideas for later. Nothing here is built yet (the 14 November section says what was built that day and what is still open).

## Sound

### Analog drift
One **Drift** knob that makes the synth feel less perfect, like a real analog polysynth. At 0 it sounds exactly as it does now.

- **Per-voice tuning:** each note gets a tiny random pitch offset (a few cents at most), so chord notes beat against each other slightly.
- **Slow wander:** each voice's pitch drifts very slowly over a few seconds. Too subtle to hear as vibrato; it just adds movement.
- **Filter variation:** each voice's cutoff is slightly different, so some notes are a touch brighter or darker.
- **Envelope variation:** attack and decay vary by a few percent per note, so repeated stabs aren't identical copies.

Suggested amounts: 0% = off, 20–30% = classic analog warmth, higher = worn, detuned vintage. For Spacious Chord Stab, about 15%, since the chorus already adds movement.

## Sequencer and recording

- **Move the looper up on phone:** the whole LOOP bar under the four knobs would be cramped (seven buttons, a length picker and a status line). Agreed direction: put only the ● LOOP button under the knobs and show + LAYER, STOP, UNDO and the rest once a loop exists. Send a phone-size screenshot before it goes live.

## Mac app

- **Rebuild with the latest version:** the Mac app runs its own copy of the page, so it needs rebuilding (`npm run sync` in `desktop/`, then build) to get the recent changes.

## From the 14 November 2026 session

Built that day, so not listed as ideas: link previews, Vercel Web Analytics code, Tape delay mode, the Tape Skank stab, and the looper following the tempo (time stretch). Details are in HANDOFF.md.

### Waiting on the owner
- ~~**Turn on Web Analytics in Vercel**~~ **DONE 16 Nov 2026**: on in both projects, visits counted (see HANDOFF "Web Analytics on").
- **Domain:** chosen name is **dubchords106.com** (the "106" is the sonic reference and matches @dubchords106). $12.03 a year on Vercel when checked. Optional second name dubchords.com forwarding to it, same price. Needs a card on the Vercel account first. Then: buy, connect to the project, forward the vercel.app addresses, and change `og:url` / `og:image` and the address on the 10-second clips. Avoid any name with "juno" in it (Roland trademark).
  - **Checked again 16 Nov 2026 (Vercel API):** dubchords106.com AVAILABLE, $12.03 first year, renews $12.03 / year; dubchords.com also available. **How to buy (owner said "add it to the list", not bought yet):** (1) owner adds a card in Vercel (ACM CORP team > Settings > Billing; never in chat); (2) a session runs `get_purchase_quote`, shows the owner price + taxes may apply + non-refundable + auto-renew terms; (3) owner gives registrant contact (name, email, phone, address - required by every registrar, goes only to Vercel) and says "buy"; (4) `buy_domain`, then add the domain to both projects, redirect the vercel.app addresses, update og:url / og:image and the address on the 10 s clips.
  - **Email on the domain** (e.g. hello@dubchords106.com): Vercel has no email hosting. Options: **Proton custom domain** (owner already uses Proton; needs a paid Proton plan; send + receive in the Proton inbox) or **free forwarding** (e.g. ImprovMX: mail arrives in the existing inbox; replies come from the normal address unless set up further). Either way a session adds the MX / SPF / DKIM / DMARC / verification records in Vercel DNS (`create_record`) once the owner picks a service and copies its values.
- **Listen to Tape mode and Tape Skank.** Both were tuned by measurement only. The first version of Tape was too mild to hear on a phone and was made stronger; say if the wobble, grit or darkening needs more or less.
- **Listen to the time stretch** on real chords with delay tails, and try a loop longer than one bar.

### Launch (Instagram)
- **Welcome screen:** the first thing a visitor sees is only "CLICK / TAP TO START". Add one line saying what it is and "tap, then press PLAY".
- **Count what people do:** analytics events for PLAY, SHARE, CLIP and REC, so visits can be told apart from people who actually played.
- **"Add to Home Screen" prompt:** the app installs as a PWA but nothing tells people.
- **Donation button:** nothing is set up. A Ko-fi or Buy Me a Coffee link in the header once an account exists.
- **Download links for the Mac and Linux apps:** the site does not mention them.
- **Keep the phone screen awake while playing** (Screen Wake Lock).
- **Check Instagram's built-in browser:** a cold open from the bio link on iPhone and Android should start sound cleanly.
- **One Vercel project instead of two** once the domain is live (`dub-chords` and `dub-chords-106` deploy the same code).

### Sound
- **Runaway feedback in Mono / Stereo / Ping-pong:** Feedbk above about 0.8 grows without limit (at 0.95 it passes full volume in about 9 seconds; only the master limiter stops it). It was like this before Tape mode. Delay Throw does the same if held. Option: make those modes level off the way Tape does. Not changed, because it would change how throws behave. Owner to decide.
- **Hiss for Tape mode:** not built. A little tape noise under the echoes would add to the character.
- **Tape-style loop speed** (the loop's pitch follows the tempo, like a record): offered as a switch next to the time stretch and declined. The looper is pitch-preserving only.

### Looper follow-ups
- Test the tempo-following with a real MIDI clock (the tempo wobbles; small changes are followed without re-stretching, but this was only tested with hand-set tempos).
- Past about 15 % from the recorded tempo the stretch can sound grainy; a better algorithm for big changes (or transient detection for drums) would help.

### Housekeeping
- **Tape Skank is hand-added in index.html**, outside the block the patch generator rewrites, because `tools/` is not in git. Add it to `tools/dub_patches.py` on the Mac so a regeneration cannot lose it.
- **Rebuild the Mac app and the plugin:** neither has Tape mode, Tape Skank or the time stretch yet.
- **Listening pass** on the start-up sound and the demos (most patches were tuned by measurement).
- **Send to Juno 106 / DeepMind** have still never been tried on real hardware.
- **Screen readers:** the app has one accessibility label in total.

## From the 14 November 2026 evening session
Built and live: sequencer 256 steps, chord labels (flats + slash chords), House Organ Sine, Poly-mod section + 10 Poly-Mod presets, rebuilt reverb fingerprint, Shimmer + Lush. Details in HANDOFF.md.

### Waiting on the owner
- **Listen to the 10 Poly-Mod presets** (PRESETS tab) and say which need changes. Tuned by measurement only.
- House Organ Sine: "not bad"; possible tweaks: narrow pulse on DCO 2, key click, shorter decay, drier.

### Ideas offered, not built
- **Hard sync** (the Prophet sync lead; Talking Lead only approximates it).
- **Drift** + gentle **saturation** (analog warmth), **master tone EQ** (Low / Mid / High, flat by default), **per-note stereo spread** (bass centred).
- Poly-mod to pulse width; DCO 2 as a per-voice LFO (Prophet features we don't have).
- Lush could be made stronger if it stays hard to hear.
- Declined: cutting the reverb's low end / mono bass (user: people may use the low end creatively).

### Housekeeping
- Port to the plugin and rebuild the Mac app: 256 steps, o1s/o2s/o3s, chord labels, poly-mod, new reverb IR, Shimmer/Lush.
- Not tested: sequencer playback past step 64; phone CPU of Shimmer/Lush (user: sounds OK on the phone).

## From the 15 November 2026 session

### Known issues (reported by the owner)
- **Phone drum view (fixed 15 Nov 2026):** it did exist (Drums tab, DRUM VIEW / KIT VIEW buttons) but the pinned sequencer knobs and tall keyboard left ~170 px for the editor. In drum/kit view on phone the knobs are hidden and the keys are shorter (CSS at the end of the style block). Tested on iPhone 13 emulation only, not a real phone. The REC/LOOP bar and FX displays are not shown in phone Simple view.
- **REC / LOOP bar and the new reverb / delay displays are not visible in the phone Simple view** (they live in the full layout; the displays have zero size inside the folded phone groups). Not designed for phone yet.

### Not tested on real devices
- **Background audio on iPhone** (hidden audio stream + lock-screen controls, 1.5 s scheduling while hidden). Works in headless Chromium only.
- **The new reverb and the Classic Pads** were checked by measurement only, not by ear.

### Ideas
- Draggable handles on the reverb / delay displays (drag the tail to change Size, drag echoes to change Feedback).
- Phone layout for the merged REC / LOOP bar (see the earlier looper note).

### Effects redesign: make every effect look like a premium plug-in (owner wants it; **style chosen 15 Nov 2026: A Studio rack**)
- **Mock-ups (made 15 Nov, claude.ai Design canvas "Reverb & Delay plug-in mockups"): https://claude.ai/artifact/TwvdXYPU8G49E1jX4AtNA3**. To find it in a new session: Artifact tool, `action: "list"`; it is also linked here. Four boards:
  - **A · Studio rack**: dark metal, ring knobs.
  - **B · Vintage hardware**: cream panel, tape echo, analog VU needles.
  - **C · Graph-first**: drag the display itself (same idea as "Draggable handles" above).
  - **D · Phone**: style A on a 390x844 phone.
- **Owner picked A (Studio rack) on 15 Nov 2026.** B and C are not wanted now (VU needles later).
- Already built (do not rebuild): plugin-style live displays in Reverb and Dub delay (`fxvReverb`, `fxvDelay`, `fxvAdd`, ~line 3004 of index.html) and the phone LED meter `#pmeter`.
- To do, in the chosen style: restyle the Reverb + Delay sections; then Chorus, Flanger / Phaser, Sidechain (and Shimmer / Lush, the master compressor / limiter); analog VU needle meter (owner asked for it "later with the effect redesign", like board B); phone version (board D).

## Apps and plugin (state 15 Nov 2026)
- **Linux plugin: not built, never planned.** The only plugin is the Mac AU/VST3 (repo `pnzt8n2h97-commits/dub-chords-106-plugin`, GitHub copy behind the Mac copy since 12 Nov). **Owner asked 15 Nov for Windows VST3 + Linux VST3 + Mac AU.** **Decided 15 Nov 2026:** the **Mac AU + VST3 stays built and tested on the owner's Mac** (auval, Logic/GarageBand) - never move it. **Linux VST3**: built in a Claude cloud session (the container is Linux) or by GitHub Actions ubuntu. **Windows VST3**: GitHub Actions windows runner (workflow file in the plugin repo), owner downloads the .vst3. Steps: owner pushes ~/Desktop/dub-chords-plugin to `dub-chords-106-plugin`; session adds the repo (add_repo needs the owner's OK); check the framework (JUCE/CMake?); Linux build; Windows workflow. GitHub = shared copy, the Mac stays the main place to work on the plugin. Builds would be unsigned (Windows SmartScreen / macOS Gatekeeper warnings) and untested in a real DAW on Windows/Linux until the owner tries them.
- **Plugin catch-up** (everything the web app has that the plugin doesn't): no strum on drums (15 Nov), new delay times + Echo styles (15 Nov), Bright Chord Stabs (15 Nov), 256 steps, o1s/o2s/o3s, chord labels, poly-mod, new reverb IR (14 and 15 Nov versions), Shimmer/Lush, looper time stretch, count-in/click, Classic Pads, Reel demos.
- **Linux app extras not made:** ARM64 build, .deb, Ableton Link bridge for Linux, auto-update.
- **Windows app:** not built (electron-builder `--win` target would do it).
- **Rebuild Mac + Linux apps** to get every change since 14 Nov (they bundle their own copy of index.html).

## Hardware platforms (15 Nov 2026 research, owner interested)
**M-VAVE FM-1** (~$75 pocket 6-op FM synth, 27 rubber keys, 1.54" colour screen, knobs, speaker, battery, USB + Bluetooth MIDI). Firmware opened by M-VAVE in Oct 2026 ("FM1 Open": GitHub m-vave/fm1_open, SDK, browser installer); community firmwares (Felucca, Groove OS, Virus-style engine, NES, Xfer's "Shrub"). Chip JieLi AC791N / WL82 (pi32v2), RAM / speed not published. Reviewers: it has **no chord function** (ChoralRootFM1 may cover some - check first).
- Plan: (1) owner buys an FM-1; (2) owner pushes the Mac plugin code (C++ engine to reuse); (3) **voice-count test firmware** (1 Juno voice: osc + 24 dB filter + env; count voices before dropouts) -> decides 4 vs 8 voices; (4) "Dub Chords" firmware: one-key scale-aware chords, Juno sound, chorus, dub delay + Echo styles (shorter max time), a few patches + patterns, small simple reverb (no convolution, no looper / WAV); (5) one-click Chrome install page. Alternative / extra: the web app plays the FM-1 over MIDI (needs general MIDI note out - not built).
- Screen mock-up (true 240x240 pixels, assumed panel size): `docs/fm1-mockup.html` / `docs/fm1-mockup.png` - PLAY (big chord name), KNOBS (4 knobs), ECHO STYLE, STEPS. **Owner reviewed it 15 Nov: "not bad"** - use it as the starting design (dark screen, colour stripe, one big thing per page).
**Akai MPC**: MPC OS 3.10.1 (12 Nov 2026) official **MPC Plugin SDK** (github inmusic-software/mpc-plugin-builder-sdk, MIT): plugins = Linux .so with the VST 2.4 binary interface + plugin.json + JSON skins for the touch screen and 16 knobs; arm32 (Live/One/X/Key/Force) and arm64 (Live III / XL). Experimental (a bad plugin can freeze the MPC). MPC Sample / Sample Key being fully opened (later). Plan: (a) quick win, no SDK: **MPC .xpm export** in PACK (sample pack loads as an MPC keygroup program); (b) Dub Chords 106 as an MPC plugin from the shared C++ engine (same core as Win/Linux VST3 and FM-1), needs an MPC on 3.10.1 to test.
**OWNER 17 Nov 2026 (late): "we should look into AKAI MPC OPEN SOURCE AND MAKE ONE FOR THAT TOO" = do the MPC plugin (b) above, it is now on the to-do list.** Since the note above: the plugin repo is on GitHub (`dub-chords-106-plugin`), already builds Mac AU/VST3, Windows VST3, Linux x86_64 + arm64 in CI (Linux arm64 is the closest thing to the MPC arm64 Live III / XL target; arm32 for Live / One / X / Key / Force is NOT built). First steps when we start: read `inmusic-software/mpc-plugin-builder-sdk` (plugin.json + skin format, VST 2.4 interface, how the page's WebView UI gets replaced by a JSON touch-screen skin + 16 knobs), check the licences (SDK is MIT; JUCE needs its own licence check for a closed .so), decide which parameters go on the 16 knobs, build an arm64 test .so in CI, and ask the owner whether they own an MPC on 3.10.1 to test (nothing can be tested without one). Nothing started.
**Order agreed in chat:** everything hangs on the shared C++ engine from the Mac plugin -> owner pushes ~/Desktop/dub-chords-plugin first.

## Brainstorm 15 Nov 2026 (cloud session; owner: "I like all of them")
Checked against index.html on the day. Nothing here is built. **Stems export was offered by mistake: it exists** (`#loopStems` = every layer as its own WAV in one zip, `#loopWav` = the mix). Never offer it again.

### Gaps (checked: not in the app)
1. **MIDI out of the chords and the clock (BUILT 15 Nov, see HANDOFF).** Before this, MIDI out only went to controllers (VCI-400 LEDs, Impulse / Launchkey / nanoKONTROL lights) and the Juno / DeepMind panels. Sends notes + clock so the chord engine and sequencer can drive a real Juno / DeepMind / Eurorack / a DAW. Also completes the Send to Juno 106 / DeepMind views (they send panel values only).
2. **Song mode / pattern slots (BUILT 15 Nov).** No A/B/C/D patterns or chaining. Tap-to-queue the next pattern on the next bar; phone-friendly.
3. **Install prompt, welcome screen, screen wake lock:** already listed under "Launch (Instagram)"; owner likes them, move up (cheap, every new visitor sees them).

### Chords and sequencer
4. **Voice leading and voicings (BUILT 15 Nov):** no inversion / drop-2 logic. "Smooth" picks the closest inversion each step; "Open" spreads the notes.
5. **Humanize (BUILT 15 Nov); ratchets and probability still open:** none exist (ghost steps do). Per-step probability, retrigger / ratchet rolls, small timing + velocity drift.
6. **Euclidean control:** the Euclidean cell exists only inside RANDOM (`euclid`). Add hits / steps / rotate as a control.
7. **Chord progression picker:** harmonic suggestions exist; add a circle-of-fifths wheel or "pick a mood, get 4 bars".

### Phone performance
8. **XY pad and tilt** (no devicemotion code at all): tilt moves cutoff / delay throw.
9. **Patch morph:** drag between two patches, every knob interpolates.
10. **Aftertouch / MPE:** almost nothing today.
11. **Dub mixer:** big mute buttons for chords / drums / bass that drop out into the delay, plus a siren. Check what the existing mute / solo code covers first.

### Sound and effects
12. **Spring reverb, bit-crusher, vinyl crackle** (tape hiss is already listed). Almost no lo-fi code.
13. **External audio through the effects:** mic / line in as a dub effects box. Check first whether the app already uses audio input.
14. **Light theme / colour themes:** no theme code.

### Reach
15. **Community patch of the day:** SHARE links carry patch + pattern; a gallery of shared links.
16. **Live jam over the internet:** two people synced on tempo + patterns (big).

**Suggested first picks (from the brainstorm):** 1 MIDI out, 2 pattern slots, 4 voice leading, 5 humanize.

## Queued by the owner, 16 Nov 2026 (do AFTER the folding steps 1-4 are finished)
Owner: "When everything is finished, add some reverb presets."
- **DONE 16 Nov (HANDOFF "Reverb style menu"): Reverb presets menu ("Reverb style")**, same idea as the delay's Echo style menu (`DELAY_STYLES`, `dStyleMake`, `dStyleSync`, shows Custom when the sliders match no style; also in the Juno / DeepMind Reverb panels and under the phone knobs like the Echo style). **Checked 16 Nov: nothing like it exists yet.** Reverb controls today (index.html ~line 1021-1027): `rSize` 0.5-8 s, `rDamp` 500-14000 Hz, `rPre` 0-150 ms, `rMix` (Send) 0-1, `rShim` Shimmer 0-1, `rLush` Lush 0-1.
- Starter list to design and tune by measurement (owner will listen): Tight room, Small studio, Plate, Dub chamber (dark, medium, a bit of pre-delay), Spring-ish splash (short, bright damp), Big hall, Cathedral, Dub techno wash (long, dark, high send), Shimmer pad (Shimmer up), Lush ambient (Lush up), Gated-style short bloom (short size, high send), Off. Each sets rSize / rDamp / rPre / rMix / rShim / rLush only (never tempo / delay).
- Do it in a SONNET chat (mechanical tuning), one builder at a time. Also queued for that chat: taming the clipping demos (WIP on branch `claude/wip-demo-levels`) and the drum cleanup ("(synth)" drums to the bottom of the Drums tab, remove only old fixed singles with an editable twin). See HANDOFF "CHECKPOINT: stop-and-fold".
- **DONE 17 Nov (branch claude/gated-reverb, not deployed; see HANDOFF "Gated reverb"). Gated-reverb drums, the Phil Collins "In the Air Tonight" sound (owner, 16 Nov, queue with the reverb presets).** Checked 16 Nov: nothing gated / non-linear exists (only the Electro Kit). The sound: a huge, bright room reverb on the drums that is cut off abruptly after a fixed time instead of decaying. Plan: (1) a **GATED reverb mode on the reverb return** (reverb-only gate: hold about 150-450 ms, then a fast 10-30 ms close; amount = reverb send; works on the drums, optionally the whole mix), so it can be an extra preset in the new Reverb style menu ("Gated drums", "80s gated snare", "Big gated room"); (2) a matching **80s gated kit / demo**: a big, snappy snare + tom fills + simple pattern at about 100 BPM in a VOICE kit (editable in Kit view like the other kits), SONG with a build into the fill. Tune by measurement (tail cut at the gate time, no clicks) and the owner listens. Sonnet chat, after the folding.
- **Foldable iPhone support + photo-style mockup (owner, 16 Nov).** Web search 16 Nov (secondary sources / leaks, unverified): called "iPhone Fold" (leaks) or "iPhone Duo" (WebKit Safari 27.1 coverage). Safari 27.1 viewport about 382-951 CSS px wide, 368-902 tall across postures; leaked inner panel about 7.6-7.8" 2713x1920 (about 4:3), cover about 5.5" 2088x1422. Viewport Segments API is behind a flag in Safari: use size classes, not the API. Plan: STEP 3b of the folding work (after iPads, before 4K): test grid 382x800, 800x382 (landscape cover), 951x902, 902x951, 713x951, 951x713 + in-between widths; clean screenshots into `mockups/foldable/` on branch `claude/foldable-shots`. THEN a Sonnet chat (no app code) renders a **photo-style device mockup** (device body, hinge crease, soft shadow, reflection, table surface; honest: a render, not a photograph) of the app on the cover and open screens and publishes it as an Artifact for the owner.
- **"Prophet-inspired metallic poly" patch (owner, 16 Nov: "No, the Prophet inspired metallic poly, please add it").** Checked 16 Nov: the 10 existing `Poly-Mod · ...` presets (PRESETS, ~line 1108-1117) are M1 House Organ, Glass Dub Bell, Tubular Chime, Steel Pan, Metal Clang, Laser Zap Stab, Rubber Swoop, Talking Lead, FM Dub Bass, Tine Keys. Metal Clang / Glass Dub Bell are the closest, but they are single-note bell / clang sounds, not a playable POLY CHORD pad / stab. Add a NEW patch **`Poly-Mod · Prophet Metallic Poly`** (chords on, triad / 7th): the Prophet-5 poly-mod recipe = DCO 2 (saw / triangle, slightly detuned or a fifth / octave up) and the FILTER ENVELOPE modulating DCO 1 pitch and the filter cutoff (`pmDest` Pitch+VCF, `pmOsc` + `pmEnv` moderate, short decay so it "bites" then settles), saw + pulse, resonant 24 dB filter, slow-ish chorus, a little delay; metallic, clangorous but musical, plays as poly chords; level-matched like the others (tools/trims.json / measure_patch, peak <= -1 dBFS). Maybe a 2nd variant "Prophet Metallic Pad" (slower attack, more reverb). The owner listens and says what to change. Do it in the Sonnet patch chat with the reverb presets (above) - or earlier if the owner asks. Note: the Poly-mod SECTION is also missing on phones (quick fix queued 16 Nov).
- **DONE 16 Nov (see HANDOFF "Flanger POSITION switch"): Flanger / Phaser POSITION switch (owner, 16 Nov: "Add the switch!").** Today the flanger / phaser sits BEFORE the delay and reverb (index.html ~line 2956: `n.bus -> n.flDry -> n.post -> n.master`, `n.flWet -> n.post`, `loadFlanger()`; `n.post` feeds the master AND both the delay and reverb sends). Add a small switch in the Flanger / Phaser section (and in the Juno / DeepMind effect panels like the other effect controls): **Before delay (default, must sound EXACTLY as today)** / **After delay** = the dub trick: the flanger / phaser also sweeps the ECHOES (and optionally the reverb): take the flanger input from the delay (+ reverb) return instead of only the dry bus, so each echo gets the moving comb / phase notches. Plan: a position param (e.g. `flPos`: 'Pre' | 'Post', saved in patches / share links only when not default, in PERF so patches do not overwrite it), click-free switching (short crossfade), Mix / Rate / Depth / Feedback keep working, the sidechain duck and the safety limiter stay after everything, loops / REC WET-DRY taps unaffected (dry tap is before all effects). Tests: Pre = bit-identical offline render vs today; Post = notches sweep in the echo tail (spectral check on a throw), no clicks when toggling while playing, no runaway feedback, smoke + share-v2 (default not written). Do it in the same Sonnet effects chat as the reverb presets / gated drums (after the folding).

- **Fire TV / Android TV remote mode (owner, 16 Nov: "keep it in the ideas folder").** The Android app (branch `android-app`, APK built by GitHub Actions) already has a TV launcher entry (`LEANBACK_LAUNCHER` + banner, touchscreen not required) so it shows in the Fire TV / Android TV home row, but the page is touch-only: a TV remote (arrows + select) cannot play the keys or turn knobs. Idea: a TV mode with d-pad focus, big focus rings, arrow keys moving between PLAY / pads / knobs, select = press, left/right on a knob = turn it, a proper 320x180 banner (now it is the 192 px app icon). Tested only on the Android TV emulator (loads, plays, no sound there); not tried on a real Fire TV. Existing Fire TV launcher project: ~/Desktop/tv-launcher. Also: debug APK is re-signed every CI build, so updates need an uninstall first until a fixed signing key is committed.
- **Filter should also act on the drums (owner, 16 Nov: "filter does not effect the drums. it would be good if it could").** Today drums go `drumBus()` -> `nodes.synth` (index.html ~line 2350), bypassing each voice's own VCF, so the FILTER knob (phone) / VCF cutoff (full page) does nothing to them. Idea: a "Filter drums" switch, OFF by default so existing songs and presets sound the same (option b); alternative: always on (changes every song with drums). Open questions: which control drives it (the phone FILTER knob = VCF cutoff?), resonance too or cutoff only, low-pass only. Build in the web app first (a shared filter on the drum bus following the same cutoff/res), then port to the plugin (DubSynth drum path), the Mac app, Android app and Linux/Windows builds so all match. Add a test comparing drum RMS with the filter closed vs open.

### Ideas from 16 Nov night (not built)
- **Welcome / TAP TO START on the web:** browsers need one gesture before audio. Recommended: no full-screen gate, audio starts on the first real control touch (option 2), with "first tap anywhere starts it and passes through" as the iPhone fallback (option 1). Shared links keep the "what is about to play" line. Mac/Linux app already skips it.
- **Merge the two Vercel projects (in progress):** keep dub-chords-106; finish by moving dub-chords.vercel.app (remove from project dub-chords first), then unlink GitHub from + pause dub-chords.
- **Email:** hello@dubchords106.com via ImprovMX free forwarding (MX + SPF already in Vercel DNS); owner makes the ImprovMX account + alias; later maybe a Proton custom domain.
- **Promo film (cinecode)** with dubchords106.com on the end card; copy to ~/Desktop/DubChords-Promo-Videos.
- **Process:** before proposing work run `git branch --merged origin/main` and grep the live page; stale "NOT deployed" lines caused repeated planning.

## iPad / tablet layout: OWNER LOVES THE MOCK-UP (17 Nov 2026 night) - build next
Mock-up: `docs/ipad-mock-17nov/` (`ipad-mock.html?p=osc|filter|amp|fx|pattern`, 6 PNGs; standalone, not in the app). Owner: "I love it".
- Fixed top bar: logo, demo, PLAY, REC, A/B, tempo - / LCD / +, TAP, more (⋯); 4-colour stripe.
- 5 big tabs: SYNTH / EFFECTS / PATTERN / SOUND / RECORD, one visible at a time, the page never scrolls.
- SYNTH = 3 pages (chips + swipe): Oscillators (LFO, DCO 1-3, Sub/Noise), Filter (PWM, HPF, VCF, Filter env), Amp · Mod (VCA env, Poly-mod, Voice). Portrait: Oscillators + VCF on one page, two rows.
- Keyboard always pinned at the bottom, bend + mod strips, big OCT + / -.
- Touch sizes: fader caps 46x30 px, every button >= 44 px.
Why: the iPad gets the computer panel scaled (Safari: ~.51 = too small); 17 Nov night the narrow-screen shrink was kept for mouse computers only, tablets went back to the two-row layout that scrolls. Owner: iPad web "kind of unusable" without home-screen full screen.
Still to mock before building: EFFECTS page 2 (Flanger, Sidechain), SOUND, RECORD, Amp page check, correct black-key positions. Then build as a touch-tablet mode in index.html (`isTablet()`), test on the Android tablet emulator (AVD `tablet34`) + a real iPad, rebuild the Android app.

## iPad tab layout mock-up (idea for later, owner 18 Nov 2026)
Mock-up: https://claude.ai/artifact/UffNPJw2JXGdphj13fvxHB (tabbed iPad layout, sections as tabs above an always-open keyboard).
Live iPad layout (fae9594 + Simple-view effect order bb6521c) is approved; build this only when the owner asks. Test with Chrome iPad emulation against the live version, not by tuning in the iOS simulator.
