import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {game,command,tick} from "./game.mjs";
import {damage} from "./treasury.mjs";
import {point,channel,layouts,capacity,owner,reward,slotOf,initialPlots,isOpen,landPrice} from "./public/data.mjs";
import {available} from "./public/map-catalog.mjs";
import {count,kindAt,bossAt,finalTiming} from "./public/waves.mjs";
import {encode,decode} from "./public/protocol.mjs";
import {merchantConfig as merchant,merchantService} from "./public/merchant-config.mjs";
import {abyssConfig as abyss} from "./public/abyss-config.mjs";
import {items} from "./public/items.mjs";
import {award,XP} from "./public/progression.mjs";

const expectedMaps=["solo","duo","trio","pass","demo","south-study","moonfall"];
const visits=[5,10,15,20,25,30,35];
const checkpoints=[10,20,30];
const bosses=new Map([[6,[0]],[12,[1]],[18,[2]],[24,[3]],[30,[4]],[35,[7]],[36,[5]],[37,[0,1,2]],[38,[1,3,2,4]],[39,[4,1,2,3,5]],[40,[6]]]);
const timed=["power","speed","slow","reveal"];
assert.deepEqual(Object.keys(layouts),expectedMaps);
assert.deepEqual(abyss.checkpoints,checkpoints);
const veyron=readFileSync(new URL("./public/veyron.glb",import.meta.url));
assert.equal(createHash("sha256").update(veyron).digest("hex"),"97859729af41d13e39efc28f9cafdd2737f93977a2027cdebc63bb408a298d2c");
const totals={matches:0,mainWaves:0,mainUnits:0,bosses:0,veyron:0,stock:0,legendary:0,gearBuys:0,services:0,serviceExpiry:0,abyssOffers:0,abyssClears:0,abyssUnits:0};
const exercisedServices=new Set();
const id=o=>o.type==="gear"?"gear."+o.k:"service."+o.id;
function mockStock(seed){let k=seed;return ()=>((k=(Math.imul(1664525,k)+1013904223)>>>0)/2**32);}
function verifyWave(s,w,scope){
  const n=s.n, laneSize=s.laneSize;
  const all=new Map(), dead=new Set();
  const expected=Array.from({length:count(w,laneSize)},(_,j)=>{
    const left=count(w,laneSize)-j;
    const k=kindAt(w,left,laneSize);
    return [k,k===9?bossAt(w,left,laneSize):undefined];
  });
  const oldStock=s.merchant, oldHp=s.hp, oldKills=s.totals.map(x=>x.kills);
  let ticks=0;
  while(s.phase==="fight"){
    assert(++ticks<2400,scope+" stalled");
    tick(s);
    for(const u of s.units){
      let start=all.get(u.id);
      if(!start){
        assert(!u.abyss,scope+" injected enemy");
        assert.equal(u.originGate,s.gates[u.i]);assert.equal(u.originOwner,u.i);
        assert(u.hp>0&&u.speed>0);
        all.set(u.id,start={d:u.d,i:u.i,k:u.k,boss:u.boss});
      }
      assert(u.d>=start.d&&u.pos.every(Number.isFinite));
      assert.deepEqual(u.pos,point(u.originGate,u.d,s.map));
      if(u.boss===6&&s.elapsed-u.spawnAt<finalTiming.intro+finalTiming.cast-1e-6)
        assert.equal(u.d,0,scope+" Veyron intro/cast moved");
      if(u.hp>0&&u.d-start.d>=(u.k===9?1:.40)){
        assert(damage(s,u,1e12,(u.i+1)%n,.11)>0);dead.add(u.id);
      }
    }
  }
  assert.equal(s.hp,oldHp,scope+" unintended leak");
  assert.equal(s.phase,w===40?"won":"prep",scope);
  assert.equal(all.size,n*expected.length,scope+" count");
  assert.equal(dead.size,all.size,scope+" every unit died");
  for(let i=0;i<n;i++){
    const wave=[...all.values()].filter(u=>u.i===i);
    assert.deepEqual(wave.map(u=>[u.k,u.boss]),expected,scope+" exact unit order");
    assert.deepEqual(wave.filter(u=>u.k===9).map(u=>u.boss),bosses.get(w)??[]);
    assert.equal(s.totals[i].kills-oldKills[i],expected.length);
  }
  if(!visits.includes(w))assert.equal(s.merchant,oldStock,scope+" spurious shop rotation");
  if(w===40){
    assert.equal(s.fallenWardens.length,n);
    assert.deepEqual(s.fallenWardens.map(u=>u.i).sort(),Array.from({length:n},(_,i)=>i));
    assert(!command(s,0,{op:"wave"}));
    totals.veyron+=n;
  }
  totals.mainWaves++;totals.mainUnits+=all.size;
  totals.bosses+=n*(bosses.get(w)?.length??0);
}
function verifyMerchant(s,w,previous){
  const m=s.merchant;
  assert.equal(m.wave,w);assert.equal(m.pricePercent,100+10*(w/5-1));
  assert(Math.abs(m.until-s.elapsed-merchant.visitSeconds)<1e-6);
  assert.equal(m.offers.length,5);
  assert.equal(new Set(m.offers.map(id)).size,5);
  assert(!previous.some(x=>m.offers.map(id).includes(x)));
  assert.deepEqual(m.bought,Array.from({length:s.n},()=>[]));
  const gear=m.offers.filter(x=>x.type==="gear");
  assert.equal(gear.length,3);
  assert(gear.every(o=>items[o.k]&&!items[o.k].unique));
  const rares=gear.filter(o=>items[o.k].rank===4).length;
  assert(rares<=1);totals.legendary+=rares;
  for(const o of m.offers){
    const base=o.type==="gear"?Math.max(items[o.k].sale,merchant.gearPrices[items[o.k].rank]):merchantService(o.id).price;
    assert.equal(o.price,Math.ceil(base*m.pricePercent/100-1e-7));
  }
  const trade=(i,slot,wave=w)=>command(s,i,{op:"merchantBuy",slot,wave});
  const before=s.gold[0], no=s.nextItem, bag=s.bags[0].length;
  assert(!trade(0,0,w-5));assert(trade(0,0));assert(!trade(0,0));
  assert.equal(s.gold[0],before-m.offers[0].price);
  assert.equal(s.nextItem,no+1);assert.equal(s.bags[0].length,bag+1);
  assert.deepEqual(s.items[no+1],{id:no+1,k:m.offers[0].k,owner:0});
  totals.gearBuys++;
  // Party members can buy the same shared display slot independently.
  if(s.n>1){
    const before=s.gold[1];assert(trade(1,0));assert.equal(s.gold[1],before-m.offers[0].price);
    assert.deepEqual(s.items[no+2],{id:no+2,k:m.offers[0].k,owner:1});
    totals.gearBuys++;
  }
  const purchased=[];
  for(let slot=3;slot<5;slot++){
    const o=m.offers[slot],svc=merchantService(o.id), player=s.n-1;
    const money=s.gold[player], a=award(s.career[player],s.difficulty,0);
    if(o.id==="heal"){assert(!trade(player,slot));assert.equal(s.gold[player],money);continue;}
    if(money<o.price)continue;
    assert(trade(player,slot));assert.equal(s.gold[player],money-o.price);assert(!trade(player,slot));
    exercisedServices.add(o.id);totals.services++;
    if(o.id==="xp"){
      const after=award(s.career[player],s.difficulty,0);
      assert.equal(after.xp-a.xp,svc.value*XP);assert.equal(after.gems,a.gems);
    }else{
      const b=o.id==="reveal"?s.merchantBuffs.reveal:s.merchantBuffs[o.id][player];
      assert(b.until>=s.elapsed+svc.duration-1e-6);
      assert.equal(b.value,svc.value);
      purchased.push({id:o.id,player,until:b.until});
    }
  }
  const wire=decode(JSON.parse(encode({s}))).s;
  assert.deepEqual(wire.merchant,m);
  if(s.merchantBuffs)assert.deepEqual(wire.merchantBuffs,s.merchantBuffs);
  totals.stock++;return {previous:m.offers.map(id),purchased};
}
function verifyAbyss(s,w,mode,scope){
  const a=s.abyss, n=s.n;
  assert.equal(a.wave,w);assert.equal(a.status,"offer");assert.equal(a.deadline-s.elapsed,abyss.offerSeconds);
  totals.abyssOffers++;
  const act=(i,op,args={})=>command(s,i,{op,wave:w,...args});
  if(mode==="straight"){
    if(w===20){assert(act(0,"abyssSkip"));assert.equal(s.abyss.result.reason,"skipped");}
    return; // explicitly starting next ordinary wave also dismisses an unopened offer
  }
  const tier=abyss.levels[w/10-1], proposer=(w/10)%n;
  const oldGold=s.gold.slice(), oldCrystal=s.crystals.slice(), stock=s.merchant;
  const oldCareer=s.career.map(c=>[c.abyssXp,c.waves,c.normal,c.elite,c.boss]);
  const oldHp=s.hp, oldCountdown=s.countdown;
  assert(!act(proposer,"abyssPropose",{wave:w-1,level:tier.id}));
  assert(act(proposer,"abyssPropose",{level:tier.id}));
  if(n===1)assert.equal(s.abyss.status,"active");
  else{
    assert.equal(s.abyss.status,"vote");assert.equal(s.abyss.deadline-s.elapsed,abyss.voteSeconds);
    assert(!act(proposer,"abyssVote",{yes:true}));
    assert(!command(s,0,{op:"wave"}));
    tick(s);
    assert.equal(s.countdown,oldCountdown);
    for(let i=0;i<n;i++)if(i!==proposer){
      assert(act(i,"abyssVote",{yes:true}));
      assert(!act(i,"abyssVote",{yes:true}));
    }
  }
  assert.equal(s.abyss.status,"active");assert.equal(s.abyss.remaining,n*tier.count);
  const all=new Map(), kills=new Set();let ticks=0,roundTrip=false;
  while(s.abyss.status==="active"){
    assert(++ticks<2400,scope+" Abyss stalled");
    tick(s);assert.equal(s.w,w);assert.equal(s.merchant,stock);
    for(const u of s.units){
      let start=all.get(u.id);
      if(!start)all.set(u.id,start={d:u.d,i:u.i,k:u.k,boss:u.boss,reward:reward(u)});
      assert.equal(u.abyss,tier.id);
      assert.equal(u.originOwner,u.i);assert.equal(u.originGate,s.gates[u.i]);
      assert.deepEqual(u.pos,point(u.originGate,u.d,s.map));
      if(u.hp>0&&u.d-start.d>=(u.k===9?1:.40)){
        assert(damage(s,u,1e12,(u.i+1)%n,0)>0);kills.add(u.id);
      }
    }
    if(!roundTrip&&s.units.length){
      const restored=decode(JSON.parse(encode({s}))).s;
      assert.deepEqual(restored.abyss,s.abyss);assert.equal(restored.units[0].abyss,tier.id);roundTrip=true;
    }
  }
  const result=s.abyss.result;
  assert(result.success);assert.equal(result.leaked,0);assert.equal(s.phase,"prep");
  assert.equal(s.hp,oldHp);assert.equal(s.countdown,oldCountdown);
  assert.equal(all.size,n*tier.count);assert.equal(kills.size,all.size);
  for(let i=0;i<n;i++){
    const lane=[...all.values()].filter(x=>x.i===i);
    assert.equal(lane.length,tier.count);
    assert(lane.slice(0,tier.special?-1:undefined).every(x=>abyss.ordinary.includes(x.k)));
    if(tier.special==="elite")assert.equal(lane.at(-1).k,abyss.eliteKind);
    if(tier.special==="boss"){assert.equal(lane.at(-1).k,9);assert.equal(lane.at(-1).boss,abyss.bossId);}
    assert.equal(s.crystals[i]-oldCrystal[i],tier.crystals);
    assert.equal(s.gold[i]-oldGold[i],result.gold[i]);
    const c=s.career[i], old=oldCareer[i];
    assert.deepEqual([c.abyssXp,c.waves,c.normal,c.elite,c.boss],[old[0]+tier.xp,...old.slice(1)]);
  }
  assert.equal(result.xp,tier.xp);assert.equal(result.crystals,tier.crystals);
  assert(!act(proposer,"abyssPropose",{level:tier.id}));
  totals.abyssClears++;totals.abyssUnits+=all.size;
}
let seed=42;
for(const [map,layout] of Object.entries(layouts))for(let n=1;n<=4;n++){
  if(!available(map,n)){
    assert.throws(()=>game(n,{map}));continue;
  }
  for(const mode of ["straight","accept"]){
    const gates=Array.from({length:n},(_,i)=>(layout.paths.length+1-i)%layout.paths.length);
    const s=game(n,{map,gates});
    const scope=map+" / "+n+"P "+mode;
    s.random=()=>.999999;  // no duplicate random loot/boss silence effects
    s.merchantRandom=mockStock(++seed);
    let previous=[], pending=[];
    const initialGold=s.gold.slice();
    assert.equal(s.w,0);assert.equal(s.hp,s.maxHp);
    assert.deepEqual(s.gates,gates);assert.equal(s.phase,"prep");assert(s.countdown>0);
    for(let i=0;i<n;i++){
      const first=capacity*gates[i];
      assert.equal(owner(s,first),i);
      assert(command(s,i,{op:"build",id:first,k:0}));
      assert(s.gold[i]<initialGold[i]);
    }
    for(let w=1;w<=40;w++){
      assert(command(s,0,{op:"wave"}),scope+" cannot start main wave "+w);assert.equal(s.w,w);
      for(const e of pending.filter(e=>e.until>s.elapsed)){
        const b=e.id==="reveal"?s.merchantBuffs?.reveal:s.merchantBuffs?.[e.id]?.[e.player];
        assert.equal(b.until,e.until,scope+" should carry into normal wave");
      }
      verifyWave(s,w,scope+" W"+w);
      pending=pending.filter(e=>{
        if(e.until>s.elapsed)return true;
        const b=e.id==="reveal"?s.merchantBuffs?.reveal:s.merchantBuffs?.[e.id]?.[e.player];
        assert(!b||b.until>e.until,scope+" expired buff still active");
        totals.serviceExpiry++;return false;
      });
      if(visits.includes(w)){
        const out=verifyMerchant(s,w,previous);
        previous=out.previous;
        pending=pending.concat(out.purchased);
      }
      if(checkpoints.includes(w))verifyAbyss(s,w,mode,scope+" W"+w);
      else assert(!s.abyss,scope+" unattached checkpoint");
    }
    totals.matches++;
    console.log(scope+": 40 main waves, 7 shop rotations, "+(mode==="accept"?"all 3 Abyss clears":"3 optional offers bypassed")+", "+n+" Veyron deaths");
  }
}
assert.equal(totals.matches,38);
assert.equal(totals.mainWaves,1520);
assert.equal(totals.stock,266);
assert.equal(totals.abyssOffers,114);
assert.equal(totals.abyssClears,57);
assert(totals.legendary>0&&totals.serviceExpiry>0);
assert(timed.every(k=>exercisedServices.has(k))&&exercisedServices.has("xp"));
console.log("Matrix PASS",JSON.stringify(totals),"service inventory verified:",[...exercisedServices].sort().join(","));
console.log("Caveat: lethal test inputs after observed movement, deterministic weather-independent assertions; not unaided balance playthrough or native Windows.");

// Moonfall must stay playable on one seat. Compare against the actual path
// used by the host, including the densely sampled bends at both banks.
{
  const { paths:[path], pads:[pads], bridges, core, lengths:[length] } = layouts.moonfall;
  assert.equal(layouts.moonfall.paths.length,1);
  assert.deepEqual(path.at(-1),core);
  const s=game(1,{map:"moonfall",gates:[0]});
  assert.equal(pads.length,30);
  assert.equal(initialPlots(s.map),16);
  assert.equal(owner(s,pads.length),-1);
  s.gold[0]=50000;
  s.permits[0]=7;
  for(const [id,pos] of pads.entries()){
    assert.equal(owner(s,id),0);
    assert.equal(slotOf(id,s.map),id);
    assert.equal(isOpen(s,id),id<16);
    if(id>=16){
      assert(!command(s,0,{op:"build",id,k:0}));
      const unlock={op:"unlock",id,method:id%2?"gold":"token",cost:landPrice(s,0)};
      assert(command(s,0,unlock));
      assert(!command(s,0,unlock));
    }
    assert(command(s,0,{op:"build",id,k:0}));
    assert.deepEqual(s.built[id].pos,pos);
  }
  assert.equal(s.expanded[0],14);
  assert.equal(s.permits[0],0);
  const rebuilt=decode(JSON.parse(encode({s}))).s;
  assert.equal(Object.keys(rebuilt.built).length,pads.length);
  for(const [id,pos] of pads.entries()) assert.deepEqual(rebuilt.built[id].pos,pos);
  assert.equal(owner(game(1,{map:"solo",gates:[0]}),20),-1);
  const crossings = [];
  path.slice(1).forEach(([x,z],i)=>{
    const [a,b]=path[i];
    const u=b-channel("moonfall",a), v=z-channel("moonfall",x);
    if (u*v < 0) {
      assert.equal(a,x);
      crossings.push(x);
    }
  });
  assert.deepEqual(crossings,bridges);
  for(const [i,[x,z]] of pads.entries()){
    for(const [u,v] of pads.slice(i+1)) assert(Math.hypot(u-x,v-z)>2);
    for(let d=0;d<length;d+=.1){
      const [u,v]=point(0,d,"moonfall");
      assert(Math.hypot(u-x,v-z)>2,"Road overlaps plot "+i);
    }
  }
}
