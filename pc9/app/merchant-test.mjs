import assert from "node:assert/strict";
import { command, game, tick } from "./game.mjs";
import { damage } from "./treasury.mjs";
import { merchantOpen } from "./merchant.mjs";
import { merchantConfig as cfg, merchantMaxXp, merchantService } from "./public/merchant-config.mjs";
import { items } from "./public/items.mjs";
import { decode, encode } from "./public/protocol.mjs";
import { combatStats, enemyModifiers } from "./public/modifiers.mjs";
import { limits as L } from "./public/limits.mjs";
import { award, XP } from "./public/progression.mjs";
import { layouts } from "./public/data.mjs";
const eq=assert.deepEqual, yes=assert.ok;
const stockId=o=>o.type==="gear"?o.k:o.id;
const basePrice=o=>o.type==="gear"?Math.max(items[o.k].sale,cfg.gearPrices[items[o.k].rank]):merchantService(o.id).price;
const buy=(s,i,slot,wave=s.merchant.wave)=>command(s,i,{op:"merchantBuy",slot,wave});
const map="south-study";
function complete(s,w){
  s.w=w-1;
  yes(command(s,0,{op:"wave"}));s.left=0;tick(s);
}
{
 const s=game(4,{map,gates:[2,0,3,1]});
 let simCalls=0;s.random=()=>{simCalls++;return .99999;};s.merchantRandom=()=>.013;
 complete(s,4);assert(!s.merchant);
 let prev=[];
 for(const w of [5,10,15,20,25,30,35]){
  complete(s,w);
  const v=s.merchant;
  eq(v.wave,w);eq(v.pricePercent,90+w*2);eq(v.until-s.elapsed,cfg.visitSeconds);
  eq(v.offers.length,5);eq(v.bought,[[],[],[],[]]);
  eq(v.offers.filter(o=>o.type==="gear").length,3);
  eq(v.offers.filter(o=>o.type==="gear"&&items[o.k].rank===4).length,1);
  eq(new Set(v.offers.map(stockId)).size,5);
  for(const o of v.offers){
   assert(!prev.includes(stockId(o)),"same offer on consecutive visits");
   eq(o.price,Math.ceil(basePrice(o)*v.pricePercent/100-1e-7));
   if(o.type==="gear")assert(!items[o.k].unique);
  }
  prev=v.offers.map(stockId);
  eq(decode(JSON.parse(encode({s}))).s.merchant,v);
 }
 eq(simCalls,0,"rolling merchant stock does not perturb regular RNG");
 complete(s,40);eq(s.phase,"won");eq(s.merchant.wave,35);assert(!merchantOpen(s));
}
{
 const s=game(2,{map});s.merchantRandom=()=>.18;complete(s,5);
 assert(s.merchant.offers.filter(o=>o.type==="gear").every(o=>items[o.k].rank<4));
 const v=s.merchant, gear=v.offers[0], price=gear.price;
 s.gold[0]=price-1;
 assert(!buy(s,0,0));eq(s.bags[0],[]);
 s.gold[0]=price;s.gold[1]=price;
 assert(!buy(s,0,-1));assert(!buy(s,0,5));assert(!buy(s,0,"0"));
 assert(!buy(s,0,0,4));assert(!buy(s,0,0,"5"));
 s.offline=1;assert(!buy(s,0,0));s.offline=0;
 yes(command(s,0,{op:"pause"}));
 const time=s.elapsed;tick(s,80);eq(s.elapsed,time);assert(!buy(s,0,0));
 yes(command(s,0,{op:"pause"}));
 const spent=s.totals[0].spent;
 yes(buy(s,0,0));eq(s.gold[0],0);eq(s.totals[0].spent-spent,price);eq(s.bags[0],[1]);
 eq(s.items[1],{id:1,k:gear.k,owner:0});
 s.gold[0]=1e6;assert(!buy(s,0,0));eq(s.gold[0],1e6);
 yes(buy(s,1,0));eq(s.bags[1],[2]);eq(s.items[2],{id:2,k:gear.k,owner:1});
 eq(v.bought,[[0],[0]]);
 yes(command(s,0,{op:"moveItem",uid:1,dest:0,slot:0,expect:null})===false); // no tower
 yes(command(s,0,{op:"build",id:0,k:0}));
 yes(command(s,0,{op:"moveItem",uid:1,dest:0,slot:0,expect:null}));
 eq(s.built[0].slots[0],1);
 s.elapsed=v.until;
 assert(!merchantOpen(s));assert(!buy(s,0,1));eq(s.merchant,v);
}
{
 const s=game(1,{map});s.merchantRandom=()=>.91;complete(s,5);
 const first=s.merchant;
 s.gold[0]=10000;yes(command(s,0,{op:"wave"}));eq(s.w,6);
 yes(buy(s,0,0,5));assert(!buy(s,0,1,6));
 s.left=0;tick(s);complete(s,10);assert(s.merchant!==first);
 assert(!buy(s,0,1,5));yes(buy(s,0,1,10));
}
const listing=(s,ids)=>{ // Test each exact service independently of desired random mix.
 s.merchant={wave:s.w,until:s.elapsed+cfg.visitSeconds,pricePercent:100,
   offers:ids.map(id=>({type:"service",id,price:merchantService(id).price})),
   bought:Array.from({length:s.n},()=>[])};
 s.gold.fill(10000);
};
{
 const s=game(2,{map,gates:[2,0]});listing(s,["power","speed","slow"]);
 yes(command(s,0,{op:"build",id:40,k:0}));yes(command(s,1,{op:"build",id:0,k:0}));
 const a=s.built[40],b=s.built[0], x=combatStats(s,a), y=combatStats(s,b);
 for(let j=0;j<3;j++)yes(buy(s,0,j));
 eq(combatStats(s,b),y);
 assert(Math.abs(combatStats(s,a).phys-x.phys*(1+merchantService("power").value))<1e-9);
 assert(Math.abs(combatStats(s,a).delay-x.delay/(1+merchantService("speed").value))<1e-9);
 const enemy={k:0,armor:0,res:.2,pos:[0,0],i:1,originOwner:0};
 eq(enemyModifiers(s,enemy).slow,merchantService("slow").value);
 eq(enemyModifiers(s,{...enemy,res:1}).slow,0);
 eq(enemyModifiers(s,{...enemy,originOwner:1,i:0}).slow,0);
 eq(enemyModifiers(s,{...enemy,k:9,slow:1,chill:.9}).slow,L.bossSlow);
 eq(enemyModifiers(s,{...enemy,slow:1,chill:.9}).slow,L.slow);
 tick(s,merchantService("power").duration);
 assert(!s.merchantBuffs);
 eq(combatStats(s,a),x);eq(combatStats(s,b),y);eq(enemyModifiers(s,enemy).slow,0);
}
{
 const s=game(2,{map});s.w=6;yes(command(s,0,{op:"wave"}));
 tick(s);assert(s.units.some(u=>u.hidden));
 listing(s,["reveal"]);yes(buy(s,0,0));assert(s.units.every(u=>!u.hidden));
 const until=s.merchantBuffs.reveal.until;
 yes(buy(s,1,0));eq(s.merchantBuffs.reveal.until,until+merchantService("reveal").duration);
 s.elapsed=s.merchantBuffs.reveal.until;tick(s);
 assert(s.units.every(u=>u.hidden));
 // A detector still reveals after merchant service expires.
 s.units[0].pos=layouts[map].pads[0][0];s.units[0].speed=0;
 yes(command(s,0,{op:"build",id:0,k:7,aura:8}));
 eq(s.units[0].hidden,false);
}
{
 const s=game(2,{map,difficulty:"hard"});listing(s,["heal","xp"]);
 const gold=s.gold[0];assert(!buy(s,0,0));eq(s.gold[0],gold);
 s.hp-=2;
 yes(buy(s,0,0));eq(s.hp,s.maxHp);
 const a=award(s.career[0],s.difficulty,0);
 yes(buy(s,0,1));const b=award(s.career[0],s.difficulty,0);
 eq(b.xp-a.xp,merchantService("xp").value*XP);eq(b.gems,a.gems);
 s.career[1].merchantXp=merchantMaxXp;
 assert(!buy(s,1,1));eq(s.gold[1],10000);eq(s.merchant.bought[1],[]);
}
{
 const s=game(1,{map});s.merchantRandom=()=>.99;complete(s,10);
 const merchant=s.merchant;
 yes(command(s,0,{op:"abyssPropose",level:1,wave:10}));
 for(let n=0;s.abyss.status==="active"&&n<1000;n++){
  tick(s);
  for(const u of s.units)if(u.hp>0)damage(s,u,1e9,0,0);
 }
 eq(s.abyss.result.reason,"cleared");eq(s.merchant,merchant);eq(s.w,10);
}
console.log("Traveling merchant: exact rotation/prices, independent RNG, one slot per online buyer, real inventory, six services, caps, timeouts, net serialization and no Abyss reload PASS");
