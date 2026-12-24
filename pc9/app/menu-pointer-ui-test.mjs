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

 const buttons=page.locator(".voidward-haven nav .gateway");
 const state=()=>page.evaluate(()=>[...document.querySelectorAll(".voidward-haven nav .gateway")].map(b=>{
  const r=b.getBoundingClientRect(), rim=b.querySelector(".voidward-active-rim");
  const s=getComputedStyle(b), glow=getComputedStyle(rim);
  return {key:b.dataset.a,hover:b.matches(":hover"),focused:b.matches(":focus"),lit:glow.stroke==="rgb(228, 180, 255)",stroke:glow.stroke,transform:s.transform,transition:s.transitionDuration,box:[r.x,r.y,r.width,r.height]};
 }));
 const lit=async()=> (await state()).filter(b=>b.lit).map(b=>b.key);
 const assertLit=async(key)=>assert.deepEqual(await lit(),key?[key]:[]);
 const center=async(b)=>{const r=await b.boundingBox();return [r.x+r.width/2,r.y+r.height/2];};
 const keys=["training","solo","coop","profile","book","options","leave"];
 for(const [w,h] of [[1920,1080],[1366,768],[1280,720],[1024,768]]){
  await page.setViewportSize({width:w,height:h});await page.evaluate(()=>document.fonts.ready);
  await page.mouse.move(w*.85,h*.83);await assertLit(null);
  const base=await state();
  assert.equal(base.length,7);
  for(const k of [...keys,...keys.slice().reverse()]){
   const b=page.locator(".voidward-haven nav .gateway[data-a='"+k+"']");
   const [x,y]=await center(b);await page.mouse.move(x,y);await assertLit(k);
   const s=await state();assert.equal(s.find(x=>x.key===k).hover,true);
   assert(s.every((v,i)=>v.transform==="none"&&v.box.every((a,j)=>Math.abs(a-base[i].box[j])<.05)),JSON.stringify({w,h,k,s}));
   assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest(".gateway")?.dataset.a,[x,y]),k);
  }
  // A keyboard focus may coexist with a parked pointer, but only the last
  // input mode can paint selection. Moving the mouse dismisses the old focus.
  const [x,y]=await center(page.locator(".gateway.book"));await page.mouse.move(x,y);await assertLit("book");
  let idx=keys.indexOf((await state()).find(x=>x.focused)?.key);
  await page.keyboard.press("ArrowDown");idx=(idx+1)%keys.length;await assertLit(keys[idx]);
  await page.keyboard.press("ArrowDown");idx=(idx+1)%keys.length;await assertLit(keys[idx]);
  await page.mouse.move(x+1,y+1);await assertLit("book");
  await page.mouse.move(w*.88,h*.8);await assertLit(null);
  // Click an actual menu entry and then return via its real back control.
  await page.locator(".gateway.options").click();await page.locator("#menuFX").waitFor();
  await page.locator(".returnBtn").click();await home.waitFor();
  await page.mouse.move(w*.88,h*.8);await assertLit(null);
  console.log("Pointer and keyboard state, 14 rapid changes, no geometry change:",w,h);
 }
 await page.setViewportSize({width:1280,height:720});
 await page.locator(".gateway.options").click();await page.locator("#menuFX").selectOption("still");await page.locator(".returnBtn").click();await home.waitFor();
 await page.locator(".gateway.training").hover();await assertLit("training");
 await page.mouse.move(1000,650);await assertLit(null);
 assert.equal(await page.locator(".voidward-atmosphere").evaluate(e=>getComputedStyle(e).display),"none");
 await page.locator(".gateway.options").click();await page.locator("#menuFX").selectOption("on");await page.locator(".returnBtn").click();await home.waitFor();
 const sample=()=>page.locator(".void-portal-arcs").evaluate(e=>getComputedStyle(e).transform);
 const t1=await sample();await page.waitForTimeout(250);assert.notEqual(await sample(),t1);
 await page.emulateMedia({reducedMotion:"reduce"});assert.equal(await page.locator(".voidward-atmosphere").evaluate(e=>getComputedStyle(e).display),"none");
 await page.locator(".gateway.solo").hover();await assertLit("solo");
 await page.mouse.move(1080,640);await assertLit(null);
 assert.deepEqual(errors,[]);
 console.log("RC8 menu: all seven targets, all sizes, actual mouse & keyboard, static and animated backgrounds, reduced motion passed");
}finally{await worker?.terminate();await br?.close();srv.close();}
