import assert from 'node:assert/strict';
import { CURSES, ELITES, MUTATIONS, chooseCurse, activeCurse, decorateEnemy, eliteChance,
  prepareMutations, hardcoreSpeedFactor, hardcoreIncoming, hardcoreEnemyModifiers, hardcoreCombatStats,
  hardcoreKillFactor, hardcoreBreachFactor, hardcoreBuildFactor, hardcoreBuildBlocked, hardcoreForcedNight,
  hardcoreCooldownFactor, hardcoreProfile, hardcoreEnemyTick, hardcoreOnDeath } from './public/hardcore-enemies.mjs';
import { layouts, point, stats } from './public/data.mjs';
import { game } from './game.mjs';
import { combatStats, enemyModifiers } from './public/modifiers.mjs';
import { damage } from './treasury.mjs';
import { encode,decode } from './public/protocol.mjs';
import { refreshSky } from './weather.mjs';
import { skyConfig, phase } from './public/sky.mjs';
const pos=layouts.pass.paths[0][0];
function state(w=6) {
 return {mode:'curse',curse:{},map:'pass',difficulty:'normal',n:1,laneSize:layouts.pass.paths.length,
   phase:'fight',w,elapsed:0,event:0,gates:[0],random:()=>0,units:[],built:{},weather:{key:1,health:1},shots:[],uid:2};
}
function unit(s,opts={}) { return {i:0,id:++s.uid,k:0,originOwner:0,originGate:0,
  d:1,pos:point(0,1,s.map),hp:50,max:100,baseMax:100,speed:2,armor:.1,res:.1,slow:0,dot:0,...opts};}
function curse(s,id,w=s.w){s.curse.curse={id,start:w,end:w+4};}
function tower(s,uid=1) { const t={i:0,uid,power:10,pos:[...pos]};s.built[uid]=t;return t;}
const z={phys:10,magic:10,delay:1,range:10};
const deb={armor:.1,res:.1,slow:.5};
const base=state();base.mode='classic';assert.equal(hardcoreCombatStats(base,{},z),z);
assert.equal(hardcoreEnemyModifiers(base,{},deb),deb);assert.equal(hardcoreKillFactor(base,{}),1);
assert.equal(decorateEnemy(base,unit(base)).curseDecorated,undefined);
// All twelve curses alter non-permanent state and expire at their intended wave boundary.
for(const id of Object.keys(CURSES)){
 const s=state();curse(s,id);
 assert.equal(activeCurse(s),CURSES[id]);
 const c=hardcoreCombatStats(s,{},z);
 if(id==='plague')assert.equal(c.magic,7);
 if(id==='rust')assert.equal(c.phys,7.5);
 if(id==='exhaustion')assert.equal(c.delay,1.25);
 if(id==='distortion')assert.equal(c.range,8);
 if(id==='avarice')assert.equal(hardcoreBuildFactor(s),1.2);
 if(id==='silence')assert.equal(hardcoreCooldownFactor(s),1.3);
 if(id==='frenzy')assert.equal(hardcoreSpeedFactor(s,{}),1.25);
 if(id==='forbid')assert.equal(hardcoreBuildBlocked(s),true);
 if(id==='poverty')assert.equal(hardcoreKillFactor(s,{}),.85*.8);
 if(id==='bloodPact')assert.equal(hardcoreProfile(s,{baseMax:100,max:100}).max,120);
 if(id==='regeneration'){s.units=[unit(s,{curseDecorated:true})];hardcoreEnemyTick(s,1);assert.equal(s.units[0].hp,50.5);}
 if(id==='night')assert.equal(hardcoreForcedNight(s),true);
 s.w+=5;assert.equal(activeCurse(s),null);assert.equal(hardcoreBuildFactor(s),1);assert.deepEqual(hardcoreCombatStats(s,{},z),z);
}
{
const s=state(5);s.phase='prep';assert.equal(chooseCurse(s),true);assert.equal(s.curse.curse.start,6);
assert.equal(chooseCurse(s),false);s.w=10;assert.equal(chooseCurse(s),true);assert.notEqual(s.curse.curse.id,'plague');
s.curse.curse={id:'night',start:11,end:12};s.sky=skyConfig();s.elapsed=10;
refreshSky(s,()=>0);assert.equal(phase(s),'night');assert.equal(s.weather.forcedNight,true);
s.w=13;refreshSky(s,()=>0);assert.equal(phase(s),'day');assert.equal(s.weather.forcedNight,undefined);
}
{
 const s=state();assert.equal(eliteChance(s,5),0);assert.equal(eliteChance(s,6),.05);
 assert.equal(eliteChance(s,12),.1);assert.equal(eliteChance(s,21),.15);assert.equal(eliteChance(s,40),.2);
 s.weather.key=-6;assert.equal(eliteChance(s,6),.1);
}
// Exercise every elite type and confirm the spawn marker prevents multiplying twice.
const eliteIds=Object.keys(ELITES);
for(const [j,id] of eliteIds.entries()){
 const s=state(8);let rolls=[0,(j+.5)/eliteIds.length];s.random=()=>rolls.shift()??0;
 const u=unit(s,{hp:100});s.units=[u];decorateEnemy(s,u);assert.equal(u.elite,id);assert.equal(u.max,130);
 decorateEnemy(s,u);assert.equal(u.max,130);
 assert.ok(hardcoreKillFactor(s,u)>1);
 if(id==='armored')assert.ok(hardcoreEnemyModifiers(s,u,deb).armor>.3);
 if(id==='berserker'){assert.equal(hardcoreSpeedFactor(s,u),1.12);u.hp=1;assert.equal(hardcoreSpeedFactor(s,u),1.32);}
 if(id==='regenerating'){u.hp=20;hardcoreEnemyTick(s,1);assert.ok(u.hp>20);}
 if(id==='magicShield'){assert.equal(hardcoreIncoming(s,u,10,0),10);assert.equal(hardcoreIncoming(s,u,10,1),0);}
 if(id==='ghostly')assert.equal(hardcoreEnemyModifiers(s,u,deb).slow,.325);
 if(id==='destroyer')assert.equal(hardcoreBreachFactor(s,u),2);
 if(id==='volatile'){const t=tower(s);u.hp=0;hardcoreOnDeath(s,u);assert.ok(t.curseRateUntil>s.elapsed);}
 if(id==='desecrator'){const t=tower(s);s.elapsed=4;hardcoreEnemyTick(s,.05);assert.ok(t.cursePowerUntil>s.elapsed);}
 if(id==='commander'){const v=unit(s,{curseDecorated:true});s.units.push(v);s.elapsed=2;hardcoreEnemyTick(s,.05);assert.ok(hardcoreSpeedFactor(s,v)>1);}
}
for(const w of [7,14,21,34]){const s=state(w);assert.equal(decorateEnemy(s,unit(s)).elite,undefined);}
{
const s=state(24);prepareMutations(s,24);assert.equal(s.curse.mutations.byBoss[3].length,2);
const old=JSON.stringify(s.curse.mutations);s.random=()=>.9;prepareMutations(s,24);assert.equal(JSON.stringify(s.curse.mutations),old);
prepareMutations(s,40);assert.deepEqual(s.curse.mutations.byBoss[6],['barrier','pulse','fury']);
}
// Each mutation warns before casting, then performs a real gameplay effect.
for(const [id,def] of Object.entries(MUTATIONS)){
  const s=state(24), t=tower(s), u=unit(s,{k:9,boss:3,hp:50,curseDecorated:true,mutations:[id],curseNext:{[id]:2}});
  s.units=[u];
  if(id==='fury'){u.hp=30;assert.ok(hardcoreSpeedFactor(s,u)>1.2);continue;}
  s.elapsed=1;hardcoreEnemyTick(s,0);assert.ok(s.curse.alerts.some(a=>a.type==='warning'));
  s.elapsed=2;hardcoreEnemyTick(s,0);
  assert.ok(s.curse.alerts.some(a=>a.type==='mutation-cast'));
  if(id==='vampire')assert.ok(u.hp>50);
  if(id==='suppression')assert.ok(t.cursePowerUntil>2);
  if(id==='shell')assert.ok(hardcoreEnemyModifiers(s,u,deb).res>.25);
  if(id==='summon'){assert.equal(s.units.length,3);assert.ok(s.units.slice(1).every(v=>v.summon&&v.d>=0&&v.pos&&v.originGate===u.originGate));}
  if(id==='pulse')assert.ok(t.disabledUntil>2);
  if(id==='barrier')assert.equal(hardcoreIncoming(s,u,4,1),0);
  if(id==='drain')assert.ok(t.curseRateUntil>2);
  if(id==='adaptation')assert.equal(hardcoreIncoming(s,u,10,1),8);
}
{
const s=state(24), u=unit(s,{k:9,boss:3,curseDecorated:true,mutations:['pulse'],curseNext:{pulse:2}}),t=tower(s);
s.units=[u];u.spellSealUntil=9;s.elapsed=2;hardcoreEnemyTick(s,0);assert.equal(t.disabledUntil,undefined);
s.elapsed=10;hardcoreEnemyTick(s,0);assert.equal(t.disabledUntil,undefined); // fresh warning, not instant disable
s.elapsed=12;hardcoreEnemyTick(s,0);assert.ok(t.disabledUntil>12);
}
// Integrated authoritative combat, wire snapshot and cached stat expiration.
{
 const s=game(1,{mode:'curse',map:'solo'});
 s.phase='fight';s.w=6;s.elapsed=1;s.weather={speed:1,damage:1,gold:1,health:1,key:1};
 const t=Object.assign({i:0,k:0,l:1,uid:1,pos:[0,0],slots:[]},stats({i:0,k:0,l:1}));
 s.built[0]=t;
 const base= combatStats(s,t);
 curse(s,'rust');
 assert.equal(combatStats(s,t).phys,base.phys*.75);
 s.w=11;
 assert.equal(combatStats(s,t).phys,base.phys);
 t.curseRate=.2;t.curseRateUntil=2;
 assert.equal(combatStats(s,t).delay,base.delay/.8);
 s.elapsed=3;
 assert.equal(combatStats(s,t).delay,base.delay);
 const u=unit(s,{curseDecorated:true,elite:'magicShield',hp:100,max:100,curseArcaneShield:20});
 s.units=[u];damage(s,u,10,0,0,1);assert.equal(u.hp,100);assert.equal(u.curseArcaneShield,10);
 damage(s,u,10,0,0,0);assert.equal(u.hp,90);
 const snapshot=decode(JSON.parse(encode({s}))).s;
 assert.equal(snapshot.units[0].elite,'magicShield');assert.equal(snapshot.units[0].curseArcaneShield,10);
 assert.equal(snapshot.built[0].curseRate,.2);
 const v=unit(s,{curseDecorated:true,elite:'ghostly',spellSlowUntil:5,spellSlow:.9});
 assert.ok(enemyModifiers(s,v).slow<=.65);
}
console.log('Hardcore enemies: 12 curses, 9 elites, 9 mutations, no duplicate scaling, warnings and forced weather OK.');
