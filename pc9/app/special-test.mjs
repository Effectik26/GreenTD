import assert from "node:assert/strict";
import { command, game, tick } from "./game.mjs";
import { count, kindAt, preview } from "./public/waves.mjs";
import { auras, auraRank, detector } from "./public/auras.mjs";
import { reward, point, fields } from "./public/data.mjs";
import { damage } from "./treasury.mjs";
import { encode, decode } from "./public/protocol.mjs";
import { defaults, validateSpecial, specialNotice } from "./public/special.mjs";
const roundtrip = (s) => decode(JSON.parse(encode({ s }))).s;
const act = (s, op, opts = {}, i = 0) =>
  assert(command(s, i, { op, ...opts }), op);
const spawn = (w, n = 1) => {
  const s = game(n);
  s.gold.fill(10000);
  s.w = w - 1;
  s.random = () => 0.99;
  act(s, "wave");
  tick(s);
  s.timer = 500;
  return s;
};
const build = (s, id, k = 7, i = 0) =>
  act(s, "build", { id, k, aura: detector.id }, i);
function place(s, u, d) {
  u.speed = 0;
  u.d = d;
  u.pos = point(s.gates[u.i], d, s.map);
}
assert.throws(() =>
  validateSpecial({ goldMultiplier: -1, detectionRadius: 5 }),
);
assert.throws(() => validateSpecial({ goldMultiplier: 2, detectionRadius: 0 }));
assert.equal(specialNotice({ phase: "prep", w: 13 })[1], "Золотая волна");
assert.match(specialNotice({ phase: "fight", w: 20 })[1], /21.*Обнаружение/);
assert.equal(specialNotice({ phase: "fight", w: 19 }), undefined);
for (let n = 1; n <= 4; n++) {
  const s = spawn(14, n);
  assert.equal(preview(s, 14).label, "Золотая волна");
  for (let i = 1; i <= count(14, n); i++) assert.equal(kindAt(14, i, n), 0);
  assert.equal(s.units.length, n);
  for (const u of s.units) {
    assert.equal(u.k, 0);
    assert.equal(reward(u), 5 * s.special.goldMultiplier);
    damage(s, u, 100000, (u.i + 1) % n, 0);
  }
  tick(s);
  tick(s);
  assert.deepEqual(
    s.gold,
    Array(n).fill(
      10000 + Math.round(5 * s.special.goldMultiplier * s.weather.gold),
    ),
  );
  assert.equal(roundtrip(s).effects.filter((e) => e.coins).length, n);
  assert.equal(
    s.totals.reduce((a, t) => a + t.kills, 0),
    n,
  );
}
const leak = spawn(14);
leak.units[0].d = fields.pass.lengths[0] - 0.001;
tick(leak);
assert.equal(leak.hp, leak.maxHp - 1);
assert.equal(leak.gold[0], 10000);
assert(!leak.effects.some((e) => e.coins));
const tuned = game(1);
tuned.special = validateSpecial({ goldMultiplier: 3, detectionRadius: 7.25 });
tuned.w = 13;
act(tuned, "wave");
tick(tuned);
build(tuned, 4);
assert.equal(reward(roundtrip(tuned).units[0]), 15);
assert.equal(roundtrip(tuned).built[4].range, 10.15);
for (const aura of auras) {
  for (let l = 1; l <= 5; l++) {
    for (const branch of l < 3 ? [0] : [1, 2]) {
      const t = { k: 7, aura: aura.id, l, branch };
      const previous = aura.radius + 0.38 * (l - 1) + (branch === 2 ? 1.8 : 0);
      for (let i = 0; i < 3; i++) Object.assign(t, auraRank(t));
      assert(Math.abs(t.range - previous * 1.4) < 1e-8);
    }
  }
}
assert.equal(reward({ k: 0 }), 5);
assert.equal(reward({ k: 9 }), 70);
assert.deepEqual(
  preview(tuned, 21).entries.map((e) => e.k),
  [4, 5],
);
// Overlapping allied fields, exact range, losing line of sight, sale and pause.
const s = spawn(21, 2);
s.special = defaults;
s.walls.fill(0);
const u = s.units[0];
assert(u.hidden);
place(s, u, 9);
build(s, 4);
assert.equal(u.hidden, false);
build(s, 20, 7, 1);
s.built[20].pos = [-14, -1.5];
tick(s);
act(s, "sell", { id: 4 });
assert.equal(u.hidden, false);
assert.equal(s.effects.filter((e) => e.k === 16).length, 1);
place(s, u, 17.7);
tick(s);
assert.equal(u.hidden, false);
place(s, u, 17.71);
tick(s);
assert(u.hidden);
act(s, "up", { id: 20 }, 1);
assert.equal(u.hidden, false);
assert.equal(roundtrip(s).units[0].hidden, false);
assert.equal(roundtrip(s).units[1].hidden, true);
assert.equal(s.effects.filter((e) => e.k === 16).length, 2);
act(s, "pause");
const paused = encode({ s });
tick(s);
assert.equal(encode({ s }), paused);
act(s, "pause");
act(s, "sell", { id: 20 }, 1);
assert(u.hidden);
// Existing towers cannot acquire an invisible target. A moving enemy crosses both edges.
const walk = spawn(21);
walk.special = defaults;
walk.walls[0] = 0;
const creep = walk.units[0];
creep.d = 2;
creep.speed = 5;
build(walk, 1, 0);
tick(walk);
assert.equal(walk.shots.length, 0);
build(walk, 4);
for (let j = 0; j < 12; j++) tick(walk);
assert.equal(creep.hidden, false);
assert(walk.shots.some((p) => p.target === creep.id) || creep.hp < creep.max);
for (let j = 0; j < 52; j++) tick(walk);
assert(creep.hidden);
// A delayed direct shot, old poison and a splash on the rim must not hurt hidden enemies.
const a = spawn(21);
a.special = defaults;
const v = a.units[0];
place(a, v, 9);
build(a, 4);
build(a, 9, 0);
tick(a);
assert(a.shots.length);
act(a, "sell", { id: 4 });
Object.assign(v, { dot: 1, poison: 100, dotOwner: 0 });
for (let j = 0; j < 6; j++) tick(a);
assert.equal(v.hp, v.max);
assert(!a.shots.length);
const b = spawn(21);
b.special = defaults;
const visible = b.units[0];
place(b, visible, 15.9);
const unseen = { ...visible, id: ++b.uid };
place(b, unseen, 16.7);
b.units.push(unseen);
build(b, 4);
build(b, 5, 2);
build(b, 3, 3);
tick(b);
assert(!visible.hidden && unseen.hidden);
assert(b.shots.length > 0 && b.shots.every((p) => p.target === visible.id));
for (let j = 0; j < 6; j++) tick(b);
assert(visible.hp < visible.max && unseen.hp === unseen.max && !unseen.slow);
console.log(
  "Gold, coin events, custom settings, previews, scout warning, shared reveal, radius, overlap, pause, attacks, DOT, AOE, wire OK",
);
