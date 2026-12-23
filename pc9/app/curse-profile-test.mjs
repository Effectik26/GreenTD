import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {openStore} from "./profile-store.mjs";
import {award,tally,createProfile,applyReceipt,XP,profileStats} from "./public/progression.mjs";
import {curseCareer,initCurseCareer,recordCurse,recordCurseTeam,
  trackCurseSpell,trackCurseSynergy,finishCurse,readCurseProfile,curseAchievements,curseCosmetic,
} from "./public/curse-career.mjs";
import {curseProfileDetails,curseBadge,curseEarnedText} from "./public/curse-profile-ui.mjs";
const id=()=>crypto.randomUUID();
const empty=()=>createProfile(id(),"Тень");
assert.equal(curseAchievements.length,11);
// Same baseline XP, including special sources, multiplied exactly once; no
// duplicate unique crystals and no change whatsoever to classic reward object.
const base={...tally(),seq:1,normal:7,abyssXp:100,merchantXp:75};
const a=award(base,"normal",0), b=award(base,"normal",0,"curse");
assert.equal(b.xp,364*XP);
assert.equal(b.xp,2*a.xp);
assert.equal(b.gems,a.gems);
assert.equal(a.modeRate,undefined);
assert.equal(b.modeRate,2);
const profile=empty();
const classic=structuredClone(profile.stats);
const s={mode:"curse",n:1,offline:0,career:[tally()],phase:"fight",hp:1,maxHp:20};
initCurseCareer(s);
assert.equal(s.career[0].seq,0);
assert(trackCurseSpell(s,0,"meteor"));
assert(!trackCurseSpell(s,0,"meteor"));
assert(!trackCurseSpell(s,0,"forged"));
recordCurse(s,0,"spellDamage",99.6);
recordCurse(s,0,"spellKills",2);
recordCurse(s,0,"eliteKills",1);
recordCurse(s,0,"bossKills",1);
recordCurseTeam(s,"teamBosses");
trackCurseSynergy(s,0,"thermal");
recordCurse(s,0,"rareCasino");
assert(!recordCurse(s,0,"hack",9999));
Object.assign(s.career[0],{normal:2,elite:1,boss:1,reach:5,waves:5,seconds:200});
const packet=(c=s.career[0],x=s.curseCareer[0])=>({id:match,map:"solo",d:"normal",n:0,
 mode:"curse",party:1,c:{...c},curse:{...x}});
const match=id(), first=packet();
assert(applyReceipt(profile,first));
const firstReward=award(first.c,"normal",0,"curse");
assert.equal(profile.xp,firstReward.xp);
assert.equal(profile.gems,firstReward.gems);
assert.equal(profile.curse.matches,1);
assert.equal(profile.curse.choices.meteor,1);
assert.equal(profile.curse.spellDamage,100);
assert(profile.curse.achievements.includes("ogre"));
assert.equal(profile.curse.records[1].maxWave,5);
assert.deepEqual(profile.stats,classic);
assert.deepEqual(profile.records,{});
assert.equal(applyReceipt(profile,first),undefined); // replay
assert.equal(applyReceipt(profile,{...first,mode:"classic",c:{...first.c,seq:99}}),undefined);
assert.equal(applyReceipt(profile,{...first,party:2,c:{...first.c,seq:99}}),undefined);
assert.equal(applyReceipt(profile,{...first,curse:{...first.curse,choices:0},c:{...first.c,seq:99}}),undefined);
assert.equal(applyReceipt(profile,{...first,curse:{...first.curse,spellDamage:-5},c:{...first.c,seq:99}}),undefined);
trackCurseSpell(s,0,"hole");
trackCurseSpell(s,0,"seal");
trackCurseSynergy(s,0,"electric");
recordCurse(s,0,"spellDamage",100);
recordCurse(s,0,"levelV");
recordCurse(s,0,"spellKills",1);
Object.assign(s.career[0],{reach:40,waves:40,wins:1,seconds:1500});
s.phase="won";
finishCurse(s);
const final=packet();
assert(applyReceipt(profile,final));
assert.equal(profile.xp,award(final.c,"normal",0,"curse").xp);
assert.equal(profile.curse.choices.hole,1);
assert.equal(profile.curse.spellDamage,200);
assert.equal(profile.curse.spellKills,3);
assert.equal(profile.curse.wins,1);
assert.equal(profile.curse.bestTime,1500);
assert.equal(profile.curse.records[1].wins,1);
for (const name of ["first","conqueror","archmage","last-chance","no-mistakes","solo","ogre","titans","elements"])
  assert(profile.curse.achievements.includes(name),name);
assert.equal(profile.curse.achievements.includes("brotherhood"),false);
assert.equal(profile.curse.achievements.includes("untouched"),false);
assert.equal(curseCosmetic(profile).frame,"gold");
assert(curseBadge(profile).includes("◆"));
assert(curseProfileDetails(profile).includes("Архимаг"));
assert(curseEarnedText(profile.last.newCurse).includes("Последний шанс"));
assert.equal(applyReceipt(profile,{...final,c:{...final.c,seq:999}}),undefined);
assert.deepEqual(profile.stats,classic);
// Offline individual stats may not accrue; global boss outcome still survives
// reconnect, prevents an offline participant from obtaining titan achievement
// after another player's route leaked a boss.
const team={mode:"curse",n:4,offline:2,career:Array.from({length:4},tally),phase:"fight",hp:20,maxHp:20};
initCurseCareer(team);
assert(!recordCurse(team,1,"spellKills"));
assert(recordCurseTeam(team,"escapedBosses"));
assert.equal(team.curseCareer[1].escapedBosses,1);
team.offline=0;
recordCurseTeam(team,"teamBosses");
for (const c of team.career) Object.assign(c,{reach:40,waves:40,wins:1,perfect:1});
team.phase="won";
finishCurse(team);
assert(team.curseCareer.every(c=>!c.allBosses));
const coop=empty(), coopPacket={...packet(team.career[1],team.curseCareer[1]),id:id(),party:4};
assert(applyReceipt(coop,coopPacket));
assert(coop.curse.achievements.includes("brotherhood"));
assert(coop.curse.achievements.includes("untouched"));
assert(!coop.curse.achievements.includes("titans"));
assert.equal(coop.curse.records[4].wins,1);
// Classic games remain classic even after unlocking Curse achievements.
const previousXp=profile.xp;
assert(applyReceipt(profile,{id:id(),map:"solo",d:"normal",n:0,c:{...tally(),seq:1,normal:1,losses:1}}));
assert.equal(profile.xp,previousXp+XP);
assert.equal(profile.stats.matches,1);
assert.equal(profile.curse.matches,1);
const folder=mkdtempSync(join(tmpdir(),"curse-profile-"));
try{
 const store=openStore(folder), old=store.init("Тест");
 assert(!old.curse);
 store.credit(first);store.credit(final);store.flush();
 const loaded=openStore(folder).init();
 assert.equal(loaded.xp,award(final.c,"normal",0,"curse").xp);
 assert.equal(loaded.curse.wins,1);
 const duplicate=openStore(folder);duplicate.init();duplicate.credit(final);
 assert.deepEqual(duplicate.view().curse,loaded.curse);
 assert.deepEqual(readCurseProfile({curse:{spellKills:-4}}).spellKills,0);
}finally{rmSync(folder,{recursive:true,force:true})}
console.log("Curse profile: exact XP multiplier, classic isolation, eleven achievements, per-party records, offline and receipt replay guards, legacy/additive storage");
// Integration through the real host entry points and every emitted cumulative
// receipt in a forty-wave solo game. Lethal test attacks isolate profile math
// from balance; normal merchant/mandatory Abyss/draft clocks all run.
const {game,command,tick}=await import("./game.mjs");
const {damage}=await import("./treasury.mjs");
const {spellDraftPending}=await import("./curse-spells.mjs");
const {curseDealPending}=await import("./curse-economy.mjs");
const simulation=game(1,{map:"solo",mode:"curse"}), matchId=id(), result=empty();
simulation.random=(()=>{let x=773;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32)})();
simulation.merchantRandom=()=>.42;
assert(command(simulation,0,{op:"build",id:0,k:0}));
let seq=0,ticks=0,receipts=0;
while(!["won","lost"].includes(simulation.phase)){
 assert(++ticks<32000,"Curse campaign timed out");
 if(simulation.phase==="prep"&&!spellDraftPending(simulation)&&!simulation.curse.checkpoint&&!curseDealPending(simulation))
   command(simulation,0,{op:"wave"});
 tick(simulation,.25);
 for(const u of simulation.units) if(u.hp>0)damage(simulation,u,1e12,u.i,0);
 if(seq!==simulation.career[0].seq){
   seq=simulation.career[0].seq;
   const accepted=applyReceipt(result,{id:matchId,map:simulation.map,d:simulation.difficulty,n:0,
     c:structuredClone(simulation.career[0]),mode:simulation.mode,party:1,curse:structuredClone(simulation.curseCareer[0])});
   assert(accepted,"Host receipt refused at wave "+simulation.w+" / seq "+seq);receipts++;
 }
}
assert.equal(simulation.phase,"won");
assert.equal(result.curse.wins,1);
assert.equal(result.curse.matches,1);
assert.equal(result.curse.bossKills,simulation.career[0].boss);
const quest=profileStats(result),actual=simulation.career[0];
assert.equal(quest.npc,actual.normal+actual.elite);
for(const k of ["built","upgrades","waves","spins","boss","seconds","earned","effects","wins","losses","perfect"])assert.equal(quest[k],actual[k],k);
assert(quest.built===1&&quest.npc>=300&&result.done[0],"Curse campaign must unlock NPC quest from real enemy deaths");
assert.equal(result.stats.npc,0);assert.deepEqual(result.records,{});

assert.equal(result.xp,award(simulation.career[0],simulation.difficulty,0,"curse").xp);
assert.equal(result.gems,award(simulation.career[0],simulation.difficulty,0,"curse").gems);
assert(result.curse.achievements.includes("titans"));
assert(result.curse.achievements.includes("untouched"));
console.log("Full host forty-wave scripted Curse solo, "+receipts+" cumulative profile receipts verified");
