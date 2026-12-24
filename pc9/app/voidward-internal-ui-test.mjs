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
const profile=createProfile(randomUUID(),"Test");profile.xp=125000;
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
 await page.addInitScript(({profile})=>{localStorage.valeBackdrop="still";localStorage.valeQuality="0";localStorage.valeSound="off";window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};},{profile});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");

 const home=page.locator(".gateway.solo");await home.waitFor();
 const shots=process.env.SHOT_DIR;
 const shot=async(n)=>{if(shots&&(["classic-hud","classic-match-profile","classic-settings","curse-hud","curse-match-profile"].includes(n))){await page.mouse.move(4,4);await page.waitForTimeout(220);await page.screenshot({path:shots+"/RC7-"+n+".png"});}};
 const bounds=async(sel)=>{const bad=await page.locator(sel).evaluateAll(els=>els.filter(e=>e.getClientRects().length).map(e=>({s:e.className,b:e.getBoundingClientRect().toJSON()})).filter(x=>x.b.left<-.5||x.b.top<-.5||x.b.right>innerWidth+1||x.b.bottom>innerHeight+1));assert.deepEqual(bad,[]);};
 const style=async(sel,prop)=>page.locator(sel).first().evaluate((e,p)=>getComputedStyle(e).getPropertyValue(p),prop);
 const assertBrand=async()=>{assert((await style(".nt-plinth>b","background-image")).includes("voidward-logo.webp"));assert((await style(".nt-plinth .nt-crystal","background-image")).includes("voidward-avatar.webp"));assert((await style(".nt-overview .nt-meter i","background-image")).includes("164, 95, 230"));};
 await page.locator(".captain").click();await page.locator("[data-tree-action=tab][data-value=overview]").click();await page.locator(".nt-overview").waitFor();await assertBrand();await shot("menu-profile");
 await page.locator("[data-tree-action=tab][data-value=talents]").click();assert.equal(await page.locator(".nt-node").count(),30);
 await shot("menu-talents");
 await page.locator("[data-tree-action=tab][data-value=achievements]").click();assert.equal(await page.locator(".nt-ach-row").count(),121);
 await shot("menu-achievements");
 await page.keyboard.press("Escape");await home.waitFor();
 for(const mode of (process.env.UI_MODE?[process.env.UI_MODE]:["classic","curse"])){
   await home.click();await page.locator("#field").selectOption("moonfall");
   if(mode==="curse"){await page.locator("[data-curse-mode=curse]").click();await page.waitForFunction(()=>document.querySelector("[data-curse-mode=curse]")?.getAttribute("aria-pressed")==="true");}
   await page.locator("[data-a=start]").click();await page.locator(".moonHUD .mini").waitFor({timeout:90000});await page.waitForFunction(()=>!!document.querySelector("#map svg polyline"));
   if(mode==="curse"){await page.locator("[data-curse-card]").first().click();await page.locator("[data-curse-confirm]").click();await page.locator("[data-curse-slot='0']").waitFor();}
   await page.waitForFunction(()=>!!document.querySelector(".moonHUD .mini strong")?.textContent);
   assert((await style(".moonHUD .mini i","background-image")).includes("voidward-avatar.webp"));
   const bar=await page.locator(".moonHUD .mini em").evaluate(e=>getComputedStyle(e,"::before").backgroundImage);
   assert(bar.includes("189, 116, 241"),bar);
   await shot(mode+"-hud");
   for(const [w,h] of [[1920,1080],[1366,768],[1280,720]]){
     await page.setViewportSize({width:w,height:h});await page.waitForTimeout(220);
     await bounds(".moonHUD .mini,.moonHUD .dock,.moonHUD .ribbon,.radar");
     await page.locator(".moonHUD .mini").click();await page.locator("#matchProfile[open] .nt-overview").waitFor();await assertBrand();
     await bounds("#matchProfile .nt-plinth,#matchProfile .nt-head,#matchProfile .nt-overview");
     const overlap=await page.evaluate(()=>{let a=document.querySelector("#matchProfile .nt-plinth").getBoundingClientRect(),b=document.querySelector("#matchProfile .nt-head nav").getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;});assert(!overlap,"brand overlaps tabs");
     if(w===1920)await shot(mode+"-match-profile");
     await page.locator("#matchProfile [data-tree-action=tab][data-value=talents]").click();assert.equal(await page.locator("#matchProfile .nt-node").count(),30);assert(await page.locator("#matchProfile [data-tree-action=askReset]").isDisabled());await bounds("#matchProfile .nt-node,#matchProfile .nt-footer");
     if(w===1920)await shot(mode+"-match-talents");
     await page.locator("#matchProfile [data-tree-action=tab][data-value=achievements]").click();assert.equal(await page.locator("#matchProfile .nt-ach-row").count(),121);assert(await page.locator("#matchProfile [data-tree-action=claimAll]").isDisabled());await bounds("#matchProfile .ac-footer,#matchProfile .ac-layout");
     if(w===1920)await shot(mode+"-match-achievements");
     await page.locator("#matchProfile [data-a=profileMatchClose]").click();await page.locator(".moonHUD .mini").waitFor();
     await page.locator(".moonHUD [data-a=fieldSettings]").click();await page.locator("#fieldSettings[open]").waitFor();
     await bounds("#fieldSettings,#fieldSettings .fieldButtons");
     assert.equal(await page.locator("#fieldSettings .switches input").first().evaluate(e=>getComputedStyle(e).accentColor),"rgb(192, 139, 243)");
     if(mode==="curse"){await page.locator("#fieldSettings .curse-juice-settings summary").click();await bounds("#fieldSettings .fieldButtons");}
     if(w===1920)await shot(mode+"-settings");
     await page.locator("#fieldSettings .lunarClose").click();
     console.log(mode,w,h,"HUD/profile/talents/achievements/settings");
   }
   await page.setViewportSize({width:1920,height:1080});
   await page.locator(".moonHUD [data-a=construct]").click();await page.locator(".forgeWindow").waitFor();await shot(mode+"-forge");await bounds(".forgeWindow");
   await page.locator(".forgeWindow .lunarClose").click();
   await page.locator(".moonHUD .dock [data-a=bag]").click();await page.locator("#vault[open]").waitFor();await shot(mode+"-bag");await bounds("#vault");await page.locator("#vault .lunarClose").click();
   await page.locator(".moonHUD [data-a=fieldSettings]").click();await page.locator("#fieldSettings [data-action=exit]").click();
   await page.locator("#exitPanel[open]").waitFor();await page.locator("#exitPanel .end").click();await home.waitFor({timeout:20000});
 }
 assert.deepEqual(errors,[]);console.log("RC7 unified interface real local game, three sizes, both modes passed.");
}finally{await worker?.terminate();await br?.close();srv.close();}
