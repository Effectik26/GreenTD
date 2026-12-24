// Chromium uses the real browser app and the real Node match client with a
// narrow IPC shim. This is not a packaged Windows smoke test.
import assert from "node:assert/strict";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { createProfile,edit,loadout,cap,applyReceipt } from "./public/progression.mjs";
import {execFileSync} from "node:child_process";
import {randomUUID} from "node:crypto";
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".woff2":"font/woff2",".ogg":"audio/ogg",".webp":"image/webp",".glb":"model/gltf-binary",".png":"image/png"};
const publicDir=fileURLToPath(new URL("./public/",import.meta.url));
const profile=createProfile(randomUUID(),"Профиль");profile.xp=1250;
// Optional control serves the original RC2 renderer files on the exact same
// test machine. The regression itself runs normally against the working tree.
const baseline=process.env.NAV_BASELINE;
const originals=new Map(baseline?["scene.mjs","front.css","atlas-ui.mjs","app.mjs","profile-ui.mjs","talent-tree-ui.mjs"].map(file=>["/"+file,execFileSync("git",["show",baseline+":pc9/app/public/"+file])]):[]);
const srv=createServer(async(req,res)=>{try{let p=join(publicDir,decodeURIComponent(new URL(req.url,"http://local").pathname));const original=originals.get(new URL(req.url,"http://local").pathname);if(original){res.setHeader("Content-Type",mime[extname(p)]);res.end(original);return;}const info=await stat(p);if(info.isDirectory())p=join(p,"index.html");res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
let br,worker,errors=[],events=[];
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage","--mute-audio"]});
 const page=await br.newPage({viewport:{width:1920,height:1080}});
 page.setDefaultTimeout(30000);
 page.on("pageerror",e=>{errors.push(e.message);console.log("page error",e.message);});
 const startWorker=()=>{
   const current=worker=new Worker(new URL("./client.mjs",import.meta.url));
   current.on("message",m=>{
     if(current!==worker)return;
     if(m.type==="progress"){const fresh=applyReceipt(profile,m.receipt);if(fresh)page.evaluate(m=>window._testListen?.(m),{type:"profile",profile,fresh}).catch(()=>{});return;}
     if(["left","expired"].includes(m.type)){worker=null;void current.terminate();}
     events.push(m.type);page.evaluate(m=>window._testListen?.(m),m).catch(()=>{});
   });
 };
 await page.exposeFunction("testSend",m=>{
   if(m.type==="init"&&!worker)startWorker();
   if(m.type==="action"&&["create","join"].includes(m.action.op))m.action.profile=loadout(profile);
   worker?.postMessage(m);
 });
 await page.exposeFunction("testProfile",(op,arg)=>{if(op==="init")return {profile,message:""};edit(profile,op,arg);worker?.postMessage({type:"profileLoadout",profile:loadout(profile)});return profile;});
 await page.addInitScript(({profile})=>{localStorage.valeBackdrop="still";localStorage.valeQuality="0";localStorage.valeSound="off";window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};},{profile});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");


 const home=page.locator(".gateway.solo");await home.waitFor();
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(500);
 const idle=await page.evaluate(async()=>{const canvas=document.querySelector("canvas");let mutations=0;const obs=new MutationObserver(xs=>mutations+=xs.length);obs.observe(canvas,{attributes:true,attributeFilter:["hidden"]});await new Promise(r=>setTimeout(r,600));obs.disconnect();return mutations});
 console.log("idle canvas hidden mutations / 600ms:",idle);
 if(!baseline)assert.equal(idle,0,"Title RAF must never toggle hidden canvas");
 await page.evaluate(()=>{window.navPerf=[];window.navLong=[];let record;new PerformanceObserver(l=>window.navLong.push(...l.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({entryTypes:["longtask"]});document.addEventListener("click",e=>{
  const start=performance.now();record={name:e.target.closest("button")?.dataset.a,start};
  const snap=record;
  requestAnimationFrame(()=>{const children=document.querySelector("#ui")?.firstElementChild;const a=children?.getAnimations().map(v=>({duration:v.effect.getTiming().duration,name:v.animationName}));requestAnimationFrame(()=>window.navPerf.push({...snap,frameMs:performance.now()-start,animation:a}));});
 },{capture:true});document.addEventListener("click",()=>{if(record)record.handlerMs=performance.now()-record.start;});});
 const records=[];
 async function click(a,b,label){
  await page.locator(a).first().waitFor();
  const count=await page.evaluate(()=>window.navPerf.length);
  await page.locator(a).first().click();
  await page.locator(b).first().waitFor();
  await page.waitForFunction(count=>window.navPerf.length>count,count);
  const rec=await page.evaluate(()=>window.navPerf.at(-1));records.push({label,...rec});
  console.log(JSON.stringify({label,handlerMs:rec.handlerMs,frameMs:rec.frameMs,animation:rec.animation}));
 }
 for(let j=0;j<2;j++){
  await click(".gateway.options","#graphics","options");
  await click(".returnBtn",".gateway.options","return");
  const language=page.locator("#voidwardLanguage");
  await language.selectOption(j?"ru":"en");
  assert.equal(await language.inputValue(),j?"ru":"en");
  await click(".gateway.profile",".nt-profile","talents");
  await click('[data-tree-action=tab][data-value=achievements]',".ac-list","achievements");
  await page.evaluate(j=>{window.initialList=document.querySelector(".ac-list");window.initialRow=document.querySelectorAll(".ac-entry-hit")[j+1];},j);
  const target=page.locator(".ac-entry-hit").nth(j+1);await target.scrollIntoViewIfNeeded();
  const id=await target.getAttribute("data-tree-id");
  await click('[data-tree-action=achSelect][data-tree-id="'+id+'"]',".ac-side-scroll","ach-select");
  assert.equal(await target.getAttribute("aria-pressed"),"true");
  assert.equal(await page.locator(".ac-detail h2").textContent(),await target.locator("h3").textContent());
  if(!baseline)assert(await page.evaluate(j=>window.initialList===document.querySelector(".ac-list")&&window.initialRow===document.querySelectorAll(".ac-entry-hit")[j+1],j),"Inspecting one achievement must not replace collection/row DOM");
  await click('[data-tree-action=tab][data-value=talents]',".nt-branch","talents-tab");
  await click('[data-a=return]',".gateway.profile","return-profile");
  await click(".gateway.book","#worldAtlas:not([hidden])","atlas");
  await click(".atlas-close",".gateway.book","atlas-close");
  await click(".gateway.coop","[data-a=create]","coop");
  await click("[data-a=create]","#field","create-lobby");
  await click(".lobby [data-a=exit]","#exitPanel[open]","leave-coop-lobby");
  await click("#exitPanel .end",".gateway.solo","confirm-coop-exit");
  await click(".gateway.solo","#field","solo-lobby");
  await click(".lobby [data-a=exit]",".gateway.solo","leave-lobby");
 }
 if(!baseline)for(const rec of records)for(const a of rec.animation??[])if(a.name==="veilOpen")assert(a.duration<=100,"No long opaque navigation animation");
 console.log("longtasks:",JSON.stringify(await page.evaluate(()=>window.navLong)));
 assert.deepEqual(errors,[]);
}finally{await worker?.terminate();await br?.close();srv.close();}
