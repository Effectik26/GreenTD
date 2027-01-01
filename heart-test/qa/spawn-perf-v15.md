# V15 NPC spawn rendering regression
The V14 runtime preloaded GLB assets, but first draw still did a skeletal clone and bound all nine animation clips synchronously on the rendering path. It kept only ten free actors per LOD; subsequent waves reused only ten rigs, even after more had spawned. V15 decouples instance creation from the drawing callback, budgets 144 spare rigs total / 24 per LOD, warms the current wave's kinds and a short lookahead in preparation, pauses speculative unrelated asset streaming in fight, and warms current boss/Abyss rigs. Native renderer precompiles the PBR/light/shadow-receiving shader variants using the real map lighting context. The software renderer does not precompile these variants.

## Reproduce
From the workspace root after extracting V15 into build/VOIDWARD-TD-Demo/resources/app and installing qa dependencies:
- `node qa/spawn-perf.mjs`: loads actual V14 and V15 NPC GLB assets via local HTTP and exercises production actor APIs in Chromium. Seven waves of 16 active bodies for two NPC kinds, four simultaneous births per rendered stage frame, separately high and low LOD. Timing includes actor stage, animation activation and mixer update, not GPU drawing. Raw observations: spawn-perf-raw.jsonl.
- `node qa/spawn-pool-regression.mjs`: real GLB NPC/boss reuse, shadow and material restoration through death, reset and reappearance.
- `node qa/spawn-live.mjs`: full client worker + asset protocol on software GPU, solo real map first wave; verifies incoming creep pool counters and checks browser errors. Software GPU timings are not physical Windows GPU measurements.
- `node qa/actor-static-regression.mjs`: approved NPC and boss model inventory, exact Veyron content hash and retired model exclusions.

## Measured CPU-stage results (milliseconds, same harness/inputs)
| LOD | V14 median | V15 median | V14 p95 | V15 p95 | V14 max | V15 max |
| --- | --- | --- | --- | --- | --- | --- |
| Low | 1.2 | 0.3 | 8.3 | 2.2 | 9.7 | 2.5 |
| High | 1.0 | 0.2 | 5.7 | 2.0 | 8.7 | 2.2 |

V15 benchmark had zero synchronous cold clones. Pool regression passed. Physical Windows GPU frame rate and native shader compile timing are unverified by these CPU/SwiftShader tests.
