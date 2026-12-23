# Curse TEST 03 – frame-rate fix
Only the Curse test branch is changed. No gameplay, profile, spell balance,
network protocol, art icons, stable version or release changes.

The old effects shared the unrestricted moving-forge batches. Combined area
effects, simultaneous casts, high-detail unit markers and translucent glows
pushed additional instance geometry, including shadow-casting meteor/orb
meshes, onto the render pipeline. The fix isolates effects in a fixed-size
instanced pool with simple unlit geometry, no shadow passes, bounded translucent
coverage, offscreen culling and no per-cast instance reallocation. Duplicate
cast+zone visuals are skipped. Preparation warms GPU buffers, and adaptive
detail reduces optional particles when repeated long frames are observed.

Identical standalone WebGL fixture (216 units and all 18 spell events, software
WebGL, 320×240; not the full map or physical PC FPS):
- TEST 02: 1,551 instances, 506,680 triangles, 13 draws.
- TEST 03: 180 instances, 12,376 triangles, 7 draws.
- 97.6% fewer spell-layer triangles in this stress fixture.
- Three fixed detail tiers and per-frame geometry/alpha coverage caps; every
  individual spell retains a visible effect.
- Local gameplay regression: 12 ordinary spells, 6 ultimates, 71 upgrades,
  19 scripted campaigns (760 waves), TCP 1–4 players. Real FPS on a player's
  hardware still needs a matched scene test.
- A native Windows smoke test now also exercises the dedicated WebGL effect
  layer. No stable release is created.
