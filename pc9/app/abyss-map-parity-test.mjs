import assert from "node:assert/strict";
import {game,command,tick} from "./game.mjs";
import {layouts,point,reward} from "./public/data.mjs";
import {abyssConfig} from "./public/abyss-config.mjs";
import {count} from "./public/waves.mjs";

const act=(s,i,op,extra={})=>command(s,i,{op,wave:s.w,...extra});
const record=new Map();
let successful=0, declines=0,timeouts=0,leaks=0;
function open(map,n,w,d,active=n){
 const gates=Array.from({length:n},(_,i)=>layouts[map].paths.length-1-i);
 const s=game(n,{map,gates,difficulty:d});
 s.random=()=>.999;s.merchantRandom=()=>.59;
 // Compare in the same weather, separate from the normal atmosphere roll.
 s.weather=s.ordinary={key:0,damage:1,speed:1,health:1,gold:1};
 Object.assign(s,{w:w-1,offline:((1<<n)-1)^((1<<active)-1)});
 assert(command(s,0,{op:"wave"}));
 s.left=0;tick(s);
 assert.equal(s.abyss.status,"offer");
 assert.deepEqual(s.abyss.eligible,Array.from({length:active},(_,i)=>i));
 return s;
}
function run(s,tier,result){
 assert(act(s,0,"abyssPropose",{level:tier.id}));
 if(result==="decline"){
  assert.equal(s.abyss.status,"vote");assert(act(s,1,"abyssVote",{yes:false}));
  assert.equal(s.abyss.result.reason,"declined");declines++;
 }else if(result==="timeout"){
  assert.equal(s.abyss.status,"vote");
  for(let i=0;i<400;i++)tick(s);
  assert.equal(s.abyss.result.reason,"timeout");timeouts++;
 }else{
  const seats=s.abyss.eligible;
  if(seats.length>1){
   assert.equal(s.abyss.status,"vote");assert(!command(s,0,{op:"wave"}));
   for(const i of seats.slice(1)) assert(act(s,i,"abyssVote",{yes:true}));
  }
  assert.equal(s.abyss.status,"active");
  assert.equal(s.abyss.remaining,tier.count*seats.length);
  const gold=[...s.gold], crystals=[...s.crystals], shop=s.merchant, n=seats.length,w=s.w;
  const waves=s.career.map(x=>x.waves);
  const seen=Array.from({length:s.n},()=>[]);
  let skipped=false;
  while(s.abyss.status==="active"){
   tick(s);
   for(const e of s.units){
    if(e.hp<=0)continue;
    assert.equal(s.gates[e.originOwner],e.originGate);
    assert(seats.includes(e.originOwner));
    assert.deepEqual(e.pos,point(e.originGate,e.d,s.map));
    seen[e.originOwner].push({k:e.k,boss:e.boss,max:e.max,baseMax:e.baseMax,speed:e.speed,armor:e.armor,res:e.res});
    if(result==="leak"&&!skipped){e.d=layouts[s.map].lengths[e.originGate]+1;skipped=true;}
    else e.hp=0;
   }
  }
  assert.equal(s.abyss.result.success,result==="success");
  assert.equal(s.abyss.result.leaked,result==="leak"?1:0);
  assert.equal(s.merchant,shop,"merchant visit is not rerolled by Abyss");
  assert.deepEqual(s.career.map(x=>x.waves),waves);
  if(result==="success"){
   for(const i of seats){
    assert.equal(seen[i].length,tier.count);
    const key=[s.difficulty,n,w,tier.id].join("/");
    if(record.has(key))assert.deepEqual(seen[i],record.get(key),s.map+" "+key);
    else record.set(key,seen[i]);
    const expected=seen[i].reduce((sum,u)=>sum+reward(u)*tier.gold,0);
    assert.equal(s.gold[i]-gold[i],Math.round(expected));
    assert.equal(s.crystals[i]-crystals[i],tier.crystals);
    assert.equal(s.career[i].abyssXp,tier.xp);
   }
   successful++;
  }else{
   assert.deepEqual(s.crystals,crystals);
   assert(s.career.every(x=>x.abyssXp===0));
   assert(s.gold[0]>gold[0]);leaks++;
  }
 }
 if(result==="decline"||result==="timeout"){assert(s.career.every(x=>x.abyssXp===0));assert(!s.units.length);}
 const w=s.w;
 assert(command(s,0,{op:"wave"}));
 assert.equal(s.w,w+1);
 assert.equal(s.left,count(w+1,s.laneSize),"normal-wave map scaling remains intact");
 assert.equal(s.abyss,undefined);
}
for(const [map,layout] of Object.entries(layouts)){
 for(const d of ["easy","normal","hard","siege"]){
  for(const t of abyssConfig.levels){
   for(let n=1;n<=layout.paths.length;n++){
    run(open(map,n,t.id*10,d),t,"success");
    if(n>1)run(open(map,n,t.id*10,d,n-1),t,"success");
   }
  }
 }
 run(open(map,1,10,"normal"),abyssConfig.levels[0],"leak");
 if(layout.paths.length>1){
  run(open(map,2,20,"normal"),abyssConfig.levels[1],"decline");
  run(open(map,2,30,"normal"),abyssConfig.levels[2],"timeout");
 }
 console.log(map,"Abyss parity PASS");
}
console.log({successful,declines,timeouts,leaks,encounterTypes:record.size});
