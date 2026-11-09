# Dub Chords 106 — Ideas

Ideas for later. Nothing here is built yet.

## Sound

### Analog drift
One **Drift** knob that makes the synth feel less perfect, like a real analog polysynth. At 0 it sounds exactly as it does now.

- **Per-voice tuning:** each note gets a tiny random pitch offset (a few cents at most), so chord notes beat against each other slightly.
- **Slow wander:** each voice's pitch drifts very slowly over a few seconds. Too subtle to hear as vibrato; it just adds movement.
- **Filter variation:** each voice's cutoff is slightly different, so some notes are a touch brighter or darker.
- **Envelope variation:** attack and decay vary by a few percent per note, so repeated stabs aren't identical copies.

Suggested amounts: 0% = off, 20–30% = classic analog warmth, higher = worn, detuned vintage. For Spacious Chord Stab, about 15%, since the chorus already adds movement.

### Poly-mod (Prophet-5 style)
Let the filter envelope and a second oscillator modulate oscillator 1's pitch and the filter, per voice, for metallic, bell-like and evolving tones.

## Sequencer and recording

- **Fix chord labels on step pads:** show flats in flat keys (Eb, not D#) and name slash chords correctly (Bb/D, not Dm).
- **Move the looper up on phone:** put the LOOP bar right under the four knobs so people find it.

## Mac app

- **Rebuild with the latest version:** the Mac app runs its own copy of the page, so it needs rebuilding (`npm run sync` in `desktop/`, then build) to get the recent changes.
