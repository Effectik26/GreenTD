import assert from "node:assert/strict";
import { once } from "node:events";
import { registerHooks } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";
import { dial } from "./transport.mjs";
import { decode, wireVersion } from "./public/protocol.mjs";
import { reward } from "./public/economy.mjs";
import { personal, factor } from "./public/progression.mjs";
import { abyssConfig } from "./public/abyss-config.mjs";

// Test-only exposure of the simulation object: jump to a checkpoint without a
// ten-wave wait, then finish enemies deterministically. Wire/commands/settlement
// all run through the actual authoritative TCP server and stock codec.
const authorityURL=new URL("./authority.mjs",import.meta.url).href;
const hook=registerHooks({load(url,context,next){
 const entry=next(url,context);
 if(url!==authorityURL)return entry;
 const source=String(entry.source);
 assert(source.includes("r.s.sync = true;"));
 return {...entry,source:source.replace("r.s.sync = true;","r.s.sync = true; globalThis.abyssQaState = r.s;")};
}});
const {authority}=await import("./authority.mjs");
hook.deregister();

const until=async(fn,label,ms=10000)=>{
 const end=Date.now()+ms;
 do{if(fn())return;await sleep(15);}while(Date.now()<end);
 throw Error("Timeout: "+label);
};
function peer(ws){
 const c={ws,errors:[],id:0,send:m=>ws.send(JSON.stringify(m))};
 ws.on("message",data=>{
  const msg=decode(JSON.parse(data));
  if(msg.op==="snapshot"){
   c.frame=msg;
   c.send({op:"received",seq:msg.seq});
  }else if(msg.op==="welcome")c.welcome=msg;
  else if(msg.op==="error")c.errors.push(msg.message);
 });
 c.act=(op,m={})=>c.send({op,opId:++c.id,matchId:c.frame.matchId,...m});
 c.s=()=>c.frame?.s;
 return c;
}
async function round(n,w,level,scenario){
 const server=await authority(n===1?1:4), host=peer(server.local()),group=[host];
 const gates=[2,0,3,1].slice(0,n);
 try {
  await once(host.ws,"open");
  host.send({op:"create",wire:wireVersion,n:n===1?1:4,map:"south-study",name:"Host"});
  await until(()=>host.welcome && host.frame,"host lobby");
  for(let k=1;k<n;k++){
   const c=peer(dial("127.0.0.1",server.port));group.push(c);
   await once(c.ws,"open");
   c.send({op:"join",wire:wireVersion,code:host.welcome.code,name:"Guest "+k});
   await until(()=>c.welcome && c.frame,"guest joins");
  }
  // Move all to no gate before assigning intentionally shuffled active routes.
  for(const c of group)c.send({op:"gate",gate:-1});
  await until(()=>host.frame.players.length===n&&host.frame.players.every(p=>p.gate===-1),"reset seats");
  for(let i=0;i<n;i++)group[i].send({op:"gate",gate:gates[i]});
  await until(()=>host.frame.players.every((p,i)=>p.gate===gates[i]),"assign shuffled gates");
  for(const c of group.slice(1))c.send({op:"clientReady"});
  await until(()=>host.frame.players.every(p=>p.ready),"ready");
  host.send({op:"start"});
  await until(()=>group.every(c=>c.frame?.s?.sync),"sync before match");
  const s=globalThis.abyssQaState;
  Object.assign(s,{w,phase:"fight",left:0,units:[]});
  for(const c of group)c.send({op:"startAck",matchId:c.frame.matchId});
  await until(()=>group.every(c=>c.s()?.abyss?.status==="offer"),"offer delivered to every client");
  const order={wave:w};
  const g0=[...host.s().gold],c0=[...host.s().crystals],x0=s.career.map(c=>c.abyssXp);
  group.at(-1).act("abyssPropose",{...order,level});
  if(n>1){
   await until(()=>group.every(c=>c.s()?.abyss?.status==="vote"),"vote delivered");
   host.act("wave");
   await until(()=>host.errors.length===1,"cannot skip open vote through a direct wave command");
   assert.equal(host.s().abyss.votes[n-1],true);
   assert.equal(host.s().abyss.eligible.length,n);
   for(const c of group.slice(0,-2))c.act("abyssVote",{...order,yes:true});
   if(scenario==="no")group[n-2].act("abyssVote",{...order,yes:false});
   else if(scenario==="off"){
    const c=group[n-2];
    c.ws.close();
    group.splice(n-2,1);
   }else if(scenario==="timeout"){
    // Advance the host fixture only. Clients may not edit the countdown.
    const before=host.s().elapsed;
    await until(()=>host.s().elapsed>=before+.65,"prep votes publish ticking deadlines",2200);
    s.elapsed=s.abyss.deadline;
   }else{
    await sleep(130);
    assert.equal(s.abyss.status,"vote","No activation before final vote");
    group[n-2].act("abyssVote",{...order,yes:true});
   }
  }
  if(scenario!=="win"){
   const why={no:"declined",off:"offline",timeout:"timeout"}[scenario];
   await until(()=>group.every(c=>c.s()?.abyss?.result?.reason===why),"refusal/offline/timeout replicated");
   assert.deepEqual(s.crystals,c0);
   assert.deepEqual(s.career.map(c=>c.abyssXp),x0);
  }else{
   await until(()=>group.every(c=>c.s()?.abyss?.status==="active" && c.s().units.some(u=>u.abyss===level)),"active and enemy flags replicated");
   const tier=abyssConfig.levels[level-1];
   assert.equal(host.s().abyss.remaining,n*tier.count);
   assert(group.every(c=>c.s().w===w));
   const remainders=[...s.incomeRemainder], sky=s.weather;
   const seen=Array.from({length:n},()=>new Map());
   const fast=setInterval(()=>{
    if(s.abyss?.status!=="active")return;
    for(const u of s.units){
     assert.equal(u.originGate,gates[u.originOwner]);
     seen[u.originOwner].set(u.id,{k:u.k,boss:u.boss});
     u.hp=0;
    }
    if(s.abyss.nextSpawn>s.elapsed+.10)s.abyss.nextSpawn=s.elapsed+.005;
   },18);
   try{await until(()=>group.every(c=>c.s()?.abyss?.result?.reason==="cleared"),"completion and rewards replicated",18000);}
   finally{clearInterval(fast);}
   assert(seen.every(ids=>ids.size===tier.count));
   for(const c of group){
    const expected=seen.map((units,i)=>Math.floor((remainders[i]+
      [...units.values()].reduce((sum,u)=>sum+Math.round(reward(u)*tier.gold*personal(s.talents[i],sky,"gold")*factor(s.talents[i],"gold")*10000)/100,0)+1e-7)/100));
    assert.deepEqual(c.s().abyss.result.gold,expected);
    assert.deepEqual(c.s().gold,g0.map((v,i)=>v+expected[i]));
    assert.deepEqual(c.s().crystals,c0.map(v=>v+tier.crystals));
    assert.deepEqual(c.s().career.map(x=>x.abyssXp),x0.map(v=>v+tier.xp));
   }
   host.act("abyssPropose",{...order,level});
   await until(()=>host.errors.length===(n===1?1:2),"cannot replay reward");
   assert.deepEqual(s.career.map(c=>c.abyssXp),x0.map(v=>v+tier.xp));
  }
  host.act("wave");
  await until(()=>group.every(c=>c.s()?.w===w+1),"next regular wave");
  console.log(`Abyss wire: ${n} seats ${gates.join(",")}; checkpoint ${w}; level ${level}; ${scenario} OK`);
 }finally{server.stop();}
}
for(const [n,w,level,scenario] of [[1,10,1,"win"],[2,10,2,"win"],[3,20,3,"win"],[4,30,1,"win"],
 [2,20,2,"no"],[3,20,2,"timeout"],[4,30,3,"off"]])await round(n,w,level,scenario);
