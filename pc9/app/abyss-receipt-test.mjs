import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { career, awardAbyssXp, recordKill } from "./career.mjs";
import { award, XP, tally, applyReceipt, createProfile, cap } from "./public/progression.mjs";
import { abyssConfig } from "./public/abyss-config.mjs";
import { openStore } from "./profile-store.mjs";

const [low,mid,high] = abyssConfig.levels;
const state = {career:career(4), offline:0};
recordKill(state,{killer:0,k:9,abyss:high.id});
assert.deepEqual(state.career[0],tally(),"Abyss kills must not add regular experience, quests or unique crystals");
for(const [i,tier] of [low,mid,high].entries()) awardAbyssXp(state,i,tier.xp);
state.offline = 8;
awardAbyssXp(state,3,high.xp);
assert.deepEqual(state.career.map(x=>x.abyssXp),[100,200,400,0]);
for(const d of ["easy","normal","hard","siege"]){
 for(const n of [0,4,10,20]){
  const baseline={...tally(), normal:17, elite:2, boss:1};
  const a=award(baseline,d,n);
  const b=award({...baseline,abyssXp:high.xp},d,n);
  assert.equal(b.xp-a.xp,400*XP);
  assert.equal(b.gems,a.gems);
 }
}

const start={id:randomUUID(),map:"south-study",d:"hard",n:0,c:{...tally(),seq:1,seconds:1}};
delete start.c.abyssXp;
const early={...start,c:{...start.c,seq:7,seconds:4,abyssXp:400}};
const final={...start,c:{...start.c,seq:17,seconds:9,abyssXp:700,losses:1}};
const dir=mkdtempSync(join(tmpdir(),"abyss-receipt-"));
try {
 const first=openStore(dir);
 first.init("Хранитель");
 assert(first.credit(start));
 assert(first.credit(early));
 first.flush();
 const resumed=openStore(dir);
 assert.equal(resumed.view().xp,400*XP);
 assert.equal(resumed.credit(early),undefined);
 assert.equal(resumed.credit(start),undefined);
 assert(resumed.credit(final));
 assert.equal(resumed.view().xp,700*XP);
 assert.equal(resumed.view().gems,0);
 assert.equal(resumed.view().stats.waves,0);
 assert.equal(resumed.view().stats.boss,0);
 assert.equal(resumed.credit({...final,c:{...final.c,seq:100,abyssXp:800}}),undefined);
 resumed.flush();
 const capped=createProfile(randomUUID(),"Тест");
 capped.xp=cap-XP;
 assert(applyReceipt(capped,early));
 assert.equal(capped.xp,cap);
 const invalid=createProfile(randomUUID(),"Тест");
 assert.equal(applyReceipt(invalid,{...early,c:{...early.c,abyssXp:1201}}),undefined);
} finally {rmSync(dir,{recursive:true,force:true});}
console.log("Abyss profile reward exact in every difficulty and talent loadout; no uniqueness gems, reconnect/replay/persistence/cap OK");
