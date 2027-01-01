# Curse of the Abyss — additional audio, test mode only

The new music loops `public/curse-theme.ogg` and `public/curse-finale.ogg`
are original deterministic procedural compositions/synthesis for this project.
No borrowed recordings, samples, melodies, stock library or Suno tracks are
used in these files. Source: `curse-audio-source.py`. Both use 32kHz stereo
Vorbis and wrap natural tails across loop boundaries. The in-game Music and
Master sliders govern them and the final-wave music switches only in Curse mode.

All 18 spell families have original short synthesized motifs (plus separate
draft, rarity, cooldown-ready, curse, mutation, synergy and casino cues) in
`public/sound.mjs`. They route to the existing mixer/limiter and are capped
at four curse cue voices, with per-family and global spacing. Classic
audio files and the original menu/day/night sound playback remain unchanged.

This note applies to these newly generated assets only; it does not certify
the commercial license of any previously supplied soundtrack.

## Combat Juice test update

Five additional original, deterministic synthesized tracks (32 kHz stereo
Vorbis; source curse-juice-audio-source.py; no external recordings, samples,
or AI music services):

| Track | Duration | Purpose |
|---|---:|---|
| curse-calm | 38.4 s | Preparation / subdued defeat |
| curse-pulse | 57.6 s | Ordinary-wave rhythmic layer |
| curse-finale-pulse | 38.4 s | Boss / final-wave rhythmic layer |
| curse-alarm | 4.8 s | Low-throne heartbeat |
| curse-victory | 9.0 s | One-shot victory resolution |

The percussion layers use the same phase clock and 64-beat lengths as the
existing original themes. Music remains under the shared Music/Master buses.
The client selects mood with density hysteresis and fade transitions, never
changes mechanics. Local synthesized spell sustain beds are cached by family,
with at most three concurrent sources and stopped on pause/cleanup. New cue
motifs, actual-hit/death journal routing and streak/ultimate accents use the
existing mixer, volume settings and bounded polyphony; classic and old-host
legacy sample playback is retained. No new external license conditions are
introduced by these files.

Tests: node curse-juice-audio-test.mjs (mock WebAudio, state transition,
dedup/reconnect/loop cleanup and original OGG headers); node audio-test.mjs
(classic/legacy sample routing). These tests do not claim subjective listening
or physical sound-device verification.

## 0.24.1
Spell and ultimate events use spell-audio.mjs. The battle mixer routes positional tower, creature, boss and merchant cues separately. Repeated non-boss wound cues use one voice and a 550 ms interval. Boss reactions retain their own channel and priority.
