import assert from "node:assert/strict";
import {
  fields,
  point,
  owner,
  onCauseway,
  wallPosition,
} from "./public/data.mjs";
import { game, command, tick } from "./game.mjs";
import { encode, decode } from "./public/protocol.mjs";
const f = fields.pass;
const move = (u, d) => {
  u.d = d;
  u.pos = point(u.i, d, "pass");
};
function group() {
  const s = game(3);
  assert.equal(s.map, "pass");
  assert.equal(command(s, 0, { op: "wave" }), true);
  tick(s);
  assert.deepEqual(
    s.units.map((u) => u.i),
    [0, 1, 2],
  );
  return s;
}
{
  const s = group();
  assert.equal(f.core[0], 0);
  assert(f.core[1] > 10);
  assert.equal(f.pads.flat().length, 80);
  for (let id = 0; id < 80; id++)
    assert.equal(owner(s, id), id >= 60 ? -1 : Math.floor(id / 20));
  for (const u of s.units) {
    const i = u.i,
      at = f.joinAt[i];
    assert(!onCauseway(s, u));
    assert.equal(wallPosition("pass", i)[1], i === 2 ? -10 : -1.5);
    move(u, at);
    assert(onCauseway(s, u));
    for (let z = 0; z <= 10; z += 0.1) {
      const p = point(i, at + z, "pass");
      assert(Math.abs(p[0]) < 1.3);
      assert(Math.abs(p[1] - z + 1.5) < 1e-6);
    }
    assert.equal(point(i, f.lengths[i] + 0.01, "pass"), null);
  }
  const [a, b, c] = s.units;
  assert(a.pos[0] < 0 && b.pos[0] > 0 && c.pos[0] < 0);
  assert.deepEqual(
    decode(JSON.parse(encode({ op: "snapshot", s }))).s.units,
    JSON.parse(JSON.stringify(s.units)),
  );
  console.log(
    "Three incoming lanes, one shared south road, matching map and server positions",
  );
}
for (const lane of [0, 1, 2]) {
  const s = group();
  const helper = (lane + 1) % 3;
  assert(
    command(s, helper, {
      op: "build",
      id: 20 * helper + (helper === 2 ? 5 : 0),
      k: 5,
    }),
  );
  const u = s.units[lane];
  s.units = [u];
  u.hp = 1;
  move(u, f.joinAt[lane] - 0.75);
  // Within sniper range, but the lane hasn't merged.
  tick(s);
  assert.equal(s.shots.length, 0);
  assert.equal(s.units.length, 1);
  move(u, f.joinAt[lane] + 0.7);
  const before = s.gold.slice();
  tick(s);
  assert.equal(s.shots[0].target, u.id);
  for (let k = 0; k < 10; k++) tick(s);
  assert.equal(s.units.length, 0);
  before[lane] += 5;
  assert.deepEqual(s.gold, before);
}
{
  const s = group();
  assert(command(s, 0, { op: "build", id: 0, k: 3 }));
  s.built[0].pos = [-2.94, 0.7];
  for (const u of s.units) {
    move(u, f.joinAt[u.i] + 1);
    u.hp = 1;
  }
  tick(s);
  assert.equal(s.shots.length, 3);
  for (let k = 0; k < 5; k++) tick(s);
  assert.deepEqual(s.gold, [115, 245, 245]);
}
console.log(
  "Before junction: own stream only. After junction: all allies. All three original owners paid once.",
);
{
  const s = group();
  s.left = 0;
  for (const u of s.units) move(u, f.lengths[u.i] - 0.005);
  s.units[2].k = 9;
  tick(s);
  assert.deepEqual(s.damageByLane, [1, 1, 8]);
  assert.equal(s.hp, 52);
  assert.equal(s.countdown, 15);
}
{
  const s = group();
  for (let n = 0; n < 900 && s.phase === "fight"; n++) tick(s);
  assert.deepEqual(s.damageByLane, [11, 11, 11]);
  assert.deepEqual(s.walls, [0, 0, 0]);
  assert.equal(s.hp, 29);
  const balance = 240 + Math.round(39 * s.weather.gold);
  assert.deepEqual(s.gold, [balance, balance, balance]);
  assert(command(s, 2, { op: "repair" }));
  assert.deepEqual(s.walls, [0, 0, 120]);
  assert.deepEqual(s.gold, [balance, balance, balance - 25]);
}
console.log("Shared HP, individual barriers, repairs and leak counters OK");
{
  const s = group();
  assert(command(s, 0, { op: "build", id: 0, k: 1 }));
  s.built[0].pos = [-2.94, 0.7];
  const front = s.units[2],
    trailing = { ...front, id: 100 };
  move(front, f.joinAt[2] + 0.14);
  move(trailing, f.joinAt[2] - 0.6);
  front.speed = trailing.speed = 0;
  s.units = [front, trailing];
  tick(s);
  assert.equal(s.shots[0].lane, 2);
  assert.equal(s.shots[0].source, 0);
  const decoded = decode(JSON.parse(encode({ op: "snapshot", s })));
  assert.equal(decoded.s.shots[0].source, 0);
  for (let j = 0; j < 12; j++) tick(s);
  assert(front.hp < front.max);
  assert.equal(trailing.hp, trailing.max);
  console.log(
    "Splash obeys the junction boundary, origin and target lane preserved",
  );
}
