import assert from 'node:assert/strict';
import {game,command,tick} from './game.mjs';
import {initSpells,openSpellDraft,spellDraftPending,spellCommand,tickSpells,reduceSpellCooldowns} from './curse-spells.mjs';
import {SPELLS,ULTIMATES,SPELL_TUNING,spellSpec,spellIncoming,spellTowerStats,spellEnemyStats,spellLootFactor,spellThroneProtected} from './public/curse-spell-defs.mjs';
import {layouts,point} from './public/data.mjs';
import {profile} from './public/waves.mjs';
import {encode,decode} from './public/protocol.mjs';
const seed=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32);
const st=s=>s.curse.spells;
const p=s=>st(s).players[0];
const q=s=>st(s).draft.players[0];
function fixture(){
 const s=game(1,{map:'solo',mode:'curse'});s.phase='fight';s.w=10;s.elapsed=100;s.random=seed(154);st(s).draft=null;
 const gate=s.gates[0],pos=point(gate,10,s.map),bossType=0;
 const add=(d,k=0)=>{const x=profile(s,s.w,k,k===9?bossType:undefined);const u={i:0,k,originGate:gate,originOwner:0,id:++s.uid,boss:k===9?bossType:null,d,pos:point(gate,d,s.map),baseMax:x.baseMax,max:x.max,hp:x.max,speed:x.speed,armor:x.armor,res:x.res,stun:0,slow:0,dot:0};s.units.push(u);return u;};
 add(10);add(10.8);add(11.4);add(11.8,9);s.built[0]={uid:1,i:0,k:0,power:30,delay:.7,range:4,pos:[...pos],disabledUntil:120,spellCleanseUntil:0};
 s.hp=Math.max(1,Math.floor(s.maxHp*.5));return {s,pos,u:s.units[0],b:s.units.at(-1),tower:s.built[0]};
}
function equip(s,id,upgrades=[]){p(s).normal=[{id,level:Math.min(5,upgrades.length+1),readyAt:s.elapsed,upgrades:[...upgrades]}];if(id==='distortion')p(s).normal.push(...['meteor','freeze'].map(id=>({id,level:1,readyAt:s.elapsed+40,upgrades:[]})));}
function apply(s,id,pos,u,slot=0){return spellCommand(s,0,{op:'curseCast',slot,pos,target:u.id});}
function advance(s,sec){for(let t=0;t<sec-.00001;t+=.25){s.elapsed=+(s.elapsed+.25).toFixed(6);tickSpells(s,.25);}}
// Entry point guards: classic lacks all mode-only state; malformed operation is harmless.
const classic=game(1,{map:'solo'});assert(!spellCommand(classic,0,{op:'curseCast',slot:0}));assert.equal(spellLootFactor(classic,{}),1);
const d=game(1,{map:'solo',mode:'curse'});d.random=seed(123);assert(spellDraftPending(d));assert(!command(d,0,{op:'wave'}));
const first=q(d).cards.map(x=>x.id);let initial=d.gold[0],deadline=st(d).draft.deadline;
assert(command(d,0,{op:'curseReroll',wave:0}));assert.equal(d.gold[0],initial);assert.equal(q(d).cost,100);assert.equal(st(d).draft.deadline,deadline);assert(q(d).cards.some(x=>!first.includes(x.id)));
d.gold[0]=5000;assert(command(d,0,{op:'curseReroll',wave:0}));assert.equal(d.gold[0],4900);assert.equal(q(d).cost,150);assert(command(d,0,{op:'curseReroll',wave:0}));assert.equal(d.gold[0],4750);assert(!command(d,0,{op:'curseReroll',wave:0}));
assert(!command(d,0,{op:'cursePick',wave:5,card:q(d).cards[0].id}));assert(!command(d,0,{op:'cursePick',wave:0,card:'injected'}));
assert(command(d,0,{op:'cursePick',wave:0,card:q(d).cards[0].id}));assert(!spellDraftPending(d));assert(!command(d,0,{op:'cursePick',wave:0,card:q(d).cards[1].id}));assert(!openSpellDraft(d,0));
for(const w of [5,10,15,20,25,30,35]){
 assert(openSpellDraft(d,w));const cards=q(d).cards;assert.equal(cards.length,3);assert.equal(new Set(cards.map(c=>c.id)).size,3);
 if(w===5||w===10)assert(cards.every(x=>!p(d).normal.some(z=>z.id===x.spell)));
 if(w===30||w===35)assert(!command(d,0,{op:'curseReroll',wave:w}));
 advance(d,30);assert(!spellDraftPending(d));
}
assert.equal(p(d).normal.length,3);assert.equal(p(d).ultimate.charge,1);assert(p(d).normal.some(x=>x.upgrades.includes('legend')));assert.deepEqual(decode(JSON.parse(encode({s:d}))).s.curse.spells,st(d));
// Rarity is sampled by rarity weight first (not by number of spells), with no duplicates.
const sample=game(1,{map:'solo',mode:'curse'});sample.random=seed(49404);const rarity={common:0,rare:0,epic:0,legendary:0};
for(let k=0;k<2000;k++){delete sample.curse.spells;initSpells(sample);openSpellDraft(sample,0);rarity[q(sample).cards[0].rarity]++;}
for(const [r,weight] of Object.entries(SPELL_TUNING.rarity))assert(Math.abs(rarity[r]/20-weight)<4,JSON.stringify(rarity));
let count=0,upgrades=0;
for(const [id,def] of Object.entries(SPELLS)){
 for(const variant of [null,...def.upgrades,def.legendary]){
  const {s,pos,u,b,tower}=fixture();equip(s,id,variant?[variant.id]:[]);const initialHp=u.hp,bossHp=b.hp,oldD=u.d,bossD=b.d;
  const d=spellSpec(p(s).normal[0],p(s));if(variant){const comparable=spellSpec({...p(s).normal[0],upgrades:[]},p(s));for(const key of [...Object.keys(variant.add),...Object.keys(variant.mul)])assert.notEqual(d[key],comparable[key],`${id}:${variant.id}:${key} does not alter its parameter`);}
  for(const k of ['radius','duration','cooldown','level'])assert(Number.isFinite(d[k]),`${id} ${k}`);
  assert(!spellCommand(s,0,{op:'curseCast',slot:8,pos}));assert(!spellCommand(s,8,{op:'curseCast',slot:0,pos}));
  if(def.target==='area')assert(!spellCommand(s,0,{op:'curseCast',slot:0,pos:[1e6,1e6]}));
  if(def.target==='enemy')assert(!spellCommand(s,0,{op:'curseCast',slot:0,target:88888}));
  assert(apply(s,id,pos,u),id+' '+(variant?.id??'base'));assert(p(s).normal[0].readyAt>s.elapsed);assert(!apply(s,id,pos,u),'duplicate cast');
  switch(id){
   case 'meteor':advance(s,3);assert(u.hp<initialHp);break;
   case 'freeze':assert(u.stun>=5);assert.equal(b.stun,0);assert(spellEnemyStats(s,b,{slow:0,armor:0,res:0}).slow>0);break;
   case 'overload':assert(spellTowerStats(s,tower,{phys:30,magic:0,delay:.7}).delay<.7);break;
   case 'rift':assert(u.d<oldD);assert.equal(b.d,bossD);break;
   case 'ward':assert(spellThroneProtected(s));p(s).normal[0].readyAt=s.elapsed;assert(!apply(s,id,pos,u),'shared ward lock');break;
   case 'death':assert(spellIncoming(s,u,100)>=135);break;
   case 'ash':advance(s,2);assert(u.hp<initialHp);break;
   case 'cleanse':assert(!tower.disabledUntil);break;
   case 'greed':assert(spellLootFactor(s,u)>=2);assert.equal(spellLootFactor(s,b),1);break;
   case 'distortion':assert(p(s).normal[1].readyAt<=s.elapsed+20);assert(p(s).normal[2].readyAt<=s.elapsed+20);break;
   case 'chain':assert(u.hp<initialHp);assert(s.units[1].hp<s.units[1].max);break;
   case 'hole':advance(s,2);assert(u.hp<initialHp);assert.equal(b.d,bossD);break;
  }
  assert(b.hp>=0&&bossHp-b.hp<bossHp*.5,'boss cap '+id);assert.deepEqual(decode(JSON.parse(encode({s}))).s.curse.spells,st(s));
  if(variant)upgrades++;else count++;
 }
}
let ultimates=0;
for(const id of Object.keys(ULTIMATES)){
 const {s,pos,u,b,tower}=fixture(),oldHp=u.hp,oldBoss=b.hp,oldD=u.d,bossD=b.d,oldThrone=s.hp;
 p(s).ultimate={id,charge:1};assert(apply(s,id,pos,u,3),id);assert.equal(p(s).ultimate.charge,0);assert(!apply(s,id,pos,u,3));reduceSpellCooldowns(s,0,.3);assert.equal(p(s).ultimate.charge,0);
 switch(id){case 'armageddon':assert(u.hp<oldHp);assert(b.hp>0&&b.hp>=oldBoss*.81);break;case 'permafrost':assert(u.stun>=10);assert.equal(b.stun,0);break;case 'intervention':assert(s.hp>oldThrone);break;case 'fury':assert.equal(spellTowerStats(s,tower,{phys:30,magic:0,delay:.7}).phys,60);break;case 'loop':assert(u.d===0&&oldD>0);assert.equal(b.d,bossD);break;case 'seal':assert(b.spellSealUntil>s.elapsed);assert(spellIncoming(s,u,100)>100);break;}
 ultimates++;
}
// Magic shields must absorb magical spell damage, not be accidentally bypassed.
{
 const {s,pos,u}=fixture();u.curseArcaneShield=u.max;u.elite='magicShield';const before=u.hp;equip(s,'chain');assert(apply(s,'chain',pos,u));assert.equal(u.hp,before);assert(u.curseArcaneShield<u.max);
}
// Thermal/electric/cursed-flame/second-wind/space-break in the real effects path.
{
 const {s,pos,u,tower}=fixture();equip(s,'meteor');u.spellFrozenUntil=s.elapsed+5;assert(apply(s,'meteor',pos,u));advance(s,1.5);assert(p(s).synergies.includes('thermal'));
 equip(s,'chain');u.spellHoleUntil=s.elapsed+5;assert(apply(s,'chain',pos,u));assert(p(s).synergies.includes('electric'));
 equip(s,'ash');u.hp=u.max;u.spellDeathUntil=s.elapsed+8;u.spellVulnerability=.35;assert(apply(s,'ash',pos,u));advance(s,.5);assert(p(s).synergies.includes('cursed-flame'));
 equip(s,'overload');tower.spellCleanseUntil=s.elapsed+8;assert(apply(s,'overload',pos,u));assert(p(s).synergies.includes('second-wind'));
 equip(s,'hole');u.hp=u.max;u.spellRiftUntil=s.elapsed+8;assert(apply(s,'hole',pos,u));advance(s,.5);assert(p(s).synergies.includes('space-break'));
 s.phase='lost';tickSpells(s);assert(!st(s).zones.length&&!st(s).jobs.length&&!st(s).fx.length);
}
// Separate builds, shared effects: same spell may be rolled by both players, but cooldowns and ward locks stay authoritative.
{
 const s=game(2,{map:'duo',mode:'curse'});st(s).draft=null;s.phase='fight';s.w=10;s.elapsed=100;
 const a=st(s).players[0],b=st(s).players[1],pos=point(s.gates[0],10,s.map),pr=profile(s,s.w,0);
 const u={id:1,k:0,max:pr.max,hp:pr.max,i:0,originGate:s.gates[0],originOwner:0,d:10,pos,speed:pr.speed,res:pr.res,armor:pr.armor};s.units=[u];
 for(const player of [a,b])player.normal=[{id:'greed',level:1,upgrades:[],readyAt:s.elapsed},{id:'ward',level:1,upgrades:[],readyAt:s.elapsed}];
 assert(spellCommand(s,0,{op:'curseCast',slot:0,pos}));assert.equal(b.normal[0].readyAt,100);
 assert(spellCommand(s,1,{op:'curseCast',slot:0,pos}));assert.equal(spellLootFactor(s,u),2);
 assert(spellCommand(s,0,{op:'curseCast',slot:1}));assert(!spellCommand(s,1,{op:'curseCast',slot:1}));assert.equal(b.normal[1].readyAt,100);
 s.paused=true;assert(!spellCommand(s,1,{op:'curseCast',slot:1}));
}
console.log('Spell tests PASS',{ordinary:count,upgradesIncludingLegendary:upgrades,ultimates,rarity,synergies:5});
