import { landPrice } from "./public/data.mjs";
import { game, command, tick } from "./game.mjs";
import { encode, decode } from "./public/protocol.mjs";
import { initRng } from "./random-test.mjs";
import { deflateRawSync } from "node:zlib";
import { strict as assert } from "node:assert";
function run(salt, record) {
  const s = game(4, { map: "pass", difficulty: "siege" });
  s.gold.fill(1e6);
  s.hp = 1e5;
  s.w = 35;
  s.random = initRng(salt);
  const dt = [],
    bytes = [],
    cost = [];
  let max = 0,
    peak = 0;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 20; j++) {
      const id = i * 20 + j,
        k = j < 17 ? j % 7 : 7;
      if (j >= 10)
        assert(
          command(s, i, {
            op: "unlock",
            id,
            method: "gold",
            cost: landPrice(s, i),
          }),
        );
      assert(
        command(s, i, { op: "build", id, k, aura: (i * 3 + j - 8 + 8) % 8 }),
      );
      for (let r = 1; r < 3; r++)
        assert(command(s, i, { op: "up", id, branch: 1 }));
      if (k !== 7)
        for (let h = 0; h < 6; h++) {
          const uid = ++s.nextItem;
          s.bags[i].push(uid);
          s.items[uid] = { id: uid, k: (h * 7 + i * 3 + j) % 40, owner: i };
          assert(
            command(s, i, {
              op: "moveItem",
              dest: id,
              slot: h,
              uid,
              expect: null,
            }),
          );
        }
    }
  }
  command(s, 0, { op: "wave" });
  while (s.phase === "fight") {
    const start = performance.now();
    tick(s);
    dt.push(performance.now() - start);
    peak = Math.max(peak, s.units.length);
    if (record && dt.length % 2 === 0) {
      const a = performance.now(),
        msg = encode({ s });
      const pack = deflateRawSync(msg, { level: 2 });
      bytes.push(pack.length);
      cost.push(performance.now() - a);
      if (dt.length % 42 === 0)
        assert.deepEqual(
          decode(JSON.parse(msg)).s,
          JSON.parse(JSON.stringify(s)),
        );
      max = Math.max(max, msg.length);
    }
  }
  function pct(a, p) {
    return +a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(3);
  }
  if (record)
    console.log(
      JSON.stringify({
        towers: Object.keys(s.built).length,
        items: s.nextItem,
        auras: 12,
        peak,
        ticks: dt.length,
        median: pct(dt, 0.5),
        p95: pct(dt, 0.95),
        p99: pct(dt, 0.99),
        max: pct(dt, 1),
        encoding95: pct(cost, 0.95),
        maxRaw: max,
        p95Compressed: pct(bytes, 0.95),
        meanCompressed: Math.round(
          bytes.reduce((n, v) => n + v) / bytes.length,
        ),
      }),
    );
}
run(631, false);
run(331, true);
