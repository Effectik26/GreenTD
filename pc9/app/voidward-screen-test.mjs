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
const profile=createProfile(randomUUID(),"Профиль");profile.xp=1250000; profile.name="Странник";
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


 const shotDir=process.env.SHOT_DIR;
 const picker=page.locator("#voidwardLanguage");await picker.waitFor();
 // Development-only injection until parent links new stylesheet.
 if(!(await page.locator('link[href="/voidward-screens.css"]').count()))await page.addStyleTag({url:'/voidward-screens.css'});
 const screenshot=async n=>{await page.mouse.move(1,1);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150);await page.screenshot({path:shotDir+'/RC3-'+n+'.png'});};
 const bounded=async()=> await page.evaluate(()=>{
   const e=document.querySelector(".slate"), r=e.getBoundingClientRect(), c=e.querySelector(".config"), cr=c.getBoundingClientRect();
   return {w:e.clientWidth, sw:e.scrollWidth, configW:c.clientWidth, configSW:c.scrollWidth, outside:[...c.querySelectorAll("button,select,input,output,summary,p")].filter(x=>{const b=x.getBoundingClientRect();return b.width>0&&(b.left<cr.left-1||b.right>cr.right+1||x.scrollWidth>x.clientWidth+4&&x.tagName!=="SELECT")}).map(x=>({id:x.id,tag:x.tagName,txt:x.textContent?.slice(0,100),w:x.clientWidth,sw:x.scrollWidth})),vr:r.height};
 });
 for(const [w,h] of [[1920,1080],[1280,720],[1024,768]]){
   await page.setViewportSize({width:w,height:h});
   for(const lang of ['ru','en','de','ja','ar']){
    await picker.selectOption(lang);
    await page.locator('.gateway.options').click();
    await page.locator('#graphics').waitFor();
    await page.locator('.slate .config details').evaluateAll(xs=>xs.forEach(x=>x.open=true));
    const b=await bounded(); console.log(w,h,lang,JSON.stringify(b));
    assert(b.sw<=b.w+1 && b.configSW<=b.configW+1 && !b.outside.length,JSON.stringify({w,h,lang,b}));
    await page.locator('.returnBtn').scrollIntoViewIfNeeded();
    assert(await page.locator('.returnBtn').isVisible());
    if(lang==='ru'&&(w===1920||w===1280)){
     await page.locator('.slate .config').evaluate(e=>e.scrollTop=0);
     await screenshot('Settings-'+w);
     await page.locator('.curse-juice-settings summary').scrollIntoViewIfNeeded();
     await screenshot('Settings-Expanded-'+w);await page.locator('.slate .config').evaluate(e=>e.scrollTop=e.scrollHeight);await screenshot('Settings-Bottom-'+w);
    }
    await page.locator('.returnBtn').click();await picker.waitFor();
   }
 }
 await page.setViewportSize({width:1920,height:1080}); await picker.selectOption("ru");
 await page.locator('.gateway.profile').click();await page.locator('.nt-profile').waitFor();
 console.log("talent body",await page.locator('body').getAttribute('class'),await page.locator('.nt-profile').evaluate(e=>getComputedStyle(e).backgroundImage));
 await screenshot('Talents-1920');
 await page.locator('[data-tree-action=tab][data-value=overview]').click();await screenshot('Profile-1920');
 await page.locator('[data-tree-action=tab][data-value=achievements]').click();await screenshot('Achievements-1920');
 assert.equal(await page.locator('.ac-entry').count(),121);
 await page.setViewportSize({width:1280,height:720});await screenshot('Achievements-1280');
 await page.locator('[data-tree-action=tab][data-value=talents]').click();await screenshot('Talents-1280');
 await page.locator('[data-a=return]').click();
 await page.setViewportSize({width:1920,height:1080});
 await page.locator('.gateway.book').click();await page.locator('#worldAtlas:not([hidden])').waitFor();
 await screenshot('Atlas-1920');await page.locator('.atlas-close').click();
 await page.locator('.gateway.coop').click();await screenshot('Coop-1920');
 await page.locator('[data-a=join]').click();await page.locator('#joinPanel[open]').waitFor();await screenshot('Join-1920');
 await page.locator('#joinPanel .close').click();await page.locator('.returnBtn').click();
 await page.locator('.gateway.solo').click(); await page.locator('#field').waitFor();await screenshot('Lobby-1920');
 await page.setViewportSize({width:1280,height:720});await screenshot('Lobby-1280');
 await page.locator("[data-a=start]").click();await page.locator(".moonHUD").waitFor();
 assert.equal(await page.locator("body").evaluate(e=>getComputedStyle(e).getPropertyValue("--vw-purple").trim()),"","Title theme is absent in game");
 await page.locator("[data-a=fieldSettings]").click();await page.locator("#fieldSettings[open]").waitFor();
 assert(!(await page.locator("#fieldSettings").evaluate(e=>getComputedStyle(e).backgroundImage)).includes("voidward-menu"));
 assert.deepEqual(errors,[]);
 console.log("Theme regression passed");
}finally{await worker?.terminate();await br?.close();srv.close();}
