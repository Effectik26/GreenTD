import assert from "node:assert/strict";
import { game, command, tick } from "./game.mjs";
import { damage, income } from "./treasury.mjs";
import { price, life, prizes } from "./public/luck.mjs";
import { stats, point, reward } from "./public/data.mjs";
import { preview, kindAt, count } from "./public/waves.mjs";
import { detector } from "./public/auras.mjs";
import { specialNotice, invisible } from "./public/special.mjs";
import { encode, decode } from "./public/protocol.mjs";
import { combatStats } from "./public/modifiers.mjs";
const snap = (s) => decode(JSON.parse(encode({ s }))).s;
const wave = (n, w) => {
  const s = game(n);
  s.w = w - 1;
  assert(command(s, 0, { op: "wave" }));
  return s;
};
for (const n of [1, 2, 3, 4]) {
  for (let w = 1; w <= 40; w++) {
    const s = wave(n, w),
      p = preview(s, w);
    assert.equal(p.total, n * count(w, s.laneSize));
    assert.equal(invisible(w), [7, 21, 34, 38].includes(w));
    for (let j = 1; j <= count(w, s.laneSize); j++)
      assert(p.entries.some((e) => e.k === kindAt(w, j, s.laneSize)));
    if (!invisible(w)) continue;
    assert.match(specialNotice({ phase: "fight", w: w - 1 })[1], /Обнаружение/);
    s.random = () => 0.999;
    assert(command(s, 0, { op: "build", k: 0, id: 0 }));
    tick(s);
    const u = s.units[0];
    u.d = 19;
    u.pos = point(0, 19, s.map);
    u.speed = 0;
    tick(s);
    assert.equal(s.shots.length, 0);
    assert(s.units.every((u) => u.hidden && (w !== 38 || u.k === 9)));
    assert(command(s, 0, { op: "build", id: 1, k: 7, aura: detector.id }));
    s.built[1].pos = u.pos;
    tick(s);
    tick(s);
    assert.equal(snap(s).units[0].hidden, false);
    assert(s.shots.some((p) => p.target === u.id));
    assert(command(s, 0, { op: "sell", id: 1 }));
    assert(u.hidden);
    const hp = u.hp;
    tick(s);
    assert.equal(u.hp, hp);
  }
  const s = wave(n, 35);
  assert.equal(kindAt(35, 2, n) === 9, false);
  s.left = 1;
  s.random = () => 0.999;
  tick(s);
  assert.equal(s.units.length, n);
  const factor = s.weather.gold;
  for (const u of s.units) {
    assert.equal(u.boss, 7);
    assert.equal(reward(u), reward({ k: 9 }) * 3);
    damage(s, u, u.max * 2, (u.i + 1) % n, 0);
  }
  tick(s);
  assert.equal(s.phase, "prep");
  assert.deepEqual(s.weather, s.ordinary);
  assert.equal(s.aurumLoot.length, n);
  assert(
    s.aurumLoot.every(
      (e) => e.gold === Math.round(210 * factor) && e.crystals === 3,
    ),
  );
  assert(s.crystals.every((v) => v === 3));
  assert(s.gold.every((v) => v === 240 + Math.round((210 + 73) * factor)));
  for (let i = 0; i < 5; i++) tick(s);
  for (let i = 0; i < n; i++) assert.deepEqual(snap(s).aurumLoot, s.aurumLoot);
  assert(s.crystals.every((v) => v === 3));
}
assert.equal(price, 3);
assert.equal(life, 60);
assert.equal(
  prizes.reduce((a, p) => a + (p.type === "item" ? p.weight : 0), 0),
  3860,
);
for (const p of prizes.filter((p) => p.type === "buff")) {
  const s = game(3);
  const before = prizes.slice(0, p.id).reduce((a, b) => a + b.weight, 0);
  s.random = () => (before + 1) / 10000;
  s.countdown = 200;
  s.crystals[1] = 3;
  assert(command(s, 1, { op: "spin", order: 1 }));
  assert.equal(s.crystals[1], 0);
  for (let i = 0; i < 56; i++) tick(s);
  assert.equal(s.buffs[1][p.value], 60);
  assert.deepEqual(snap(s).buffs, s.buffs);
  for (let i = 0; i < 1199; i++) tick(s);
  assert(s.buffs[1][p.value] > 0);
  tick(s);
  assert.deepEqual(s.buffs[1], {});
}
const s = wave(1, 1);
s.elapsed = 239.9;
tick(s);
const u = s.units[0];
u.hp = u.max * 0.375;
tick(s);
assert.equal(u.hp / u.max, 0.375);
assert.equal(u.max, Math.round(u.baseMax * s.weather.health));
for (let j = 0; j < 100; j++) income(s, 0, 5);
assert.equal(s.gold[0], 240 + Math.round(500 * s.weather.gold));
const base = [4.5, 4.3, 4, 4.6, 4.7, 8, 5];
for (const [k, r] of base.entries())
  for (let l = 1; l <= 5; l++)
    for (const branch of [0, 1, 2]) {
      const t = { k, l, branch, i: 0, slots: [], pos: [0, 0] };
      const expected = (r + (l - 1) * 0.35 + (branch === 2 ? 1.5 : 0)) * 0.96;
      for (let j = 0; j < 3; j++) Object.assign(t, stats(t));
      assert(Math.abs(combatStats(s, t).range - expected) < 1e-6);
    }
console.log(
  "40 waves, invisible targets, 1–4 Aurum payouts, HP transitions, fractional income, ranged upgrades, 60s buffs OK",
);
