import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {createProfile,loadout,edit,gauge,cap,legacyCap,cost,XP,GEM,applyReceipt,tally,award,perks,profileStats,migrateV2,refund,talents} from "./public/progression.mjs";
import {TREE,treeTalents,treePoints,treeSpent,validateRanks,canonicalRanks,rankLock,treeBonuses,specialization,talentEffectText,tierRequirements} from "./public/talent-tree.mjs";
import {achievementBonuses,achievementRows} from "./public/achievements.mjs";
import {openStore} from "./profile-store.mjs";
import {curseCareer} from "./public/curse-career.mjs";

assert.equal(TREE.length,3);assert.equal(treeTalents.length,30);
assert.equal(new Set(treeTalents.map(t=>t.id)).size,30);
assert.equal(treeTalents.reduce((n,t)=>n+t.maxRank,0),63);
assert.deepEqual(tierRequirements.slice(1),[0,3,6,10,15,20]);
let threshold=0;
for(let level=1;level<=60;level++){
 const g=gauge(threshold);assert.equal(g.level,Math.min(level,50));assert.equal(g.points,Math.min(30,level-1));
 if(level===50)assert.equal(threshold,cap);if(level===60)assert.equal(threshold,legacyCap);
 threshold+=cost(level)*XP;
}
const all=[];
for(const b of TREE){
 let r={};
 assert.equal(b.talents.reduce((n,t)=>n+t.maxRank,0),21);
 for(const t of b.talents){
  if(t.tier>1)assert(rankLock({},t.id,30));
  for(let j=1;j<=t.maxRank;j++){
   assert(!rankLock(r,t.id,30),`${t.id} rank ${j}`);
   r[t.id]=j;
   assert(validateRanks(r,30));
   assert(talentEffectText(t,j,"classic").length>0);
   assert(talentEffectText(t,j,"curse").length>0);
  }
  assert(rankLock(r,t.id,30));
 }
 assert.equal(treeSpent(r),21);
 assert.equal(specialization(r),b.id);
 assert(!validateRanks(r,20));all.push(canonicalRanks(r,30));
}
assert.deepEqual(treeBonuses(all[0],"curse"),{damage:15,speed:10,crit:5,critDamage:30,penetration:10,giant:15,magic:15,spellDamage:15,execute:20,destroyer:1});
assert.deepEqual(treeBonuses(all[0],"classic"),{damage:15,speed:10,crit:5,critDamage:30,penetration:10,giant:15,magic:20,execute:20,destroyer:1});
assert.equal(treeBonuses(all[1],"curse").spellRadius,15);
assert.equal(treeBonuses(all[1],"classic").auraRange,20);
assert.equal(treeBonuses(all[1],"classic").debuffDuration,25);
assert.equal(treeBonuses(all[2],"curse").guardian,1);
assert.deepEqual(canonicalRanks({...all[0],...all[1]},30),{});
for(const wrong of [null,[],{might:4},{might:-1},{might:1.1},{fake:1},{destroyer:1},{might:3,precision:3,magicRift:1},{might:"3"}]){
 assert(!validateRanks(wrong,30));
}
assert(rankLock({}, "constructor",30));assert(rankLock({},"might",0));assert(!validateRanks({might:2},1));

// New profile points, preset reset, free redistributions and profile-owned currency.
const dir=mkdtempSync(join(tmpdir(),"greentd-tree08-"));
function envelope(p){const payload=JSON.stringify(p);return JSON.stringify({payload,sha256:createHash("sha256").update(payload).digest("hex")});}
try{
 let store=openStore(dir),p=store.init("Тестовый");
 assert.equal(p.version,3);assert.equal(gauge(p.xp).points,0);
 assert.deepEqual(p.talentTree.ranks,{});assert(!store.change("treeBuy","might").talentTree.ranks.might);
 const firstId=randomUUID(),c={...tally(),seq:1,normal:700};
 assert(store.credit({id:firstId,map:"solo",d:"normal",n:loadout(p),c}));
 assert.equal(gauge(store.view().xp).points,2);
 p=store.change("treeBuy","might");assert.equal(p.talentTree.ranks.might,1);
 p=store.change("treeBuy","quick-strike");assert.equal(p.talentTree.ranks["quick-strike"],1);
 p=store.change("treeBuy","might");assert.equal(p.talentTree.ranks.might,1);
 p=store.change("treeSave",{slot:0,name:"Первый билд"});assert.equal(p.talentTree.activePreset,0);
 const money=p.gems,profileId=p.id;
 p=store.change("treeReset",true);assert.equal(treeSpent(p.talentTree.ranks),0);assert.equal(p.gems,money);
 p=store.change("treeBuy","long-reach");p=store.change("treeSave",{slot:1,name:"Контроль"});
 p=store.change("treeLoad",0);assert.equal(treeSpent(p.talentTree.ranks),2);assert.equal(p.talentTree.ranks.might,1);
 assert.equal(p.talentTree.activePreset,0);
 store.flush();store=openStore(dir);p=store.init();
 assert.equal(p.id,profileId);assert.equal(p.talentTree.activePreset,0);assert.equal(p.talentTree.presets[1].name,"Контроль");
 p=store.change("treeDelete",0);assert.equal(p.talentTree.activePreset,null);assert.equal(p.talentTree.presets[0],null);assert.equal(treeSpent(p.talentTree.ranks),2);
 const before=structuredClone(p.talentTree);p=store.change("treeLoad",0);assert.deepEqual(p.talentTree,before);
 assert.equal(p.gems,money);
}finally{rmSync(dir,{recursive:true,force:true});}

// Full historical v2 profile with already paid talents. Keep XP beyond new cap,
// recover old quest history and retain bought perks with no second reward.
const saved=createProfile(randomUUID(),"Ветеран");
Object.assign(saved,{version:2,xp:legacyCap,learned:20,gems:1234,done:Array(20).fill(true)});
delete saved.talentTree;delete saved.achievements;
saved.stats.npc=5400;saved.stats.wins=12;saved.records["solo.siege"]={wins:1,best:40};
const original=envelope(saved),migrationDir=mkdtempSync(join(tmpdir(),"greentd-tree-v2-"));
try{
 writeFileSync(join(migrationDir,"profile.json"),original);
 let warnings=[],db=openStore(migrationDir,m=>warnings.push(m)),v=db.init();
 assert.equal(v.version,3);assert.equal(v.id,saved.id);assert.equal(v.xp,legacyCap);
 assert.equal(gauge(v.xp).level,50);assert.equal(gauge(v.xp).points,30);assert.equal(v.migrationTree.oldLevel,60);
 assert.equal(v.learned,0);assert.equal(v.gems,saved.gems+3535*GEM);
 assert.equal(v.stats.npc,5400);assert.deepEqual(v.records,saved.records);
 assert.deepEqual(perks(loadout(v)),perks(20));
 assert(achievementRows(v).find(x=>x.id==="legacy-1").claimed);
 const backup=readdirSync(migrationDir).find(x=>x.startsWith("profile.v2-"));
 assert(backup);assert.equal(readFileSync(join(migrationDir,backup),"utf8"),original);
 const correctGems=v.gems;db.flush();db=openStore(migrationDir,m=>warnings.push(m));v=db.init();assert.equal(v.gems,correctGems);assert.equal(warnings.length,1);
 assert.equal(db.credit({id:randomUUID(),map:"solo",d:"normal",n:loadout(v),c:{...tally(),seq:1,normal:1}}).length>=0,true);
 assert.equal(db.view().xp,legacyCap); // cap no longer reduces previously earned XP
}finally{rmSync(migrationDir,{recursive:true,force:true});}

// Canonical authoritative receipt cannot change a selected build mid-match.
const p=createProfile(randomUUID(),"Герой");p.xp=cap;p.talentTree.ranks={might:3};
const n=loadout(p),r={id:randomUUID(),map:"solo",d:"normal",mode:"curse",party:1,curse:curseCareer(),n,c:{...tally(),seq:1,normal:1}};
assert(applyReceipt(p,r));assert.equal(profileStats(p).npc,1);
assert.equal(applyReceipt(p,{...r,n:{...n,ranks:{might:2}},c:{...r.c,seq:2,normal:2}}),undefined);
assert.equal(applyReceipt(p,{...r,n:{...n,ranks:{destroyer:1}},c:{...r.c,seq:2,normal:2}}),undefined);
const equivalent={...n,ranks:{might:3},achievements:{legacyLearned:0,claims:[]}};
assert(applyReceipt(p,{...r,n:equivalent,c:{...r.c,seq:2,normal:2}}));
assert.equal(profileStats(p).npc,2);
assert.equal(perks(loadout({...p,xp:0})).damage,undefined);
assert.deepEqual(loadout({xp:0,ranks:{destroyer:1},achievements:{claims:[],legacyLearned:20}}).ranks,{});
assert.equal(loadout({xp:0,ranks:{},achievements:{claims:[],legacyLearned:20}}).achievements.legacyLearned,0);
console.log("Talent tree: 30 definitions, 63 ranks, every tier, max30 points, mode fallback, presets, legacy v2 migration, retained paid bonuses, frozen validated receipts passed.");
