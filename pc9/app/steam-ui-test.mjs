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
 let available=false,steamCalls=[];
 await page.exposeFunction("testSteam",async(op,arg)=>{
    steamCalls.push({op,arg});
    if(op==="status")return available?{ok:true,available:true,player:"Test"}:{ok:true,available:false,reason:"Steam AppID не настроен."};
    if(op==="search")return{ok:true,lobbies:[{id:"109775240000000123",title:"Fortress Squad (TEST)",count:2,slots:4,map:"pass",mode:"classic",difficulty:"normal"},{id:"109775240000000124",title:"Duo Knights (TEST)",count:1,slots:2,map:"duo",mode:"classic",difficulty:"easy"}]};
    return{ok:true,connecting:true};
 });
 await page.addInitScript(({profile})=>{localStorage.valeBackdrop="on";localStorage.valeQuality="0";localStorage.valeSound="off";window.vale={steam:(op,arg)=>window.testSteam(op,arg),profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};},{profile});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");

 const home=page.locator(".gateway.solo");await home.waitFor();
 await page.locator(".gateway.coop").click();
 const status=page.locator("[data-steam-status]"),search=page.locator("[data-steam=search]");
 await page.waitForFunction(()=>document.querySelector("[data-steam-message]")?.textContent.includes("AppID"));
 assert.equal(await status.innerText(),"Не подключён");assert(await search.isDisabled());assert(await page.locator("[data-a=create]").isEnabled());
 if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+"/RC6-Steam-offline.png"});
 await page.locator(".returnBtn").click();await home.waitFor();
 available=true;await page.locator(".gateway.coop").click();
 await page.waitForFunction(()=>document.querySelector("[data-steam-status]")?.dataset.ready==="true");
 assert(await search.isEnabled());
 await page.locator("[data-j='4'][data-a=size]").click();
 await page.waitForFunction(()=>document.querySelector("[data-steam-status]")?.dataset.ready==="true");
 await page.locator("[data-steam=search]").click();
 await page.locator(".steam-lobbies article").first().waitFor();
 assert.equal(await page.locator(".steam-lobbies article").count(),2);
 for(const [w,h] of [[1920,1080],[1280,720],[1024,768]]){
   await page.setViewportSize({width:w,height:h});
   const bounds=await page.locator(".slate").evaluate(e=>({w:e.clientWidth,sw:e.scrollWidth,r:e.getBoundingClientRect().toJSON(),b:e.querySelector(".returnBtn").getBoundingClientRect().toJSON()}));
   assert(bounds.sw<=bounds.w+2&&bounds.r.top>=0&&bounds.r.bottom<=h+1&&bounds.b.bottom<=h+1,JSON.stringify(bounds));
   if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+"/RC6-Steam-lobbies-"+w+".png"});
 }
 await page.locator(".steam-lobbies [data-steam=join]").first().click();
 assert(steamCalls.some(c=>c.op==="join"&&c.arg.id==="109775240000000123"));
 await page.locator(".returnBtn").click();await home.waitFor();
 assert.deepEqual(errors,[]);
 console.log("Steam lobby UI: disconnected state, LAN fallback, simulated list with 2 rooms, join, no overflow at three resolutions. No live Steam calls.");
}finally{await worker?.terminate();await br?.close();srv.close();}
