import assert from "node:assert/strict";
import { command, game, tick } from "./game.mjs";
import { damage } from "./treasury.mjs";
import { layouts, point, reward } from "./public/data.mjs";
import { abyssConfig } from "./public/abyss-config.mjs";
import { count, profile } from "./public/waves.mjs";
import { decode, encode, wireVersion } from "./public/protocol.mjs";
import { phase as skyPhase } from "./public/sky.mjs";
import { award, XP } from "./public/progression.mjs";

const eq=assert.deepEqual;
const map="south-study";
const checkpoint=(wave=10,n=4)=>{
  const s=game(n,{map,gates:[2,0,3,1].slice(0,n)});s.random=()=>.9999;
  s.w=wave-1;
  assert(command(s,0,{op:"wave"}));s.left=0; // inspect actual host transition checkpoint
  tick(s);
  eq(s.phase,"prep");eq(s.abyss.status,"offer");eq(s.abyss.wave,wave);
  return s;
};
const act=(s,i,op,extra={})=>command(s,i,{op,wave:s.w,...extra});
const propose=(s,i,level)=>act(s,i,"abyssPropose",{level});
const vote=(s,i,yes)=>act(s,i,"abyssVote",{yes});
const kill=(s,u,killer=(u.i+1)%s.n)=>assert(damage(s,u,1e9,killer,.2)>0);
const pacts=()=>{
  const s=checkpoint();
  assert(!act(s,0,"abyssPropose",{wave:9,level:1}));
  assert(!propose(s,0,"1"));assert(!propose(s,0,4));
  assert(!act(s,1,"abyssSkip"));
  const before=s.countdown;
  tick(s,1);eq(s.countdown,before-1);
  assert(propose(s,1,2));eq(s.abyss.votes,[null,true,null,null]);eq(s.abyss.status,"vote");
  eq(s.abyss.deadline-s.elapsed,abyssConfig.voteSeconds);
  assert(!propose(s,0,3));assert(!vote(s,1,false));assert(!vote(s,0,1));
  assert(!command(s,0,{op:"wave"}));
  const t=s.countdown;
  tick(s,5);eq(s.countdown,t);
  assert(command(s,0,{op:"pause"}));
  const elapsed=s.elapsed;tick(s,100);eq(s.elapsed,elapsed);assert(!vote(s,0,true));
  assert(command(s,0,{op:"pause"}));
  assert(vote(s,0,true));
  assert(!vote(s,0,false));
  assert(vote(s,2,false));eq(s.abyss.result.reason,"declined");
  assert(!vote(s,3,true));assert(!propose(s,3,2));
  assert(command(s,0,{op:"wave"}));eq(s.w,11);assert(!s.abyss);
  eq(s.left,count(11,s.laneSize));
};
pacts();
{
 const s=checkpoint(20,2);
 assert(propose(s,0,1));tick(s,20);eq(s.abyss.result.reason,"timeout");
 assert(!vote(s,1,true));
}
{
 const s=checkpoint();
 assert(propose(s,2,3));s.offline|=1;
 tick(s);eq(s.abyss.result.reason,"offline");
}
{
 const s=checkpoint(30,1);
 const before=s.countdown;
 for(let i=0;i<300;i++)tick(s);
 eq(before,15);eq(s.w,31);eq(s.phase,"fight");assert(!s.abyss);
}
{
 const s=checkpoint(10,1);
 assert(act(s,0,"abyssSkip"));eq(s.abyss.result.reason,"skipped");
 assert(!propose(s,0,3));
}

for(const tier of abyssConfig.levels){
 const s=checkpoint(tier.id*10);
 if(tier.id===2)s.offline|=1<<2; // unoccupied at approval: no route in the challenge
 assert(propose(s,1,tier.id));
 const eligible=s.abyss.eligible.slice();
 for(const i of eligible.filter(i=>i!==1))assert(vote(s,i,true));
 eq(s.abyss.status,"active");
 if(tier.id===3)s.offline|=1<<2; // remains a live lane, no personal crystal/XP award
 eq(s.abyss.remaining,eligible.length*tier.count);
 const w=s.w, countdown=s.countdown, gold=s.gold.slice(), startingCrystal=s.crystals.slice(),
  career=structuredClone(s.career), earned=s.totals.map(t=>t.earned);
 const seen=new Map(), last=new Set();
 let ticks=0,roundtrip=false;
 while(s.abyss.status==="active"){
  assert(++ticks<1400);
  tick(s);
  assert.notEqual(skyPhase(s),"blood","checkpoint boss weather must not re-trigger during Abyss");
  for(const u of s.units){
   const initial=seen.get(u.id);
   if(!initial)seen.set(u.id,{i:u.i,k:u.k,boss:u.boss,t:u.d});
   eq(u.abyss,tier.id);eq(u.originGate,s.gates[u.i]);eq(u.originOwner,u.i);
   assert(eligible.includes(u.i));
   eq(u.pos,point(u.originGate,u.d,s.map));
   const p=profile({...s,laneSize:eligible.length},w,u.k,u.boss);
   eq(u.baseMax,Math.round(p.baseMax*tier.health));
   eq(u.speed,p.speed*tier.speed);
   if(u.d>.17&&u.hp>0){kill(s,u);last.add(u.id);}
  }
  if(s.units.length&&!roundtrip){
    const b=decode(JSON.parse(encode({s}))).s;
    eq(b.abyss,s.abyss);eq(b.units[0].abyss,tier.id);roundtrip=true;
  }
 }
 eq(s.phase,"prep");eq(s.w,w);eq(s.countdown,countdown);eq(s.hp,s.maxHp);
 eq(seen.size,eligible.length*tier.count);eq(last.size,seen.size);
 for(const i of eligible){
   const rows=[...seen.values()].filter(u=>u.i===i);
   eq(rows.length,tier.count);
   if(tier.special==="elite")eq(rows.at(-1).k,8);
   if(tier.special==="boss"){eq(rows.at(-1).k,9);eq(rows.at(-1).boss,abyssConfig.bossId);}
 }
 eq(s.abyss.result.reason,"cleared");eq(s.abyss.result.success,true);
 eq(s.abyss.result.crystals,tier.crystals);
 eq(s.abyss.result.xp,tier.xp);
 for(let i=0;i<s.n;i++){
   const qualified=eligible.includes(i)&&!((s.offline>>i)&1);
   eq(s.crystals[i],startingCrystal[i]+(qualified?tier.crystals:0));
   eq(s.career[i].abyssXp,career[i].abyssXp+(qualified?tier.xp:0));
   for(const key of ["normal","elite","boss","waves"])eq(s.career[i][key],career[i][key]);
   const xp0=award(career[i],s.difficulty,0).xp;
   eq(award(s.career[i],s.difficulty,0).xp-xp0,(qualified?tier.xp:0)*XP);
   eq(s.gold[i]-gold[i],s.abyss.result.gold[i]);eq(s.totals[i].earned-earned[i],s.abyss.result.gold[i]);
   const expectedGold=[...seen.values()].filter(u=>u.i===i).reduce((sum,u)=>sum+reward(u)*tier.gold,0);
   // Only normal weather/talent/rounding affects the configured multiplier once.
   assert(Math.abs(s.abyss.result.gold[i]-expectedGold*(s.weather.gold??1))<1.01);
 }
 assert(!propose(s,1,tier.id));
 assert(command(s,0,{op:"wave"}));eq(s.w,w+1);eq(s.left,count(s.w,s.laneSize));
 assert(!s.abyss);tick(s);assert(s.units.every(u=>!u.abyss));
}

for(const lethal of [false,true]){
 const s=checkpoint(10,1);s.guards[0]=lethal?0:1;if(lethal)s.hp=1;
 const gold=s.gold[0],hp=s.hp,crystal=s.crystals[0];
 assert(propose(s,0,1));tick(s);kill(s,s.units[0]);tick(s);
 assert(s.gold[0]>gold);const paid=s.gold[0]-gold;
 while(!s.units.length)tick(s);
 const u=s.units[0];u.d=layouts[map].lengths[u.originGate]+1;
 tick(s);
 if(lethal)eq(s.phase,"lost");
 else{
   eq(s.hp,hp);eq(s.guards[0],0);eq(s.abyss.leaked,1);
   let limit=0;
   while(s.abyss.status==="active"){assert(++limit<1000);tick(s);for(const u of s.units)if(u.hp>0)kill(s,u);}
   eq(s.phase,"prep");eq(s.crystals[0],crystal);
 }
 eq(s.abyss.result.success,false);eq(s.abyss.result.leaked,1);
 eq(s.abyss.result.crystals,0);eq(s.career[0].abyssXp,0);
 assert(s.abyss.result.gold[0]>=paid);
}
eq(wireVersion,21);
console.log("Abyss: checkpoint offers, solo/unanimous and stale votes, pauses/timeouts/leave, three tiers, per-lane origin/gold, exact success XP/crystals, guards/leaks/loss and ordinary next wave PASS");
