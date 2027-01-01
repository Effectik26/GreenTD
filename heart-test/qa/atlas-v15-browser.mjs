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
 const stage=()=>page.evaluate(()=>({pending:document.querySelector('#worldAtlas').hasAttribute('data-preview-pending'),painted:document.querySelector('#worldAtlas').dataset.previewPainted,request:document.querySelector('.atlas-stage')?.dataset.previewRequest,selection:document.querySelector('[data-atlas-entry][aria-pressed=true]')?.dataset.atlasEntry,hidden:document.querySelector('canvas').hidden,mask:getComputedStyle(document.querySelector('#worldAtlas')).backgroundColor,portrait:document.querySelector('.atlas-detail-head img')?.getAttribute('src'),variant:document.querySelector('[data-atlas-variant]')?.value}));
 const choose=id=>click('[data-atlas-entry="'+id+'"]');
 const settle=async(id,variant=null)=>{
  await wait(({id,variant})=>{const root=document.querySelector('#worldAtlas'),stage=document.querySelector('.atlas-stage');return !root.hidden&&!root.hasAttribute('data-preview-pending')&&stage?.dataset.previewRequest&&stage.dataset.previewRequest===root.dataset.previewPainted&&document.querySelector('[data-atlas-entry][aria-pressed=true]')?.dataset.atlasEntry===id&&(!variant||document.querySelector('[data-atlas-variant]')?.value===variant)&&!document.querySelector('canvas').hidden;},{id,variant});
  let s=await stage();assert.equal(s.selection,id);assert.equal(s.request,s.painted);assert.equal(s.pending,false);console.log('PAINT',id,variant,s);n++;
 };
 // Every selection in an event loop, even before RAF, must have an opaque
 // mask, clear previous paint acknowledgement, and match latest UI selection.
 const rapid=async(ops)=>{
  let observed=await page.evaluate(async ops=>{let out=[];for(let op of ops){let e;if(op.variant!==undefined){e=document.querySelector('[data-atlas-variant]');e.value=String(op.variant);e.dispatchEvent(new Event('change',{bubbles:true}));}else{e=document.querySelector(op.sel);if(!e)throw Error('Missing '+op.sel);e.click();}
   const root=document.querySelector('#worldAtlas'),st=document.querySelector('.atlas-stage');
   out.push({model:root.hasAttribute('data-model'),pending:root.hasAttribute('data-preview-pending'),mask:getComputedStyle(root).backgroundColor,painted:root.dataset.previewPainted,request:st?.dataset.previewRequest,selected:document.querySelector('[data-atlas-entry][aria-pressed=true]')?.dataset.atlasEntry});
   if(op.ms)await new Promise(r=>setTimeout(r,op.ms));
  }return out;},ops);
  for(let o of observed){if(o.model){assert(o.pending,JSON.stringify(o));assert.notEqual(o.mask,'rgba(0, 0, 0, 0)',JSON.stringify(o));assert.equal(o.painted,undefined,JSON.stringify(o));assert(o.request,JSON.stringify(o));}else assert.equal(o.painted,undefined,JSON.stringify(o))}
  console.log('RAPID',ops.length,'all pending masks and tokens correct');
 };
 const pick=(id,ms)=>({sel:'[data-atlas-entry="'+id+'"]',ms});
 const nav=(id,ms)=>({sel:'[data-atlas-section="'+id+'"]',ms});
 const variant=(v,ms)=>({variant:v,ms});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');await wait(()=>document.querySelector('.gateway.solo')&&(!document.querySelector('#crystal-loading')||document.querySelector('#crystal-loading').hidden));
 await click('[data-a="book"]');
 await wait(()=>document.querySelector('[data-atlas-entry="towers:tower-0"]'));
 console.log('NAV',await page.locator('[data-atlas-section]').evaluateAll(xs=>xs.map(x=>x.dataset.atlasSection)));
 const ids=await page.locator('[data-atlas-entry^="towers:tower-"]').evaluateAll(xs=>xs.map(x=>x.dataset.atlasEntry));
 console.log('TOWERS',ids);assert.equal(ids.length,10);
 // Cold A→B→A plus variant/replay before preparation completes.
 await rapid([pick(ids[0],20),variant(3,20),pick(ids[4],20),pick(ids[0],20),variant(3)]);
 await settle(ids[0],'3');
 await fs.mkdir('qa/atlas-results',{recursive:true});
 if(!process.env.QA_NO_SCREENSHOTS)await page.screenshot({path:'qa/atlas-results/rapid-final-tower.png'});
 // Every tower including Chaos and all selected icons.
 for(const id of ids){await choose(id);await settle(id);let neutral=await page.evaluate(()=>[...document.querySelectorAll('.atlas-detail-head img')].every(i=>i.complete&&i.naturalWidth>0));assert(neutral,id+' icon');}
 // A long variant dropdown is kept mounted; test extreme rank/type changes.
 await rapid([pick(ids[7]),variant(68,10),variant(1,10),variant(40,10),variant(68)]);
 await settle(ids[7],'68');
 const normalNpc=await page.locator('[data-atlas-section]').evaluateAll(xs=>xs.map(x=>x.dataset.atlasSection));
 const npcSection=normalNpc.find(x=>/npc|enem|troop/.test(x)),bossSection=normalNpc.find(x=>/boss/.test(x));
 assert(npcSection&&bossSection,normalNpc);
 await click('[data-atlas-section="'+npcSection+'"]');
 const npcs=await page.locator('[data-atlas-entry]').evaluateAll(xs=>xs.map(x=>x.dataset.atlasEntry));console.log('NPCS',npcs);
 await rapid([pick(npcs[0],20),pick(npcs[1],20),nav(bossSection,10)]); 
 const bosses=await page.locator('[data-atlas-entry]').evaluateAll(xs=>xs.map(x=>x.dataset.atlasEntry));console.log('BOSSES',bosses);
 await rapid([pick(bosses[0],20),pick(bosses[1],20),nav(npcSection,10),pick(npcs[2],20),nav(bossSection,20),pick(bosses.at(-1))]);await settle(bosses.at(-1));
 if(!process.env.QA_NO_SCREENSHOTS)await page.screenshot({path:'qa/atlas-results/rapid-final-boss.png'});
 for(const id of bosses){await choose(id);await settle(id)}
 await click('[data-atlas-section="'+npcSection+'"]');
 for(const id of npcs){await choose(id);await settle(id)}
 await click('[data-atlas-section="abyss"]');
 const abyss=await page.locator('[data-atlas-entry*="rift-model"]').evaluateAll(xs=>xs.map(x=>x.dataset.atlasEntry));
 for(const id of abyss){await choose(id);await settle(id)}
 await click('[data-atlas-section="maps"]');
 await page.locator('[data-atlas-entry]').first().click();
 assert.equal(await page.locator('#worldAtlas').getAttribute('data-model'),null);
 assert.equal(await page.locator('#worldAtlas').getAttribute('data-preview-pending'),null);
 // Opening, closing and returning to title must not leave stale masks.
 await rapid([nav('towers',10),pick(ids[2],10),{sel:'#worldAtlas .atlas-close'}]);
 await wait(()=>document.querySelector('#worldAtlas').hidden&&document.querySelector('canvas').hidden);
 await click('[data-a="book"]');await choose(ids[8]);await settle(ids[8]);
 await click('#worldAtlas .atlas-close');if(process.env.QA_MENU_ONLY){assert.deepEqual(errors,[]);console.log('PASS Atlas menu');process.exitCode=0;}else {await click('.gateway.solo');await wait(()=>document.querySelector('#field'));
 await page.evaluate(()=>{let e=document.querySelector('#field');e.value='heart-solo';e.dispatchEvent(new Event('change',{bubbles:true}));});
 await click('[data-curse-mode="classic"]');await wait(()=>!document.querySelector('[data-a=start]')?.disabled);await click('[data-a=start]');
 await page.waitForFunction(()=>!!document.querySelector('canvas[data-map-ready=true]'),null,{timeout:300000});console.log('MAP READY');
 if(await page.locator('[data-a=wave]').count())await click('[data-a=wave]');
 await click('.atlas-match-trigger');await wait(()=>document.querySelector('#worldAtlas:not([hidden])'));
 await click('[data-atlas-section="towers"]');
 await rapid([pick(ids[0],20),pick(ids[5],20),variant(6),nav(npcSection,20),pick(npcs[6],20),nav('towers',20),pick(ids[1],20),variant(5)]);
 await settle(ids[1],'5');await page.screenshot({path:'qa/atlas-results/in-match-tower.png'});
 await click('#worldAtlas .atlas-close');await wait(()=>document.querySelector('#worldAtlas').hidden&&!document.querySelector('canvas').hidden);
 console.log('IN-MATCH returned',await page.evaluate(()=>({wave:document.querySelector('.waveTag')?.textContent,left:document.querySelector('#leftCount')?.textContent})));
 await new Promise(r=>setTimeout(r,5000));console.log('NPC POOL',await page.evaluate(async()=>(await import('/cast.mjs')).npcPoolStats?.()));
 assert.deepEqual(errors,[]);console.log('PASS Atlas all entries, quick switches, variants, mask, and in-match return');}
}finally{
 console.log('PAINT ACKS',n,'HTTP requests',requests,'ERRORS',errors);
 await browser.close();await worker.terminate();server.close();
}
