import assert from "node:assert/strict"
import {authority} from "./authority.mjs"
import {once} from "node:events"
import {setTimeout as sleep} from "node:timers/promises"
import {wireVersion,decode} from "./public/protocol.mjs"
for(const n of [1,2,3,4]){
 const a=await authority(n)
 try{
  const sock=a.local();const msgs=[]
  const send=obj=>sock.send(JSON.stringify({wire:wireVersion,...obj}))
  sock.on("message",s=>{let m=decode(JSON.parse(s));msgs.push(m);if(m.op==="snapshot")send({op:"received",seq:m.seq})})
  await once(sock,"open")
  async function expect(obj,expected){
   msgs.length=0;send(obj)
   for(let i=0;i<200;i++){let m=msgs.find(x=>x.op===expected);if(m)return m;await sleep(10)}
   throw Error(JSON.stringify([n,obj,expected,msgs.map(x=>x.op)]))
  }
  let cr={op:"create",name:"QA",n}
  for(const patch of [{mode:"unknown"},{wire:81},{wire:82},{wire:83},{difficulty:"siege"},{map:"moonfall"},{map:"demo"},{wire:21},...(n>1?[{map:"solo"}]:[])]){
    await expect({...cr,...patch},"error")
  }
  let r=await expect(cr,"snapshot");assert.equal(r.n,n);assert.equal(r.map,n===1?"solo":"pass");assert.equal(r.mode,"classic")
  await expect({op:"mode",mode:"invalid"},"error")
  await expect({op:"settings",map:r.map,difficulty:"siege"},"error")
  assert.equal((await expect({op:"mode",mode:"curse"},"snapshot")).mode,"curse")
  assert.equal((await expect({op:"mode",mode:"classic"},"snapshot")).mode,"classic")
  await expect({op:"settings",map:n===1?"trio":"solo",difficulty:"easy"},"error")
  console.log(n,"seats: full client / hidden maps / Siege blocked on host; default map",r.map)
 }finally{a.stop()}
}
