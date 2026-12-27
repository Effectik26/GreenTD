import { play } from "./run-match.mjs";
import { strict as assert } from "node:assert";
import { fields } from "./public/data.mjs";
// Replay the same host weather rolls in this test process. Combat uses its own stream.
import crypto from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import { mock } from "node:test";
import { initRng } from "./random-test.mjs";
function replay(args) {
  const random = initRng(args.seed ?? 73);
  const roll = mock.method(crypto, "randomInt", (min, max) => {
    if (max === undefined) {
      max = min;
      min = 0;
    }
    return min + Math.floor(random() * (max - min));
  });
  syncBuiltinESMExports();
  try {
    return play(args);
  } finally {
    roll.mock.restore();
    syncBuiltinESMExports();
  }
}
const rows = [];
for (const map of Object.keys(fields))
  for (let n = 1; n <= fields[map].paths.length; n++) rows.push({ map, n });
for (let mono = 0; mono < 7; mono++) rows.push({ mono });
for (const difficulty of ["easy", "hard", "siege"]) rows.push({ difficulty });
for (let j = 0; j < 20; j++) rows.push({ casino: true, seed: j + 91 });
rows.push(
  { casino: true, n: 3 },
  { casino: true, n: 3, feed: true },
  { forced: [24, 25, 26] },
  { forced: [24, 25, 26, 27, 33, 38] },
  { forced: [24, 25, 26, 27, 33, 38], difficulty: "siege" },
);
for (const args of rows) {
  const result = replay(args);
  console.log(JSON.stringify({ args, ...result }));
  if (args.map) {
    assert.equal(result.w, 40);
    assert(result.hp > 0);
    assert(result.items.every((v) => v === 0));
  }
}
// Keep the original weather sequence and cover the other reported failures.
for (const seed of [73, 74, 75, 76, 77]) {
  const args = { map: "solo", siegePlan: true, difficulty: "siege", seed };
  const result = replay(args);
  console.log(JSON.stringify({ args, ...result }));
  assert.equal(result.w, 40, `Solo siege seed ${seed} ended on wave ${result.w}`);
  assert(result.hp > 0, `Solo siege seed ${seed} lost the throne`);
  assert.equal(result.phase, "won");
  assert.deepEqual(result.items, [0]);
}
