/** Real TCP room/host entry path. Uses normal drafts and cast commands.
 * 1–4 clients, state reconnect while abilities still have active effects or cooldowns.
 */
import assert from "node:assert/strict";
import {once} from "node:events";
import {setTimeout as sleep} from "node:timers/promises";
import {authority} from "./authority.mjs";
import {dial} from "./transport.mjs";
import {decode,wireVersion} from "./public/protocol.mjs";
import {createProfile,applyReceipt,profileStats} from "./public/progression.mjs";
import {randomUUID} from "node:crypto";
import {capacity,point} from "./public/data.mjs";
const utility=["meteor","hole","ash","freeze","death","rift","chain","greed","overload","cleanse","ward"];
async function wait(fn,label,ms=12000){
 const until=Date.now()+ms;
 for(;Date.now()<until;){if(fn())return;await sleep(15);}
 throw Error("timeout "+label);
}
function peer(ws,profile=createProfile(randomUUID(),"Tester")){
 const p={ws,profile,errors:[],serial:0,events:new Map(),duplicates:0,seenFX:new Map(),send:m=>ws.send(JSON.stringify(m))};
 ws.on("message",raw=>{
  const m=decode(JSON.parse(raw));
  if(m.op==="snapshot"){
   p.frame=m;p.send({op:"received",seq:m.seq});
   const i=p.session?.i,c=m.s?.career?.[i];
   if(c?.seq)applyReceipt(p.profile,{id:m.matchId,map:m.map,d:m.difficulty,n:m.s.talents[i],c,mode:"curse",party:m.s.n,curse:m.s.curseCareer[i]});
   for(const e of m.s?.curse?.combatEvents??[]){
    // Journal rows may be present in many coalesced frames; receiver de-duplicates by ID.
    if(p.events.has(e.id)){assert.deepEqual(p.events.get(e.id),e);p.duplicates++;}
    else p.events.set(e.id,e);
   }
   for(const f of m.s?.curse?.spells?.fx??[])p.seenFX.set(f.id,f);
  }else if(m.op==="welcome")p.session=m;else if(m.op==="error")p.errors.push(m.message);
 });
 p.act=(op,data={})=>p.send({op,opId:++p.serial,matchId:p.frame.matchId,...data});
 return p;
}
const results=[];
for(const n of [1,2,3,4]){
 const server=await authority(n===1?1:4),host=peer(server.local()),group=[host];
 async function join(token,profile){
  const p=peer(dial("127.0.0.1",server.port),profile);await once(p.ws,"open");
  p.send({op:"join",wire:wireVersion,code:host.session.code,name:"Tester",...(token?{token}:{})});
  await wait(()=>p.session&&p.frame,"guest");return p;
 }
 try{
  await once(host.ws,"open");host.send({op:"create",wire:wireVersion,n:n===1?1:4,map:"south-study",mode:"curse",name:"Host"});
  await wait(()=>host.session&&host.frame,"host");
  for(let i=1;i<n;i++)group.push(await join());
  for(const p of group.slice(1))p.send({op:"clientReady"});
  await wait(()=>host.frame.players.every(x=>x.ready),"ready");
  host.send({op:"start"});
  await wait(()=>group.every(p=>p.frame?.s?.sync),"start");
  for(const p of group)p.send({op:"startAck",matchId:p.frame.matchId});
  await wait(()=>group.every(p=>!p.frame.s.sync),"sync");
  for(const p of group){
   const i=p.session.i;
   const options=p.frame.s.curse.spells.draft.players[i].cards;
   // Every 3-card draft necessarily includes at least one non-distortion spell.
   const chosen=utility.map(id=>options.find(c=>c.id===id)).find(Boolean);
   assert(chosen);
   p.act("cursePick",{wave:0,card:chosen.id});
   p.spell=chosen.id;
  }
  await wait(()=>group.every(p=>p.frame.s.curse.spells.players.every(x=>x.normal.length===1)),"spell chosen");
  for(const p of group){
   const i=p.session.i;
   p.act("build",{id:capacity*p.frame.s.gates[i],k:0});
  }
  await wait(()=>Object.keys(host.frame.s.built).length===n,"placed towers");
  host.act("wave");
  await wait(()=>group.every(p=>p.frame.s.phase==="fight"&&p.frame.s.units.length),"spawned enemies");
  for(const p of group){
   const i=p.session.i,s=p.frame.s;
   const u=s.units.find(v=>v.i===i&&!v.hidden)??s.units.find(v=>!v.hidden);
   assert(u);
   const t=Object.values(s.built).find(v=>v.i===i);
   const pos=["cleanse","overload"].includes(p.spell)?t.pos:u.pos;
   p.act("curseCast",{slot:0,pos,target:u.id});
  }
  await wait(()=>group.every(p=>p.frame.s.curse.spells.players.every(x=>x.normal[0].readyAt>p.frame.s.elapsed)),"cast acknowledged across peers");
  const castReady=host.frame.s.curse.spells.players.map(x=>x.normal[0].readyAt);
  for(const p of group)for(let i=0;i<n;i++)assert.equal(p.frame.s.curse.spells.players[i].normal[0].readyAt,castReady[i]);
  await wait(()=>group.every(p=>p.seenFX.size>0),"spell effects across peers");
  const fxOwners=new Set([...host.seenFX.values()].filter(f=>f.kind==="cast").map(f=>f.owner));
  assert.equal(fxOwners.size,n);
  host.act("pause");
  await wait(()=>group.every(p=>p.frame.s.paused),"pause all");
  const pausedAt=host.frame.s.elapsed;
  const oldSnapshot=host.frame.s.curse.spells.players.map(x=>x.normal[0].readyAt);
  await sleep(850);
  assert.equal(host.frame.s.elapsed,pausedAt);
  if(n>1){
   const old=group.at(-1),i=old.session.i,token=old.session.token;
   const cooldown=old.frame.s.curse.spells.players[i].normal[0];
   const zones=host.frame.s.curse.spells.zones;
   const combat=host.frame.s.curse.combatEvents;
   old.ws.close();await wait(()=>host.frame.s.offline&(1<<i),"offline");
   const restored=await join(token,old.profile);
   assert.deepEqual(restored.frame.s.curse.spells.players[i].normal[0],cooldown);
   assert.deepEqual(restored.frame.s.curse.spells.zones,zones);
   assert.deepEqual(restored.frame.s.curse.combatEvents,combat);
   assert.equal(restored.frame.s.elapsed,pausedAt);
   group[group.length-1]=restored;
  }
  host.act("pause");await wait(()=>group.every(p=>!p.frame.s.paused),"resume all");
  await wait(()=>host.frame.s.elapsed>pausedAt+.3,"resumed game clock");
  assert.deepEqual(host.frame.s.curse.spells.players.map(x=>x.normal[0].readyAt),oldSnapshot);
  // Actual combat journal travels in full snapshots. A tower or damage spell
  // will produce a health-damage or immune event when enemy enters range.
  await wait(()=>group.every(p=>p.events.size>0),"journal across LAN clients",45000);
  // A deliberate resync during the published lifetime must repeat immutable rows
  // with the same ID, rather than emit a second identity or change the amount.
  for(const p of group)p.send({op:"resync"});
  await wait(()=>group.every(p=>p.duplicates>0),"coalesced/resync journal dedupe",10000);
  const ownerSet=new Set([...host.events.values()].map(e=>e.owner));
  assert([...ownerSet].every(i=>Number.isInteger(i)&&i>=0&&i<n));
  const shared=[...host.events.keys()].filter(id=>group.every(p=>p.events.has(id)));
  assert(shared.length,"no common event IDs");
  for(const id of shared)for(const p of group)assert.deepEqual(p.events.get(id),host.events.get(id));
  await wait(()=>group.every(p=>profileStats(p.profile).built===1),"commissioned towers received in each personal profile",18000);
  for(const p of group){
    const c=p.frame.s.career[p.session.i],st=profileStats(p.profile);
    assert.equal(st.npc,c.normal+c.elite);
    assert.equal(st.built,c.built);assert.equal(st.earned,c.earned);
    assert.equal(st.boss,c.boss);assert.equal(st.matches,1);
    assert.equal(p.profile.stats.npc,0);
    const before=structuredClone(st);
    assert.equal(applyReceipt(p.profile,{id:p.frame.matchId,map:p.frame.map,d:p.frame.difficulty,n:p.frame.s.talents[p.session.i],c,mode:"curse",party:p.frame.s.n,curse:p.frame.s.curseCareer[p.session.i]}),undefined);
    assert.deepEqual(profileStats(p.profile),before);
  }
  console.log("Talent credits over actual LAN: each seat earned, commissioned, kills match host; replay/reconnect without double credit",n);
  results.push({n,spells:group.map(p=>p.frame.s.curse.spells.players[p.session.i].normal[0].id),commonEvents:shared.length,coalescedJournalRows:host.duplicates,fxOwners:fxOwners.size,reconnected:n>1});
  console.log("Combat juice LAN PASS",n,JSON.stringify(results.at(-1)));
 }finally{server.stop()}
}
console.log("COMBAT_JUICE_LAN_PASS "+JSON.stringify(results));
