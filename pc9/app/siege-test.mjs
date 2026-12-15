import assert from "node:assert/strict";
import { game, tick, command, silence } from "./game.mjs";
import {
  capacity,
  isOpen,
  fields,
  landPrice,
  owner,
  distance,
  point,
} from "./public/data.mjs";
import { count, preview, kindAt } from "./public/waves.mjs";
import { combatStats, enemyModifiers } from "./public/modifiers.mjs";
import { decode, encode } from "./public/protocol.mjs";
import { loot, damage } from "./treasury.mjs";
import { prizes } from "./public/luck.mjs";
const op = (s, i, op, p = {}) => command(s, i, { op, ...p });
const advance = (s, n) => {
  for (let k = 0; k < n; k++) tick(s);
};
for (const [map, f] of Object.entries(fields)) {
  const pads = f.pads.flat();
  const seats = f.paths.length;
  assert.equal(pads.length, seats * 20);
  for (const [i, p] of pads.entries())
    for (const q of pads.slice(i + 1))
      assert(distance(p, q) > 2, map + " " + i + " " + p + " " + q);
  for (let n = 1; n <= seats; n++)
    for (let first = 0; first < seats; first++) {
      const gates = Array.from({ length: n }, (_, i) => (first + i) % seats);
      const s = game(n, { gates, map });
      s.gold.fill(6000);
      for (const [i, g] of gates.entries()) {
        for (let j = 0; j < capacity; j++) {
          const id = 20 * g + j;
          assert.equal(owner(s, id), i);
          if (j < 10) assert(isOpen(s, id));
          else {
            assert(!op(s, i, "build", { id, k: 0 }));
            assert(!op(s, i, "unlock", { id, method: "token" }));
            const fee = landPrice(s, i),
              before = s.gold[i];
            const buy = { id, method: "gold", cost: fee };
            assert(!op(s, i, "unlock", { ...buy, cost: fee - 1 }));
            assert(op(s, i, "unlock", buy));
            assert(!op(s, i, "unlock", buy));
            assert.equal(s.gold[i], before - fee);
            assert(!s.built[id]);
            assert(landPrice(s, i) > fee);
          }
        }
      }
      op(s, 0, "wave");
      tick(s);
      assert.deepEqual(
        s.units.map((u) => u.originGate),
        gates,
      );
      assert.deepEqual(
        s.units.map((u) => u.originOwner),
        [...gates.keys()],
      );
    }
}
console.log(
  "4 maps, 30 squads with rotated gates, 10+10 plots, no double spend",
);
assert.equal(
  prizes.reduce((t, p) => t + p.weight, 0),
  10000,
);
const table = game(4);
table.crystals.fill(5);
table.random = () => 0.978;
for (let i = 0; i < 4; i++) assert(op(table, i, "spin", { order: 1 }));
advance(table, 55);
assert.deepEqual(table.permits, [0, 0, 0, 0]);
assert(op(table, 3, "pause"));
const freeze = JSON.stringify(table);
advance(table, 400);
assert.equal(JSON.stringify(table), freeze);
assert(!op(table, 3, "build", { id: 60, k: 0 }));
assert(op(table, 2, "chat", { text: "готов" }));
assert(op(table, 1, "pause"));
tick(table);
assert.deepEqual(table.permits, [1, 1, 1, 1]);
assert.equal(new Set(table.history.flat().map((r) => r.rollId)).size, 4);
assert(table.history.flat().every((r) => r.done && r.duration === 2.8));
for (let i = 0; i < 4; i++) {
  const id = i * 20 + 15;
  assert(!op(table, i, "unlock", { id: id - 10, method: "token" }));
  assert(!op(table, i, "unlock", { id: (id + 20) % 80, method: "token" }));
  assert(op(table, i, "unlock", { id, method: "token" }));
  assert(!op(table, i, "unlock", { id, method: "token" }));
  assert(!table.built[id] && table.gold[i] === 240 && table.permits[i] === 0);
}
for (let k = 0; k <= 9; k++)
  for (const roll of [0, 0.02999, 0.03, 0.89999, 0.9]) {
    const s = game(4);
    const u = {
      id: 1,
      i: 3,
      originOwner: 3,
      originGate: 3,
      pos: fields.pass.core,
      k,
      hp: 100,
    };
    s.random = () => roll;
    damage(s, u, 1000, 1, 0);
    loot(s, u, 5);
    assert.deepEqual(s.crystals, [0, 0, 0, +(roll < (k === 9 ? 0.9 : 0.03))]);
    assert.equal(s.gold[3], 245);
    assert.equal(s.totals[1].kills, 1);
    assert(!s.bags.flat().length && !s.permits.some(Boolean));
  }
console.log(
  "All drop boundaries, origin payout, simultaneous permits, chat and paused reels OK",
);
const s = game(4);
s.gold.fill(1e4);
for (let i = 0; i < 4; i++)
  assert(op(s, i, "build", { id: i * 20, k: i === 1 ? 7 : i === 3 ? 8 : 0 }));
const b = { k: 9, pos: [0, 0] },
  c = { k: 9, pos: [1, 0] };
let calls = 0;
s.random = () => {
  calls++;
  return 0;
};
silence(s, b);
silence(s, b);
assert.equal(calls, 2);
assert.equal(s.built[0].disabledUntil, 10);
advance(s, 20);
silence(s, c);
assert.equal(s.built[40].disabledUntil, 11);
silence(s, { k: 9, pos: [0, 0] });
assert(!s.built[20].disabledUntil && !s.built[60].disabledUntil);
op(s, 3, "pause");
advance(s, 240);
assert.equal(s.elapsed, 1);
op(s, 0, "pause");
advance(s, 179);
assert(s.built[0].disabledUntil);
tick(s);
assert(!s.built[0].disabledUntil);
assert(s.built[40].disabledUntil);
advance(s, 20);
assert(!s.built[40].disabledUntil);
s.random = () => 0.05;
silence(s, { k: 9, pos: [0, 0] });
assert(!Object.values(s.built).some((t) => t.disabledUntil));
const frost = game(1);
frost.gold.fill(9999);
frost.random = () => 0;
op(frost, 0, "build", { id: 0, k: 2 });
op(frost, 0, "build", { id: 3, k: 7, aura: 7 });
const tower = frost.built[0];
tower.slots[0] = 1;
frost.items[1] = { id: 1, k: 1, owner: 0 };
assert(combatStats(frost, tower).crit > 0);
op(frost, 0, "wave");
tick(frost);
frost.left = 0;
const seed = frost.units[0];
frost.units = [19, 19.5, 19.45, 16.3].map((d, index) => ({
  ...seed,
  d,
  id: index + 1,
  pos: point(0, d, "pass"),
  max: 1000,
  hp: 1000,
  res: index === 2 ? 1 : 0,
  speed: 0,
}));
advance(frost, 8);
assert(frost.units[0].slow > 0 && frost.units[1].slow > 0);
assert(frost.units.slice(2).every((u) => u.hp === 1000 && !u.slow));
assert(frost.units.every((u) => enemyModifiers(frost, u).slow < 1));
const crit = frost.effects.filter((e) => e.k === 13);
assert.equal(crit.length, 1);
assert.deepEqual(crit[0].pos, tower.pos);
assert(Math.abs(crit[0].amount - frost.totals[0].damage) < 0.001);
assert.deepEqual(
  decode(JSON.parse(encode({ s: frost }))).s.effects,
  JSON.parse(JSON.stringify(frost.effects)),
);
console.log(
  "Single boss check at 5%, target exclusion, 10s recovery, Frost AOE, resistance, critical damage OK",
);
for (let n = 1; n <= 4; n++) {
  const t = game(n);
  t.w = 36;
  t.random = () => 0.9;
  for (let w = 37; w <= 40; w++) {
    assert.equal(preview(t, w).total, w === 40 ? n : (w - 34) * n);
    assert(op(t, 0, "wave"));
    let seen = 0;
    while (t.phase === "fight") {
      tick(t);
      for (const u of t.units) {
        assert(u.k === 9 && (w === 40 ? u.boss === 6 : u.rolled));
        if (u.hp > 0) {
          damage(t, u, u.max, u.i, 0);
          seen++;
        }
      }
    }
    assert.equal(seen, count(w, n) * n);
  }
  assert.equal(t.phase, "won");
  advance(t, 140);
  assert.equal(t.finale, 5);
  assert(!op(t, 0, "wave"));
  assert.equal(t.w, 40);
}
console.log(
  "Boss-only waves 37–40: 3/4/5 per active lane then one Veyron per active lane, victory and no wave 41",
);
// The final wave never fans out a second time, including on permuted gates.
// Verify owner-local silence, playback timing, replication, a kill and a leak.
for (const map of Object.keys(fields))
  for (let n = 1; n <= fields[map].paths.length; n++) {
    const gates = [3, 1, 2, 0]
      .filter((g) => g < fields[map].paths.length)
      .slice(0, n);
    const s = game(n, { map, gates });
    s.w = 39;
    s.random = () => 0.9999;
    for (let i = 0; i < n; i++)
      assert(op(s, i, "build", { id: gates[i] * 20, k: 0 }));
    s.countdown = 0.05;
    tick(s);
    tick(s);
    assert.equal(s.w, 40);
    assert.equal(s.left, 0);
    assert.equal(preview(s, 40).total, n);
    assert.deepEqual(
      s.units.map((u) => u.originGate),
      gates,
    );
    assert.equal(new Set(s.units.map((u) => u.id)).size, n);
    assert(
      s.units.every(
        (u, i) => u.k === 9 && u.boss === 6 && u.i === i && u.originOwner === i,
      ),
    );
    advance(s, 112);
    assert(!s.effects.some((e) => e.k === 14));
    const paused = s.elapsed;
    s.paused = true;
    advance(s, 90);
    assert.equal(s.elapsed, paused);
    s.paused = false;
    tick(s);
    const seals = s.effects.filter((e) => e.k === 14);
    assert.equal(seals.length, n);
    for (let u of s.units) {
      const e = seals.find((e) => e.to === u.i);
      assert.deepEqual(e.source, u.pos);
      assert.deepEqual(e.pos, s.built[gates[u.i] * 20].pos);
      assert.equal(s.built[gates[u.i] * 20].disabledUntil, s.elapsed + 10);
    }
    const replica = decode(JSON.parse(encode({ s }))).s;
    assert.deepEqual(replica.units, JSON.parse(JSON.stringify(s.units)));
    assert.deepEqual(replica.effects, JSON.parse(JSON.stringify(s.effects)));
    advance(s, 200);
    assert(s.units.every((u) => u.d > 0 && u.rolled));
    assert(!Object.values(s.built).some((t) => t.disabledUntil));
    damage(s, s.units[0], s.units[0].max, 0, 0);
    tick(s);
    assert.equal(s.units.length, n - 1);
    assert.equal(s.phase, n > 1 ? "fight" : "won");
    for (let u of s.units) damage(s, u, u.max, u.i, 0);
    tick(s);
    assert.equal(s.phase, "won");
    assert.equal(s.fallenWardens.length, n);
    assert.deepEqual(
      decode(JSON.parse(encode({ s }))).s.fallenWardens,
      s.fallenWardens,
    );
    assert.equal(s.uid, n);
    const empty = game(n, { map, gates });
    empty.w = 39;
    op(empty, 0, "wave");
    advance(
      empty,
      Math.ceil(20 * (30 + Math.max(...fields[map].lengths) / 0.5)),
    );
    assert.equal(empty.uid, n);
    assert(empty.damageByLane.every((x) => x === 8));
    assert(!empty.fallenWardens);
  }
console.log(
  "One Veyron per player across four maps, automatic start, separate seals, pause, snapshots, leaks and simultaneous kills OK",
);
