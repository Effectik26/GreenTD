import {mkdir,writeFile} from "node:fs/promises";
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
const moonfall = true;
async function capture(name){
 const result=await post("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false});
 if(!result.data)throw Error("Empty screenshot "+name);
 await writeFile("curse-captures/"+name+".png",Buffer.from(result.data,"base64"));
 console.log("Captured "+name);
}
const curse = true;
const field = moonfall ? "moonfall" : "south-study";
try {
 await post("Runtime.enable");
 await post("Page.enable");
 await mkdir("curse-captures",{recursive:true});
 await post("Emulation.setDeviceMetricsOverride",{width:1600,height:900,deviceScaleFactor:1,mobile:false,screenWidth:1600,screenHeight:900});
 await wait(()=>js("!!document.querySelector('[data-a=solo]')"),75000,"main menu");
 assert.ok(await js("document.title.includes('0.23.17')"), 'Wrong packaged window version');
 await js("document.querySelector('.gateway.book[data-a=book]').click()");
 await wait(()=>js("!!document.querySelector('#worldAtlas:not([hidden])') && document.querySelectorAll('[data-atlas-section]').length===13"),16000,"Atlas catalog in Windows client");
 await js("(()=>{const q=document.querySelector('#worldAtlas input[type=search]');q.value='Вейрон';q.dispatchEvent(new Event('input',{bubbles:true}));})()");
 await wait(()=>js("document.querySelector('#worldAtlas').textContent.includes('Вейрон')"),10000,"Atlas search");
 await js("document.querySelector('[data-atlas-action=close]').click()");
 await js("document.querySelector('[data-a=solo]').click()");
 await wait(()=>js(`!!document.querySelector('#field option[value=${field}]:not(:disabled)')`),20000,"available map");
 await js(`(()=>{const e=document.querySelector('#field');e.value='${field}';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await wait(()=>js(`!!document.querySelector('img[src=\"/${field}.webp\"]') && !document.querySelector('[data-a=start]').disabled`),25000,"Selected map lobby");
 if(curse){
   await js("document.querySelector('[data-curse-mode=curse]').click()");
   await wait(()=>js("document.querySelector('[data-curse-mode=curse]')?.getAttribute('aria-pressed')==='true'"),16000,"Curse lobby mode replicated");
 }
 await js("document.querySelector('[data-a=start]').click()");
 await wait(()=>js(`document.querySelector('.landStats')?.textContent.includes('/ ${moonfall ? 30 : 15}') && document.querySelector('#map svg polyline')!==null`),90000,"live selected map match");
 await wait(()=>js(`document.querySelectorAll('#map svg polyline[stroke-width=".89"]').length===${moonfall ? 1 : 5} && !!document.querySelector('canvas')`),45000,"real routes in the active match");
 if(curse){
   await wait(()=>js("document.querySelectorAll('[data-curse-card]').length===3 && !!document.querySelector('[data-curse-card]:not([disabled])')"),25000,"three real spell draft cards");
   await wait(()=>js("Array.from(document.querySelectorAll('[data-curse-card] img.curse-spell-illustration')).length===3 && Array.from(document.querySelectorAll('[data-curse-card] img.curse-spell-illustration')).every(im=>im.complete&&im.naturalWidth===256)"),15000,"three decoded spell portraits");
   const iconCheck=await post("Runtime.evaluate",{expression:"import('/curse-spell-art.mjs').then(async({spellArtIds,spellPortrait})=>{if(spellArtIds.length!==18)return false;return (await Promise.all(spellArtIds.map(id=>{const im=new Image();im.src=spellPortrait(id);return im.decode().then(()=>im.naturalWidth===256&&im.naturalHeight===256)}))).every(Boolean)})",returnByValue:true,awaitPromise:true});
   assert.equal(iconCheck.result?.value,true,"All 18 packaged spell portraits must decode");
   await delay(500);
   await capture("01-draft-cards");
   await js("document.querySelector('[data-curse-card]').click()");
   await wait(()=>js("!!document.querySelector('[data-curse-confirm]:not([disabled])')"),10000,"draft confirmation enabled");
   await js("document.querySelector('[data-curse-confirm]').click()");
   await wait(()=>js("!document.querySelector('dialog[open] [data-curse-card]') && !!document.querySelector('[data-curse-slot=\"0\"]:not([disabled])')"),16000,"host confirmed spell and live ability slot");
   await wait(()=>js("!!document.querySelector('[data-curse-slot] img.curse-spell-illustration')?.naturalWidth"),10000,"live spell hotbar portrait");
 }

 await delay(800);
 await capture("02-live-spellbar");
 const bounds=await js("(()=>{const r=document.querySelector('[data-curse-slot] img.curse-spell-illustration').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 await post("Input.dispatchMouseEvent",{type:"mouseMoved",x:bounds.x,y:bounds.y});
 await delay(400);await capture("03-spell-tooltip");
 await js("document.querySelector('.atlas-match-trigger[data-a=book]').click()");
 await wait(()=>js("!!document.querySelector('#worldAtlas:not([hidden])')"),15000,"Atlas open");
 await js("document.querySelector('[data-atlas-section=curse-mode]').click()");
 await js("document.querySelector('[data-atlas-entry=\"curse-mode:spell-meteor\"]').click()");
 await wait(()=>js("!!document.querySelector('.atlas-detail-head img')?.naturalWidth"),10000,"Atlas spell portrait");
 await delay(350);await capture("04-spell-atlas");
 assert.deepEqual(errors,[]);
} finally {ws.close()}
