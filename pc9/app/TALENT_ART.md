# Talent Tree Art — TEST 08

Original art created for this release; no downloaded or third-party game textures were used for these new assets.

- `public/talent-icons`: 30 unique square 256×256 WebP illustrations, centered motifs keyed by talent IDs. The Strength branch uses fire/red-gold art, Control uses frost/electric-blue and violet, and Resilience uses green/emerald-gold. Each of the three capstones has its own distinctive ornate illustration.
- `public/achievement-icons`: 12 square 256×256 WebP emblems, one per defined achievement category; the category keys match the achievement definitions.
- `public/talent-backdrops`: 3 separate illustrated 480×960 WebP landscapes with dark central regions designed for labelled interactive nodes. They are decorative art only, not screenshots or baked UI.
- `talent-art-test.mjs`: verifies paths against actual definitions, WebP signatures, pixel dimensions and distinct hashes. Runtime UI supplies labels, ranks, locked/available states, connections, and tooltips rather than baking text into bitmap art.

The new assets use lossy WebP optimized for small local loads and crisp game-scale display. All 45 were reviewed as contact sheets and individual crops; black separator lines and irregular source grid spacing were excluded.
