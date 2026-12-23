import assert from "node:assert/strict";
import { game, command, tick } from "./game.mjs";
import { cap, perks } from "./public/progression.mjs";
import { layouts,point } from "./public/data.mjs";
import { combatStats } from "./public/modifiers.mjs";
import { loot,income } from "./treasury.mjs";
import { initBoss,tickBossAbilities } from "./boss-engine.mjs";
import { merchantService } from "./public/merchant-config.mjs";
import { decode,encode } from "./public/protocol.mjs";
import { rotateBlackMarket,buyAbyssArtifact } from "./curse-economy.mjs";
import { spellCommand } from "./curse-spells.mjs";
import { saleTalentPrice,merchantTalentPrice,throneHealTalent,throneReductionTalent,towerDisableTalent,applyThroneTalentDamage,guardianActive } from "./public/talent-resilience.mjs";
const ranks={economist:3,wealth:3,recycle:3,resilience:3,defender:2,luck:2,merchant:2,recovery:1,"last-hope":1,guardian:1},talent={xp:cap,ranks};
const none={xp:cap,ranks:{}};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
assert.equal(perks(talent).guardian,1);
for(const mode of ["classic","curse"]){
 const s=game(2,{map:"duo",mode,talents:[talent,none]});
 assert.equal(towerDisableTalent(s,0),.8);assert.equal(towerDisableTalent(s,1),1);
 near(throneReductionTalent(s),.94);s.offline=1;assert.equal(throneReductionTalent(s),1);s.offline=0;
 s.hp=s.maxHp-10;near(throneHealTalent(s,0,5),5.75);
 near(throneHealTalent(s,1,5),4.25);near(s.hp,s.maxHp);
 assert.equal(saleTalentPrice(s,{k:0,i:0,spent:100}),mode==="curse"?59:79);
 assert.equal(saleTalentPrice(s,{k:8,branch:2,i:0,spent:100}),mode==="curse"?59:99);
 assert.equal(merchantTalentPrice(s,0,{price:100}),90);assert.equal(merchantTalentPrice(s,1,{price:100}),100);
 assert.equal(merchantTalentPrice(s,0,{price:100},95),95);
 s.weather={};s.random=()=>.0315;
 const a=s.gold.slice();loot(s,{id:1,i:0,originOwner:0,k:0,pos:[0,0],killer:1},100);loot(s,{id:2,i:1,k:0,pos:[0,0],killer:0},100);
 assert.equal(s.gold[0]-a[0],Math.round((s.gold[1]-a[1])*1.09));
 assert(s.crystals[0]>0);assert.equal(s.crystals[1],0);
 const g=s.gold[0];income(s,0,100,false);assert.equal(s.gold[0]-g,100);
}
{
const s=game(2,{map:"duo",talents:[talent,none]});const base=game(2,{map:"duo",talents:[none,none]});
s.gold.fill(10000);base.gold.fill(10000);
assert(command(s,0,{op:"build",id:0,k:0}));
assert(command(base,0,{op:"build",id:0,k:0}));
const t=s.built[0];assert.equal(t.spent,Math.round(base.built[0].spent*.94));
const high=combatStats(s,t);s.hp=s.maxHp*.25;near(combatStats(s,t).phys,high.phys);
s.hp=s.maxHp*.249;const low=combatStats(s,t);near(low.phys/high.phys,1.15);near(high.delay/low.delay,1.1);
s.hp=s.maxHp;near(combatStats(s,t).phys,high.phys);
const g=s.gold[0];assert(command(s,0,{op:"sell",id:0}));assert.equal(s.gold[0]-g,Math.floor(t.spent*.79));
const price=merchantService("heal").price;
s.merchant={wave:5,until:s.elapsed+40,pricePercent:100,offers:[{type:"service",id:"heal",price}],bought:[[],[]]};
s.hp-=10;const hp=s.hp,gold=s.gold[0];assert(command(s,0,{op:"merchantBuy",slot:0,wave:5}));near(s.hp-hp,5.75);assert.equal(gold-s.gold[0],90);
}
{
const s=game(1,{map:"south-study",talents:[talent]});
s.w=10;s.phase="fight";s.left=0;s.random=()=>.99;s.gold[0]=10000;
const d=4,u={id:++s.uid,i:0,originOwner:0,originGate:s.gates[0],k:9,boss:3,d,pos:point(s.gates[0],d,s.map),max:1000,hp:1000,baseMax:1000,speed:1,armor:0,res:.1,slow:0,dot:0};
s.units.push(u);initBoss(s,u);
assert(command(s,0,{op:"build",id:0,k:0}));const t=s.built[0];t.pos=u.pos;
s.elapsed=15;tickBossAbilities(s);s.elapsed=18;tickBossAbilities(s);near(t.disabledUntil,22);
}
{
const s=game(2,{map:"duo",talents:[talent,talent]});
near(throneReductionTalent(s),.94);
s.hp=3;near(applyThroneTalentDamage(s,1,[0,0]),.94);
s.hp=.5;assert.equal(applyThroneTalentDamage(s,10,[0,0]),0);assert.equal(s.hp,1);
assert(s.guardianUsed);assert(guardianActive(s));assert.equal(s.effects.filter(e=>e.k===19).length,1);
const wire=decode(JSON.parse(encode({s}))).s;assert(wire.guardianUsed);assert.equal(wire.guardianUntil,3);
s.offline=3;near(applyThroneTalentDamage(s,200,[0,0]),0);s.offline=0;
s.elapsed=3;assert(!guardianActive(s));applyThroneTalentDamage(s,10,[0,0]);assert.equal(s.hp,0);assert.equal(s.effects.filter(e=>e.k===19).length,1);
}
{
const s=game(2,{map:"duo",talents:[talent,talent]});s.hp=.5;s.w=1;s.phase="fight";s.left=0;
const add=i=>{const d=layouts.duo.lengths[i]+1;s.units.push({id:++s.uid,i,originOwner:i,originGate:i,k:0,d,pos:point(i,d-.2,s.map)??[0,0],hp:100,max:100,speed:1,armor:0,res:0,slow:0,dot:0});};
add(0);add(1);tick(s);assert.equal(s.hp,1);assert(s.guardianUsed);assert.equal(s.phase,"fight");
s.elapsed=s.guardianUntil;const u=s.units[0];u.d=layouts.duo.lengths[u.i]+1;add(0);tick(s);assert.equal(s.phase,"lost");
}
{
 const s=game(2,{map:"duo",mode:"curse",talents:[talent,none]});s.w=5;s.curseRandom=()=>0;s.gold.fill(10000);
 assert(rotateBlackMarket(s));const offer=s.curseEconomy.market.offers.find(o=>o.type==="artifact"&&o.id!=="book");
 const before=s.gold.slice();
 assert(buyAbyssArtifact(s,0,{wave:5,id:offer.id}));assert(buyAbyssArtifact(s,1,{wave:5,id:offer.id}));
 assert.equal(before[0]-s.gold[0],Math.ceil(offer.price*.9-1e-9));assert.equal(before[1]-s.gold[1],offer.price);
 s.phase="fight";s.w=10;s.elapsed=100;s.curse.spells.draft=null;
 s.hp=Math.floor(s.maxHp*.4);const hp=s.hp;
 s.curse.spells.players[0].ultimate={id:"intervention",charge:1};
 assert(spellCommand(s,0,{op:"curseCast",slot:3,pos:[0,0]}));near(s.hp-hp,Math.round(s.maxHp*.3)*1.15);
}
console.log("Resilience: real rank loadout, kill-only gold/luck, personal construction and merchant, sale cap, per-seat disable, low-HP cache, max team protection, guardian authoritative leak/reconnect/single-use passed");
