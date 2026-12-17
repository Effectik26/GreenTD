import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

async function wait(check, ms, label) {
  const until=Date.now()+ms;
  let last;
  do {
    try { const value=await check(); if(value) return value; } catch(e) { last=e; }
    await delay(500);
  } while(Date.now()<until);
  throw new Error("Timed out: "+label,{cause:last});
}

const url=await wait(async()=>{
 const r=await fetch("http://127.0.0.1:9337/json/list",{signal:AbortSignal.timeout(2500)});
 return (await r.json()).find(t=>t.type==="page" && t.url.startsWith("vale://game/"))?.webSocketDebuggerUrl;
},45000,"native window debug endpoint");
const ws=new WebSocket(url);
await new Promise((resolve,reject)=>{
 ws.addEventListener("open",resolve,{once:true});
 ws.addEventListener("error",reject,{once:true});
});
let seq=0;
const pending=new Map(), errors=[];
ws.addEventListener("message",({data})=>{
 const message=JSON.parse(data);
 if(message.id) pending.get(message.id)?.(message);
 if(message.method==="Runtime.exceptionThrown") errors.push(message.params.exceptionDetails?.exception?.description ?? message.params.exceptionDetails?.text);
 if(message.method==="Runtime.consoleAPICalled" && message.params.type==="error") {
  const err=message.params.args.map(a=>a.value ?? a.description).join(" ");
  if(/Three\.WebGLProgram|Amethyst Pass map assets failed|GLTFLoader/i.test(err))errors.push(err);
 }
});
function post(method,params={}) {
 return new Promise((resolve,reject)=>{
  const id=++seq,t=setTimeout(()=>{ pending.delete(id); reject(new Error(method+" did not respond")); },12000);
  pending.set(id,msg=>{
   clearTimeout(t); pending.delete(id);
   if(msg.error)reject(new Error(msg.error.message)); else resolve(msg.result);
  });ws.send(JSON.stringify({id,method,params}));
 });
}
async function js(expression) {
 const r=await post("Runtime.evaluate",{expression,returnByValue:true});
 if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
 return r.result.value;
}
try {
 await post("Runtime.enable");
 await wait(()=>js("!!document.querySelector('[data-a=solo]')"),75000,"main menu");
 await js("document.querySelector('[data-a=solo]').click()");
 await wait(()=>js("!!document.querySelector('#field option[value=amethyst]:not(:disabled)')"),20000,"available map");
 await js("(()=>{const e=document.querySelector('#field');e.value='amethyst';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
 await wait(()=>js("!!document.querySelector('img[src=\"/amethyst.webp\"]') && !document.querySelector('[data-a=start]').disabled"),25000,"Amethyst lobby");
 await js("document.querySelector('[data-a=start]').click()");
 await wait(()=>js("document.querySelector('.landStats')?.textContent.includes('/ 15') && document.querySelector('#map svg polyline')!==null"),90000,"live Amethyst match");
 await wait(()=>js("document.documentElement.dataset.amethystScene==='ready'"),65000,"both scene assets decoded and mounted");
 await delay(4000);
 assert.ok(await js("!document.querySelector('.amethystLoadError') && !!document.querySelector('canvas')"),"Map load failed");
 assert.deepEqual(errors,[]);
 console.log("Windows packaged Amethyst lobby, map start, 15 plots on active lane and both native GLBs decoded and mounted");
} finally { ws.close(); }
