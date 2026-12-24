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
     events.push(m.type);
     if(m.type==="progress"){const fresh=applyReceipt(profile,m.receipt);if(fresh)page.evaluate(m=>window._testListen?.(m),{type:"profile",profile,fresh}).catch(()=>{});return;}
     if(["left","expired"].includes(m.type)){worker=null;void current.terminate();}
     page.evaluate(m=>window._testListen?.(m),m).catch(()=>{});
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
 const guide=page.locator("#trainingGuide"), btn=guide.locator("button");
 const phase=async title=>{await guide.locator("h2").filter({hasText:title}).waitFor({timeout:100000});await btn.isVisible().catch(()=>false);console.log("Tutorial:",title);};
 await page.locator(".gateway.training").click();
 await phase("Добро пожаловать");await btn.waitFor();await btn.click();
 await phase("Первая башня");await btn.click();
 await page.locator(".forgeBuy[data-j='0']").click();
 await phase("Замедление врагов");await btn.click();
 await page.locator(".forgeBuy[data-j='2']").click();
 await phase("Первая волна");
 if(process.env.SHOT_DIR){await page.screenshot({path:process.env.SHOT_DIR+"/RC4-Training-Ready.png"});}
 await btn.click();await phase("Первые враги");
 await phase("Улучшение башни");await btn.click();
 await page.locator("button[data-a='up']").first().click();
 await phase("Разведка");await btn.click();
 await page.locator("#scout[open]").waitFor();await page.locator("#scout .close").click();
 await phase("Проверка обороны");await btn.click();
 await phase("Вторая волна");await phase("Что дальше?");
 if(process.env.SHOT_DIR){await page.screenshot({path:process.env.SHOT_DIR+"/RC4-Training-Recap.png"});}
 await btn.click();await phase("Обучение пройдено");
 assert(!events.includes("progress"));assert.equal(profile.xp,1250);
 await btn.click();await home.waitFor();assert(await guide.isHidden());
 await home.click();await page.locator("#field").waitFor();
 assert.deepEqual(await page.locator("#field option").evaluateAll(xs=>xs.map(x=>x.value)),["solo","moonfall","duo","trio","pass","demo","south-study"]);
 assert.deepEqual(errors,[]);console.log("Real Chromium renderer, actual local worker/host, complete tutorial, no profile receipts and normal lobby isolation passed.");
}finally{await worker?.terminate();await br?.close();srv.close();}
