import assert from "node:assert/strict";
import {game,command,tick} from "./game.mjs";
import {damage,loot} from "./treasury.mjs";
import {point,layouts,reward} from "./public/data.mjs";
import {bossAbilities,bossPhases,bossWarningSeconds} from "./public/boss-abilities.mjs";
import {initBoss,tickBossAbilities,bossSpeedFactor,bossHealing} from "./boss-engine.mjs";
import {combatStats,enemyModifiers} from "./public/modifiers.mjs";
import {encode,decode,wireVersion} from "./public/protocol.mjs";
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function fixture(boss,extra={}){
 const s=game(1,{map:"south-study",...extra});
 s.w=10;s.phase="fight";s.left=0;s.random=()=>.99;s.gold[0]=10000;
 const d=4,u={id:++s.uid,i:0,originOwner:0,originGate:s.gates[0],k:9,boss,d,pos:point(s.gates[0],d,s.map),
   max:1000,hp:1000,baseMax:1000,speed:1,armor:0,res:.1,slow:0,dot:0,...extra.unit};
 s.units.push(u);initBoss(s,u);
 return [s,u];
}
function clock(s,t){s.elapsed=t;tickBossAbilities(s);}
function event(s,stage,skill){return s.bossEvents?.find(e=>e.stage===stage&&e.skill===skill);}
function tower(s,id,pos){
 assert(command(s,0,{op:"build",id,k:0}));
 const t=s.built[id];t.pos=pos;t.cd=999;
 return t;
}
function warn(s,t,id){
 clock(s,t);const e=event(s,"warning",id);
 assert(e);near(e.until-e.at,bossWarningSeconds);
}
{
 const [s,u]=fixture(0);u.hp=700;warn(s,0,"undead");
 clock(s,2.99);assert.equal(s.units.length,1);
 clock(s,3);assert.equal(s.units.filter(x=>x.summon).length,4);
 for(const v of s.units.filter(x=>x.summon)){
  assert.equal(v.k,2);assert.equal(v.originGate,u.originGate);assert.equal(v.originOwner,u.originOwner);
  assert.deepEqual(v.pos,point(v.originGate,v.d,s.map));assert(v.d<u.d);
  const gold=s.gold[0];loot(s,v,reward(v));assert.equal(s.gold[0],gold);
 }
 u.hp=1000;clock(s,3.1);u.hp=300;warn(s,4,"undead");clock(s,7);
 assert.equal(s.units.filter(x=>x.summon).length,8);
 u.hp=1000;clock(s,8);u.hp=250;clock(s,9);clock(s,12);
 assert.equal(s.units.filter(x=>x.summon).length,8);
}
{
 const [s,u]=fixture(1);
 const a=tower(s,0,u.pos),b=tower(s,1,[u.pos[0]+12,u.pos[1]]);
 const dt=combatStats(s,a).delay;
 clock(s,16.99);assert(!event(s,"warning","eruption"));
 warn(s,17,"eruption");assert.deepEqual(event(s,"warning","eruption").targets,[a.uid]);
 clock(s,20);assert.equal(a.bossSlowUntil,27);assert(!b.bossSlowUntil);
 near(combatStats(s,a).delay/dt,1/.65);
 clock(s,27);near(combatStats(s,a).delay/dt,1);
 clock(s,37);assert(event(s,"warning","eruption"));
 clock(s,40);assert.equal(a.bossSlowUntil,47);
}
{
 const [s,u]=fixture(2);u.hp=500;warn(s,0,"predator");clock(s,3);
 assert.equal(bossSpeedFactor(s,u),1.6);clock(s,11);assert.equal(bossSpeedFactor(s,u),1);
 u.hp=900;clock(s,12);u.hp=100;clock(s,13);clock(s,16);
 assert.equal(bossSpeedFactor(s,u),1);
}
{
 const [s,u]=fixture(3);
 const placed=[0,1,2,3].map((id)=>tower(s,id,[u.pos[0]+id/2,u.pos[1]]));
 warn(s,15,"chain");
 assert.deepEqual(event(s,"warning","chain").targets,placed.slice(0,3).map(t=>t.uid));
 clock(s,18);assert(placed.slice(0,3).every(t=>t.disabledUntil===23));
 assert(!placed[3].disabledUntil);
 const wire=decode(JSON.parse(encode({s}))).s;
 assert.deepEqual(wire.bossEvents,s.bossEvents);assert.equal(wire.built[0].disabledUntil,23);
}
{
 const [s,u]=fixture(4);u.hp=400;warn(s,0,"nature");clock(s,3);
 bossHealing(s,u,1);assert.equal(u.hp,420);
 u.stun=.1;bossHealing(s,u,1);assert.equal(u.hp,420);assert(!u.bossSkill);
 u.stun=0;bossHealing(s,u,1);assert.equal(u.hp,420);
}
{
 const [s,u]=fixture(5);
 warn(s,17,"veil");clock(s,20);tick(s);
 assert.equal(u.hidden,true);
 s.merchantBuffs={reveal:{until:99,value:1},power:[null],speed:[null],slow:[null]};
 tick(s);
 assert.equal(u.hidden,true,"ordinary reveal must not bypass boss skill");
 const plots=layouts[s.map].pads[0];
 u.d=1;u.pos=plots[0];
 assert(command(s,0,{op:"build",id:0,k:7,aura:8}));
 assert.equal(u.hidden,false);
 assert(command(s,0,{op:"sell",id:0}));
 assert(u.hidden);
 clock(s,26);tick(s);assert(!u.hidden);
}
{
 const [s,u]=fixture(7);u.hp=500;warn(s,0,"greed");clock(s,3);
 assert.equal(u.bossShield,150);assert.equal(damage(s,u,100,0,0),100);
 assert.equal(u.hp,500);assert.equal(u.bossShield,50);
 damage(s,u,90,0,0);assert.equal(u.hp,460);assert(!u.bossShield);
 assert.equal(reward(u),210);
}
{
 const [s,u]=fixture(6);
 assert.equal(u.bossPhase,1);assert.equal(event(s,"phase","veyron-phase").phase,1);
 damage(s,u,100,0,0);assert.equal(u.hp,915);
 const t=tower(s,0,u.pos);const d=combatStats(s,t).phys;
 u.hp=600;clock(s,1);assert.equal(u.bossPhase,2);
 warn(s,13,"suppression");clock(s,16);
 assert.equal(t.bossPowerUntil,22);
 near(combatStats(s,t).phys/d,.70);
 clock(s,22);near(combatStats(s,t).phys/d,1);
 u.hp=250;clock(s,23);assert.equal(u.bossPhase,3);
 assert.equal(bossSpeedFactor(s,u),1+bossPhases[2].value);
 u.slow=1;u.chill=.20;near(enemyModifiers(s,u).slow,.20*(1-bossPhases[2].slowResistance));
 u.hp=800;clock(s,25);assert.equal(u.bossPhase,3);
}
{
 const [s,u]=fixture(3,{unit:{abyss:3}});clock(s,18);clock(s,40);
 assert(!s.bossEvents);assert(!u.bossSkill);
 assert.equal(wireVersion,19);assert.equal(Object.keys(bossAbilities).length,8);
}
console.log("All eight boss ability kits, 3-second telegraphs, phases, AoE targeting, detection, interrupted healing, Aurox shield/×3, summons, expiry, wire19 and Abyss isolation passed.");
