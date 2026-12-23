import assert from "node:assert/strict";
import {mkdtempSync,rmSync,writeFileSync,readFileSync,readdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID,createHash} from "node:crypto";
import {createProfile,profileStats,talents,tally,applyReceipt,award,GEM,lock,edit} from "./public/progression.mjs";
import {curseCareer} from "./public/curse-career.mjs";
import {achievementRows} from "./public/achievements.mjs";
import {openStore} from "./profile-store.mjs";
import {encode,decode} from "./public/protocol.mjs";
import {game,command,tick} from "./game.mjs";
import {damage} from "./treasury.mjs";

const receipt=(mode,d,c,id=randomUUID(),party=1)=>({id,map:"solo",d,n:0,c,mode,...(mode==="curse"?{party,curse:curseCareer()}:{} )});
const p=createProfile(randomUUID(),"Герой"),original=structuredClone(p.stats);
// First receipt below threshold, repeated and stale snapshots rejected.
const r=receipt("curse","normal",{...tally(),seq:1,normal:180,elite:12,built:3,upgrades:4,earned:1700,spins:1,effects:1,waves:3,reach:3,seconds:30});
assert(Array.isArray(applyReceipt(p,r)));
assert.equal(profileStats(p).npc,192);
assert.equal(profileStats(p).built,3);
assert.equal(applyReceipt(p,r),undefined);
const r2={...r,c:{...r.c,seq:2,normal:300,spins:2,effects:2,waves:4,reach:4,upgrades:5}};
assert(applyReceipt(p,r2).includes("legacy-1"));
assert.equal(profileStats(p).npc,312);
assert.equal(p.last.newQuests[0],0);
assert.equal(p.done[0],true);
assert.equal(p.xp,award(r2.c,"normal",0,"curse").xp);
assert.equal(p.gems,award(r2.c,"normal",0,"curse").gems);
assert.deepEqual(p.stats,original);
assert.deepEqual(p.records,{});
assert.equal(applyReceipt(p,{...r2,c:{...r2.c,seq:3,normal:299}}),undefined);
assert.equal(profileStats(p).npc,312);
let final={...r2,c:{...r2.c,seq:4,losses:1}};
assert(applyReceipt(p,final));assert.equal(applyReceipt(p,final),undefined);
const classic=receipt("classic","normal",{...tally(),seq:10,normal:50,elite:3,reach:12,waves:12,boss:1,losses:1});
assert(applyReceipt(p,classic));
assert.equal(profileStats(p).npc,365);
assert.equal(profileStats(p).normalRun,12);
assert.equal(profileStats(p).matches,2);
assert.equal(profileStats(p).losses,2);
assert.equal(p.stats.npc,53);
assert.equal(p.records["solo.normal"].best,12);
// Achievements use the combined value, not the classic-only stat.
const rows=achievementRows(p);assert(rows.find(x=>x.id==="legacy-1").earned);
assert.equal(rows.find(x=>x.id==="legacy-9").current,365);
// All 20 talent goals can complete from Curse host receipts alone; no XP or crystal multiplication from the merge.
const all=createProfile(randomUUID(),"Герой"),win={...tally(),seq:5000,normal:1000,elite:100,boss:35,built:30,upgrades:40,earned:15000,effects:12,spins:35,perfect:1,waves:40,reach:40,wins:1,seconds:2000};
for(let j=0;j<10;j++)assert(applyReceipt(all,receipt("curse","siege",win)));
assert(all.done.every(Boolean));
assert.equal(profileStats(all).siegeReach,40);
assert.equal(profileStats(all).siegeWins,10);
assert.equal(all.stats.wins,0);
assert.deepEqual(all.records,{});
// Legacy profile fixture mimicking TEST06: no Curse talent sidecar, previous last receipt remains.
// Exact backfill once, no XP/refund/currency or learned talent reset.
const old=createProfile(randomUUID(),"Старый"),legacyId=randomUUID(),legacy={...tally(),seq:42,normal:77,elite:9,boss:4,reach:8,waves:8,built:8,upgrades:7,earned:1234,seconds:140,spins:3,effects:2,losses:1};
assert(applyReceipt(old,receipt("curse","hard",legacy,legacyId)));
delete old.curseTalentStats;old.done.fill(false);old.curse.matches=3;old.curse.losses=3;old.curse.bossKills=7;
const before=structuredClone(old);
const dir=mkdtempSync(join(tmpdir(),"vale-quest07-"));
try{
 const payload=JSON.stringify(old);writeFileSync(join(dir,"profile.json"),JSON.stringify({payload,sha256:createHash("sha256").update(payload).digest("hex")}));
 let store=openStore(dir),loaded=store.init();
 assert.equal(loaded.id,before.id);assert.equal(loaded.xp,before.xp);assert.equal(loaded.gems,before.gems);
 assert.equal(profileStats(loaded).npc,86);assert.equal(profileStats(loaded).boss,7);
 assert.equal(profileStats(loaded).matches,3);assert.equal(profileStats(loaded).hardReach,8);
 assert.equal(profileStats(loaded).spins,3);assert.equal(profileStats(loaded).upgrades,7);
 assert(readdirSync(dir).some(f=>f.startsWith("profile.pre-curse-talents-")));
 const saved=structuredClone(profileStats(loaded));
 assert.equal(store.credit(receipt("curse","hard",legacy,legacyId)),undefined);
 store.flush();store=openStore(dir);loaded=store.init();assert.deepEqual(profileStats(loaded),saved);
 // One live new receipt adds only its delta after migration.
 const next=receipt("curse","normal",{...tally(),seq:1,normal:5,built:1,spins:1});
 assert(store.credit(next));assert.equal(profileStats(store.view()).npc,91);assert.equal(profileStats(store.view()).built,9);
 store.flush();assert.equal(profileStats(openStore(dir).init()).npc,91);
}finally{rmSync(dir,{recursive:true,force:true});}
// Real host commands and simulation (not fabricated tally): build, upgrade,
// Curse spin and positive buff, kills and earned gold. Host alone credits these.
const g=game(1,{mode:"curse",map:"solo",difficulty:"normal"}),real=createProfile(randomUUID(),"Счёт"),gameId=randomUUID();
g.sync=false;g.curse.spells.draft=null;g.gold[0]=1000;g.crystals[0]=5;g.curseRandom=()=>.5;
assert(command(g,0,{op:"build",id:0,k:0}));assert(command(g,0,{op:"up",id:0,branch:1}));
assert(command(g,0,{op:"curseSpin",order:1}));assert(!command(g,0,{op:"curseSpin",order:1}));
assert.equal(g.career[0].spins,1);assert.equal(g.career[0].built,0);assert.equal(g.career[0].upgrades,0);
assert(command(g,0,{op:"wave"}));
let seen=0;
for(let j=0;j<100&&(g.career[0].normal<2||g.career[0].built!==1||g.career[0].upgrades!==1);j++){
 tick(g,.25);
 for(const u of g.units)if(u.hp>0)damage(g,u,1e12,u.i,0);
 const c=structuredClone(g.career[0]);
 if(c.seq!==seen){seen=c.seq;assert(applyReceipt(real,{id:gameId,map:g.map,d:g.difficulty,n:0,mode:"curse",party:1,c,curse:structuredClone(g.curseCareer[0])}));}
}
const realStats=profileStats(real);assert(realStats.npc>=2);assert.equal(realStats.built,1);assert.equal(realStats.upgrades,1);assert.equal(realStats.spins,1);assert.equal(realStats.effects,1);
assert.equal(realStats.earned,g.career[0].earned);assert.equal(real.xp,award(g.career[0],g.difficulty,0,"curse").xp);
console.log("Real host: kills/build/upgrade/spin/buff/income credited",realStats.npc,realStats.built,realStats.upgrades,realStats.spins,realStats.effects,realStats.earned);
console.log("Achievements: simultaneous classic/Curse totals, all 20 inherited goals, XP/gem parity, duplicates, reload and exact legacy backfill passed.");
