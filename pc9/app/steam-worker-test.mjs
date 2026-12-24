import assert from "node:assert/strict";
import {Worker} from "node:worker_threads";
import {setTimeout as delay} from "node:timers/promises";
const host="76561198000000011",guest="76561198000000012",lobby="109775240000000123",nodes=new Map();
let packets=0;
const wait=async(fn,label)=>{let end=Date.now()+9000;while(Date.now()<end){const res=fn();if(res)return res;await delay(20);}throw Error(label);};
function worker(id){
 const w=new Worker(new URL("./client.mjs",import.meta.url)),state={w,frames:[],messages:[],id};
 nodes.set(id,state);
 w.on("message",m=>{
  if(m.type==="steamSend"){packets++;const target=nodes.get(m.peer);target?.w.postMessage({type:"steamPacket",peer:id,bytes:m.bytes});return;}
  state.messages.push(m);
  if(m.type==="frame"){state.frames.push(m.frame);w.postMessage({type:"drawn",generation:m.generation,applied:true});}
 });
 w.postMessage({type:"init"});return state;
}
const a=worker(host),b=worker(guest),latest=s=>s.frames.at(-1);
const action=(s,op,args={})=>s.w.postMessage({type:"action",action:{op,matchId:latest(s)?.matchId,...args}});
try{
 await wait(()=>a.messages.some(m=>m.type==="idle")&&b.messages.some(m=>m.type==="idle"),"worker idle");
 action(a,"create",{n:2,name:"Host",steam:{role:"host",owner:host,lobby,n:2,map:"duo",mode:"classic",difficulty:"normal"}});
 const r=await wait(()=>latest(a)?.steam&&latest(a),"Steam host lobby");
 assert(r.lan);assert.equal(r.map,"duo");assert.equal(r.players.length,1);
 action(b,"join",{code:r.code,name:"Guest",steam:{role:"guest",owner:host,lobby,n:2,code:r.code,map:"duo",mode:"classic",difficulty:"normal"}});
 await wait(()=>latest(a)?.players?.length===2&&latest(b)?.players?.length===2,"real worker join");
 action(b,"clientReady");
 await wait(()=>latest(a)?.players.every(p=>p.ready),"guest ready");
 action(a,"start");
 await wait(()=>latest(a)?.s&&!latest(a).s.sync&&latest(b)?.s&&!latest(b).s.sync,"real worker match start");
 const f=latest(b);
 assert.equal(f.s.n,2);assert.equal(f.s.map,"duo");
 action(b,"build",{id:20,k:0,branch:1});
 await wait(()=>latest(a)?.s?.built?.["20"]&&latest(b)?.s?.built?.["20"],"real worker purchase");
 assert.equal(latest(a).s.built["20"].i,1);
 b.w.postMessage({type:"recover"});
 await wait(()=>b.messages.filter(m=>m.type==="welcome").length>=2,"guest reconnect");
 await wait(()=>latest(b)?.s?.built?.["20"],"tower preserved after reconnect");
 assert(packets>9);
 a.w.postMessage({type:"leave"});
 await wait(()=>b.messages.some(m=>m.type==="expired"),"host close");
 assert(!a.messages.some(m=>m.type==="failed")&&!b.messages.some(m=>m.type==="failed"));
 console.log("Full existing client workers via Steam adapter: lobby/create/join, sync, live guest transaction, reconnection and host leave passed; packets",packets);
}finally{await Promise.all([...nodes.values()].map(n=>n.w.terminate()));}
