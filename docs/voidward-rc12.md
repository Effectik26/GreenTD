# VOIDWARD TD RC12 — menu audio and Curse HUD hotfix

- Existing local menu theme: RC11 could stay silent after a failed read or decode.
  Retry with backoff, use the device's default sample rate if necessary, and allow
  local title-screen autoplay. Respect saved master/music volumes and mute.
  No music file changed, and the user's private soundtrack overlay is not included.
- Plot counter, temporary positive boosts, and Curse status share a vertical,
  wrapping stack. Active curses show their actual authoritative description and
  inclusive last wave; suspended status is distinguished during Abyss Gates.
- No game balance, models, map geometry, profile format or network wire changes.
- Stable v0.23.17 is untouched. Browser regressions include real client snapshots
  with injected renderer-only boost/curse fixtures, actual audio decode and mixer
  signal; Windows speakers and actual Steam/multiplayer across physical PCs
  cannot be verified by the local browser harness.
