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
const profile=createProfile(randomUUID(),"Test");profile.xp=2000000;edit(profile,"treeBuy","might");
const srv=createServer(async(req,res)=>{try{let p=join(publicDir,decodeURIComponent(new URL(req.url,"http://local").pathname));const info=await stat(p);if(info.isDirectory())p=join(p,"index.html");res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
let br,worker,errors=[],events=[];
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage","--mute-audio","--autoplay-policy=no-user-gesture-required"]});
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
 await page.addInitScript(({profile})=>{localStorage.valeBackdrop="on";localStorage.valeQuality="0";localStorage.valeSound="on";window.audioStarts=[];const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.audioStarts.push({offset:args[1],duration:args[2],length:this.buffer?.duration,loop:this.loop});return start.apply(this,args)};window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};},{profile});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");

 const home=page.locator(".gateway.solo");await home.waitFor();

 const {clips}=await import("./public/audio-bank.mjs");
 const count=async key=>page.evaluate(v=>window.audioStarts.filter(e=>v.some(([o,d])=>Math.abs(e.offset-o)<.002&&Math.abs(e.duration-d)<.002)).length,clips[key]);
 // Wait for both the decoded sound bank and menu loop via user interaction.
 await page.locator(".gateway.profile").click();await page.locator(".nt-profile").waitFor();
 await page.waitForFunction(()=>window.audioStarts.some(e=>e.loop&&e.length>150),{},{timeout:20000});
 const choose=async() => count("choose");
 async function clickSound(sel,label,expected=1){
   await page.waitForTimeout(520);
   const before=await choose();
   const b=page.locator(sel).first();await b.waitFor();
   await b.click();
   if(expected)await page.waitForFunction(({before,v})=>window.audioStarts.filter(e=>v.some(([o,d])=>Math.abs(e.offset-o)<.002&&Math.abs(e.duration-d)<.002)).length>=before+1,{before,v:clips.choose},{timeout:3000});
   await page.waitForTimeout(180);assert.equal((await choose())-before,expected,label);
   console.log(label,"click clips",expected);
 }
 await clickSound('[data-tree-action="presets"]',"presets open");
 await clickSound('.nt-popover [data-tree-action="presets"]',"presets close");
 await clickSound('[data-tree-action="stats"]',"bonuses open");
 await clickSound('[data-tree-action="stats"]',"bonuses close");
 await clickSound('[data-tree-action="askReset"]',"reset confirmation");
 await clickSound('[data-tree-action="cancelReset"]',"reset cancel");
 await clickSound('[data-tree-action="tab"][data-value="achievements"]',"achievements tab");
 await clickSound('[data-tree-action="category"][data-value="combat"]',"achievement category");
 await clickSound('[data-tree-action="achSelect"]',"achievement details");
 await clickSound('[data-tree-action="tab"][data-value="overview"]',"profile tab");
 await clickSound('[data-tree-action="tab"][data-value="talents"]',"talents tab");
 await page.waitForTimeout(520);const beforeKey=await choose();
 const key=page.locator('[data-tree-action="presets"]').first();await key.focus();await page.keyboard.press("Space");await page.waitForTimeout(180);
 assert.equal((await choose())-beforeKey,1,"keyboard presets");
 await clickSound('.nt-popover [data-tree-action="presets"]',"keyboard opened popup closed");
 await page.evaluate(async()=>{const m=await import("/sound.mjs");m.setVolume(0,"ui")});
 await clickSound('[data-tree-action="stats"]',"muted UI",0);
 await page.evaluate(async()=>{const m=await import("/sound.mjs");m.setVolume(65,"ui")});
 await clickSound('[data-tree-action="stats"]',"UI unmuted");
 await clickSound('[data-a=return]',"return from profile");
 await home.waitFor();
 if(process.env.CHECK_MENU_THEME==="1"){
   assert(await page.evaluate(()=>window.audioStarts.some(e=>e.loop&&Math.abs(e.length-191.6865)<.05)),"existing CC0 theme decoded and looped");
 }
 // Actual host, same profile tab in match: read-only buttons still give
 // feedback; reset and locked talents stay disabled.
 if(process.env.CHECK_LIVE_INTRO==="1"){
   await home.click();await page.locator("#field").selectOption("moonfall");await page.locator("[data-a=start]").click();
   await page.locator(".moonHUD .mini").waitFor({timeout:90000});
   await page.locator(".moonHUD .dock [data-a=matchTalents]").click();await page.locator("#matchProfile[open] .nt-tree").waitFor();
   await clickSound('#matchProfile [data-tree-action="presets"]',"match presets");
   await clickSound('#matchProfile .nt-popover [data-tree-action="presets"]',"match presets close");
   await clickSound('#matchProfile [data-tree-action="stats"]',"match bonuses");
   assert(await page.locator('#matchProfile [data-tree-action="askReset"]').isDisabled());
   await page.waitForTimeout(520);const b=await choose();await page.locator('#matchProfile [data-tree-action="askReset"]').evaluate(e=>e.click());await page.waitForTimeout(180);assert.equal(await choose(),b,"disabled reset must remain silent");
   await clickSound('#matchProfile [data-a=profileMatchClose]',"return to match");
 }
 assert.deepEqual(errors,[]);
 console.log("Profile buttons: actual OGG bank starts once per enabled click, keyboard, mute and return verified.");
}finally{await worker?.terminate();await br?.close();srv.close();}
