import assert from "node:assert/strict";
import { game,command,tick } from "./game.mjs";
import { damage } from "./treasury.mjs";
import { layouts,capacity } from "./public/data.mjs";
import { available } from "./public/map-catalog.mjs";
import { profile } from "./public/waves.mjs";
import { CURSE_RULES } from "./public/curse-config.mjs";
import { award } from "./public/progression.mjs";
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
for(const [map,field] of Object.entries(layouts)){
 for(let n=1;n<=4;n++){
  if(!available(map,n))continue;
  const gates=Array.from({length:n},(_,i)=>(field.paths.length-1-i));
  const s=game(n,{mode:"curse",map,gates});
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
  assert.equal(s.w,40);
  assert.equal(seenWaves.size,40);
  assert.deepEqual([...mandatory],[10,20,30]);
  assert.deepEqual([...visits],[5,10,15,20,25,30,35]);
  for(let i=0;i<n;i++){
    const p=s.career[i];
    assert.equal(p.abyssXp,700);
    assert.equal(award(p,s.difficulty,0,"curse").xp,award(p,s.difficulty,0).xp*2);
    assert.equal(award(p,s.difficulty,0,"curse").gems,award(p,s.difficulty,0).gems);
    assert.equal(s.curse.spells.players[i].normal.length,3);
    assert(s.curse.spells.players[i].ultimate);
  }
  progress.waves+=40;progress.abyss+=3;progress.merchants+=7;
  console.log("Curse scripted campaign PASS",map,n,"players, ticks",ticks);
 }
}
assert(progress.matches===19);
console.log(JSON.stringify(progress),"Scripted lethal test inputs, not balance proof.");
// Pause and failures: freeze match clock and draft deadlines; never award Abyss XP on leak.
{
 const s=game(1,{map:"solo",mode:"curse"});
 assert(command(s,0,{op:"pause"}));
 const before=s.elapsed; tick(s,5); assert.equal(s.elapsed,before);
 assert(command(s,0,{op:"pause"}));tick(s,30.1);assert(!spellDraftPending(s));
 if(s.phase==="prep")assert(command(s,0,{op:"wave"}));
 for(let j=0;j<3000&&s.phase!=="lost";j++){
   tick(s,.25);
   // No defenders: actual route and throne leak eventually cause defeat.
 }
 assert.equal(s.phase,"lost");
 assert.equal(s.career[0].losses,1);
}
