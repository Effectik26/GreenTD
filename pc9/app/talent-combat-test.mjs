import assert from "node:assert/strict";
import { game,command,tick } from "./game.mjs";
import { damage } from "./treasury.mjs";
import { combatStats,enemyModifiers,invalidate } from "./public/modifiers.mjs";
import { cap,perks } from "./public/progression.mjs";
import { TREE,talentById } from "./public/talent-tree.mjs";
import { curseSpellModifiers } from "./public/curse-economy-config.mjs";
import { spellSpec,ULTIMATES } from "./public/curse-spell-defs.mjs";
import { point,layouts,distance } from "./public/data.mjs";
import { auraRank } from "./public/auras.mjs";
import { TALENT_COMBAT,successfulTalentCrit,weakenResistance,tickTalentPulse } from "./public/talent-combat.mjs";

const approx=(a,b,msg="")=>assert(Math.abs(a-b)<1e-7,`${msg}: ${a} != ${b}`);
const build=ranks=>({xp:cap,learned:0,ranks,achievements:{}});
const rankMap=(branch,stop="all")=>Object.fromEntries(TREE[branch].talents.filter(t=>stop==="all"||t.tier<stop).map(t=>[t.id,t.maxRank]));
const fullPower=rankMap(0),fullControl=rankMap(1);
function make(mode="classic",talents=[{}],map="solo"){
  const s=game(talents.length,{map,mode,talents:talents.map(build)});
  if(s.mode==="curse")s.curse.spells.draft=null;
  s.gold.fill(50000);s.weather={key:"day",damage:1,speed:1};s.elapsed=10;s.w=1;s.random=()=>.99;
  return s;
}
function tower(s,k=0,aura=0,i=0,pos=[0,0]){
  const t={i,k,l:1,uid:Object.keys(s.built).length+1,pos,power:k===7?0:100,delay:1,range:4,spent:100,slots:Array(6).fill(null),aura};
  if(k===7)Object.assign(t,auraRank(t));
  s.built[t.uid]=t;invalidate(s);return t;
}
function u(s,opts={}){
  const d=opts.d??8;
  const v={id:++s.uid,i:0,k:0,originOwner:0,originGate:s.gates[0],d,pos:point(s.gates[0],d,s.map),speed:0,armor:.25,res:.2,slow:0,dot:0,max:100000,hp:100000,...opts};
  s.units.push(v);return v;
}
// Actual attack stats per rank on valid host loadouts. Compare incremental
// values while preserving the legal prerequisite tier.
for(const [id,key,check,stop] of [
 ["might","damage",(a,b,v)=>approx(a.phys/b.phys,1+v/100),1],
 ["quick-strike","speed",(a,b,v)=>approx(a.delay/b.delay,1/(1+v/100)),1],
 ["precision","crit",(a,b,v)=>approx(a.crit-b.crit,v/100),2],
 ["shatter","critDamage",(a,b,v)=>approx(a.mult/b.mult,1+v/100),2],
 ["pierce","penetration",(a,b,v)=>{approx(a.arpen-b.arpen,v/100);approx(a.mpen-b.mpen,v/100)},3],
 ["magic-might","magic",(a,b,v)=>approx(a.magic/b.magic,1+v/100),4],
 ["long-reach","range",(a,b,v)=>approx(a.range/b.range,1+v/100),1],
 ["ice-grip","slow",(a,b,v)=>approx(a.chill/b.chill,1+v/100),1],
 ["suppress","debuffDuration",(a,b,v)=>{approx(a.frostTime/b.frostTime,1+v/100);approx(a.poisonTime/b.poisonTime,1+v/100)},3],
 ["break-rhythm","stunDuration",(a,b,v)=>approx(a.duration-b.duration,.57*v/100),4],
]){
  const def=talentById[id],branch=def.branch==="power"?0:1,base=rankMap(branch,stop),kind=id==="ice-grip"||id==="magic-might"||id==="suppress"?2:0;
  for(let i=1;i<=def.maxRank;i++){
    const s=make("classic",[{...base,[id]:i}]),b=make("classic",[base]);
    assert.equal(perks(s.talents[0])[key],def.values[i-1],id);
    check(combatStats(s,tower(s,kind)),combatStats(b,tower(b,kind)),def.values[i-1]);
  }
}
// Magic fallback in classic adds +5%; in Curse only ordinary spells are boosted.
for(const mode of ["classic","curse"]){
  const s=make(mode,[fullPower]),b=make(mode,[{...fullPower,"mage-fury":0,"destroyer":0}]); // rebalance valid: remove capstone
  const a=combatStats(s,tower(s,2)),z=combatStats(b,tower(b,2));
  approx(a.magic/z.magic,mode==="classic"?1.20/1.15:1,"mage-fury fallback");
}
// Owner aura radius and strength; strongest overlapping effects, no stacking.
{
 const r=rankMap(1,3),s=make("classic",[r,r],"duo");
 const t=tower(s,7,0,0),other=tower(s,7,0,1);
 const b=make("classic",[{}]);const old=tower(b,7,0);
 const atk=tower(s,0,0,1,[t.range*1.1,0]);
 approx(combatStats(s,atk).aura.might,.12*1.15,"ally aura boosted");
 approx(combatStats(s,t).range,old.range*1.15,"aura radius");
 assert.equal(combatStats(s,atk).aura.might,Math.max(t.boost,other.boost)*1.15/100);
 const far=tower(s,0,0,1,[t.range*1.16,0]);assert.equal(combatStats(s,far).aura.might,undefined);
}
{
 const s=make("classic",[fullControl,fullControl],"duo"),v=u(s,{pos:[0,0]});
 tower(s,7,2,0);tower(s,7,2,1);
 approx(enemyModifiers(s,v).slow,.13*1.15*1.15,"control aura strongest");
 weakenResistance(s,v,0,2);weakenResistance(s,v,1,1);
 approx(enemyModifiers(s,v).res,.20-.06);
 approx(enemyModifiers(s,v).armor,.25-.06);
 v.res=1;assert.equal(enemyModifiers(s,v).res,1,"complete immunity preserved");
 s.elapsed+=2.01;assert.equal(v.talentShredUntil<s.elapsed,true);
}
// Boss and execution damage on tower strikes; no ordinary spell inheritance.
{
 const s=make("classic",[fullPower]);let v=u(s,{k:9}),before=v.hp;
 damage(s,v,115,0,0);approx(before-v.hp,130,"boss");
 v=u(s,{hp:1000,max:10000});before=v.hp;damage(s,v,115,0,0);approx(before-v.hp,135,"execution");
 const a=make("curse",[fullPower]),b=make("curse",[{}]),t=u(a,{k:9,hp:1000,max:10000}),q=u(b,{k:9,hp:1000,max:10000});
 damage(a,t,100,0,0,1,{spell:"meteor"});damage(b,q,100,0,0,1,{spell:"meteor"});approx(t.hp,q.hp,"spell no tower-only talents");
}
// Shared spell definitions used by authoritative spell casting and preview UI.
{
 const s=make("curse",[fullControl]),b=make("curse",[{}]);
 const slot={id:"meteor",level:1,upgrades:[],readyAt:0},player=s.curse.spells.players[0];
 const a=spellSpec(slot,player,curseSpellModifiers(s,0,slot.id)),z=spellSpec(slot,player,curseSpellModifiers(b,0,slot.id));
 approx(a.cooldown/z.cooldown,.9,"chronomancer");approx(a.radius/z.radius,1.15,"spatial magic");
 const chain=spellSpec({id:"chain"},player,curseSpellModifiers(s,0,"chain")),baseChain=spellSpec({id:"chain"},player,{});
 approx(chain.radius,baseChain.radius,"chain targeting distance is not AoE");
 for(const id of Object.keys(ULTIMATES))assert.deepEqual(spellSpec({id},player,curseSpellModifiers(s,0,id)),spellSpec({id},player,{}));
 const p=make("curse",[fullPower]),spec=spellSpec(slot,player,curseSpellModifiers(p,0,slot.id));
 approx(spec.power/z.power,1.15,"ordinary spell damage");
}
// Real host critical hits, actual HP loss, one explosion every tenth crit.
// Neighbour receives one non-critical 75% regular hit; immunity/shield/cooldown preserved.
{
 const s=make("classic",[fullPower]);s.phase="fight";s.left=0;s.random=()=>0;
 const t=tower(s,0),v=u(s,{d:6,armor:0,res:0}),neighbour=u(s,{d:6.3,armor:0,res:0});
 t.pos=[...v.pos];t.cd=999;const z=combatStats(s,t);
 let firstHp=neighbour.hp;
 const oneCrit=()=>{
  const shot={k:0,lane:0,target:v.id,from:t.pos,to:v.pos,origin:2,end:.79,power:z.phys+z.magic,age:.1,duration:.15,source:0,tid:t.uid,traits:z};
  s.shots.push(shot);tick(s,.05);
 };
 for(let j=0;j<9;j++)oneCrit();
 approx(neighbour.hp,firstHp,"no early blast");assert.equal(s.career[0].critHits,9);
 oneCrit();approx(firstHp-neighbour.hp,z.phys*TALENT_COMBAT.destroyerDamage,"tenth critical blast");
 assert.equal(s.career[0].critHits,10);assert.equal(s.effects.filter(e=>e.k===17).length,1);
 for(let j=0;j<10;j++)oneCrit();
 approx(firstHp-neighbour.hp,z.phys*TALENT_COMBAT.destroyerDamage,"ICD");
 const after=neighbour.hp;s.elapsed+=3;
 // Subsequent tenth successful hit only, no recursive count from blast.
 for(let j=0;j<10;j++)oneCrit();approx(after-neighbour.hp,z.phys*.75);
 assert.equal(s.career[0].critHits,30);
}
// Time pulses accumulate fight time only, boss/immune limits, overlapping refresh.
{
 const s=make("classic",[fullControl,fullControl],"duo");s.phase="fight";
 const a=u(s,{pos:[0,0],res:0}),boss=u(s,{pos:[0,0],k:9,res:0}),immune=u(s,{pos:[0,0],res:1}),far=u(s,{pos:[50,50]});
 tower(s,0,0,0);tower(s,0,0,1);
 tickTalentPulse(s,29,combatStats);assert(!a.talentTimeUntil);
 s.phase="prep";tickTalentPulse(s,100,combatStats);assert(!a.talentTimeUntil);
 s.phase="fight";tickTalentPulse(s,1,combatStats);approx(enemyModifiers(s,a).slow,.4);approx(enemyModifiers(s,boss).slow,.2);
 assert(!immune.talentTimeUntil&&!far.talentTimeUntil);
 assert.equal(s.effects.filter(e=>e.k===18).length,2);
 s.elapsed+=3.01;approx(enemyModifiers(s,a).slow,0);
}
// Actual validated successful cast counts once. Failed repeated cast cannot grant progress.
{
 const s=make("curse",[fullControl]);const p=s.curse.spells.players[0];p.normal=[{id:"meteor",level:1,upgrades:[],readyAt:0}];
 const pos=layouts[s.map].paths[0][0];assert(command(s,0,{op:"curseCast",slot:0,pos}));
 assert.equal(s.career[0].spellCasts,1);assert(!command(s,0,{op:"curseCast",slot:0,pos}));assert.equal(s.career[0].spellCasts,1);
 approx(p.normal[0].readyAt-s.elapsed,81);
}
console.log("Talent combat PASS: all Strength/Control rank bonuses, mode fallbacks, actual tenth-crit blast + ICD, non-stacking aura/time pulse, immunity, spell cast ownership.");
