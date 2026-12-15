import assert from "node:assert/strict";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "./profile-store.mjs";
import { game, tick, command } from "./game.mjs";
import { spin, settle, damage, income, loot } from "./treasury.mjs";
import { combatStats, invalidate } from "./public/modifiers.mjs";
import {
  tally,
  loadout,
  createProfile,
  award,
  difficultyRate,
  gauge,
  cap,
  refund,
  perks,
  XP,
  GEM,
  applyReceipt,
  edit,
} from "./public/progression.mjs";
import { duration, stake, prizes, weight } from "./public/luck.mjs";
import { levels, fields } from "./public/data.mjs";
import { count } from "./public/waves.mjs";
import { encode, decode } from "./public/protocol.mjs";
const uuid = () => crypto.randomUUID();
const packet = (c, d = "normal", map = "solo", n = 0, id = uuid()) => ({
  id,
  d,
  c,
  map,
  n,
});
const won = {
  ...tally(),
  normal: 1028,
  elite: 166,
  boss: 20,
  waves: 40,
  reach: 40,
  spins: 10,
  wins: 1,
  seconds: 2000,
  seq: 4000,
};
assert.equal(cap, 64322 * XP);
assert.deepEqual(loadout({ xp: 22, learned: 10 }), { xp: 22, learned: 0 });
assert.equal(gauge(683 * XP).level, 3);
assert.equal(gauge(684 * XP).have, 1);
for (const d of Object.keys(levels)) {
  const a = award(won, d, 0);
  assert.equal(a.base, 3858);
  assert.equal(a.xp, 3858 * difficultyRate[d] * XP);
  assert.equal(a.gems, 851600 * difficultyRate[d]);
}
const dir = mkdtempSync(join(tmpdir(), "vale-test-")),
  w = [];
let store = openStore(dir, (m) => w.push(m)),
  p = store.init("Гость"),
  id = p.id;
assert.equal(gauge(p.xp).level, 1);
assert.equal(p.gems, 0);
const first = packet({ ...tally(), seq: 1, normal: 1 }, "easy");
store.credit(first);
store.credit(first);
assert.equal(store.view().gems, 100);
assert.equal(store.view().xp, 500);
store.credit({ ...first, c: { ...first.c, normal: 3, seq: 5, losses: 1 } });
store.credit(first);
p = store.view();
assert.equal(p.stats.matches, 1);
assert.equal(p.stats.losses, 1);
assert.equal(p.stats.npc, 3);
assert.equal(p.xp, 1500);
store.change("name", "Тень");
store = openStore(dir);
p = store.init("Другое");
assert.equal(p.name, "Тень");
assert.equal(p.id, id);
store.credit({ ...first, c: { ...won, seq: 9999 } });
assert.equal(store.view().xp, 1500);
for (let j = 0; j < 8; j++) store.credit(packet(won, "siege"));
p = store.view();
assert.equal(p.xp, cap);
assert.equal(p.stats.wins, 8);
assert.equal(p.records["solo.siege"].best, 40);
assert(p.done.every(Boolean));
assert.equal(p.learned, 0);
assert.equal(store.change("learn", 1).learned, 0);
const saved = p.gems;
for (let i = 0; i < 10; i++) {
  assert.equal(store.change("learn", i).learned, i + 1);
  assert.equal(store.change("learn", i).learned, i + 1);
}
p = store.view();
assert.equal(refund(p), 535);
assert.equal(p.gems, saved - 535 * GEM);
assert.equal(store.change("reset", false).learned, 10);
writeFileSync(join(dir, "profile.json"), "{corrupt");
store = openStore(dir, (m) => w.push(m));
p = store.init();
assert.equal(w.length, 1);
assert.equal(p.learned, 10);
assert.equal(p.id, id);
p = store.change("reset", true);
assert.equal(p.learned, 0);
assert.equal(p.gems, saved);
assert(p.done.every(Boolean));
assert.deepEqual(perks(10), {
  damage: 8,
  speed: 8,
  gold: 15,
  drop: 10,
  xp: 15,
  range: 5,
  items: 15,
  discount: 1,
  duration: 20,
});
assert.equal(stake(10), 2);
assert.equal(duration(10), 72);
const near = (x, y) => assert(Math.abs(x - y) < 1e-7, x + " / " + y);
near(
  prizes.reduce((v, p) => v + weight(p, 10), 0),
  10000,
);
near(
  prizes
    .filter((p) => p.type === "item")
    .reduce((v, p) => v + weight(p, 10), 0),
  4439,
);
assert.equal(award(won, "siege", 10).xp, 11091750);
// Live cumulative updates from the demo must survive reload and a repeated final frame.
const demoCredit = packet({...tally(), seq:1, normal:2}, "normal", "demo");
const freshDemo = openStore(join(dir,"demo")); const beforeDemo = freshDemo.init("Демо").xp;
freshDemo.credit(demoCredit);
assert.equal(freshDemo.view().xp, beforeDemo + 2*XP);
const afterWave = {...demoCredit,c:{...demoCredit.c, seq:2, boss:1, waves:1, reach:1}};
freshDemo.credit(afterWave);
assert.equal(freshDemo.view().xp, beforeDemo + (2+25+15)*XP);
const endDemo = {...afterWave,c:{...afterWave.c,seq:3,losses:1}};
freshDemo.credit(endDemo);
freshDemo.flush();
const loaded = openStore(join(dir,"demo"));
loaded.init("Другой");
loaded.credit(endDemo);
assert.equal(loaded.view().xp,beforeDemo + 42*XP);
assert.equal(loaded.view().records["demo.normal"].best,1);
const s = game(2, { map: "duo", talents: [10, 0] });
s.weather = { gold: 1 };
s.random = () => 0.032;
income(s, 0, 100);
income(s, 1, 100);
assert.deepEqual(s.gold, [355, 340]);
for (let i = 0; i < 2; i++) loot(s, { i, k: 0, id: i, killer: 1 - i }, 5);
assert.deepEqual(s.crystals, [1, 0]);
assert.equal(s.career[0].normal, 1);
s.crystals = [2, 2];
s.random = () => 0.85;
assert(!spin(s, 1, 1));
assert(spin(s, 0, 1));
assert(!spin(s, 0, 1));
settle(s, 4);
assert.equal(s.career[0].spins, 1);
assert.equal(s.crystals[0], 0);
assert.deepEqual(Object.values(s.buffs[0]), [72]);
s.buffs[0] = {};
for (let i = 0; i < 2; i++)
  assert(command(s, i, { op: "build", id: i * 20, k: 0 }));
for (const sky of [{}, { damage: 0.8 }, { speed: 1.07 }]) {
  s.weather = sky;
  for (let j = 0; j < 2; j++) {
    const a = combatStats(s, s.built[0]),
      b = combatStats(s, s.built[20]);
    near(a.phys / b.phys, 1.08);
    near(a.range / b.range, 1.05);
    near(b.delay / a.delay, 1.08);
    invalidate(s);
  }
}
for (let i = 0; i < 2; i++)
  assert(command(s, i, { op: "up", id: i * 20, branch: 1 }));
near(combatStats(s, s.built[0]).phys / combatStats(s, s.built[20]).phys, 1.08);
const loss = game(1, { map: "solo" });
command(loss, 0, { op: "wave" });
loss.hp = 0;
tick(loss);
assert.equal(loss.career[0].losses, 1);
assert.equal(loss.career[0].waves, 0);
const z = game(3, { map: "trio" });
z.offline = 2;
for (let i = 0; i < 2; i++) command(z, i, { op: "build", id: i * 20, k: 0 });
z.w = 39;
command(z, 0, { op: "wave" });
tick(z);
for (const u of z.units) damage(z, u, u.hp, 0, 0);
tick(z);
assert.equal(z.phase, "won");
assert.equal(z.career[0].boss, 3);
assert.equal(z.career[0].wins, 1);
assert.equal(z.career[1].seq, 0);
assert.equal(z.career[2].seq, 0);
assert.deepEqual(decode(JSON.parse(encode({ s: z }))).s.career, z.career);
for (const [idx, map] of ["solo", "duo", "trio", "pass"].entries()) {
  const n = idx + 1;
  for (const d of Object.keys(levels)) {
    const f = game(n, { map, difficulty: d });
    assert.equal(f.gold[0], levels[d].gold);
    assert.equal(f.crystals[0], 0);
    assert(command(f, 0, { op: "build", id: 0, k: 0 }));
    assert(command(f, 0, { op: "wave" }));
    tick(f);
    assert.equal(f.career[0].reach, 1);
  }
  const f = game(n, { map });
  for (let i = 0; i < n; i++)
    assert(command(f, i, { op: "build", id: i * 20, k: 0 }));
  for (let wave = 1; wave <= 40; wave++) {
    assert(command(f, 0, { op: "wave" }));
    while (f.phase === "fight") {
      f.timer = 0;
      tick(f);
      for (const u of f.units) damage(f, u, 1e12, u.i, 0);
    }
  }
  const a = award(f.career[0], "normal", 0);
  const total = Array.from({ length: 40 }, (_, i) => count(i + 1, n)).reduce(
    (v, m) => v + m,
  );
  assert.equal(
    f.career[0].normal + f.career[0].elite + f.career[0].boss,
    total,
  );
  assert.equal(a.base, n < 3 ? 3858 : 3922);
  const test = createProfile(uuid(), "Проверка");
  let wins = 0;
  while (test.xp < cap) {
    applyReceipt(test, packet(f.career[0], "normal", map, test.learned));
    while (edit(test, "learn", test.learned)) {}
    wins++;
  }
  console.log(
    map,
    total,
    a.base,
    "XP",
    a.gems / GEM,
    "crystals",
    Math.ceil(cap / a.xp),
    "wins,",
    wins,
    "with talents",
  );
}
console.log(
  "Profile v1, fractions, backup, replay, challenges, respec, owner, upgrades, casino, all maps and difficulties OK",
);
