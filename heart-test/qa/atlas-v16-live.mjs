import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import http from 'node:http';
import { Worker } from 'node:worker_threads';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const root=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app');
const {createProfile,edit,loadout}=await import(pathToFileURL(path.join(root,'public/progression.mjs')));
const src=await fs.readFile(path.join(root,'main.cjs'),'utf8');let handle;
vm.runInNewContext(src.slice(src.indexOf('const mime = {'),src.indexOf('let win,'))+'\n'+src.slice(src.indexOf('protocol.handle("vale"'),src.indexOf('win = new BrowserWindow')),{protocol:{handle:(_,fn)=>{handle=fn}},path,fs,URL,Response,__dirname:root});
let requests=0;
const server=http.createServer(async(req,res)=>{try{requests++;const response=await handle({url:'vale://game'+(req.url==='/'?'/index.html':req.url),method:req.method});let body=Buffer.from(await response.arrayBuffer());const headers=Object.fromEntries(response.headers);if(req.url==='/imported-towers.mjs'){body=Buffer.concat([body,Buffer.from('\nexport function qaLiveRoots(){return [...active].map(([key,o])=>({key,uuid:o.uuid,visible:o.visible}));}\n')]);delete headers['content-length'];}res.writeHead(response.status,headers);res.end(body);}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const worker=new Worker(path.join(root,'client.mjs'));let profile=createProfile(randomUUID(),'QA'),listening=false,page;
worker.on('message',m=>{if(listening)page.evaluate(m=>{if(m.type==='frame')window.__frame=m.frame;window.__receive?.(m)},m).catch(()=>{});});
const chrome=(await import('@sparticuz/chromium')).default; const browser=await chromium.launch({headless:true,executablePath:await chrome.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio','--no-zygote','--single-process']});
const errors=[];let n=0;
try {
 page=await browser.newPage({viewport:{width:1100,height:720}});
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR',e.message);});
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|TypeError|GLTFLoader|failed to load/i.test(m.text())){errors.push(m.text());console.log('ERROR',m.text());}});
 await page.exposeFunction('bridgeSend',m=>{if(m.type==='action'&&['create','join'].includes(m.action.op))m.action.profile=loadout(profile);worker.postMessage(m)});
 await page.exposeFunction('bridgeProfile',(op,arg)=>{if(op==='init')return{profile,message:null};const out=edit(profile,op,arg);profile=out.profile??profile;return out});
 await page.exposeFunction('bridgeListen',()=>{listening=true});
 await page.addInitScript(()=>{Object.assign(localStorage,{valeBackdrop:'still',valeQuality:'0',valeSound:'off',valeLanguage:'ru'});window.vale={listen(fn){window.__receive=fn;window.bridgeListen()},profile:(...a)=>window.bridgeProfile(...a),send:m=>window.bridgeSend(m),steam:async()=>({ok:false}),copy:async()=>true,window:()=>{}}});
 const click=sel=>page.evaluate(sel=>{let el=document.querySelector(sel);if(!el)throw Error('Missing '+sel);el.click()},sel);
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:90000});

 const stage=()=>page.evaluate(()=>{const r=document.querySelector('#worldAtlas'),s=document.querySelector('.atlas-stage');return {pending:r.hasAttribute('data-preview-pending'),painted:r.dataset.previewPainted,request:s?.dataset.previewRequest,selection:document.querySelector('[data-atlas-entry][aria-pressed=true]')?.dataset.atlasEntry,variant:document.querySelector('[data-atlas-variant]')?.value,portrait:document.querySelector('.atlas-detail-head img')?.getAttribute('src'),mask:getComputedStyle(r).backgroundColor,body:getComputedStyle(document.body).backgroundColor}});
 const choose=(id)=>page.locator('[data-atlas-entry="'+id+'"]').click({timeout:90000});
 const settle=(id,variant)=>wait(({id,variant})=>{const r=document.querySelector('#worldAtlas'),s=document.querySelector('.atlas-stage');return !r.hidden&&!r.hasAttribute('data-preview-pending')&&s?.dataset.previewRequest&&s.dataset.previewRequest===r.dataset.previewPainted&&document.querySelector('[data-atlas-entry][aria-pressed=true]')?.dataset.atlasEntry===id&&(!variant||document.querySelector('[data-atlas-variant]')?.value===variant)&&!document.querySelector('canvas').hidden},{id,variant});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await wait(()=>document.querySelector('.gateway.solo')&&(!document.querySelector('#crystal-loading')||document.querySelector('#crystal-loading').hidden));
 await page.locator('[data-a=book]').click({timeout:90000});
 await wait(()=>document.querySelector('[data-atlas-entry="towers:tower-0"]'));
 // Real pointer: A->B->A followed by rank change. A test-only readout records all mutation events, not simulated clicks.
 await page.evaluate(()=>{window.__atlasTrace=[];const r=document.querySelector('#worldAtlas');new MutationObserver(()=>{const s=r.querySelector('.atlas-stage');window.__atlasTrace.push({pending:r.hasAttribute('data-preview-pending'),painted:r.dataset.previewPainted,request:s?.dataset.previewRequest,selected:r.querySelector('[aria-pressed=true][data-atlas-entry]')?.dataset.atlasEntry});}).observe(r,{attributes:true,subtree:true,attributeFilter:['data-preview-pending','data-preview-painted','data-preview-request','aria-pressed']});});
 const ids=['towers:tower-0','towers:tower-5','towers:tower-0'];
 const coords=await Promise.all(ids.map(async id=>{const b=await page.locator('[data-atlas-entry="'+id+'"]').boundingBox();return [b.x+b.width*.5,b.y+b.height*.5]}));
 for(const [x,y] of coords)await page.mouse.click(x,y);
 await page.locator('[data-atlas-variant]').selectOption('3');
 await settle(ids[0],'3');let st=await stage();assert.equal(st.portrait,'/amethyst-portrait-0-5.webp');console.log('MENU REAL RAPID PAINT',st,await page.evaluate(()=>window.__atlasTrace.slice(-15)));
 const trace=await page.evaluate(()=>window.__atlasTrace);assert(trace.some(x=>x.pending));for(const x of trace)if(x.painted)assert.equal(x.painted,x.request);
 await page.locator('#worldAtlas .atlas-close').click();
 await page.locator('.gateway.solo').click();await wait(()=>document.querySelector('#field'));
 await page.selectOption('#field','heart-solo');await page.locator('[data-curse-mode="classic"]').click();await wait(()=>!document.querySelector('[data-a=start]')?.disabled);await page.locator('[data-a=start]').click();
 await page.waitForFunction(()=>!!document.querySelector('canvas[data-map-ready=true]'),null,{timeout:300000});
 console.log('MAP READY');
 const act=async(op,data)=>page.evaluate(({op,data})=>window.bridgeSend({type:'action',action:{op,matchId:window.__frame.matchId,...data}}),{op,data});
 await act('lab',{action:'login',pin:'5291'});await wait(()=>!!window.__frame?.s?.lab);
 await act('lab',{action:'resources',seat:0,gold:100000,crystals:500,permits:100});await wait(()=>window.__frame.s.gold[0]>=100000);
 await act('lab',{action:'hold',value:true,seat:0});
 // Hold a real click on the construction control while the host changes
 // gold. The pre-V16 UI destroyed the pressed button; V16 retains it.
 await page.locator('[data-a=construct]').click();
 await wait(()=>document.querySelector('.forgeWindow [data-a=previewTower][data-j="2"]'));
 const btn=page.locator('.forgeWindow [data-a=previewTower][data-j="2"]');
 const b=await btn.boundingBox();assert(b);await page.evaluate(()=>{window.__testBtn=document.querySelector('.forgeWindow [data-a=previewTower][data-j="2"]')});
 await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await page.mouse.down();
 await act('lab',{action:'resources',seat:0,gold:99999,crystals:500,permits:100});await wait(()=>window.__frame.s.gold[0]===99999&&document.querySelector('.plotHead')?.textContent?.includes('99'));
 assert(await page.evaluate(()=>window.__testBtn.isConnected&&window.__testBtn===document.querySelector('.forgeWindow [data-a=previewTower][data-j="2"]')),'button disconnected on snapshot');
 await page.mouse.up();
 await wait(()=>document.querySelector('.forgeWindow [data-a=previewTower][data-j="2"]')?.getAttribute('aria-pressed')==='true');
 assert.equal(await page.locator('.inspection .sample img').getAttribute('src'),'/amethyst-portrait-2-0.webp');
 console.log('HUD real pointer click survived authoritative gold update; same node, selected Ice correct');
 await page.locator('.forgeWindow [data-a=previewTower][data-j="5"]').click();
 await wait(()=>document.querySelector('.inspection .sample img')?.getAttribute('src')==='/amethyst-portrait-5-0.webp');
 await page.locator('.forgeWindow [data-a=close]').first().click();
 const padids=await page.evaluate(async()=>{const s=window.__frame.s,d=await import('/data.mjs');return [0,1,2].map(j=>s.gates[0]*d.strideOf(s.map)+j)});
 for(let i=0;i<3;i++){await act('build',{id:padids[i],k:[0,2,5][i]});await wait(id=>!!window.__frame.s.built[id],padids[i]);}
 const roots=async()=>page.evaluate(async()=>(await import('/imported-towers.mjs')).qaLiveRoots());
 const waitRoots=async(visible)=>{for(let n=0;n<100;n++){const r=(await roots()).filter(r=>r.key!=='tower/atlas');if(r.length===3&&r.every(x=>x.visible===visible))return r;await new Promise(r=>setTimeout(r,100));}throw Error('Field roots not found '+JSON.stringify(await roots()));};
 const before=await waitRoots(true);console.log('FIELD ROOTS BEFORE',before);
 await page.locator('.atlas-match-trigger').click();await choose('towers:tower-5');await choose('towers:tower-0');await page.locator('[data-atlas-variant]').selectOption('5');await settle('towers:tower-0','5');
 const during=await waitRoots(false);assert.equal(during.length,before.length);assert(during.every(r=>!r.visible&&before.some(o=>o.uuid===r.uuid)));
 console.log('ATLAS LIVE PAINT',await stage(),'preserved hidden field roots',during);
 await page.locator('#worldAtlas .atlas-close').click();const after=await waitRoots(true);assert(after.every(r=>r.visible&&before.some(o=>o.uuid===r.uuid)));console.log('FIELD ROOTS RESUMED SAME UUID',after);assert.deepEqual(errors,[]);console.log('PASS V16 real Atlas/HUD click and preserved match models',requests);
}finally{await browser.close();await worker.terminate();server.close();}

