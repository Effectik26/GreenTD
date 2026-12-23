import assert from "node:assert/strict";
import {CURSE_CASINO, ABYSS_ARTIFACTS, CURSED_TOWER_BOOSTS, curseSpellModifiers, curseEconomyModifiers, curseKillGoldFactor, curseConstructionFactor} from "./public/curse-economy-config.mjs";
import {initCurseEconomy, curseEconomyCommand, rotateBlackMarket, offerAbyssDeal, curseDealPending, tickCurseEconomy} from "./curse-economy.mjs";
import {tally} from "./public/progression.mjs";
import {initCurseCareer} from "./public/curse-career.mjs";
const make=(n=1,mode="curse")=>{
  const s={mode,n,phase:"prep",elapsed:0,w:0,maxHp:10,hp:10,offline:0,gold:Array(n).fill(1000),crystals:Array(n).fill(50),totals:Array.from({length:n},()=>({spent:0,earned:0})),career:Array.from({length:n},tally),built:{0:{i:0,k:1,power:100,uid:1}}};
  initCurseEconomy(s);initCurseCareer(s);return s;
};
const command=(s,i,m)=>curseEconomyCommand(s,i,m);
const classic=make(1,"classic");
assert.equal(classic.curseEconomy,undefined);
assert.equal(command(classic,0,{op:"curseSpin",order:1}),false);
assert.equal(curseKillGoldFactor(classic,0),1);
assert.equal(curseEconomyModifiers(classic,classic.built[0]).damage,1);
assert.equal(CURSE_CASINO.results.reduce((a,b)=>a+b.weight,0),100);
let cumulative=0;
for(const prize of CURSE_CASINO.results){
  const s=make(),p=s.curseEconomy.players[0];
  s.curse={spells:{players:[{normal:[{id:"meteor",readyAt:100},{id:"distortion",readyAt:100}],ultimate:{id:"armageddon",charge:0}}]}};
  const selection=(cumulative+prize.weight/2)/100;
  s.curseRandom=()=>selection;
  cumulative+=prize.weight;
  assert.equal(command(s,0,{op:"curseSpin",order:2}),false);
  assert.equal(command(s,0,{op:"curseSpin",order:1}),true);
  assert.equal(s.crystals[0],45);
  assert.equal(p.lastSpin.id,prize.id);
  assert.equal(command(s,0,{op:"curseSpin",order:1}),false);
  assert.equal(command(s,0,{op:"curseSpin",order:2}),false);
  tickCurseEconomy(s);
  assert.equal(p.lastSpin.done,false);
  s.elapsed=3;tickCurseEconomy(s);
  assert.equal(p.lastSpin.done,true);
  assert.equal(p.pendingSpin,null);
  assert.equal(s.career[0].spins,1);
  assert.equal(s.career[0].effects,["tower","cooldowns"].includes(prize.id)?1:0);
  const gold=s.gold[0],crystals=s.crystals[0];
  if(prize.id==="gold"||prize.id==="jackpot")assert.equal(gold,1000+prize.value);
  if(prize.id==="jackpot")assert.equal(s.curseCareer[0].rareCasino,1);
  if(prize.id==="crystal")assert.equal(crystals,46);
  if(prize.id==="cooldowns"){const a=s.curse.spells.players[0];assert.equal(a.normal[0].readyAt,75.75);assert.equal(a.normal[1].readyAt,100);assert.equal(a.ultimate.charge,0);}
  if(prize.id==="goldLoss")assert.equal(gold,800);
  if(prize.id==="tower")assert.equal(curseEconomyModifiers(s,s.built[0]).damage,1.25);
  if(prize.id==="penalty")assert.equal(curseEconomyModifiers(s,s.built[0]).damage,.8);
  tickCurseEconomy(s);
  assert.equal(s.gold[0],gold);assert.equal(s.crystals[0],crystals);
  assert.equal(s.career[0].spins,1);
  assert.equal(s.career[0].effects,["tower","cooldowns"].includes(prize.id)?1:0);
  s.elapsed=35;tickCurseEconomy(s);
  assert.equal(curseEconomyModifiers(s,s.built[0]).damage,1);
}
{
 const s=make(2);s.w=5;s.curseRandom=()=>0;assert.ok(rotateBlackMarket(s));
 assert.equal(s.curseEconomy.market.offers.length,5);assert.equal(rotateBlackMarket(s),false);
 const a=s.curseEconomy.market.offers.find(x=>x.type==="artifact");
 const t=s.curseEconomy.market.offers.find(x=>x.type==="tower");
 assert.equal(command(s,0,{op:"abyssArtifact",wave:10,id:a.id}),false);
 assert.ok(command(s,0,{op:"abyssArtifact",wave:5,id:a.id}));
 assert.equal(command(s,0,{op:"abyssArtifact",wave:5,id:a.id}),false);
 assert.equal(command(s,1,{op:"abyssArtifact",wave:5,id:a.id}),true); // per-player inventory
 assert.equal(curseSpellModifiers(s,0).cooldown,.9);
 assert.equal(command(s,1,{op:"curseTower",wave:5,id:0,boost:t.id}),false);
 assert.equal(command(s,0,{op:"curseTower",wave:5,id:0,uid:2,boost:t.id}),false);
 assert.equal(command(s,0,{op:"curseTower",wave:5,id:0,uid:1,boost:t.id}),true);
 assert.equal(s.built[0].curseBoost,t.id);
 assert.equal(curseEconomyModifiers(s,s.built[0]).damage,1.5);
 const prev=s.curseEconomy.market.offers.map(x=>x.id);
 s.w=10;assert.ok(rotateBlackMarket(s));
 assert.ok(s.curseEconomy.market.offers.every(x=>!prev.includes(x.id)));
 s.elapsed=s.curseEconomy.market.until+1;
 assert.equal(command(s,0,{op:"abyssArtifact",wave:10,id:s.curseEconomy.market.offers[0].id}),false);
}
{
 const s=make();s.w=5;s.curseRandom=()=>.9999;rotateBlackMarket(s);
 const p=s.curseEconomy.players[0];
 s.curse={spells:{players:[{normal:[{id:"meteor"}]}]}};
 assert.equal(command(s,0,{op:"abyssArtifact",wave:5,id:"book",param:"bogus",spellId:"meteor"}),false);
 assert.ok(command(s,0,{op:"abyssArtifact",wave:5,id:"book",param:"cooldown",spellId:"meteor"}));assert.equal(p.knowledge,"cooldown");
 assert.equal(curseSpellModifiers(s,0,"meteor").cooldown,.9);
 assert.equal(curseSpellModifiers(s,0,"freeze").cooldown,1);
 p.artifacts=["heart","book","sphere","coin"];
 assert.equal(command(s,0,{op:"abyssArtifact",wave:5,id:"seal"}),false);
 assert.equal(curseKillGoldFactor(s,0),1.1);
}
for(const n of [1,2,3,4]){
 const s=make(n);s.w=15;s.curseRandom=()=>.99;
 assert.ok(offerAbyssDeal(s));assert.equal(s.curseEconomy.deal.id,"throne");
 for(let i=0;i<n;i++){
   assert.equal(command(s,i,{op:"abyssDealVote",event:15,yes:true}),true);
   assert.equal(command(s,i,{op:"abyssDealVote",event:15,yes:true}),false);
   if(i<n-1)assert.equal(s.hp,10);
 }
 assert.equal(s.hp,9);assert.equal(s.maxHp,9);assert.equal(curseDealPending(s),false);
 assert.equal(curseEconomyModifiers(s,s.built[0]).damage,1.12);
 assert.equal(offerAbyssDeal(s),false);
}
{
 const s=make(4);s.w=15;s.curseRandom=()=>.99;offerAbyssDeal(s);
 command(s,0,{op:"abyssDealVote",event:15,yes:true});
 s.offline=1<<3;tickCurseEconomy(s);
 assert.equal(curseDealPending(s),false);assert.equal(s.hp,10);
 const t=make(2);t.w=15;t.curseRandom=()=>.99;offerAbyssDeal(t);command(t,0,{op:"abyssDealVote",event:15,yes:true});
 t.elapsed=31;tickCurseEconomy(t);assert.equal(t.hp,10);assert.equal(t.curseEconomy.deal.status,"rejected");
 const x=make(1);x.w=15;x.hp=1;x.curseRandom=()=>.99;offerAbyssDeal(x);command(x,0,{op:"abyssDealVote",event:15,yes:true});assert.equal(x.hp,1);
}
for(const [r,id] of [[0,"gold"],[.3,"crystal"],[.6,"construction"]]){
 const s=make(2);s.w=15;s.curseRandom=()=>r;offerAbyssDeal(s);
 assert.equal(s.curseEconomy.deal.id,id);
 assert.ok(command(s,0,{op:"abyssDealVote",event:15,yes:true}));
 assert.equal(command(s,0,{op:"abyssDealVote",event:15,yes:true}),false);
 assert.ok(command(s,1,{op:"abyssDealVote",event:15,yes:false}));
 assert.equal(s.curseEconomy.deal.status,"accepted");
 assert.equal(s.curseEconomy.deal.applied.length,1);
 if(id==="gold"){assert.equal(s.gold[0],850);assert.equal(s.gold[1],1000);}
 if(id==="crystal"){assert.equal(s.crystals[0],48);assert.equal(curseSpellModifiers(s,0).cooldown,.9);}
 if(id==="construction"){assert.equal(curseConstructionFactor(s,0),1.2);assert.equal(curseEconomyModifiers(s,s.built[0]).damage,1.2);assert.equal(curseEconomyModifiers(s,{...s.built[0],uid:2}).damage,1);}
}
{
 const s=make();s.curseRandom=()=>.01;
 assert.ok(command(s,0,{op:"curseSpin",order:1}));
 s.phase="won";tickCurseEconomy(s,3);
 assert.equal(s.gold[0],1180);tickCurseEconomy(s,4);
 assert.equal(s.gold[0],1180);
 assert.equal(curseDealPending(make(1,"classic")),false);
}
console.log("Curse economy: all casino outcomes, duplicate/expired/foreign commands, 1–4 player unanimous deals, inventory cap, market stock, artifact effects passed");
