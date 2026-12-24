const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'../../node_modules/playwright-core/index.mjs');
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat,writeFile} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {randomUUID} from 'node:crypto';
const dir=process.env.APP_ROOT??fileURLToPath(new URL('.',import.meta.url)),name='map-load-hotfix',quality=process.env.QUALITY??'1';
const {createProfile,edit,loadout,applyReceipt}=await import(pathToFileURL(join(dir,'public/progression.mjs')));
const {layouts,strideOf}=await import(pathToFileURL(join(dir,'public/data.mjs')));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.woff2':'font/woff2','.ogg':'audio/ogg','.webp':'image/webp','.glb':'model/gltf-binary','.png':'image/png','.hdr':'application/octet-stream'};
const srv=createServer(async(req,res)=>{try{let p=join(dir,'public',decodeURIComponent(new URL(req.url,'http://local').pathname));if((await stat(p)).isDirectory())p=join(p,'index.html');res.setHeader('Content-Type',mime[extname(p)]??'application/octet-stream');createReadStream(p).pipe(res);}catch{res.writeHead(404).end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
let worker,latest,errors=[],br;const profile=createProfile(randomUUID(),'Test');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,ms=30000)=>{const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await delay(100)}throw Error('timeout')};
try {
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio','--no-zygote','--single-process']});
 const page=await br.newPage({viewport:{width:1344,height:790}});page.setDefaultTimeout(90000);await page.route('**/veyron.glb',async r=>{await delay(6500);await r.continue().catch(()=>{})});page.on('pageerror',e=>{errors.push(e.message);console.log('error',e.stack)});
 await page.exposeFunction('testSend',m=>{if(m.type==='init'&&!worker){worker=new Worker(pathToFileURL(join(dir,'client.mjs')));worker.on('message',m=>{if(m.type==='frame')latest=m.frame;if(m.type==='progress'){const fresh=applyReceipt(profile,m.receipt);if(fresh)page.evaluate(m=>window._testListen?.(m),{type:'profile',profile,fresh}).catch(()=>{});return}page.evaluate(m=>window._testListen?.(m),m).catch(()=>{})})}
 if(m.type==='action'&&['create','join'].includes(m.action.op))m.action.profile=loadout(profile);worker?.postMessage(m)});
 await page.exposeFunction('testProfile',(op,arg)=>{if(op==='init')return {profile,message:''};edit(profile,op,arg);return profile});
 await page.addInitScript(q=>{
 localStorage.valeBackdrop='still';localStorage.valeQuality=q;localStorage.valeSound='off';localStorage.valeLanguage='ru';
 window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};
 window.draws=[];window.glCount=0;window.lastGL=0;
 const methods=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'];
 for(const m of methods){const original=WebGL2RenderingContext.prototype[m];WebGL2RenderingContext.prototype[m]=function(...a){if(document.body?.classList.contains('game')){const n=performance.now();if(n-window.lastGL>10)window.draws.push(n);window.lastGL=n;window.glCount++;}return original.apply(this,a)}}
 },quality);
 await page.goto('http://127.0.0.1:'+srv.address().port+'/index.html');
 await page.locator('.gateway.solo').click();await page.locator('#field').selectOption('south-study');
 const start=page.locator('[data-a=start]');if(await start.isDisabled())await page.locator('.station:not(:disabled)').first().click();
 await start.click();const begin=Date.now();await page.locator('.moonHUD').waitFor();console.log(name,'hud',Date.now()-begin);
 await page.waitForFunction(()=>document.querySelector('canvas[data-map-ready=true]')?.dataset.mapBakes==='1',{},{timeout:90000});
 const map=await page.evaluate(()=>({...document.querySelector('canvas[data-map-ready=true]').dataset}));
 assert.equal(map.mapBakes,'1');
 assert(Number(map.staticChildren)>0&&Number(map.staticChildren)<150);
 assert(await page.locator('#map-render-status').isHidden());
 console.log('Ready once after delayed guardian mesh',map);
 await until(()=>latest?.s?.map==='south-study'&&latest.s.phase==='prep');
 const gate=latest.s.gates[0],id=gate*strideOf('south-study');
 worker.postMessage({type:'action',action:{op:'build',id,k:3,matchId:latest.matchId}});
 await until(()=>Object.keys(latest.s.built).length===1);
 await page.keyboard.press('F8');
 await delay(2000);
 await page.evaluate(()=>{window.draws=[];window.glCount=0});
 await delay(2500);
 const mapAfter=await page.evaluate(()=>({...document.querySelector('canvas[data-map-ready=true]').dataset}));
 assert.deepEqual(mapAfter,map);
 assert.equal(errors.length,0);
 console.log('Actual host, built tower after delayed guardian art, one static bake, no runtime errors PASS',map);
}finally{await worker?.terminate();await br?.close();srv.close()}
