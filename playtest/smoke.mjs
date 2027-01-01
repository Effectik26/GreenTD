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
  if(/Three\.WebGLProgram|WebGLRenderer|GLTFLoader/i.test(err))errors.push(err);
 }
});
function post(method,params={}) {
 return new Promise((resolve,reject)=>{
  const id=++seq,t=setTimeout(()=>{ pending.delete(id); reject(new Error(method+" did not respond")); },40000);
  pending.set(id,msg=>{
   clearTimeout(t); pending.delete(id);
   if(msg.error)reject(new Error(msg.error.message)); else resolve(msg.result);
  });ws.send(JSON.stringify({id,method,params}));
 });
}
async function js(expression) {
 const r=await post("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
 if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
 return r.result.value;
}
try {
 await post('Runtime.enable');
 await wait(()=>js("!!document.querySelector('.gateway.solo')"),75000,'boot');
 await wait(()=>js("document.querySelector('#crystal-loading')?.hidden && document.querySelector('#crystal-loading').dataset.result==='ready'"),45000,"loading screen released menu");
 const crystal=await js("fetch('/crystal.flac').then(r=>r.arrayBuffer()).then(data=>new OfflineAudioContext(2,1,48000).decodeAudioData(data)).then(b=>[b.numberOfChannels,b.sampleRate,b.length])");
 assert.deepEqual(crystal,[2,48000,1296000],"Crystal lossless stereo");
 console.log("Crystal start and lossless stereo decode passed");
 assert.equal(await js("document.title"),"VOIDWARD TD Playtest · 0.24.3 · PT2.6 Gold Vein");
 for (const name of ['spell-hd','battle-stereo','throne-fall']) {
   const channels=await js(`fetch('/${name}.ogg').then(r=>r.arrayBuffer()).then(b=>new OfflineAudioContext(2,1,48000).decodeAudioData(b)).then(b=>b.numberOfChannels)`);
   assert.equal(channels,2);
 }
 await js(`document.querySelector('[data-a="book"]').click()`);
 await wait(()=>js(`!!document.querySelector('[data-atlas-entry="towers:tower-chaos"]')`),20000,'Chaos entry');
 await js(`document.querySelector('[data-atlas-entry="towers:tower-chaos"]').click()`);
 await wait(()=>js(`document.querySelector('#worldAtlas .atlas-detail img')?.naturalWidth>0 && !!document.querySelector('#atlas-preview-frame')`),20000,'Chaos portrait and 3D view');
 await wait(()=>js("document.documentElement.dataset.citadel==='ready'"),30000,'Citadel GLB');
 assert.equal(await js(`(async()=>{
   const select=document.querySelector('#worldAtlas [data-atlas-clip]');
   select.value="attack"; select.dispatchEvent(new Event("change",{bubbles:true}));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
   return select.value;
 })()`),"attack");
 await js(`document.querySelector('[data-atlas-entry="towers:tower-8"]').click()`);
 for(const [index,variant] of [0,1,2,5,3,6,4,7].entries()){
   await js(`(()=>{const select=document.querySelector('#worldAtlas [data-atlas-variant]');select.value="${index}";select.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
   await wait(()=>js(`document.documentElement.dataset.vein==="${variant}"`),20000,'Gold Vein '+variant);
 }
 console.log("Gold Vein ranks I–V and both branches passed");
 await js(`document.querySelector('#worldAtlas .atlas-close').click()`);
 console.log("Heart of Chaos atlas, portrait and attack selector passed");
 await js("document.querySelector('.gateway.solo').click()");
 await wait(()=>js("!!document.querySelector('#field')"),30000,'solo lobby');
 assert.deepEqual(await js("Array.from(document.querySelectorAll('#difficulty option'),o=>o.value)"),['easy','normal','hard']);
 await js("document.querySelector('[data-curse-mode=curse]').click()");
 await wait(()=>js("!!document.querySelector('[data-curse-mode=curse][aria-pressed=true]')"),30000,'Curse selected');
 await js("document.querySelector('[data-a=start]').click()");
 await wait(()=>js("!!document.querySelector('.curse-draft-card')"),60000,'spell draft');
 await wait(()=>js("document.querySelector('#crystal-loading')?.hidden && document.querySelector('#crystal-loading').dataset.scene==='solo' && document.querySelector('#crystal-loading').dataset.result==='ready'"),35000,"loading screen released match");
 const loadingSummary=await js("document.querySelector('#crystal-loading').shadowRoot.querySelector('#land .stats').textContent");
 assert.ok(loadingSummary.includes('10'),"Match-specific wave count");
 console.log("Crystal solo loading screen passed",loadingSummary);
 await js("document.querySelector('.curse-draft-card').click()");
 await js("document.querySelector('[data-curse-confirm]').click()");
 await wait(()=>js("!!document.querySelector('.moonHUD') && /1\\s*\\/\\s*10/.test(document.querySelector('.waveTag')?.innerText)"),60000,'wave 1 / 10');
 await delay(1500);
 assert.deepEqual(errors,[]);
 console.log('Playtest Windows boot, stereo decode, difficulties, draft and 10-wave HUD passed');
} finally {ws.close()}
