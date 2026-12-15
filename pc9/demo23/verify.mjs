import assert from "node:assert/strict";
import { game, tick, command } from "../app/game.mjs";
import {
  layouts,
  point,
  distance,
  segmentDistance,
  landPrice,
} from "../app/public/data.mjs";
import { encode, decode } from "../app/public/protocol.mjs";
import { count } from "../app/public/waves.mjs";
import { readFileSync } from "node:fs";
const demo = layouts.demo,
  src = layouts.pass,
  map = "demo";
const baked = JSON.parse(
  readFileSync(new URL("./routes.json", import.meta.url)),
);
for (const k of ["roads", "paths", "pads", "widths"])
  assert.equal(JSON.stringify(demo[k]), JSON.stringify(baked[k]));
assert.deepEqual(demo.core, src.core);
assert.deepEqual(demo.views, src.views);
assert.deepEqual(demo.ogre, src.ogre);
for (const line of demo.paths) assert.deepEqual(line.slice(-3),demo.roads.at(-1));
for (const difficulty of ["easy","normal","hard","siege"]) {
  for (const n of [1,2,3,4]) {
    const gates = [3,0,2,1].slice(0,n);
    const s = game(n,{map,gates,difficulty});
    assert.equal(s.lanes,n);
    assert(command(s,0,{op:"wave"}));
    tick(s);
    assert.equal(s.left+1,count(1,4));
    assert.deepEqual(s.units.map(u=>u.originGate),gates);
    assert.equal(s.gold.length,n);
    const final = game(n,{map,gates,difficulty});
    final.w=39;
    assert(command(final,0,{op:"wave"}));
    tick(final);
    assert.equal(final.left,0);
    assert.deepEqual(final.units.map(u=>[u.originGate,u.boss]),gates.map(g=>[g,6]));
  }
}
let min = 100,
  space = 100,
  offset = 0;
const pads = demo.pads.flat();
for (const [i, p] of pads.entries()) {
  offset = Math.max(offset, distance(p, src.pads.flat()[i]));
  for (const q of pads.slice(i + 1)) space = Math.min(space, distance(p, q));
  for (const [j, path] of demo.roads.entries())
    for (let k = 1; k < path.length; k++)
      min = Math.min(
        min,
        segmentDistance(...p, path[k - 1], path[k]) - demo.widths[j],
      );
}
console.log({ min, space, offset, lengths: demo.lengths });
assert(min > 1 && space > 2.1);
for (let i = 0; i < 4; i++) {
  assert.deepEqual(demo.paths[i][0], src.paths[i][0]);
  let last = demo.paths[i][0];
  for (let d = 0; d < demo.lengths[i]; d += 0.02) {
    const p = point(i, d, map),
      other = point(i ^ 1, d, map);
    assert(
      distance([-p[0], p[1]], other) < 1e-7 && distance(last, p) < 0.02001,
    );
    last = p;
  }
  assert(distance(last, src.core) < 0.021);
}
const gates = [3, 1, 0, 2];
const s = game(4, { map, gates });
s.hp = s.maxHp = 1e8;
let bosses = 0,
  creeps = 0,
  total = 0;
for (let w = 1; w <= 40; w++) {
  const prev = [...s.damageByLane],
    seen = new Map();
  assert(command(s, 0, { op: "wave" }));
  for (let t = 0; t < 4000; t++) {
    tick(s);
    for (const u of s.units) {
      assert.equal(u.originGate, gates[u.i]);
      assert.equal(u.attack, undefined);
      const d = seen.get(u.id);
      if (d === undefined) {
        if (u.k === 9) bosses++;
        else creeps++;
      } else assert(u.d >= d);
      assert(distance(u.pos, point(u.originGate, u.d, map)) < 1e-6);
      seen.set(u.id, u.d);
    }
    const shared = s.units.filter(u => u.d >= demo.joinAt[u.originGate]).sort((a,b)=>a.pos[1]-b.pos[1]);
    for (let j=1; j<shared.length; j++) {
      assert(shared[j].pos[1]-shared[j-1].pos[1] > .55);
    }
    if (t === 2) {
      const r = decode(JSON.parse(encode({ s }))).s;
      assert.equal(r.map, map);
      assert.deepEqual(r.walls, []);
      assert.deepEqual(r.gates, gates);
      assert.deepEqual(
        s.units.map((u) => u.pos),
        r.units.map((u) => u.pos),
      );
    }
    if (["won", "prep"].includes(s.phase)) break;
  }
  assert.equal(seen.size, 4 * count(w, 4));
  total += seen.size;
  assert.equal(s.phase, w === 40 ? "won" : "prep");
  assert(s.damageByLane.every((x, i) => x > prev[i]));
}
console.log({ total, bosses, creeps, waves: s.w });
const a = game(4, { map, gates });
a.crystals.fill(500);
a.gold.fill(1e6);
for (let i = 0; i < 4; i++) {
  assert(!command(a, i, { op: "repair" }));
  assert(command(a, i, { op: "spin", order: 1 }));
  assert(!command(a, i, { op: "spin", order: 1 }));
  for (let j = 0; j < 20; j++) {
    const id = gates[i] * 20 + j;
    if (j >= 10)
      assert(
        command(a, i, {
          op: "unlock",
          id,
          method: "gold",
          cost: landPrice(a, i),
        }),
      );
    assert(command(a, i, { op: "build", id, k: j % 9 }));
  }
}
for (let i = 0; i < 100; i++) tick(a);
assert(a.history.every((h) => h.length === 1 && h[0].done));
console.log("4 spins and 80 plots passed");
const b = game(4, { map });
b.w = 34;
b.gold.fill(1e6);
b.hp = b.maxHp = 1e6;
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 10; j++)
    assert(command(b, i, { op: "build", id: i * 20 + j, k: (i + j) % 7 }));
assert(command(b, 0, { op: "wave" }));
let times = [],
  peak = 0;
for (let j = 0; j < 480; j++) {
  const t = performance.now();
  tick(b);
  times.push(performance.now() - t);
  peak = Math.max(peak, b.units.length);
}
console.log({ wave: b.w, peak, p95ms: times.sort((a, b) => a - b)[456] });
