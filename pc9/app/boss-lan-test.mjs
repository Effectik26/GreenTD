import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {setTimeout as sleep} from 'node:timers/promises';
const peers=[];
async function until(f,why){for(let i=0;i<450;i++){if(f())return;await sleep(20);}throw Error(why);}
function join(name){
 const w=new Worker(new URL('./client.mjs',import.meta.url),{execArgv:['--import',new URL('./boss-lan-fixture.mjs',import.meta.url).href]}),c={w,rec:new Map()};
 c.act=(op,args)=>w.postMessage({type:'action',action:{name,op,matchId:c.frame?.matchId,...args}});
 w.on('message',m=>{
  if(m.type==='frame'){
   c.frame=m.frame;w.postMessage({type:'drawn',generation:m.generation,applied:true});
   for(const x of c.frame.s?.bossEvents??[])c.rec.set(x.id,x);
  }else c[m.type]=m;
 });
 w.postMessage({type:'init'});peers.push(c);return c;
}
try {
 const h=join('Host'),g=join('Guest');
 await until(()=>h.idle&&g.idle,'init');
 h.act('create',{n:2});await until(()=>h.frame,'host');
 const port=+h.welcome.addresses[0].url.split(':')[1];
 g.act('join',{ip:'127.0.0.1',port,code:h.frame.code});
 await until(()=>g.frame,'join');
 g.act('clientReady');await until(()=>h.frame.players.every(p=>p.ready),'ready');
 h.act('start');
 await until(()=>peers.every(c=>c.frame.s?.w===24&&!c.frame.s.sync),'round');
 await until(()=>peers.every(c=>[...c.rec.values()].filter(x=>x.stage==='warning'&&x.skill==='chain').length===2),'two chain warnings');
 await until(()=>peers.every(c=>[...c.rec.values()].filter(x=>x.stage==='cast'&&x.skill==='chain').length===2),'two chain casts');
 assert.deepEqual([...h.rec.values()],[...g.rec.values()]);
 for(const c of peers)for(const cast of [...c.rec.values()].filter(x=>x.stage==='cast')){
  const w=[...c.rec.values()].find(x=>x.stage==='warning'&&x.uid===cast.uid);
  assert.equal(cast.at-w.at,3);assert.deepEqual(cast.targets,w.targets);
  assert(cast.targets.length>=1);
  for(const target of cast.targets){
    const t=Object.values(c.frame.s.built).find(t=>t.uid===target);
    assert.equal(t.disabledUntil,cast.at+5);
  }
 }
 console.log('LAN wire19 PASS: 2 actual clients, same two recorded chain warnings/targets/locations and exact +3s casts, authoritative 5s tower disables');
}finally{await Promise.all(peers.map(c=>c.w.terminate()));}
