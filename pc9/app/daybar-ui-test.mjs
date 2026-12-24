import assert from "node:assert/strict";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { randomUUID } from "node:crypto";
const base=fileURLToPath(new URL(".",import.meta.url));
const {createProfile,edit,loadout,applyReceipt}=await import(base+"/public/progression.mjs");
const {layouts,point,distance,strideOf}=await import(base+"/public/data.mjs");
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".woff2":"font/woff2",".ogg":"audio/ogg",".webp":"image/webp",".glb":"model/gltf-binary",".png":"image/png"};
const srv=createServer(async(req,res)=>{try{let url=decodeURIComponent(new URL(req.url,"http://local").pathname);let p=join(base+"/public",url);let info=await stat(p);if(info.isDirectory())p=join(p,"index.html");res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
let br,worker,latest,errors=[];
try{
 const profile=createProfile(randomUUID(),"Тестер");
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage","--mute-audio","--no-zygote","--single-process"]});
 const page=await br.newPage({viewport:{width:1280,height:720}});page.setDefaultTimeout(50000);
 page.on("pageerror",e=>{errors.push(e.message);console.log("page error",e.message)});
 const startWorker=()=>{
   const current=worker=new Worker(base+"/client.mjs");latest=null;
   current.on("message",m=>{if(current!==worker)return;
    if(m.type==="frame")latest=m.frame;
    if(m.type==="progress"){const fresh=applyReceipt(profile,m.receipt);if(fresh)page.evaluate(m=>window._testListen?.(m),{type:"profile",profile,fresh}).catch(()=>{});return}
    if(["left","expired"].includes(m.type)){worker=null;void current.terminate()}
    page.evaluate(m=>window._testListen?.(m),m).catch(()=>{})
   });
 };
 await page.exposeFunction("testSend",m=>{if(m.type==="init"&&!worker)startWorker();if(m.type==="action"&&["create","join"].includes(m.action.op))m.action.profile=loadout(profile);worker?.postMessage(m)});
 await page.exposeFunction("testProfile",(op,arg)=>{if(op==="init")return{profile,message:""};edit(profile,op,arg);worker?.postMessage({type:"profileLoadout",profile:loadout(profile)});return profile});
 await page.addInitScript(()=>{localStorage.valeBackdrop="still";localStorage.valeQuality="0";localStorage.valeSound="off";localStorage.valeLanguage="ru";window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}}});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");
 await page.locator(".gateway.solo").click();await page.locator("#field").selectOption("south-study");
 const start=page.locator("[data-a=start]");if(await start.isDisabled())await page.locator(".station:not(:disabled)").first().click();
 await start.click();
 await page.locator(".solar.day").waitFor();
 const action=(op,opts={})=>worker.postMessage({type:"action",action:{op,name:"Тестер",matchId:latest.matchId,...opts}});
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async(fn,ms=30000)=>{const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await delay(200)}throw Error("state timeout:"+JSON.stringify({phase:latest?.s?.phase, built:latest?.s?.built}))};
 await until(()=>!!latest?.s);
 const fixture=await page.evaluate(async()=>{
  const {dial,updateDial}=await import("/sky-ui.mjs");
  const box=document.createElement("div");
  const s={elapsed:96,phase:"prep",w:1,n:1,weather:{health:.97},units:[],left:0};
  box.innerHTML=dial(s,0);
  const before=box.querySelector("i").style.transform;
  updateDial(box,s);
  const after=box.querySelector("i").style.transform;
  const original=box.querySelector(".solar").dataset.solarKey;
  box.innerHTML=dial({...s,elapsed:242},0);
  const transition=box.querySelector("i").style.transform;
  return {before,after,transition,phase:box.querySelector(".solar").className,keyChanged:original!==box.querySelector(".solar").dataset.solarKey}
 });
 console.log("Inline baseline/phase values",fixture);
 await page.evaluate(()=>{window._solar=document.querySelector(".solar");window._bar=window._solar.querySelector("i");window._barChanges=[];let previous=window._solar;const observer=new MutationObserver(()=>{const current=document.querySelector(".solar");if(current&&current!==previous){window._barChanges.push({now:performance.now(),phase:current.className,progress:current.querySelector("i").style.transform});previous=current}});observer.observe(document.querySelector("#ui"),{childList:true,subtree:true});});
 // Actual worker: build, start wave, then observe kills/gold updates with selected tower.
 const s=latest.s,gate=s.gates[0],pads=layouts[s.map].pads[gate];
 const choices=pads.slice(0,Math.min(8,pads.length)).map((p,id)=>({id:id+gate*strideOf(s.map),p,d:Math.min(...Array.from({length:55},(_,j)=>{const pt=point(gate,j*.45,s.map);return pt?distance(p,pt):1000}))})).sort((a,b)=>a.d-b.d);
 action("build",{id:choices[0].id,k:0});await until(()=>Object.values(latest.s.built).length>0);
 const xy=await page.evaluate(async p=>(await import("/scene.mjs")).projectGround(p,0.26),choices[0].p);
 await page.mouse.click(...xy);
 await delay(1500);
 const selected=await page.locator(".commands #towerCard,#towerCard").count();
 const phaseBefore=latest.s.phase;action("wave");
 await until(()=>latest.s.phase==="fight");
 await delay(7000);
 const result=await page.evaluate(()=>({same:document.querySelector(".solar")===window._solar,barSame:document.querySelector(".solar i")===window._bar,changes:window._barChanges,transform:document.querySelector(".solar i").style.transform,clock:document.querySelector(".solar time").textContent}));
 console.log(JSON.stringify({phaseBefore,selected,fixture,result,errors}));
 assert.equal(errors.length,0);
 assert.equal(selected,1);assert.equal(fixture.before,"scaleX(0.4)");assert.equal(fixture.after,"scaleX(0.4)");assert.equal(fixture.phase,"solar night");assert(fixture.keyChanged);assert(result.same);assert(result.barSame);assert.equal(result.changes.length,0);
}finally{await worker?.terminate();await br?.close();srv.close()}
