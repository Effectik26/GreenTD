// Real game client + renderer with a renderer-only buff fixture to reproduce
// the reported collision without relying on random casino prize timing.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';
import {randomUUID} from 'node:crypto';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'../../node_modules/playwright-core/index.mjs');
const dir=process.env.APP_ROOT??fileURLToPath(new URL('.',import.meta.url));
const {createProfile,edit,loadout,applyReceipt}=await import(pathToFileURL(join(dir,'public/progression.mjs')));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.woff2':'font/woff2','.ogg':'audio/ogg','.webp':'image/webp','.glb':'model/gltf-binary','.png':'image/png','.svg':'image/svg+xml'};
const srv=createServer(async(req,res)=>{try{let p=join(dir,'public',decodeURIComponent(new URL(req.url,'http://local').pathname));if((await stat(p)).isDirectory())p=join(p,'index.html');res.setHeader('Content-Type',mime[extname(p)]??'application/octet-stream');createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
let worker,br,latest,errors=[],withBoost=true,curseId='rust',suspendCurse=false;
const {CURSES}=await import(pathToFileURL(join(dir,'public/hardcore-enemies.mjs')));
const profile=createProfile(randomUUID(),'Тестер');
try {
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio']});
 const page=await br.newPage({viewport:{width:1366,height:768}});page.setDefaultTimeout(60000);
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 await page.exposeFunction('testSend',m=>{if(m.type==='init'&&!worker){worker=new Worker(pathToFileURL(join(dir,'client.mjs')));worker.on('message',m=>{
 if(m.type==='frame'){latest=m.frame;const state=m.frame.s;if(state?.curse){if(withBoost)state.buffs[0]={power:26,speed:26,gold:26};state.curse.curse={id:curseId,start:1,end:10};if(suspendCurse)state.abyss={...state.abyss,status:'active'};}}
 if(m.type==='progress'){const fresh=applyReceipt(profile,m.receipt);if(fresh)page.evaluate(m=>window._testListen?.(m),{type:'profile',profile,fresh}).catch(()=>{});return}
 page.evaluate(m=>window._testListen?.(m),m).catch(()=>{})})}
 if(m.type==='action'&&['create','join'].includes(m.action.op))m.action.profile=loadout(profile);worker?.postMessage(m)});
 await page.exposeFunction('testProfile',(op,arg)=>{if(op==='init')return{profile,message:''};edit(profile,op,arg);return profile});
 await page.addInitScript(()=>{localStorage.valeBackdrop='still';localStorage.valeQuality='0';localStorage.valeSound='off';localStorage.valeLanguage='ru';window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}}});
 await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html');
 await page.locator('.gateway.solo').click();await page.locator('#field').selectOption('south-study');
 await page.locator('[data-curse-mode=curse]').click();
 const start=page.locator('[data-a=start]');if(await start.isDisabled())await page.locator('.station:not(:disabled)').first().click();await start.click();
 await page.locator('#curse-status').waitFor();await page.locator('.effectBar').waitFor();
 await page.locator('[data-curse-card]').first().click();await page.locator('[data-curse-confirm]').click();
 await page.locator('#curse-draft').waitFor({state:'hidden'});
 await page.locator('.curse-effect-desc').waitFor();
 assert.equal(await page.locator('.curse-effect-desc').textContent(),CURSES.rust.description);
 assert.equal(await page.locator('.curse-effect-title small').textContent(),'До конца волны 10');
 const layout=async()=>page.evaluate(()=>{const boxes=['.landStats','.effectBar','#curse-status'].map(s=>{const e=document.querySelector(s),b=e.getBoundingClientRect();return {s,...b.toJSON(),visible:b.height>0,text:e.textContent}});return {boxes,stackCount:document.querySelectorAll('.curse-info-stack').length,statusCount:document.querySelectorAll('#curse-status').length}});
 for(const [w,h] of [[1366,768],[1920,1080],[1280,720],[1024,768],[2560,1440]]) {
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(200);
   const r=await layout(),[a,b,c]=r.boxes;console.log(w,h,JSON.stringify(r));assert(a.visible&&b.visible&&c.visible);assert(a.bottom+3<=b.top&&b.bottom+3<=c.top,'overlap '+JSON.stringify(r));assert(r.stackCount===1&&r.statusCount===1);assert([a,b,c].every(x=>x.left>=0&&x.right<=w&&x.bottom<h));
 }
 await page.setViewportSize({width:1920,height:1080});
 if(process.env.SHOT_DIR)await page.screenshot({path:join(process.env.SHOT_DIR,'rc12-hud.png'),clip:{x:0,y:0,width:550,height:375}});
 await page.locator('#curse-status [data-curse-menu]').click();await page.locator('#curse-economy').waitFor();await page.locator('#curse-economy .curse-close').click();await page.locator('#curse-economy').waitFor({state:'hidden'});
 withBoost=false;await page.locator('.effectBar').waitFor({state:'hidden'});let r=await layout();assert(r.boxes[0].bottom+3<=r.boxes[2].top);assert(r.boxes[2].visible);
 for(const [id,def] of Object.entries(CURSES)){
   curseId=id;
   await page.waitForFunction(expected=>document.querySelector('.curse-effect-desc')?.textContent===expected,def.description);
   assert.equal(await page.locator('.curse-effect-title b').textContent(),def.name);
   assert.equal(await page.locator('.curse-effect-kind').textContent(),'Отрицательный эффект');
 }
 assert.deepEqual(errors,[]); console.log('Curse HUD: 5 resolutions, 3 active buffs, boost expiry, artifact button, real client, no overlaps or runtime errors PASS');
}finally{await worker?.terminate();await br?.close();srv.close()}
