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
 await page.addInitScript(({profile})=>{localStorage.valeBackdrop="still";localStorage.valeQuality="0";localStorage.valeSound="on";window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};},{profile});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");
 const home=page.locator(".gateway.solo");await home.waitFor();
 const menus=page.locator(".haven nav .gateway");
 await page.locator("#voidwardLanguage").waitFor();
 assert(await page.locator("#voidwardLanguage option").count()>=12);
 assert.equal(await menus.count(),7);
 assert.equal(await page.title(),"VOIDWARD TD · 0.24.2");
 const sizes=[[1920,1080],[2560,1440],[1366,768],[1280,720],[1024,768]];
 const check=async (loc,w,h)=>{const boxes=await loc.evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));assert(boxes.every(b=>b.x>=0&&b.y>=0&&b.right<=w+1&&b.bottom<=h+1),JSON.stringify({w,h,boxes}));};
 for(const [w,h] of sizes){
   await page.setViewportSize({width:w,height:h});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);
   await check(page.locator(".haven .rc-brand,.haven nav,.haven .captain,.rc-menu-footer,.voidward-locale"),w,h);
   const layout=await page.evaluate(()=>{
     const rect=e=>e.getBoundingClientRect(),a=rect(document.querySelector(".haven .west")),b=rect(document.querySelector(".rc-brand")),c=rect(document.querySelector(".captain")),d=rect(document.querySelector(".voidward-locale"));
     const intersect=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;
     return {brandVsMenu:intersect(a,b),brandVsProfile:intersect(b,c),brandVsLocale:intersect(b,d),buttons:[...document.querySelectorAll(".gateway span")].map(x=>({text:x.textContent,client:[x.clientWidth,x.clientHeight],scroll:[x.scrollWidth,x.scrollHeight],fits:x.scrollWidth<=x.clientWidth+3&&x.scrollHeight<=x.clientHeight+5}))};
   });if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+"/voidward-home-"+w+".png"});
   assert(!layout.brandVsMenu&&!layout.brandVsProfile&&!layout.brandVsLocale&&layout.buttons.every(x=>x.fits),JSON.stringify({w,h,layout}));
   if(process.env.SHOT_DIR&&w===1920)await page.screenshot({path:process.env.SHOT_DIR+"/VOIDWARD-TD-0.24.2-menu.png"});
 }
 await page.setViewportSize({width:1920,height:1080});await page.locator(".gateway.options").click();
 await page.locator(".slate .config").waitFor();
 for(const bus of ["bosses","creatures","combat","spells"]){
  const slider=page.locator('.mixer input[data-mix="'+bus+'"]');
  assert.equal(await slider.count(),1,bus);
 }
 if(process.env.SHOT_DIR){
   await page.waitForTimeout(650);
   await page.screenshot({path:process.env.SHOT_DIR+"/mixer.png"});
 }
 await page.locator(".slate .returnBtn").click();
 await page.locator(".gateway.coop").click();await page.locator('[data-j="4"]').click();
 await page.locator('[data-a=join]').waitFor();await page.locator(".slate .returnBtn").click();
 await page.locator(".gateway.solo").click();await page.locator("#field").waitFor();
 const expected={solo:"Каменный тракт · 1 игрок",duo:"Двойная застава · 1–2 игрока",trio:"Три перевала · 1–3 игрока",pass:"Южные врата · 1–4 игрока",demo:"Сумеречная переправа · 1–4 игрока","south-study":"Аметистовый рубеж · 1–4 игрока",moonfall:"Лунный водопад · 1 игрок"};
 const actual=await page.locator("#field option").evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.value,x.textContent])));
 assert.deepEqual(Object.keys(actual),["solo","moonfall","duo","trio","pass","demo","south-study"]);
 assert.deepEqual(actual,expected);
 for(const id of Object.keys(expected)){
   await page.locator("#field").selectOption(id);
   await page.locator(".gate-card img[src='/"+id+".webp']").waitFor();
   const img=page.locator(".gate-card img");await img.evaluate(e=>e.decode());
   assert.equal(await page.locator(".rc-map-heading").innerText().then(t=>t.replace(/\n/g," · ")),expected[id]);
 }
 await page.locator("#field").selectOption("south-study");
 await page.locator(".gate-card img[src='/south-study.webp']").waitFor();
 for(const [w,h] of sizes){
   await page.setViewportSize({width:w,height:h});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);
   await check(page.locator(".lobby,.gate-card"),w,h);
   await page.locator("[data-a=start]").scrollIntoViewIfNeeded();
   await check(page.locator("[data-a=start]"),w,h);
   if(process.env.SHOT_DIR&&w===1920)await page.screenshot({path:process.env.SHOT_DIR+"/VOIDWARD-TD-0.24.2-lobby.png"});
 }
 await page.locator("[data-a=exit]").click();await home.waitFor();
 assert.deepEqual(errors,[]);
 console.log("Release presentation: five resolutions, seven map labels and decoded images, settings, party size, lobby, back navigation passed");
}finally{await worker?.terminate();await br?.close();srv.close();}
