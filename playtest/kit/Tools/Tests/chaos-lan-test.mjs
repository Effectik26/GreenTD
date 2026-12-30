// This module runs only inside the temporary copy created by Tools/Test.
// Inject a deterministic late-wave fixture into that copy, outside Content.
import {readFileSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {dial} from './transport.mjs'
import {wireVersion,decode} from './public/protocol.mjs'
const source=readFileSync('./authority.mjs','utf8').replace('r.s.sync = true;',`
    r.s.w=12;
    r.s.gold.fill(4000);
    r.s.crystals.fill(12);
    for(const [i,g] of r.s.gates.entries()){
      for(let j=0;j<5;j++){
        if(!command(r.s,i,{op:j?"up":"build",id:g*20,k:3,branch:1}))throw Error("fixture");
      }
    }
    r.s.sync=true;
`);
writeFileSync('./fixture-authority.mjs',source)
const {authority}=await import('./fixture-authority.mjs')
async function wait(fn,msg){
 for(let i=0;i<500;i++){if(fn())return;await sleep(12)}
 throw Error(msg);
}
function peer(ws){
 const p={ws,errors:[],serial:0,send:m=>ws.send(JSON.stringify(m))};
 ws.on("message",raw=>{
  const m=decode(JSON.parse(raw));
  if(m.op==="snapshot"){
    p.frame=m;p.send({op:"received",seq:m.seq});
  }else if(m.op==="purchase"){
    p.receipt=m;p.send({op:'received',seq:m.seq});
  }else if(m.op==="welcome")p.session=m;
  else if(m.op==="error")p.errors.push(m.message);
 });
 p.act=(id,uid)=>p.send({op:"ascend",opId:++p.serial,matchId:p.frame.matchId,id,uid});
 return p;
}
const server=await authority(4),host=peer(server.local());
try{
 await once(host.ws,"open");
 host.send({op:'create',wire:wireVersion,n:4,map:'pass',mode:'classic',name:'Host'});
 await wait(()=>host.session&&host.frame,'host');
 const guest=peer(dial('127.0.0.1',server.port));
 await once(guest.ws,'open');
 guest.send({op:'join',wire:wireVersion,code:host.session.code,name:'Guest'});
 await wait(()=>guest.frame&&guest.session,'join');
 guest.send({op:'clientReady'});
 await wait(()=>host.frame.players.length===2&&host.frame.players.every(q=>q.ready),'ready');
 host.send({op:'start'});
 const peers=[host,guest];
 await wait(()=>peers.every(q=>q.frame.s?.sync),'start');
 for(const p of peers)p.send({op:'startAck',matchId:p.frame.matchId});
 await wait(()=>peers.every(q=>!q.frame.s.sync),'sync');
 const [a,b]=host.frame.s.gates.map(g=>g*20);
 const {built,gold,crystals}=host.frame.s;
 guest.act(a,built[a].uid);
 await wait(()=>guest.errors.length,'guest ownership');
 guest.act(b,built[b].uid);
 await wait(()=>peers.every(p=>p.receipt?.edits[b]?.chaos||p.frame.s.built[b].chaos),'replication');
 for(const p of peers){
  if(p.receipt?.edits[b]){
    assert.equal(p.receipt.fields.gold[1],gold[1]-1250);
    assert.equal(p.receipt.fields.crystals[1],crystals[1]-5);
    assert.equal(p.receipt.edits[b].charge,0);
  }
  p.send({op:'resync'});
 }
 await wait(()=>peers.every(p=>p.frame.s.built[b].chaos),'snapshot');
 for(const p of peers){
  assert.deepEqual(p.frame.s.gold,[gold[0],gold[1]-1250]);
  assert.deepEqual(p.frame.s.crystals,[crystals[0],crystals[1]-5]);
  assert(!p.frame.s.built[a].chaos);
 }
 console.log('Chaos LAN ownership, purchase and resync PASS');
}finally{server.stop()}
