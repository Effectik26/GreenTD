import assert from "node:assert/strict";
import { game,command,tick } from "./game.mjs";
import { damage } from "./treasury.mjs";
import { layouts,capacity } from "./public/data.mjs";
import { available } from "./public/map-catalog.mjs";
import { profile } from "./public/waves.mjs";
import { CURSE_RULES } from "./public/curse-config.mjs";
import {randomUUID} from "node:crypto";
import {openStore} from "./profile-store.mjs";
import { award,cap,gauge,loadout,applyReceipt,createProfile,MAX,edit } from "./public/progression.mjs";
import { encode,decode } from "./public/protocol.mjs";
import { spellDraftPending } from "./curse-spells.mjs";
import { curseDealPending } from "./curse-economy.mjs";
const seed=(x)=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32);
const progress={matches:0,waves:0,abyss:0,merchants:0,units:0};
const classic=game(1,{map:"solo"}), c=game(1,{map:"solo",mode:"curse"});
assert.equal(c.hp,Math.floor(classic.hp*.5));
assert.equal(classic.curse,undefined);
assert.equal(classic.curseEconomy,undefined);
assert.equal(profile(c,1,0).baseMax,Math.round(profile(classic,1,0).baseMax*1.5));
assert.equal(profile(c,6,9,0).speed,profile(classic,6,9,0).speed*1.15);
assert(!command(classic,0,{op:"curseCast",slot:0,pos:[0,0]}));
assert(!command(c,0,{op:"wave"}));
for(const difficulty of ["easy","normal","hard"]) for(const [map,field] of Object.entries(layouts)){
 for(let n=1;n<=4;n++){
  if(!["solo","pass"].includes(map)||!available(map,n))continue;
  const gates=Array.from({length:n},(_,i)=>(field.paths.length-1-i));
  const s=game(n,{mode:"curse",map,gates,difficulty});
  s.random=seed(++progress.matches+82);s.merchantRandom=seed(progress.matches+15);
  const seenWaves=new Set(), mandatory=new Set(), visits=new Set();
  let ticks=0;
  // Build through authoritative entry point; then use lethal scripted inputs to
  // verify progression independently of uncalibrated gameplay balance.
  for(let i=0;i<n;i++)assert(command(s,i,{op:"build",id:capacity*gates[i],k:0}));
  while(!["won","lost"].includes(s.phase)){
    assert(++ticks<32000,map+" / "+n+" stalled "+s.w+" "+s.phase);
    if(s.phase==="prep"&&!spellDraftPending(s)&&!s.curse.checkpoint&&!curseDealPending(s))command(s,0,{op:"wave"});
    tick(s,.25);
    if(s.phase==="fight"&&!s.abyss?.mandatory && s.abyss?.status!=="active")seenWaves.add(s.w);
    if(s.abyss?.status==="active"){
      assert([10,20,30].includes(s.w));
      assert(!command(s,0,{op:"abyssSkip",wave:s.w}));
      mandatory.add(s.w);
    }
    if(s.merchant)visits.add(s.merchant.wave);
    for(const u of s.units){
      assert(u.pos.every(Number.isFinite));
      if(u.hp>0){damage(s,u,1e12,u.i,0);progress.units++;}
    }
    if(ticks%240===0){
      const snap=decode(JSON.parse(encode({s}))).s;
      assert.equal(snap.mode,"curse");
      assert.deepEqual(snap.curse,s.curse);
      assert.deepEqual(snap.curseEconomy,s.curseEconomy);
      assert.deepEqual(snap.curseCareer,s.curseCareer);
    }
  }
  assert.equal(s.phase,"won",map+" "+n+" unexpected scripted loss");

  assert.equal(s.w,10);
  assert.equal(seenWaves.size,10);
  assert.deepEqual([...mandatory],[]);
  assert.deepEqual([...visits],[5]);
  assert(!s.curse.checkpoint && !spellDraftPending(s));
  assert.equal(MAX,10);
  assert.equal(gauge(cap-1).level,9);
  assert.equal(gauge(cap).points,9);
  assert.equal(gauge(cap).level,10);
  assert.equal(loadout({xp:cap+123}).xp,cap);
  for(let i=0;i<n;i++){
    const c=s.career[i];
    assert.equal(c.abyssXp,0);
    assert.equal(award(c,s.difficulty,0,"curse").xp,award(c,s.difficulty,0).xp*2);
    assert.equal(award(c,s.difficulty,0,"curse").gems,award(c,s.difficulty,0).gems);
    const r={id:randomUUID(),map,d:difficulty,n:s.talents[i],party:n,c,mode:"curse",curse:s.curseCareer[i]};
    const p=createProfile(randomUUID(),"QA");
    for(const patch of [{d:"siege"},{mode:"classic"},{c:{...c,reach:11}},{c:{...c,reach:9}},{c:{...c,abyssClears:1}}]){
      applyReceipt(p,{...r,...patch});
      assert.equal(p.xp,0);
    }
    applyReceipt(p,r);
    assert(p.last?.end&&p.xp>0&&p.curse.wins===1&&p.curse.achievements.includes("conqueror"));
    const xp=p.xp;applyReceipt(p,r);assert.equal(p.xp,xp);
    p.xp=cap-1;
    applyReceipt(p,{...r,id:randomUUID()});
    assert.equal(p.xp,cap);
    applyReceipt(p,{...r,id:randomUUID()});
    assert.equal(p.xp,cap);
    assert.equal(p.curse.wins,3);
    if(i===0){assert(edit(p,"achievementClaim","all"));assert.equal(p.xp,cap);}
    if(progress.matches===1){
      const store=openStore("pt2-profile-qa");store.init("Test");
      for(let j=0;j<20;j++)store.credit({...r,id:randomUUID()});
      store.flush();
      const saved=openStore("pt2-profile-qa").view();
      assert.equal(saved.xp,cap);assert.equal(saved.curse.wins,20);
    }
  }
  assert(!command(s,0,{op:"wave"}));
  for(let i=0;i<200;i++)tick(s,.25);
  assert.equal(s.w,10);assert.equal(s.phase,"won");
  progress.waves+=10;progress.merchants+=1;
  console.log("Curse scripted campaign PASS",map,n,difficulty);
 }
}
assert.equal(progress.matches,15);
console.log(JSON.stringify(progress),"Scripted lethal test inputs, not balance proof.");
