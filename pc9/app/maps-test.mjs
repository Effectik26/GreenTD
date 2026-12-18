import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { game, tick, command } from "./game.mjs";
import {
  fields,
  point,
  capacity,
  landPrice,
  owner,
  segmentDistance,
  stats,
  towers,
  distance,
  channel,
  coast,
} from "./public/data.mjs";
import { limits } from "./public/limits.mjs";
import { gatesCard } from "./public/lobby.mjs";
import { count } from "./public/waves.mjs";
import { decode, encode } from "./public/protocol.mjs";
import { damage } from "./treasury.mjs";
assert.deepEqual(Object.keys(fields), ["solo", "duo", "trio", "pass"]);
// Freeze the original layout from 0.17, ignoring only its menu title.
const { name, ...squad } = fields.pass;
assert.equal(
  createHash("sha256").update(JSON.stringify(squad)).digest("hex"),
  "c287d9957d957f582abd5b4326acab4c8593003773d66bd669db4a112bbc1f6b",
);
const reach =
  Math.max(
    ...towers
      .map((_, k) => stats({ k, l: 5, branch: 2 }))
      .filter((t) => t.power)
      .map((t) => t.range),
  ) + limits.range;
function spacing(points) {
  return Math.min(
    ...points.flatMap((p, i) => points.slice(i + 1).map((q) => distance(p, q))),
  );
}
const gates = (f) => f.paths.map((p) => p[0]);
for (const [index, [map, f]] of Object.entries(fields).entries()) {
  const seats = f.paths.length;
  assert.equal(index + 1, seats);
  assert.equal(f.views.length, seats);
  assert.equal(f.walls.length, seats);
  assert.equal(
    readFileSync(
      new URL("./public/" + map + ".webp", import.meta.url),
    ).toString("ascii", 8, 12),
    "WEBP",
  );
  const card = gatesCard({ map, players: [{ name: "Test", gate: 0 }] }, 0);
  assert.equal(card.match(/class="mark"/g)?.length, seats);
  assert.equal(card.match(/class="station"/g)?.length, seats);
  assert.throws(() => game(seats + 1, { map }));
  assert.throws(() => game(1, { map, gates: [seats] }));
  assert.throws(() => game(1, { map, gates: [-1] }));
  if (map !== "pass") {
    assert(spacing(gates(f)) >= spacing(gates(fields.pass)));
    assert(spacing(f.views) >= spacing(fields.pass.views));
    assert(f.lengths.every((d) => Math.abs(d - f.lengths[0]) < 1e-7));
    for (const [i, pads] of f.pads.entries()) {
      for (const [k, p] of pads.entries()) {
        const [x, z] = p;
        assert(
          coast(map, Math.atan2(z / 24.6, x / 30)) -
            Math.hypot(x / 30, z / 24.6) >
            0.09,
        );
        assert(Math.abs(z - channel(map, x)) > 1.96);
        assert(
          f.homes.every((q) => distance(p, q) > 2.7) &&
            f.castles.every((q) => distance(p, q) > 3.4),
        );
        assert(
          f.ridges.every((q) => distance(p, q) > 3) &&
            f.lamps.every((q) => distance(p, q) > 1.4),
        );
        for (const [j, path] of f.paths.entries()) {
          if (i !== j) assert(f.pads[j].every((q) => distance(p, q) > reach));
          // Equal range of every matching pad at corresponding positions along the route.
          for (const [l, q] of path.entries()) {
            assert(
              Math.abs(distance(f.pads[j][k], q) - distance(p, f.paths[i][l])) <
                1e-6,
            );
            if (!l) continue;
            const end =
              i !== j && l === path.length - 1
                ? point(j, f.lengths[j] - 10, map)
                : q;
            assert(
              segmentDistance(x, z, path[l - 1], end) >
                (i === j ? 1.95 : reach),
            );
          }
        }
      }
    }
  }
  for (let g = 0; g < seats; g++) {
    let prev = f.paths[g][0];
    for (let d = 0; d < f.lengths[g]; d += 0.05) {
      const v = point(g, d, map);
      assert(v && distance(prev, v) < 0.050001);
      prev = v;
    }
    assert(distance(prev, f.core) < 0.051);
    const s = game(1, { map, gates: [g] });
    s.gold[0] = 1e6;
    for (let id = 0; id < seats * capacity; id++) {
      if (owner(s, id) < 0) assert(!command(s, 0, { op: "build", id, k: 0 }));
      else {
        if (id % capacity >= 10)
          assert(
            command(s, 0, {
              op: "unlock",
              id,
              method: "gold",
              cost: landPrice(s, 0),
            }),
          );
        assert(command(s, 0, { op: "build", id, k: id % 9 }));
      }
    }
  }
  // Accelerate spawn only. Validate every wave against occupied lanes and wire state.
  for (let n = 1; n <= seats; n++) {
    const active = Array.from({ length: n }, (_, i) => seats - 1 - i);
    const s = game(n, { map, gates: active });
    for (let w = 1; w <= 40; w++) {
      assert(command(s, 0, { op: "wave" }));
      const total = count(w, seats);
      for (let j = 0; j < total; j++) {
        s.timer = 0;
        tick(s);
        assert.deepEqual(
          s.units.map((u) => u.originGate),
          active,
        );
        if (!j) {
          const replica = decode(JSON.parse(encode({ s }))).s;
          assert.equal(replica.map, map);
          assert.deepEqual(replica.gates, active);
          assert.deepEqual(
            replica.units.map((u) => u.pos),
            s.units.map((u) => u.pos),
          );
        }
        // Clear the wave independently of the final boss damage reduction.
        for (const u of s.units) damage(s, u, u.max * 2, u.i, 0);
        s.timer = 1;
        tick(s);
      }
      assert.equal(s.phase, w === 40 ? "won" : "prep");
    }
  }
  console.log(
    map,
    "routes, tower plots, 40 waves, replication and vacant lanes OK",
  );
}
