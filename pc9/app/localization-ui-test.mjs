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
const profile=createProfile(randomUUID(),"Профиль");profile.xp=1250;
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
 const picker=page.locator("#voidwardLanguage");
 assert.equal(await picker.inputValue(),"ru");
 assert.equal(await picker.locator("option").count(),21);
 const languages=await picker.locator("option").evaluateAll(xs=>xs.map(x=>x.value));
 const labelSamples={ru:"Настройки",en:"Settings",es:"Ajustes",de:"Einstellungen","zh-CN":"设置",ja:"設定",ko:"설정",ar:"الإعدادات",hi:"सेटिंग्स",th:"การตั้งค่า"};
 await page.setViewportSize({width:1024,height:768});
 for(const lang of languages){
   await picker.selectOption(lang);
   await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
   assert.equal(await picker.inputValue(),lang);
   assert.equal(await page.locator(".captain .pilot b").textContent(),"Профиль","Nickname must never translate");
   if(labelSamples[lang])assert.equal((await page.locator(".gateway.options").innerText()).trim(),labelSamples[lang]);
   assert.equal(await page.locator(".gateway").count(),6);
   await page.evaluate(()=>document.fonts.ready);
   const fitted=await page.locator(".gateway span").evaluateAll(xs=>xs.map(x=>{const r=x.getBoundingClientRect(),b=x.closest('button').getBoundingClientRect();return {text:x.textContent,ok:r.top>=b.top-2&&r.bottom<=b.bottom+2&&r.left>=b.left-2&&r.right<=b.right+2&&x.scrollWidth<=x.clientWidth+4};}));
   assert(fitted.every(x=>x.ok),JSON.stringify({lang,fitted}));
   const samples={"zh-CN":["Void zh","单人游戏"],ja:["Void ja","設定"],ko:["Void ko","설정"],ar:["Void arabic","العربية"],hi:["Void hindi","हिन्दी"],th:["Void thai","ไทย"]};
   if(samples[lang])assert(await page.evaluate(async([family,sample])=>{const f=await document.fonts.load('16px "'+family+'"',sample);return f.length>0&&f.every(x=>x.status==="loaded")},samples[lang]),"Shipped font "+lang);
   if(process.env.SHOT_DIR&&["en","ja","ar","zh-CN"].includes(lang))await page.screenshot({path:process.env.SHOT_DIR+"/voidward-"+lang+"-1024.png"});
 }
 await page.setViewportSize({width:1920,height:1080});
 await picker.selectOption("en");
 if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+"/VOIDWARD-TD-RC2-English.png"});
 await page.reload();await picker.waitFor();
 assert.equal(await picker.inputValue(),"en","Language persists over reload");
 await picker.selectOption("ru");
 assert.equal(await page.locator(".gateway.options").innerText(),"Настройки");
 assert.equal(await picker.inputValue(),"ru");
 await picker.selectOption("en");
 assert.equal(await page.locator(".gateway.options").innerText(),"Settings");
 await page.locator(".gateway.options").click();
 await page.locator("#graphics").waitFor();
 assert((await page.locator(".graphics").innerText()).includes("Graphics"));
 assert((await page.locator(".mixer").innerText()).includes("Master volume"));
 assert.equal(await page.locator("#menuFX option[value=still]").textContent(),"Static");
 await page.locator(".returnBtn").click();
 await page.locator(".gateway.coop").click();
 assert.equal(await page.locator("[data-a=create]").textContent(),"Create room");
 await page.locator("[data-a=join]").click();
 await page.locator("#joinPanel[open]").waitFor();
 assert.equal(await page.locator("#joinPanel h2").textContent(),"Join party");
 await page.locator("#joinPanel .close").click();
 await page.locator(".returnBtn").click();
 await page.locator(".gateway.profile").click();await page.locator(".nt-profile").waitFor();
 assert.equal(await page.locator(".nt-head h1").textContent(),"Talents");
 assert.equal(await page.locator("#heroName").inputValue(),"Профиль");
 assert.equal(await page.locator(".nt-branch.power h2").textContent(),"Power");
 await page.locator('[data-a=return]').click();
 await page.locator(".gateway.book").click();
 await page.locator("#worldAtlas:not([hidden])").waitFor();
 assert.equal(await page.locator("#atlas-title").textContent(),"World atlas");
 assert((await page.locator(".atlas-nav").innerText()).includes("Towers"));
 await page.locator(".atlas-close").click();
 await page.locator(".gateway.solo").click();
 await page.locator("#field").waitFor();
 const actual=await page.locator("#field option").evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.value,x.textContent])));
 assert.deepEqual(actual,{solo:"Stone road · 1 player",duo:"Twin outposts · 1–2 players",trio:"Three passes · 1–3 players",pass:"Southern gates · 1–4 players",demo:"Twilight crossing · 1–4 players","south-study":"Amethyst frontier · 1–4 players",moonfall:"Moonfall · 1 player"});
 assert.equal(await page.locator("#difficulty option[value=hard]").textContent(),"Hard");
 assert.equal(await page.locator("[data-curse-mode=curse] strong").textContent(),"Curse of the Abyss");
 assert((await page.locator(".lobby .slot").first().innerText()).includes("Профиль"));
 await page.locator("[data-a=start]").click();
 await page.locator(".moonHUD").waitFor();
 assert((await page.locator(".dock").innerText()).includes("Build"));
 assert((await page.locator(".waveTag").innerText()).includes("Wave"));
 await page.locator("[data-a=fieldSettings]").click();
 await page.locator("#fieldSettings[open]").waitFor();
 assert((await page.locator("#fieldSettings").innerText()).includes("Match settings"));
 assert((await page.locator("#fieldSettings").innerText()).includes("Master volume"));
 await page.locator("#fieldSettings [data-action=dismiss]").click();
 await page.locator("[data-a=exit]").click();
 await page.locator("#exitPanel[open]").waitFor();
 assert.equal(await page.locator("#exitPanel h2").textContent(),"Leave the party?");
 await page.locator("#exitPanel .end").click();await picker.waitFor();
 await picker.selectOption("ru");
 assert.equal(await page.locator(".gateway.options").innerText(),"Настройки");
 // A second game must get a fresh worker and never consume the previous room.
 await page.locator(".gateway.solo").click();await page.locator("#field").waitFor();
 assert((await page.locator(".lobby h1").innerText()).includes("Совет героев"));
 await page.locator(".lobby [data-a=exit]").click();await picker.waitFor();
 assert.equal(await picker.inputValue(),"ru");
 assert.deepEqual(errors,[]);
 console.log("Localization UI: 21 native-name languages, immediate switch, persistence, English settings/co-op/profile/atlas/lobby/live match/HUD, return to Russian, untouched nickname and stable map IDs passed.");
}finally{await worker?.terminate();await br?.close();srv.close();}
