import assert from "node:assert/strict";
import { once } from "node:events";
import net from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { authority } from "./authority.mjs";
import { dial } from "./transport.mjs";
import { layouts } from "./public/data.mjs";
import { decode, wireVersion } from "./public/protocol.mjs";

async function wait(fn, label, ms=5000) {
  const end=Date.now()+ms;
  do { if(fn()) return; await sleep(12); } while(Date.now()<end);
  throw Error("timeout "+label);
}

function player(ws) {
  const c={ws,errors:[],serial:0,send:m=>ws.send(JSON.stringify(m))};
  ws.on("message", raw=>{
    const m=decode(JSON.parse(raw));
    if(m.op==="snapshot"){ c.frame=m; c.send({op:"received",seq:m.seq}); }
    else if(m.op==="welcome") c.session=m;
    else if(m.op==="error") c.errors.push(m.message);
  });
  c.act=(op,data={})=>c.send({op,opId:++c.serial,matchId:c.frame.matchId,...data});
  return c;
}

function wrongHandshake(port) {
  return new Promise((resolve,reject)=>{
    const sock=net.connect(port,"127.0.0.1",()=>sock.write("VTD"+(wireVersion-1)+"\n"));
    let answer="";
    sock.on("data",b=>answer+=b);
    sock.on("error",reject);
    sock.on("close",()=>resolve(answer));
    sock.setTimeout(3000,()=>sock.destroy(Error("protocol handshake timeout")));
  });
}

async function play(map,n,hole) {
  const server=await authority(n===1?1:4);
  const group=[];
  async function join(m) {
    const c=player(dial("127.0.0.1",server.port));
    group.push(c);
    await once(c.ws,"open");
    c.send({op:"join",code:group[0].session.code,wire:wireVersion,...m});
    return c;
  }
  let active;
  try {
    const host=player(server.local()); group.push(host);
    await once(host.ws,"open");
    host.send({op:"create",map,n:n===1?1:4,name:"Ведущий",wire:wireVersion});
    await wait(()=>host.frame&&host.session,map+" lobby");
    assert.equal(host.frame.map,map);
    if(map==="south-study"){
      assert.equal(await wrongHandshake(server.port),"VTD"+wireVersion+"\n");
      const nope=await join({name:"Старый",wire:wireVersion-1});
      await wait(()=>nope.errors.length, "obsolete application protocol rejection");
      assert.equal(nope.session,undefined);
      assert.equal(host.frame.players.filter(x=>x.online).length,1);
      nope.ws.close();
      group.pop();
    }
    for(let j=1;j<n;j++){
      const c=await join({name:"Игрок "+j});
      await wait(()=>c.frame&&c.session,map+" guest "+j);
    }
    active=n===1?[host]:[...group];
    if(hole){
      const leave=group[1];
      leave.send({op:"leave"});
      active=active.filter(c=>c!==leave);
      await wait(()=>host.frame.players[1]?.online===false,"real lobby hole");
    }
    const gates=active.map((_,i)=>layouts[map].paths.length-1-i);
    if(n>1){
      for(const c of active)c.send({op:"gate",gate:-1});
      await wait(()=>host.frame.players.every(p=>p.gate===-1),map+" cleared gates");
      for(let i=0;i<active.length;i++)active[i].send({op:"gate",gate:gates[i]});
      await wait(()=>host.frame.players.filter(p=>p.online).every((p,i)=>p.gate===gates[i]),map+" selected gates");
      // Same gate cannot be selected or silently steal ownership.
      const c=active.at(-1);
      c.send({op:"gate",gate:gates[0]});
      await wait(()=>c.errors.length===1,map+" duplicate gate rejection");
      for(const p of active.slice(1))p.send({op:"clientReady"});
    }
    await wait(()=>host.frame.players.filter(p=>p.online).every(p=>p.ready),map+" ready");
    const expectedNames=host.frame.players.filter(p=>p.online).map(p=>p.name);
    host.send({op:"start"});
    await wait(()=>active.every(c=>c.frame?.s?.sync),map+" received synchronized start");
    const matchId=host.frame.matchId;
    for(const [i,c] of active.entries()){
      assert.equal(c.session.i,i);
      assert.deepEqual(c.frame.players.map(p=>p.name),expectedNames);
      assert.deepEqual(c.frame.s.gates,gates);
      assert.equal(c.frame.matchId,matchId);
      c.send({op:"startAck",matchId});
    }
    await wait(()=>active.every(c=>!c.frame?.s?.sync),map+" synchronized ready acknowledgment");
    host.act("wave");
    await wait(()=>active.every(c=>c.frame?.s?.w===1),map+" live wave");
    if(hole){
      const drop=active.at(-1);
      const {i,token}=drop.session;
      drop.ws.close();
      await wait(()=>host.frame.s.offline&(1<<i),"disconnect replicated");
      const bad=await join({token:"wrong-token"});
      await wait(()=>bad.errors.length,"wrong reconnect token rejected");
      assert.equal(bad.session,undefined);
      bad.ws.close();
      const restored=await join({token});
      await wait(()=>restored.session&&restored.frame?.s,"matched token reconnect");
      await wait(()=>(host.frame.s.offline&(1<<i))===0,"offline cleared");
      assert.equal(restored.session.i,i);
      assert.equal(restored.session.token,token);
      assert.equal(restored.frame.matchId,matchId);
      assert.equal(restored.frame.s.w,1);
      assert.deepEqual(restored.frame.s.gates,gates);
      assert.deepEqual(restored.frame.s.gold,host.frame.s.gold);
      assert.deepEqual(restored.frame.players.map(p=>p.name),expectedNames);
    }
    console.log(`Release LAN: ${map} ${active.length}/${n} · gates ${gates.join(",")} · live wave 1${hole?" · vacant seat compaction + reconnect OK":""}`);
  } finally { server.stop(); }
}
for(const [map,field] of Object.entries(layouts))await play(map,field.paths.length,false);
await play("south-study",4,true);
