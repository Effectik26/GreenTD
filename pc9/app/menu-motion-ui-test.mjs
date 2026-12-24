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
import {randomUUID} from "node:crypto";
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".woff2":"font/woff2",".ogg":"audio/ogg",".webp":"image/webp",".glb":"model/gltf-binary",".png":"image/png"};
const publicDir=fileURLToPath(new URL("./public/",import.meta.url));
const profile=createProfile(randomUUID(),"Test");profile.xp=1250;
const srv=createServer(async(req,res)=>{try{let p=join(publicDir,decodeURIComponent(new URL(req.url,"http://local").pathname));const info=await stat(p);if(info.isDirectory())p=join(p,"index.html");res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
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
 await page.addInitScript(({profile})=>{localStorage.valeBackdrop="on";localStorage.valeQuality="0";localStorage.valeSound="off";window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};},{profile});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");

 const home=page.locator(".gateway.solo");await home.waitFor();
 const animationState=()=>page.evaluate(()=>({
  mode:document.querySelector(".voidward-haven")?.dataset.motion,
  display:getComputedStyle(document.querySelector(".voidward-atmosphere")).display,
  count:document.getAnimations().filter(a=>a.effect?.target?.closest?.(".voidward-atmosphere")).length,
  orbit:getComputedStyle(document.querySelector(".void-portal-arcs")).transform,
  opacity:getComputedStyle(document.querySelector(".void-portal-glow")).opacity,
  pointer:getComputedStyle(document.querySelector(".void-scene-fx")).pointerEvents,
  rect:document.querySelector(".void-scene-fx").getBoundingClientRect().toJSON()
 }));
 const start=await animationState();assert.equal(start.mode,"on");assert(start.display!=="none");
 assert(start.count>=28);assert.equal(start.pointer,"none");
 await page.waitForFunction(({orbit,opacity})=>getComputedStyle(document.querySelector(".void-portal-arcs")).transform!==orbit&&getComputedStyle(document.querySelector(".void-portal-glow")).opacity!==opacity,start,{timeout:20000});const after=await animationState();assert.notEqual(start.orbit,after.orbit);assert.notEqual(start.opacity,after.opacity);
 console.log("Animated menu layers:",after.count);
 for(const [w,h] of [[1920,1080],[1280,720],[1024,768]]){
   await page.setViewportSize({width:w,height:h});await page.evaluate(()=>document.fonts.ready);
   const {rect}=await animationState();assert(rect.width>=w-2&&rect.height>=h-2&&Math.abs(rect.width/rect.height-1672/941)<.008);
   assert(await page.locator(".gateway.solo").isVisible());if(w===1920&&process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+"/VOIDWARD-RC3-live-menu.png"});
 }
 await page.setViewportSize({width:1280,height:720});
 if(process.env.MOTION_FRAMES){
   // Sample the actual compositor scene at a fixed timestamp offset.
   const folder=process.env.MOTION_FRAMES;
   for(let i=0;i<30;i++){
     await page.evaluate(t=>{document.getAnimations().filter(a=>a.effect?.target?.closest?.(".voidward-atmosphere")).forEach(a=>{a.pause();a.currentTime=t;});},i*180);
     await page.screenshot({path:folder+"/frame-"+String(i).padStart(3,"0")+".png"});
   }
   await page.evaluate(()=>document.getAnimations().forEach(a=>a.play()));
 }
 await page.locator(".gateway.options").click();
 await page.locator("#menuFX").selectOption("still");
 await page.locator(".returnBtn").click();await home.waitFor();
 const still=await animationState();assert.equal(still.mode,"still");assert.equal(still.display,"none");assert.equal(still.count,0);
 await page.locator(".gateway.options").click();
 await page.locator("#menuFX").selectOption("on");
 await page.locator(".returnBtn").click();await home.waitFor();
 assert.equal((await animationState()).mode,"on");
 await page.emulateMedia({reducedMotion:"reduce"});assert.equal((await animationState()).display,"none");
 await page.emulateMedia({reducedMotion:"no-preference"});assert.equal((await animationState()).display,"block");
 await page.locator(".gateway.solo").click();await page.locator("#field").waitFor();assert.equal(await page.locator(".voidward-atmosphere").count(),0);
 const maps=await page.locator("#field option").evaluateAll(xs=>xs.map(x=>x.value));
 assert.deepEqual(maps,["solo","moonfall","duo","trio","pass","demo","south-study"]);
 await page.locator("[data-a=exit]").click();await home.waitFor();assert.deepEqual(errors,[]);
 console.log("Menu motion: 3 viewports, actual moving portal/opacity, reduced motion, on/off persistence, click solo/exit and ascending map order passed.");
}finally{await worker?.terminate();await br?.close();srv.close();}
