import assert from "node:assert/strict";
import { game, command, tick } from "./game.mjs";
import {
  combatStats,
  enemyModifiers,
  invalidate,
} from "./public/modifiers.mjs";
import { items, itemBonuses } from "./public/items.mjs";
import { encode, decode } from "./public/protocol.mjs";
import { settle, loot, damage } from "./treasury.mjs";
import { drops, prizes, price, draw } from "./public/luck.mjs";
import { auras } from "./public/auras.mjs";
const s = game(3);
s.gold.fill(50000);
const run = (op, m, i = 0) => command(s, i, { op, ...m });
let weight = 0;
for (const p of prizes) {
  const roll = (weight + 0.5) / 10000;
  for (const v of [roll, (weight + p.weight - 0.5) / 10000])
    assert.equal(draw(() => v).pid, p.id);
  s.random = () => roll;
  s.elapsed += 6;
  s.crystals[0] = 10;
  const order = s.history[0].length + 1,
    pre = s.gold[0];
  assert(run("spin", { order }));
  assert(!run("spin", { order: order + 1 }));
  assert.equal(s.history[0].at(-1).pid, p.id);
  s.elapsed += 2.8;
  settle(s);
  assert.equal(s.crystals[0], 10 - price + (p.type === "refund" ? p.value : 0));
  assert.equal(
    s.gold[0],
    pre + (["gold", "jackpot"].includes(p.type) ? p.value : 0),
  );
  s.elapsed += 6;
  assert(!run("spin", { order }));
  weight += p.weight;
}
assert.equal(weight, 10000);
assert.equal(s.bags[0].length, 6);
s.crystals[0] = 2;
assert(!run("spin", { order: 19 }));
assert(run("build", { id: 0, k: 0 }));
assert(run("build", { id: 1, k: 3 }));
assert(run("build", { id: 20, k: 0 }, 1));
const eq = (uid, slot, dest = 0, expect = null) =>
  run("moveItem", { uid, dest, slot, expect });
for (let j = 0; j < 6; j++) assert(eq(j + 1, j));
assert(!eq(1, 6));
assert(!eq(1, -2));
assert(!eq(1, 1, 20));
assert(!eq(1, 1));
assert(eq(1, 1, 0, 2));
assert(eq(2, 4, 1));
assert(eq(1, 4, 1, 2));
assert.deepEqual(s.built[0].slots, [null, 2, 3, 4, 5, 6]);
assert(run("up", { id: 0 }));
assert.equal(s.built[0].slots.filter(Boolean).length, 5);
assert(eq(1, null, -1));
assert(run("giveItem", { uid: 1, to: 2 }));
assert(!run("giveItem", { uid: 1, to: 2 }));
assert(!run("sellItem", { uid: 1 }));
assert(run("sellItem", { uid: 1 }, 2));
assert(!run("sellItem", { uid: 1 }, 2));
assert(run("sell", { id: 0 }));
s.random = () => 0.7;
s.crystals[0] = 130;
for (let j = 0; j < 23; j++) {
  s.elapsed += 6;
  assert(run("spin", { order: 19 + j }));
  s.elapsed += 2.8;
  settle(s);
}
assert.equal(s.bags[0].length, 28);
assert.equal(new Set(s.bags[0]).size, 28);
assert(eq(29, 0, 1));
assert(eq(28, 1, 1));
assert.deepEqual(itemBonuses(s, s.built[1]), items[s.items[29].k].mods);
assert(run("pause"));
const clone = JSON.stringify(s);
tick(s);
assert(!run("spin", { order: 42 }));
assert(!run("sell", { id: 1 }));
assert.equal(JSON.stringify(s), clone);
assert(run("pause"));
assert.deepEqual(
  decode(JSON.parse(encode({ s }))).s,
  JSON.parse(JSON.stringify(s)),
);
for (const a of auras) {
  const f = game(2);
  f.gold.fill(60000);
  const b = (i, id, k) =>
    assert(command(f, i, { op: "build", id, k, aura: a.id }));
  b(0, 0, 0);
  b(1, 20, 7);
  f.built[20].pos = [-5, 2.9];
  b(0, 4, 7);
  f.built[4].pos = [-5, -1.8];
  const t = f.built[0],
    u = { k: 0, res: 0.65, armor: 0.6, pos: t.pos };
  const get = () =>
    a.enemy ? enemyModifiers(f, u).eff : combatStats(f, t).aura;
  assert.equal(get()[a.key], a.base / 100);
  assert(command(f, 1, { op: "up", id: 20 }));
  assert.equal(get()[a.key], (a.base + a.step) / 100);
  assert(command(f, 1, { op: "sell", id: 20 }));
  assert.equal(get()[a.key], a.base / 100);
  assert(command(f, 0, { op: "sell", id: 4 }));
  assert.equal(get()[a.key], undefined);
}
for (const [k, r, n] of [
  [0, 0.029999, 1],
  [0, 0.03, 0],
  [9, 0.899999, 1],
  [9, 0.9, 0],
]) {
  const t = game(2);
  t.random = () => r;
  const v = { id: 1, i: 1, k, hp: 11, pos: [0, 0] };
  damage(t, v, 200, 0, 0);
  damage(t, v, 1, 1, 0);
  loot(t, v, k === 9 ? 70 : 5);
  assert.deepEqual(t.crystals, [0, n]);
  assert.equal(t.totals[0].damage, 11);
  assert.equal(t.gold[0], 240);
  assert.equal(t.bags.flat().length, 0);
}
for (const k of [1, 3, 4]) {
  const t = game(2);
  t.random = () => 0;
  command(t, 0, { op: "build", id: 0, k });
  t.built[0].pos = [-2.25, 0.3];
  command(t, 0, { op: "wave" });
  t.left = 0;
  const u = {
    i: 1,
    k: 0,
    id: 1,
    d: 23.07,
    pos: [1.27, -1.16],
    hp: 1,
    max: 100,
    speed: 0,
    armor: 0,
    res: 0,
    slow: 0,
    dot: 0,
  };
  if (k === 4) Object.assign(u, { dot: 2, poison: 50, dotOwner: 0 });
  t.units = [u, { ...u, id: 2 }];
  for (let j = 0; j < 60; j++) tick(t);
  assert.deepEqual(t.crystals, [0, 2]);
  assert.equal(t.totals[0].kills, 2);
}
const d = game(1);
d.crystals[0] = 15;
d.hp = 1;
command(d, 0, { op: "wave" });
while (d.phase === "fight") tick(d);
assert.equal(d.phase, "lost");
const end = JSON.stringify({ ...d, finale: 5, crystals: [0] });
for (let j = 0; j < 200; j++) tick(d);
assert.equal(JSON.stringify(d), end);
console.log(
  "18 rewards, cooldown, 6 slots, upgrade/sale, queue, transfer, wire, pause, 9 auras, thresholds, splash, chain, DOT, defeat OK",
);
import { validate } from "./public/checks.mjs";
import { profile } from "./public/waves.mjs";
import { limits as L } from "./public/limits.mjs";
validate();
function battle(k, enemy, ids = [], random = 0.999) {
  const f = game(1);
  f.random = () => random;
  f.gold.fill(40000);
  command(f, 0, { op: "build", id: 0, k });
  const t = f.built[0];
  ids.forEach((k, j) => {
    t.slots[j] = j + 1;
    f.items[j + 1] = { id: j + 1, k, owner: 0 };
  });
  command(f, 0, { op: "wave" });
  f.left = 0;
  const m = profile(f, enemy === 9 ? 6 : 1, enemy);
  const u = {
    i: 0,
    k: enemy,
    id: 11,
    pos: [-5, -1.5],
    d: 19,
    speed: 0,
    max: 50000,
    hp: 50000,
    dot: 0,
    slow: 0,
    res: m.res,
    armor: m.armor,
  };
  f.units.push(u);
  for (let j = 0; j < 10; j++) tick(f);
  return { f, t, u, z: combatStats(f, t), hit: 50000 - u.hp };
}
assert.equal(battle(3, 8, [9, 20, 28]).hit, 0);
assert(battle(3, 8, [35]).hit > 0);
assert.equal(battle(2, 5).hit, 0);
assert(battle(2, 5, [12]).hit > 0);
assert(battle(0, 1).hit < battle(0, 0).hit);
assert(battle(3, 6).hit < battle(3, 1).hit);
assert(battle(0, 0, [0, 1, 2, 3, 4, 5]).hit > battle(0, 0).hit);
assert.equal(battle(3, 7).hit, 0);
const { f, t, u, z } = battle(0, 9, [30, 27, 13, 11, 33, 26], 0);
assert(
  u.lock > 2 &&
    u.stun <= L.bossStun &&
    z.stun === L.stun &&
    z.duration === L.stunTime &&
    z.crit === L.crit,
);
f.buffs[0] = { power: 0.1, speed: 0.1, gold: 0.1 };
invalidate(f);
let power = combatStats(f, t).phys;
command(f, 0, { op: "pause" });
let then = JSON.stringify(f);
tick(f);
assert.equal(JSON.stringify(f), then);
command(f, 0, { op: "pause" });
tick(f);
tick(f);
assert.deepEqual(f.buffs[0], {});
assert(combatStats(f, t).phys < power);
for (const { k } of items) {
  const { z } = battle(0, 0, [k]);
  for (const v of Object.values(z))
    if (typeof v === "number") assert(Number.isFinite(v) && v >= 0);
}
const y = game(1);
y.gold[0] = 9999;
for (const [id, k, aura] of [
  [3, 7, 1],
  [5, 7, 7],
  [0, 0],
])
  assert(command(y, 0, { op: "build", id, k, aura }));
let q = combatStats(y, y.built[0]);
assert(q.crit > 0 && q.delay < y.built[0].delay);
assert(command(y, 0, { op: "build", id: 2, k: 7, aura: 2 }));
assert(enemyModifiers(y, { pos: y.built[2].pos, res: 0, armor: 0.1 }).slow > 0);
assert.equal(enemyModifiers(y, { pos: [16, 0], res: 0, armor: 0.1 }).slow, 0);
console.log(
  "Config, profiles, target classes, immunity, penetration, regen, control caps, buff expiry and cache OK",
);
