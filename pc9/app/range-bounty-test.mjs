import assert from "node:assert/strict";
import { game, tick, command } from "./game.mjs";
import { stats, towers } from "./public/data.mjs";
import { combatStats, invalidate } from "./public/modifiers.mjs";
import { items } from "./public/items.mjs";
import { auras, auraRank } from "./public/auras.mjs";
import { damage, loot } from "./treasury.mjs";

const near = (actual, expected) => assert(Math.abs(actual - expected) < 1e-8, actual + " != " + expected);
for (let k = 0; k < 7; k++) {
  const s = game(1);
  s.items[1] = { owner: 0, k: 3 };
  assert.match(items[3].desc, /0\.36/);
  for (let l = 1; l <= 5; l++) {
    for (const branch of [0, 1, 2]) {
      const t = { i: 0, k, l, branch, pos: [0, 0], slots: [1] };
      Object.assign(t, stats(t));
      near(combatStats(s, t).range, 0.8 * (1.2 * (towers[k][3] + 0.35 * (l - 1) + (branch === 2 ? 1.5 : 0)) + 0.45));
      near(combatStats(s, t).radius, k === 1 ? 2.1 : k === 2 ? 1.52 + 0.18 * (l - 1) : 0);
    }
  }
}
for (const a of auras) {
  const t = { k: 7, l: 4, branch: 2, aura: a.id };
  near(stats(t).range, auraRank(t).range);
}
const fight = game(2, { gates: [3, 1] });
fight.gold[0] = 10000;
assert(command(fight, 0, { op: "build", id: 60, k: 0 }));
assert(command(fight, 0, { op: "wave" }));
tick(fight);
fight.left = 1;
fight.timer = 500;
const creep = fight.units.find(u => u.originOwner === 1);
assert.equal(creep.originGate, 1);
fight.units = [creep];
creep.speed = 0;
creep.hp = creep.max = 1;
fight.shots = [];
const tower = fight.built[60], [x, y] = creep.pos;
tower.cd = 0;
fight.items[99] = {owner: 0, k: 23};
tower.slots[0] = 99;
invalidate(fight);
// Old range was 5.4; the new radius is 4.32. Allied targeting still works.
tower.pos = [x + 4.55, y];
tick(fight);
assert.equal(fight.shots.length, 0);
tower.pos = [x + 4.25, y];
const initial = [...fight.gold];
for(let j = 0; j < 10 && fight.units.length; j++) tick(fight);
assert.equal(fight.units.length, 0);
assert.equal(fight.gold[0], initial[0]);
assert(fight.gold[1] >= initial[1] + 5);
assert.equal(fight.totals[0].kills, 1);
assert.equal(fight.totals[1].kills, 0);
// Verify poison ticks use the same origin-only gold path as a direct hit.
const poison = game(2, { gates: [3, 1] });
assert(command(poison, 0, { op: "wave" }));
tick(poison);
poison.left = 1;
poison.timer = 500;
const poisoned = poison.units.find(u => u.originOwner === 1);
poison.units = [poisoned];
Object.assign(poisoned, { hp: 1, speed: 0, dot: 1, poison: 100, dotOwner: 0, dotGold: 0.3 });
const beforePoison = [...poison.gold];
tick(poison);
assert.equal(poison.units.length, 0);
assert.equal(poison.gold[0], beforePoison[0]);
assert(poison.gold[1] >= beforePoison[1] + 5);
assert.equal(poison.totals[0].kills, 1);

const s = game(3, { gates: [3, 0, 2] });
// Isolate fractional bounty from the separately randomized day bonus.
s.weather = { ...s.weather, gold: 1 };
s.random = () => 0.99;
for (let id = 1; id <= 5; id++) {
  const u = { id, k: 0, i: 1, originOwner: 2, originGate: 2, max: 1, hp: 1 };
  damage(s, u, 5, 0, 0.12);
  loot(s, u, 5);
}
assert.deepEqual(s.gold, [240, 240, 268]);
assert.deepEqual(s.totals.map(t => t.kills), [5, 0, 0]);
assert.deepEqual(s.totals.map(t => t.earned), [0, 0, 28]);
console.log("Seven tower ranges, item/UI range, unchanged auras and splash, pre/post range allied hit, origin-only bonus and fractional gold OK");
