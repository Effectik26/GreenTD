import assert from "node:assert/strict";
import { command, game, tick } from "./game.mjs";
import { damage } from "./treasury.mjs";
import { fields, layouts, point, reward } from "./public/data.mjs";
import { count, finalTiming } from "./public/waves.mjs";
import { decode, encode } from "./public/protocol.mjs";

// Use the live simulation and real waves in sequence. Script lethal damage
// only after units have advanced along the path; this bypasses loadout balance
// so a loss can't hide later boss spawns, drops or the wave-40 ending.
const expected = new Map([
  [6,[0]], [12,[1]], [18,[2]], [24,[3]], [30,[4]], [35,[7]],
  [36,[5]], [37,[0,1,2]], [38,[1,3,2,4]], [39,[4,1,2,3,5]], [40,[6]]
]);
for (const [map, field] of Object.entries({...fields,"south-study":layouts["south-study"]})) {
  const n = field.paths.length;
  const gates = Array.from({ length: n }, (_, j) => n - j - 1);
  const s = game(n, { map, gates });
  s.random = () => 0.9999; // deterministic, avoids random silences and drops
  let allBossDeaths = 0, allDeaths = 0;
  for (let w = 1; w <= 40; w++) {
    assert.equal(s.phase, "prep");
    assert(command(s, 0, { op: "wave" }), `${map} W${w}: start`);
    assert.equal(s.w, w);
    const seen = new Map(), deaths = new Set();
    const ids = Array.from({length:n},()=>[]);
    const killCounts = s.totals.map(t=>t.kills);
    let ticks = 0;
    const startAurum = new Map();
    while (s.phase === "fight") {
      assert(++ticks <= 2000, `${map} W${w}: stalled`);
      tick(s);
      for (const v of s.units) {
        let start = seen.get(v.id);
        if (!start) {
          assert.equal(v.originOwner, v.i);
          assert.equal(v.originGate, gates[v.i]);
          assert(v.hp > 0 && v.speed > 0);
          seen.set(v.id, start = { d: v.d, i: v.i });
          if (v.k === 9) ids[v.i].push(v.boss);
        }
        assert(v.d >= start.d && v.pos.every(Number.isFinite));
        assert.deepEqual(v.pos, point(gates[v.i], v.d, map));
        if (v.boss === 6 && s.elapsed - v.spawnAt < finalTiming.intro + finalTiming.cast - 1e-6)
          assert.equal(v.d, 0, "Veyron's intro/cast locks movement");
      }
      for (const v of s.units) {
        if (v.hp <= 0 || v.d - seen.get(v.id).d < (v.k === 9 ? 1.0 : 0.40)) continue;
        const killer = (v.i + 1) % n;
        assert.equal(damage(s, v, v.hp * 2, killer, 0.10) > 0, true);
        deaths.add(v.id);
        allDeaths++;
        allBossDeaths += Number(v.k === 9);
        if (v.boss === 7) {
          assert.equal(reward(v), 210);
          startAurum.set(v.id, { lane:v.i, coins:s.crystals[v.i] });
        }
      }
      for (const e of s.aurumLoot) {
        if (startAurum.has(e.id)) {
          const { lane, coins } = startAurum.get(e.id);
          assert.equal(e.lane, lane, "Aurex gold/crystals belong to the owner, not the allied killer");
          assert(e.gold > 0 && e.crystals === 3);
          assert.equal(s.crystals[lane], coins+3);
          startAurum.delete(e.id);
        }
      }
    }
    assert.equal(seen.size, count(w, s.laneSize) * n, `${map} W${w}: spawn count`);
    assert.equal(seen.size, deaths.size, `${map} W${w}: every unit moved and died`);
    for (let i = 0; i < n; i++) {
      assert.deepEqual(ids[i], expected.get(w) || [], `${map} W${w} lane ${i}: ordered boss IDs`);
      assert.equal(s.totals[i].kills-killCounts[i], count(w,s.laneSize));
    }
    assert.equal(startAurum.size, 0);
    assert.equal(s.hp, s.maxHp, "no unit leaked in this test");
    assert.deepEqual(decode(JSON.parse(encode({s}))).s.fallenWardens ?? [], s.fallenWardens ?? []);
  }
  assert.equal(s.phase,"won");
  assert(!command(s,0,{op:"wave"}));
  assert.equal(s.fallenWardens.length,n);
  assert.equal(s.totals.reduce((c,t)=>c+t.bosses,0),allBossDeaths);
  console.log(`${map} (${n} lanes): 40 real wave definitions, ${allDeaths} kills, ${allBossDeaths} bosses, Veyron victory`);
}
