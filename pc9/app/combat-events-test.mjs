import assert from 'node:assert/strict';
import {game,command,tick} from './game.mjs';
import {damage} from './treasury.mjs';
import {point,layouts,distance} from './public/data.mjs';
import {COMBAT_EVENT_LIMITS as C,recordCombatEvent,tickCombatJournal,towerDamageType} from './public/combat-events.mjs';
import {encode,decode,wireVersion} from './public/protocol.mjs';
const journal=s=>s.curse.combatEvents;
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const addUnit=(s,extra={})=>{
 const gate=s.gates[0],d=extra.d??8;
 const u={id:++s.uid,i:0,k:0,originOwner:0,originGate:gate,d,pos:point(gate,d,s.map),speed:0,armor:0,res:0,stun:0,slow:0,dot:0,
   max:100,baseMax:100,hp:100,curseDecorated:true,...extra};
 s.units.push(u);return u;
};
function match(options={}){
 const s=game(1,{map:'solo',mode:'curse',...options});
 s.curse.spells.draft=null;s.phase='fight';s.w=1;s.left=0;s.timer=100;s.elapsed=10;s.gold[0]=20000;s.random=()=>.99;
 return s;
}
const events=(s,kind)=>journal(s).filter(e=>e.kind===kind);
const meta={damageType:'electric',critical:true,tower:12,sourcePos:[2,3]};
{
 const s=game(1,{map:'solo'}),u=addUnit(s);const before=u.hp;
 damage(s,u,5,0,0,1,meta);near(u.hp,before-5);
 assert(!s.curse);assert(!JSON.stringify(encode({s})).includes('combatEvents'));
}
{
 const s=match(),u=addUnit(s,{elite:'magicShield',curseArcaneShield:25,bossShield:10});
 assert.deepEqual(journal(s),[]);
 const before=u.hp;damage(s,u,50,0,0,1,meta);
 near(before-u.hp,15);assert.equal(events(s,'shield').length,1);near(events(s,'shield')[0].amount,35);
 const hit=events(s,'hit')[0];near(hit.amount,15);assert.equal(hit.owner,0);assert.equal(hit.tower,12);assert.equal(hit.spell,null);assert.equal(hit.damageType,'electric');assert(hit.critical);assert.equal(hit.elite,'magicShield');assert.equal(hit.boss,null);assert.deepEqual(hit.pos,u.pos);assert.deepEqual(hit.sourcePos,[2,3]);
 const hp=u.hp;damage(s,u,200,0,0,1,meta);assert.equal(u.hp,0);
 assert.equal(events(s,'kill').length,1);const kill=events(s,'kill')[0];near(kill.amount,hp);assert.equal(kill.target,u.id);assert.equal(kill.owner,u.killer);
 const count=journal(s).length;damage(s,u,100,0,0,1,meta);assert.equal(journal(s).length,count);
 const hidden=addUnit(s,{hidden:true,hp:1});damage(s,hidden,10,0,0,1,meta);
 assert.equal(hidden.hp,0);assert(!journal(s).some(e=>e.target===hidden.id));
 const b=addUnit(s,{k:9,boss:0,hp:5});damage(s,b,10,0,0,0,{damageType:'physical',tower:5});
 assert.equal(events(s,'kill').at(-1).boss,0);
 assert.deepEqual(decode(JSON.parse(encode({s}))).s.curse.combatEvents,journal(s));
 const raw=JSON.parse(encode({s}));assert(raw.s.curse.combatEvents.every(Array.isArray));
 raw.s.curse.combatEvents=structuredClone(journal(s));
 assert.deepEqual(decode(raw).s.curse.combatEvents,journal(s));
 delete s.curse.combatEvents;delete s.curse.combatSeq;
 assert.equal(decode(JSON.parse(encode({s}))).s.curse.combatEvents,undefined);assert.equal(wireVersion,20);
}
{
 const s=match(),u=addUnit(s),m={damageType:'poison',tower:7,aggregate:true};
 damage(s,u,.3,0,0,1,m);s.elapsed+=.05;damage(s,u,.7,0,0,1,m);
 assert(journal(s).length===0);s.elapsed+=.25;tickCombatJournal(s);
 const e=events(s,'hit')[0],copy=structuredClone(e);
 near(e.amount,1);assert.equal(e.id,1);
 damage(s,u,.5,0,0,1,m);s.elapsed+=.3;tickCombatJournal(s);
 assert.deepEqual(journal(s)[0],copy);assert(journal(s)[1].id>e.id);near(journal(s)[1].amount,.5);
 const before=u.hp;damage(s,u,1000,0,0,1,m);assert(events(s,'kill').some(e=>e.target===u.id));
 const all=events(s,'hit').filter(x=>x.target===u.id).reduce((n,e)=>n+e.amount,0);
 near(all,100);near(events(s,'kill').at(-1).amount,before);
}
function towerFixture(kind,talents=0){
 const s=match({talents:[talents]});assert(command(s,0,{op:'build',id:0,k:kind}));
 const t=s.built[0],gate=s.gates[0],len=layouts[s.map].lengths[gate];
 let best={d:0,dist:Infinity};
 for(let d=0;d<len;d+=.08){const x=point(gate,d,s.map),dist=distance(t.pos,x);if(dist<best.dist)best={d,dist};}
 assert(best.dist<t.range,'tower route fixture');
 const u=addUnit(s,{d:best.d,max:100,hp:1});
 return {s,t,u};
}
// Real build -> host targeting -> projectile collision -> damage -> removal.
// Crit is produced by the already existing talent and RNG, not the journal.
for(const [kind,expected] of [[0,'physical'],[1,'physical'],[2,'ice'],[3,'electric'],[4,'poison']]){
 const {s,t,u}=towerFixture(kind,9);s.random=()=>0;
 for(let i=0;i<120&&s.units.some(v=>v.id===u.id);i++)tick(s,.05);
 assert(!s.units.some(v=>v.id===u.id),'removed '+kind);
 const hit=events(s,'hit').find(e=>e.target===u.id),kill=events(s,'kill').find(e=>e.target===u.id);
 assert(hit&&kill,'actual tower hit/kill '+kind);
 assert(hit.critical,'existing crit roll '+kind);assert.equal(kill.critical,true);assert.equal(hit.tower,t.uid);assert.equal(hit.spell,null);
 assert.equal(hit.damageType,expected);assert.equal(kill.damageType,expected);near(hit.amount,1);
 assert.deepEqual(hit.sourcePos,t.pos);assert.equal(events(s,'kill').filter(e=>e.target===u.id).length,1);
}
{
 const {s,t,u}=towerFixture(4);u.hp=u.max=100;
 for(let i=0;i<120&&!events(s,'hit').some(e=>e.target===u.id);i++)tick(s,.05);
 assert(u.dot>0);t.cd=999;u.hp=.125;
 for(let i=0;i<4&&u.hp>0;i++)tick(s,.05);assert.equal(u.hp,0);
 const kill=events(s,'kill').find(e=>e.target===u.id);
 assert(kill);assert.equal(kill.tower,t.uid);assert.equal(kill.damageType,'poison');assert.equal(kill.critical,false);near(kill.amount,.125);
}
{
 const {s,t,u}=towerFixture(0);u.hp=u.max=100;
 // Existing fire-producing relic, not a new damage characteristic.
 s.items[1]={k:21,owner:0};t.slots[0]=1;
 for(let i=0;i<120&&!events(s,'hit').some(e=>e.target===u.id);i++)tick(s,.05);
 assert(u.dot>0);u.hp=.125;const source=[...t.pos];
 assert(command(s,0,{op:'sell',id:0}));assert(!s.built[0]);
 for(let i=0;i<4&&u.hp>0;i++)tick(s,.05);
 const kill=events(s,'kill').find(e=>e.target===u.id);
 assert(kill);assert.equal(kill.damageType,'fire');assert.equal(kill.tower,t.uid);assert.deepEqual(kill.sourcePos,source);assert(!kill.critical);
}
{
 const s=match(),u=addUnit(s,{hp:1});
 s.curse.spells.players[0].normal=[{id:'meteor',level:1,readyAt:s.elapsed,upgrades:[]}];
 assert(command(s,0,{op:'curseCast',slot:0,pos:u.pos}));
 for(let i=0;i<24&&u.hp>0;i++)tick(s,.05);
 assert.equal(u.hp,0);const kill=events(s,'kill').find(e=>e.target===u.id);assert(kill);
 assert.equal(kill.spell,'meteor');assert.equal(kill.damageType,'fire');assert.equal(kill.tower,null);assert.equal(kill.critical,false);near(kill.amount,1);
}
{
 const s=match(),u=addUnit(s,{res:1});
 s.curse.spells.players[0].normal=[{id:'chain',level:1,readyAt:s.elapsed,upgrades:[]}];
 assert(command(s,0,{op:'curseCast',slot:0,target:u.id}));
 assert.equal(u.hp,100);const e=events(s,'immune')[0];assert(e);
 assert.equal(e.amount,0);assert.equal(e.spell,'chain');assert.equal(e.damageType,'electric');assert.equal(events(s,'hit').length,0);
}
{
 const s=match(),u=addUnit(s,{hp:100});
 s.curse.spells.players[0].normal=[{id:'meteor',level:2,readyAt:s.elapsed,upgrades:['burn']}];
 assert(command(s,0,{op:'curseCast',slot:0,pos:u.pos}));
 for(let i=0;i<22;i++)tick(s,.05);
 assert(s.curse.spells.zones.some(z=>z.kind==='ash'&&z.sourceSpell==='meteor'));
 u.hp=.01;
 for(let i=0;i<20&&u.hp>0;i++)tick(s,.05);
 const kill=events(s,'kill').find(e=>e.target===u.id);assert(kill);assert.equal(kill.spell,'meteor');assert.equal(kill.damageType,'fire');
}
{
 const s=match();s.hp=Math.floor(s.maxHp/2);
 s.curse.spells.players[0].ultimate={id:'intervention',charge:1};
 const hp=s.hp;assert(command(s,0,{op:'curseCast',slot:3}));const e=events(s,'heal')[0];assert(e);
 near(e.amount,s.hp-hp);assert.equal(e.target,-1);assert.equal(e.unitKind,-1);assert.equal(e.spell,'intervention');
 const u=addUnit(s,{k:7,elite:'regenerating',hp:30});const before=u.hp;
 for(let i=0;i<12;i++)tick(s,.05);tickCombatJournal(s,s.elapsed,true);
 const sum=events(s,'heal').filter(e=>e.target===u.id).reduce((n,e)=>n+e.amount,0);
 assert(sum>0);near(sum,u.hp-before);
}
{
 const s=match();
 for(let i=1;i<=60;i++)recordCombatEvent(s,{id:i,k:0,pos:[0,0]},'kill',0,1,{damageType:'physical'});
 for(let i=61;i<=700;i++)recordCombatEvent(s,{id:i,k:0,pos:[0,0]},'hit',0,1,{damageType:'magic'});
 assert.equal(journal(s).length,60+C.maxTransients);assert.equal(events(s,'kill').length,60);
 assert(journal(s).every((e,i)=>!i||e.id>journal(s)[i-1].id));
 const encoded=encode({s}),rows=JSON.parse(encoded).s.curse.combatEvents;
 assert(rows.every(Array.isArray));assert(JSON.stringify(rows).length<JSON.stringify(journal(s)).length*.55);
 s.paused=true;const clock=s.elapsed;tick(s,2);assert.equal(s.elapsed,clock);assert.equal(journal(s).length,60+C.maxTransients);
 s.paused=false;s.elapsed+=C.transientTTL+.1;tickCombatJournal(s);assert.equal(journal(s).length,60);
 s.elapsed+=C.ttl;tickCombatJournal(s);assert.equal(journal(s).length,0);
 for(let i=1;i<=C.maxEvents+15;i++)recordCombatEvent(s,{id:i,k:0,pos:[0,0]},'kill',0,1,{damageType:'physical'});
 assert.equal(journal(s).length,C.maxEvents);assert(journal(s).every(e=>e.kind==='kill'));
 s.phase='won';s.finale=4.9;tick(s,.2);assert.equal(journal(s).length,0);
}
assert.equal(towerDamageType(0,0),'physical');assert.equal(towerDamageType(0,1),'magic');
console.log('Combat journal PASS: authoritative tower/crit/spell/poison/kill/absorption/immunity/heal amounts, hidden privacy, cap/TTL/pause, packed wire20 & backward optional field');
