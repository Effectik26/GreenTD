import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import http from 'node:http';
import { Worker } from 'node:worker_threads';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import chrome from '@sparticuz/chromium';
const root=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app');
const {createProfile,edit,loadout}=await import(pathToFileURL(path.join(root,'public/progression.mjs')));
const src=await fs.readFile(path.join(root,'main.cjs'),'utf8');let handle;
vm.runInNewContext(src.slice(src.indexOf('const mime = {'),src.indexOf('let win,'))+'\n'+src.slice(src.indexOf('protocol.handle("vale"'),src.indexOf('win = new BrowserWindow')),{protocol:{handle:(_,fn)=>{handle=fn}},path,fs,URL,Response,__dirname:root});
let requests=0;
const server=http.createServer(async(req,res)=>{try{requests++;const response=await handle({url:'vale://game'+(req.url==='/'?'/index.html':req.url),method:req.method});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const worker=new Worker(path.join(root,'client.mjs'));let profile=createProfile(randomUUID(),'QA'),listening=false,page;
worker.on('message',m=>{if(listening)page.evaluate(m=>window.__receive?.(m),m).catch(()=>{});});
const browser=await chromium.launch({headless:true,executablePath:await chrome.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio','--no-zygote','--single-process']});
const errors=[];let n=0;
try {
 page=await browser.newPage({viewport:{width:1366,height:768}});
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR',e.message);});
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|TypeError|GLTFLoader|failed to load/i.test(m.text())){errors.push(m.text());console.log('ERROR',m.text());}});
 await page.exposeFunction('bridgeSend',m=>{if(m.type==='action'&&['create','join'].includes(m.action.op))m.action.profile=loadout(profile);worker.postMessage(m)});
 await page.exposeFunction('bridgeProfile',(op,arg)=>{if(op==='init')return{profile,message:null};const out=edit(profile,op,arg);profile=out.profile??profile;return out});
 await page.exposeFunction('bridgeListen',()=>{listening=true});
 await page.addInitScript(()=>{Object.assign(localStorage,{valeBackdrop:'still',valeQuality:'1',valeSound:'off',valeLanguage:'ru'});window.vale={listen(fn){window.__receive=fn;window.bridgeListen()},profile:(...a)=>window.bridgeProfile(...a),send:m=>window.bridgeSend(m),steam:async()=>({ok:false}),copy:async()=>true,window:()=>{}}});
 const click=sel=>page.evaluate(sel=>{let el=document.querySelector(sel);if(!el)throw Error('Missing '+sel);el.click()},sel);
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:90000});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await wait(()=>document.querySelector('.gateway.solo')&&(!document.querySelector('#crystal-loading')||document.querySelector('#crystal-loading').hidden));
 await click('.gateway.solo');await wait(()=>document.querySelector('#field'));
 await page.evaluate(()=>{let e=document.querySelector('#field');e.value='heart-solo';e.dispatchEvent(new Event('change',{bubbles:true}));});
 await click('[data-curse-mode="classic"]');await wait(()=>!document.querySelector('[data-a=start]')?.disabled);await click('[data-a=start]');
 await page.waitForFunction(()=>!!document.querySelector('canvas[data-map-ready=true]'),null,{timeout:300000});
 console.log('MAP READY',await page.evaluate(async()=> (await import('/cast.mjs')).npcPoolStats()));

 if(await page.locator('[data-a=wave]').count())await click('[data-a=wave]');
 await page.waitForFunction(async()=>{const s=(await import('/cast.mjs')).npcPoolStats();return s.active>0;},null,{timeout:120000});
 console.log('FIRST CREEPS',await page.evaluate(async()=> (await import('/cast.mjs')).npcPoolStats()));
 await click('.atlas-match-trigger');
 await wait(()=>document.querySelector('#worldAtlas:not([hidden])'));
 await click('[data-atlas-section="towers"]');
 const during=await page.evaluate(async()=>{
  const atlas=document.querySelector('#worldAtlas'),log=[];
  for(const id of ['towers:tower-0','towers:tower-5','towers:tower-7','towers:tower-0']){
   document.querySelector('[data-atlas-entry="'+id+'"]').click();
   const s=document.querySelector('.atlas-stage');
   log.push({id,pending:atlas.hasAttribute('data-preview-pending'),painted:atlas.dataset.previewPainted,request:s?.dataset.previewRequest,mask:getComputedStyle(atlas).backgroundColor});
   await new Promise(r=>setTimeout(r,25));
  }
  const v=document.querySelector('[data-atlas-variant]');v.value='5';v.dispatchEvent(new Event('change',{bubbles:true}));
  return log;
 });
 for(const x of during){assert(x.pending,JSON.stringify(x));assert(x.request);assert.equal(x.painted,undefined);assert.notEqual(x.mask,'rgba(0, 0, 0, 0)')}
 await wait(()=>{const a=document.querySelector('#worldAtlas'),s=document.querySelector('.atlas-stage');return a.dataset.previewPainted&&a.dataset.previewPainted===s?.dataset.previewRequest&&!a.hasAttribute('data-preview-pending')&&!document.querySelector('canvas').hidden&&document.querySelector('[data-atlas-entry][aria-pressed=true]')?.dataset.atlasEntry==='towers:tower-0'&&document.querySelector('[data-atlas-variant]')?.value==='5';});
 console.log('ATLAS LIVE PAINT',await page.evaluate(()=>({id:document.querySelector('[data-atlas-entry][aria-pressed=true]').dataset.atlasEntry,portrait:document.querySelector('.atlas-detail-head img').src,token:document.querySelector('#worldAtlas').dataset.previewPainted,variant:document.querySelector('[data-atlas-variant]').value})));
 const ss=await page.context().newCDPSession(page);
 const pic=await ss.send('Page.captureScreenshot',{format:'png'});
 await fs.mkdir('qa/atlas-results',{recursive:true});
 await fs.writeFile('qa/atlas-results/in-match-tower.png',Buffer.from(pic.data,'base64'));
 await click('#worldAtlas .atlas-close');
 await wait(async()=>document.querySelector('#worldAtlas').hidden&&!document.querySelector('canvas').hidden&&(await import('/cast.mjs')).npcPoolStats().active>0);
 console.log('MATCH RESUMED',await page.evaluate(async()=>({pool:(await import('/cast.mjs')).npcPoolStats(),wave:document.querySelector('.waveTag')?.textContent,left:document.querySelector('#leftCount')?.textContent})));
 assert.deepEqual(errors,[]);console.log('PASS Atlas in live match, rapid selection and return');
}finally{
 console.log('HTTP requests',requests,'ERRORS',errors);
 await browser.close();await worker.terminate();server.close();
}
