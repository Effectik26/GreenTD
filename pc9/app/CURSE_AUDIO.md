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
