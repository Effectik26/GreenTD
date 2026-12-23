import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync,readdirSync,writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore } from "./profile-store.mjs";
import { game, tick, command } from "./game.mjs";
import { spin, settle, damage, income, loot } from "./treasury.mjs";
import { combatStats, invalidate } from "./public/modifiers.mjs";
import {
  tally,personal,
  loadout,
  createProfile,
  award,
  difficultyRate,
  gauge,
  cap, legacyCap,
  refund,
  perks,
  XP,
  GEM,
  applyReceipt,
  edit,
} from "./public/progression.mjs";
import {TREE,treeSpent,rankLock} from "./public/talent-tree.mjs";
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
  ...tally(), built:20, upgrades:30, perfect:1, earned:12500, effects:11,
  normal: 1028,
  elite: 166,
  boss: 20,
  waves: 40,
  reach: 40,
  spins: 12,
  wins: 1,
  seconds: 2000,
  seq: 4000,
};
assert.equal(cap, 173832 * XP);
assert.equal(legacyCap,233837*XP);
assert.equal(gauge(64322*XP).level,30);
assert.equal(gauge(cap).points,30);
assert.equal(gauge(legacyCap).level,50);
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
for (let j = 0; j < 25; j++) store.credit(packet(won, "siege"));
p = store.view();
assert.equal(p.xp, cap);
assert.equal(p.stats.wins, 25);
assert.equal(p.records["solo.siege"].best, 40);
assert(p.done.every(Boolean));
assert.equal(p.learned, 0);
assert.equal(store.change("learn",1).learned,0); // retired operation
const saved=p.gems;
for(const t of TREE[0].talents)for(let j=0;j<t.maxRank;j++) {
  p=store.change("treeBuy",t.id);
  assert.equal(p.talentTree.ranks[t.id],j+1);
}
assert.equal(treeSpent(p.talentTree.ranks),21);
assert.equal(p.gems,saved);
assert.equal(perks(loadout(p)).damage,15);
assert.equal(treeSpent(store.change("treeReset",false).talentTree.ranks),21);
writeFileSync(join(dir, "profile.json"), "{corrupt");
store=openStore(dir,(m)=>w.push(m));p=store.init();
assert.equal(w.length,1);
assert.equal(treeSpent(p.talentTree.ranks),21);
assert.equal(p.id,id);
p=store.change("treeReset",true);
assert.equal(treeSpent(p.talentTree.ranks),0);
assert.equal(p.gems,saved);
assert(p.done.every(Boolean));
assert.deepEqual(perks(20), {
  damage: 8,
  speed: 8,
  gold: 10,
  drop: 10,
  xp: 15,
  range: 5,
  items: 15,
  discount: 1,
  duration:25, build:5, upgrade:5, start:30, crit:3, giant:7,
  execute:15, fortune:5, guard:1, ward:20, legacy:20,
});
assert.equal(stake(10), 2);
assert.equal(duration(14), 75);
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
const s = game(2, { map: "duo", talents: [19, 0] });
s.weather = { gold: 1 };
s.random = () => 0.032;
income(s, 0, 100);
income(s, 1, 100);
assert.deepEqual(s.gold, [375, 340]);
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
assert.deepEqual(Object.values(s.buffs[0]), [75]);
s.buffs[0] = {};
for (let i = 0; i < 2; i++)
  assert(command(s, i, { op: "build", id: i * 20, k: 0 }));
for (const sky of [{}, { damage: 0.8 }, { speed: 1.07 }]) {
  s.weather = sky;
  for (let j = 0; j < 2; j++) {
    const a = combatStats(s, s.built[0]),
      b = combatStats(s, s.built[20]);
    near(a.phys / b.phys, sky.damage ? 1.08*.84/.8 : 1.08);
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
// This is a progression fixture, not an unmitigated Veyron attack.
for (const u of z.units) damage(z, u, u.hp * 2, 0, 0);
tick(z);
assert.equal(z.phase, "won");
assert.equal(z.career[0].boss, 3);
assert.equal(z.career[0].wins, 1);
assert.equal(z.career[1].seq, 0);
assert.equal(z.career[2].wins, 0);
assert.equal(z.career[2].earned,z.totals[2].earned);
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
    applyReceipt(test, packet(f.career[0], "normal", map, loadout(test)));
    for(const t of TREE[0].talents)while(!rankLock(test.talentTree.ranks,t.id,gauge(test.xp).points)){assert(edit(test,"treeBuy",t.id));}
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
  "Profile v3, fractions, backup, replay, challenges, tree respec, owner, upgrades, casino, all maps and difficulties OK",
);

// Real v1 envelope, exact historic refund, migration once and replay safety.
{
  const legacy = createProfile(uuid(), "Ветеран");
  Object.assign(legacy,{version:1, xp:64322*XP, learned:10, gems:12500,done:Array(10).fill(true)});
  legacy.stats.siegeWins=1;
  legacy.records["pass.siege"]={wins:1,best:40};
  for (const k of ["built","earned","upgrades","perfect","perfectHard","effects", ...Object.keys(levels).map(d=>d+"Victories")]) delete legacy.stats[k];
  const oldMatch=uuid();
  legacy.receipts[oldMatch]=4000;
  const payload=JSON.stringify(legacy), folder=mkdtempSync(join(tmpdir(),"vale-v1-"));
  const data=JSON.stringify({payload,sha256:createHash("sha256").update(payload).digest("hex")});
  writeFileSync(join(folder,"profile.json"),data);
  const notices=[];
  for(let j=0;j<2;j++) {
    const db=openStore(folder,m=>notices.push(m));
    const v=db.init("Другой");
    assert.equal(v.version,3);
    assert.equal(v.id,legacy.id);
    assert.equal(v.gems,legacy.gems+535*GEM);
    assert.equal(v.xp,legacy.xp);
    assert.equal(v.learned,0);
    assert.equal(v.stats.siegeVictories,1);
    assert.deepEqual(v.records,legacy.records);
    assert.deepEqual(v.migration.achievements,legacy.done);
    assert(v.done[7] && v.done[9] && !v.done[19]);
    assert.equal(db.credit(packet(won,"siege","pass",10,oldMatch)),undefined);
    db.flush();
  }
  assert.equal(notices.length,1);
  assert.equal(readFileSync(join(folder,readdirSync(folder).find(x=>x.startsWith("profile.v1-"))),"utf8"),data);
}
{
  const m=game(2,{map:"demo",gates:[3,0],talents:[20,0]});
  const act=(op,extra={})=>command(m,0,{op,id:60,k:0,...extra});
  assert.deepEqual(m.gold,[270,240]);
  assert(act("build"));
  assert.equal(m.built[60].spent,57);
  const up=Math.round(m.built[60].cost*.95);
  assert(act("up"));
  assert.equal(m.built[60].spent,57+up);
  assert(act("sell"));
  assert.equal(m.gold[0],270-57-up+Math.floor((57+up)*.7));
  assert.equal(m.career[0].earned,0);
  assert(act("gift",{amount:5,to:1,order:1}));
  assert.equal(m.career[1].earned,0);
  m.gold[0]=500;
  assert(act("build") && act("up"));
  assert(act("wave"));
  for(let j=0;j<65;j++) tick(m);
  assert.equal(m.career[0].built,1);
  assert.equal(m.career[0].upgrades,1);
  near(combatStats(m,m.built[60]).crit,.03);
  m.weather={gold:.8,health:1};
  assert.equal(income(m,0,100),92);
  assert.equal(income(m,1,100),80);
  for(const [k,hp,expected] of [[0,200,108],[0,199,123],[9,200,115],[9,199,130]]){
    const target={max:1000,hp,k};
    near(damage(m,target,108,0,0),expected);
  }
  const payout=award(won,"normal",20);
  near(payout.gems,Math.round(851600*1.2));
  near(payout.xp,Math.round(3858*1.35*XP));
  assert.equal(personal(20,{health:1.2},"health"),1.2);
  near(personal(20,{speed:.93},"speed"),.944);
  near(personal(20,{damage:1.05},"damage"),1.05);
  const roll=game(1,{talents:[16]});
  roll.crystals[0]=2;
  roll.random=()=>0;
  assert(spin(roll,0,1));
  assert(roll.freeSpin[0]);
  settle(roll,4);
  roll.elapsed=6;
  assert(spin(roll,0,2));
  assert(!roll.freeSpin[0]);
  settle(roll,10);
  roll.elapsed=12;
  assert(!spin(roll,0,3));
  assert.equal(roll.career[0].spins,2);
  // Force leaks at the shared endpoint, across different origins.
  const g=game(2,{map:"demo",gates:[3,1],talents:[17,0]});
  command(g,0,{op:"wave"});
  tick(g);
  const first=g.units.map(u=>({...u,d:100}));
  g.units=[{...first[0],k:9,boss:0}]; tick(g);
  assert.deepEqual(g.guards,[1,0]);
  g.units=[first[1]];tick(g);
  assert.deepEqual(g.guards,[1,0]);
  g.units=[{...first[0]}];tick(g);
  assert.deepEqual(g.damageByLane,[8,1]);
  assert.deepEqual(g.guards,[0,0]);
  g.units=[{...first[0]}];tick(g);
  assert.deepEqual(g.damageByLane,[9,1]);
  assert.equal(s.career[0].effects,1);
}
console.log("Talents 1–20, v1 migration, unique currency, ownership, free spin, execution and lane guard OK");
