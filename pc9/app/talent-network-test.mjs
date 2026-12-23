import assert from "node:assert/strict";
import {once} from "node:events";
import {setTimeout as sleep} from "node:timers/promises";
import {authority} from "./authority.mjs";
import {dial} from "./transport.mjs";
import {decode,wireVersion} from "./public/protocol.mjs";
import {cap,perks,loadout,createProfile,applyReceipt} from "./public/progression.mjs";
import {randomUUID} from "node:crypto";
const make=ranks=>loadout({xp:cap,learned:0,ranks,achievements:{claims:[],legacyLearned:0}});
const power=make({might:3}),control=make({"long-reach":3}),resilience=make({economist:3}),bad={xp:cap,ranks:{might:4},achievements:{claims:[],legacyLearned:0}};
const wait=async(f,label,ms=10000)=>{const end=Date.now()+ms;while(Date.now()<end){if(f())return;await sleep(20);}throw Error("timeout "+label);};
const peer=ws=>{const p={ws,errors:[],act:m=>ws.send(JSON.stringify(m))};ws.on("message",raw=>{const m=decode(JSON.parse(raw));if(m.op==="welcome")p.session=m;else if(m.op==="error")p.errors.push(m.message);else if(m.op==="snapshot"){p.frame=m;p.act({op:"received",seq:m.seq});}});return p;};
for(const n of [1,2,3,4]){
 const server=await authority(n===1?1:4),host=peer(server.local()),group=[host];
 const join=async(profile,token)=>{const p=peer(dial("127.0.0.1",server.port));await once(p.ws,"open");p.act({op:"join",wire:wireVersion,code:host.session.code,profile,name:"Tester",...(token?{token}:{})});await wait(()=>p.session&&p.frame,"join");return p;};
 try{
  await once(host.ws,"open");host.act({op:"create",wire:wireVersion,n:n===1?1:4,map:"south-study",mode:"classic",name:"Host",profile:power});await wait(()=>host.session&&host.frame,"lobby");
  assert.equal(host.frame.players[0].specialization,"power");
  for(let i=1;i<n;i++)group.push(await join(i%2?control:resilience));
  // Host invalid distribution is sanitized, then a valid build restored.
  host.act({op:"profileLoadout",profile:bad});await wait(()=>host.frame.players[0].specialization==null,"invalid tree rejected");
  host.act({op:"profileLoadout",profile:power});await wait(()=>host.frame.players[0].specialization==="power","valid tree updated");
  if(n>1){
   group[1].act({op:"clientReady"});await wait(()=>host.frame.players[1].ready,"ready");
   group[1].act({op:"profileLoadout",profile:resilience});await wait(()=>host.frame.players[1].specialization==="resilience"&&!host.frame.players[1].ready,"edit revokes ready");
  }
  for(const p of group.slice(1))p.act({op:"clientReady"});await wait(()=>host.frame.players.every(p=>p.ready),"ready all");
  host.act({op:"start"});await wait(()=>group.every(p=>p.frame.s?.sync),"sync");
  for(const p of group)p.act({op:"startAck",matchId:p.frame.matchId});await wait(()=>group.every(p=>!p.frame.s.sync),"fight ready");
  const saved=structuredClone(host.frame.s.talents);
  assert.equal(perks(saved[0]).damage,15);
  if(n>1)assert.equal(perks(saved[1]).build,6);
  host.act({op:"profileLoadout",profile:control});await wait(()=>host.errors.length,"in-match edit refused");
  assert.deepEqual(host.frame.s.talents,saved);
  if(n>1){
   const old=group.at(-1),i=old.session.i,token=old.session.token;old.ws.close();await wait(()=>host.frame.s.offline&(1<<i),"offline");
   const back=await join(power,token);assert.deepEqual(back.frame.s.talents,saved);
   group[group.length-1]=back;
  }
  // Receipt carrying frozen build must validate through actual profile API.
  const profile=createProfile(randomUUID(),"Tester");host.act({op:"wave",opId:1,matchId:host.frame.matchId});
  await wait(()=>host.frame.s.career[0].seq>0,"career receipt");
  const c=host.frame.s.career[0];const rec={id:host.frame.matchId,map:host.frame.map,d:host.frame.difficulty,n:saved[0],c,party:n};
  assert(applyReceipt(profile,rec),"canonical frozen loadout receipt");
  assert.equal(applyReceipt(profile,rec),undefined);
  console.log("TEST08 canonical build lobby, host validation, lock, reconnect and career receipt PASS",n);
 }finally{server.stop();}
}
