import assert from "node:assert/strict";
import { mkdtempSync,rmSync,writeFileSync,readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID,createHash } from "node:crypto";
import { achievementDefinitions,achievementRows,achievementSummary,achievementBonuses,achievementLoadout,permanentBonusMods,migrateAchievements,claimAchievementRewards,achievementCareerTally } from "./public/achievements.mjs";
import { createProfile,tally,applyReceipt,award,profileStats,GEM,XP,cap,legacyCap,perks,loadout } from "./public/progression.mjs";
import { curseCareer } from "./public/curse-career.mjs";
import { career,recordKill,recordAchievementEvent,recordAchievementLeak,finishWave,participation } from "./career.mjs";
import { endAbyss } from "./abyss.mjs";
import { openStore } from "./profile-store.mjs";
import {game} from "./game.mjs";
import {damage} from "./treasury.mjs";
import {spellCommand} from "./curse-spells.mjs";
import {point} from "./public/data.mjs";
import {profile as enemyProfile} from "./public/waves.mjs";
import {encode,decode} from "./public/protocol.mjs";

assert.equal(achievementDefinitions.filter(d=>d.legacyIndex!==undefined).length,20);
assert.equal(achievementDefinitions.filter(d=>d.curseId).length,11);
assert.equal(new Set(achievementDefinitions.map(d=>d.id)).size,achievementDefinitions.length);
for(const chain of ["slayer","critical","boss-hunter","architect","archmage","abyss-conqueror","veteran","chaos"]){
 const rows=achievementDefinitions.filter(d=>d.chain===chain);
 assert.deepEqual(rows.map(x=>x.rank),[1,2,3,4,5]);
 assert(rows.every((r,i)=>!i||r.goal>rows[i-1].goal));
}
const profile=createProfile(randomUUID(),"Тест");
assert.equal(achievementSummary(profile).earned,0);
assert.deepEqual(achievementBonuses(profile),{});
assert.equal(claimAchievementRewards(profile,["slayer-1"],cap),false);
const mid= {
  id:randomUUID(),map:"solo",d:"normal",mode:"classic",n:0,
  c:{...tally(),seq:1000,normal:900,elite:100,boss:10,critHits:500,damageDealt:10000,built:100,waves:5,reach:5,luckEarned:20,spins:20,earned:10000}
};
let fresh=applyReceipt(profile,mid);
assert(fresh.includes("slayer-1")&&fresh.includes("critical-1")&&fresh.includes("boss-hunter-1")&&fresh.includes("architect-1"));
assert.deepEqual(achievementBonuses(profile),{},"earned but not claimed yet");
const saved=JSON.stringify(profile),beforeXp=profile.xp;
assert.equal(applyReceipt(profile,mid),undefined);
assert.equal(JSON.stringify(profile),saved);
assert.equal(claimAchievementRewards(profile,["slayer-1","critical-1","boss-hunter-1","architect-1"],cap),true);
const afterXp=profile.xp;
assert.equal(afterXp,Math.min(cap,beforeXp+4*50*XP));
assert.deepEqual(achievementBonuses(profile),{damage:.4,critDamage:.5,giant:.6,build:.2});
assert.equal(claimAchievementRewards(profile,["slayer-1"],cap),false);
assert.equal(profile.xp,afterXp);

const lost={...mid,c:{...mid.c,seq:1001,losses:1,normal:4900}};
fresh=applyReceipt(profile,lost);
assert(fresh.includes("slayer-2"));
assert.equal(profileStats(profile).npc,5000);
assert.equal(achievementRows(profile).find(d=>d.id==="slayer-2").current,5000);
assert.equal(claimAchievementRewards(profile,["slayer-2"],cap),true);
assert.equal(achievementBonuses(profile).damage,.8,"highest rank total not +.4+.8");
assert.equal(applyReceipt(profile,{...lost,c:{...lost.c,seq:1002,normal:9999}}),undefined);

const cur={id:randomUUID(),map:"solo",d:"normal",n:0,mode:"curse",party:1,curse:{...curseCareer(),bossKills:1,teamBosses:1},
 c:{...tally(),seq:44,normal:8,elite:2,curseEliteBonusKills:3,boss:1,spellCasts:100,abyssClears:1,luckEarned:6,losses:1}};
assert(applyReceipt(profile,cur).includes("archmage-1"));
assert.equal(achievementRows(profile).find(d=>d.id==="elite-1").current,105);
assert.equal(profile.achievements.stats.normalKills,4905);
assert.equal(profile.achievements.stats.eliteKills,105);
assert.equal(profile.achievements.stats.spellCasts,100);
assert.equal(profile.achievements.stats.abyssClears,1);
assert.equal(profile.achievements.stats.luckEarned,26);
assert.equal(profileStats(profile).losses,2);
assert.equal(profile.stats.npc,5000);assert.equal(profile.curseTalentStats.npc,10);
const bad=achievementLoadout({claims:["slayer-5","unknown","critical-1","critical-1"],legacyLearned:999,mods:{damage:999}});
assert.deepEqual(bad,{claims:["critical-1"],legacyLearned:20});
assert.equal(permanentBonusMods({claims:["slayer-5"],legacyLearned:0,mods:{damage:999}}).damage,undefined);
assert.equal(perks(loadout({...profile,xp:0,achievements:{...profile.achievements,legacyLearned:20}})).guard,undefined);

// The authority records only the owner; disconnected players and test/summon
// units are ineligible. Fractional actual HP damage accumulates monotonically.
const s={career:career(2),n:2,offline:0,w:1,elapsed:1,phase:"fight",totals:[{deployed:1},{deployed:1}],hp:20,maxHp:20,damageByLane:[0,0]};
recordKill(s,{killer:0,k:1});
recordKill(s,{killer:1,k:2,elite:true});
recordKill(s,{killer:1,k:8,elite:true});
recordKill(s,{killer:1,k:9});
recordKill(s,{killer:1,k:1,summon:true});recordKill(s,{killer:1,k:1,abyss:1});recordKill(s,{killer:1,k:1,training:true});
assert.equal(s.career[0].normal,1);
assert.equal(s.career[1].normal,1);
assert.equal(s.career[1].elite,1);
assert.equal(s.career[1].boss,1);
assert.equal(s.career[1].curseEliteBonusKills,1);
recordAchievementEvent(s,0,"damageDealt",.4);recordAchievementEvent(s,0,"damageDealt",.7);
recordAchievementEvent(s,0,"critHits");recordAchievementEvent(s,1,"spellCasts");
assert.equal(s.career[0].damageDealt,1);assert.equal(s.career[1].damageDealt,0);
assert.equal(s.career[0].critHits,1);assert.equal(s.career[1].critHits,0);
s.offline=2;assert.equal(recordAchievementEvent(s,1,"critHits"),false);s.offline=0;
for(let w=1;w<=40;w++){
 s.w=w;s.elapsed=w;s.phase="fight";participation(s,1);
 if(w===5)recordAchievementLeak(s);
 s.phase=w===40?"won":"prep";finishWave(s);
}
assert.equal(s.career[0].cleanWaveStreak,35);assert.equal(s.career[0].coopMatches,1);assert.equal(s.career[1].coopWins,1);
assert.equal(s.career[0].wins,1);

// Production damage and cast entry points, followed by real packed snapshots:
// shield-only hits do not manufacture a critical, cooldown rejects a repeat.
const host=game(2,{map:"duo",mode:"curse"});
host.w=10;host.phase="fight";host.elapsed=30;host.curse.spells.draft=null;
const spawn=(k=0,d=10)=>{
 const pr=enemyProfile(host,host.w,k,k===9?0:undefined);
 const row={i:0,k,originGate:host.gates[0],originOwner:0,id:++host.uid,boss:k===9?0:null,d,
   pos:point(host.gates[0],d,host.map),baseMax:pr.baseMax,max:pr.max,hp:pr.max,speed:pr.speed,armor:pr.armor,res:pr.res,stun:0,slow:0,dot:0};
 host.units.push(row);return row;
};
const target=spawn(),shield=spawn(9,10.6);shield.bossShield=10000;
const health=target.hp;
damage(host,target,5,0,0,0,{critical:true,tower:1,sourcePos:target.pos});
assert(target.hp<health);assert.equal(host.career[0].critHits,1);assert.equal(host.career[1].critHits,0);
const amount=host.career[0].damageDealt;
damage(host,shield,5,0,0,0,{critical:true,tower:1,sourcePos:shield.pos});
assert.equal(host.career[0].critHits,1);assert.equal(host.career[0].damageDealt,amount);
host.curse.spells.players[1].normal=[{id:"chain",level:1,upgrades:[],readyAt:host.elapsed}];
const cast={op:"curseCast",slot:0,target:target.id,pos:target.pos};
assert(spellCommand(host,1,cast));assert(!spellCommand(host,1,cast));
assert.equal(host.career[1].spellCasts,1);assert.equal(host.career[0].spellCasts,0);
assert(host.career[1].damageDealt>0);
const snapshot=decode(JSON.parse(encode({s:host}))).s;
for(let i=0;i<2;i++){
 const p=createProfile(randomUUID(),"Проверка"),r={id:randomUUID(),map:"duo",d:"normal",mode:"curse",party:2,n:0,c:snapshot.career[i],curse:snapshot.curseCareer[i]};
 assert(applyReceipt(p,r));assert.equal(applyReceipt(p,r),undefined);
 assert.equal(p.achievements.stats.spellCasts,snapshot.career[i].spellCasts);
 assert.equal(p.achievements.stats.critHits,snapshot.career[i].critHits);
 assert.equal(p.achievements.stats.damageDealt,snapshot.career[i].damageDealt);
}

// Abyss completion is exactly-once and applies only to eligible online seats.
const a={n:2,offline:2,elapsed:1,mode:"classic",career:career(2),crystals:[0,0],totals:[{crystals:0},{crystals:0}],
 abyss:{status:"active",wave:10,level:1,eligible:[0,1],leaked:0},receipt:[]};
endAbyss(a,"cleared");const after=structuredClone(a);
endAbyss(a,"cleared");assert.deepEqual(a,after);
assert.equal(a.career[0].abyssClears,1);assert.equal(a.career[1].abyssClears,0);
assert.equal(a.career[0].luckEarned,a.crystals[0]);

// Persist migrated purchased perks separately; completed legacy rows never
// grant XP again. Profile storage checksum+backup retains source state.
const legacy=createProfile(randomUUID(),"Старая");
delete legacy.achievements;delete legacy.talentTree;
legacy.version=2;legacy.learned=2;legacy.xp=legacyCap;legacy.gems=1;
legacy.done[0]=legacy.done[1]=true;legacy.stats.npc=400;legacy.stats.normalRun=25;
const dir=mkdtempSync(join(tmpdir(),"achievement-migration-"));
try{
 const payload=JSON.stringify(legacy);
 writeFileSync(join(dir,"profile.json"),JSON.stringify({payload,sha256:createHash("sha256").update(payload).digest("hex")}));
 const store=openStore(dir),p=store.init();
 assert.equal(p.xp,legacy.xp);assert.equal(p.learned,0);
 assert.equal(p.gems,legacy.gems+25*GEM);
 assert.equal(achievementBonuses(p).damage,3);assert.equal(achievementBonuses(p).speed,3);
 assert.equal(achievementRows(p).find(x=>x.id==="legacy-1").claimed,true);
 assert.equal(achievementRows(p).find(x=>x.id==="legacy-2").claimed,true);
 assert.equal(store.change("achievementClaim",["legacy-1"]).xp,legacy.xp);
 store.flush();const reopened=openStore(dir).init();
 assert.equal(reopened.gems,p.gems);assert.deepEqual(achievementBonuses(reopened),achievementBonuses(p));
 assert(readdirSync(dir).some(f=>/v2|tree/i.test(f)));
}finally{rmSync(dir,{recursive:true,force:true})}
console.log("Achievements PASS: definitions, rank caps, actual per-seat authority tally, claims/replay, migration+backup, classic/Curse thresholds, co-op, Abyss once.");
