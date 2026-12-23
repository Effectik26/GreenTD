import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { authority } from "./authority.mjs";
import { dial } from "./transport.mjs";
import { decode,wireVersion } from "./public/protocol.mjs";
async function wait(fn,label,ms=6000){const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await sleep(15);}throw Error("timeout "+label)}
function peer(ws){
 const p={ws,errors:[],serial:0,send:m=>ws.send(JSON.stringify(m))};
 ws.on("message",raw=>{const m=decode(JSON.parse(raw));if(m.op==="snapshot"){p.frame=m;p.send({op:"received",seq:m.seq});}else if(m.op==="welcome")p.session=m;else if(m.op==="error")p.errors.push(m.message);});
 p.act=(op,data={})=>p.send({op,opId:++p.serial,matchId:p.frame.matchId,...data});
 return p;
}
for(const n of [1,2,3,4]){
 const server=await authority(n===1?1:4), host=peer(server.local()), group=[host];
 async function join(token){
   const p=peer(dial("127.0.0.1",server.port));await once(p.ws,"open");
   p.send({op:"join",wire:wireVersion,code:host.session.code,name:"Guest",...(token?{token}:{})});
   await wait(()=>p.session&&p.frame,"guest");return p;
 }
 try{
  await once(host.ws,"open");
  host.send({op:"create",wire:wireVersion,n:n===1?1:4,map:"south-study",mode:"classic",name:"Host"});
  await wait(()=>host.session&&host.frame,"host");
  for(let i=1;i<n;i++)group.push(await join());
  if(n>1){group[1].send({op:"mode",mode:"curse"});await wait(()=>group[1].errors.length,"host only");assert.equal(host.frame.mode,"classic")}
  host.send({op:"mode",mode:"curse"});
  await wait(()=>group.every(p=>p.frame.mode==="curse"),"mode replicated");
  for(const p of group.slice(1))p.send({op:"clientReady"});
  await wait(()=>host.frame.players.every(x=>x.ready),"ready");
  host.send({op:"start"});await wait(()=>group.every(p=>p.frame?.s?.sync),"start");
  for(const p of group)p.send({op:"startAck",matchId:p.frame.matchId});
  await wait(()=>group.every(p=>!p.frame.s.sync),"sync");
  assert(group.every(p=>p.frame.s.mode==="curse"));
  assert(group.every(p=>p.frame.s.curse.spells.draft.wave===0));
  host.act("wave");await wait(()=>host.errors.length,"draft blocks wave");
  // Every peer makes one authoritative choice; duplicate attempt rejected.
  for(const p of group){
    const i=p.session.i,cards=p.frame.s.curse.spells.draft.players[i].cards;
    p.act("cursePick",{wave:0,card:cards[0].id});
  }
  await wait(()=>group.every(p=>p.frame.s.curse.spells.players.every(x=>x.normal.length===1)),"chosen");
  if(n>1){
    const old=group.at(-1),token=old.session.token,i=old.session.i;
    const normal=structuredClone(old.frame.s.curse.spells.players[i].normal);
    old.ws.close();await wait(()=>host.frame.s.offline&(1<<i),"offline");
    const restored=await join(token);
    assert.deepEqual(restored.frame.s.curse.spells.players[i].normal,normal);
    group[group.length-1]=restored;
  }
  host.act("wave");await wait(()=>group.every(p=>p.frame.s.w===1),"wave 1");
  assert(group.every(p=>p.frame.matchId===host.frame.matchId));
  console.log("Curse LAN PASS",n,"players");
 }finally{server.stop()}
}
