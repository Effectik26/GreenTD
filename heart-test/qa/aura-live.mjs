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
const server=http.createServer(async(req,res)=>{try{requests++;const response=await handle({url:'vale://game'+(req.url==='/'?'/index.html':req.url),method:req.method});let body=Buffer.from(await response.arrayBuffer());const headers=Object.fromEntries(response.headers);if(req.url==='/solar.mjs'){body=Buffer.from(body.toString().replace('return tower?.k===7&&tower===selectedTower?1:.30','const gain=tower?.k===7&&tower===selectedTower?1:.30; if(tower?.k===7)(globalThis.__auraQA??={})[tower.uid]=gain; return gain'));delete headers['content-length'];}res.writeHead(response.status,headers);res.end(body);}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const worker=new Worker(path.join(root,'client.mjs'));let profile=createProfile(randomUUID(),'QA'),listening=false,page;
worker.on('message',m=>{if(listening)page.evaluate(m=>{if(m.type==='frame')window.__frame=m.frame;window.__receive?.(m)},m).catch(()=>{});});
const chrome=(await import('@sparticuz/chromium')).default; const browser=await chromium.launch({headless:true,executablePath:await chrome.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio','--no-zygote']});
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


 const act=async (op,data)=>page.evaluate(({op,data})=>window.bridgeSend({type:'action',action:{op,matchId:window.__frame.matchId,...data}}),{op,data});
 await act('lab',{action:'login',pin:'5291'});
 await wait(()=>!!window.__frame?.s?.lab);
 await act('lab',{action:'resources',seat:0,gold:100000,crystals:500,permits:100});
 await wait(()=>window.__frame.s.gold[0]>=100000);
 await act('lab',{action:'hold',value:true,seat:0});
 const ids=await page.evaluate(async()=>{const s=window.__frame.s,d=await import('/data.mjs');return [0,1,2].map(j=>s.gates[0]*d.strideOf(s.map)+j)});
 for(let i=0;i<3;i++){await act('build',{id:ids[i],k:i===2?0:7,aura:i});await wait(id=>!!window.__frame.s.built[id],ids[i]);}
 const built=await page.evaluate(()=>Object.values(window.__frame.s.built).map(o=>({uid:o.uid,k:o.k,pos:o.pos})));
 console.log('BUILT',built);
 await wait(()=>Object.keys(window.__auraQA||{}).length>=2);
 console.log('NO FOCUS',await page.evaluate(()=>window.__auraQA));
 assert.deepEqual(await page.evaluate(()=>Object.values(window.__auraQA)),[.3,.3]);
 for(const b of [...built,built[0]]){
   const p=await page.evaluate(async b=>{const sc=await import('/scene.mjs');sc.navigate(b.pos);return b.pos},b);
   await page.waitForTimeout(1200);
   const [x,y]=await page.evaluate(async p=>(await import('/scene.mjs')).projectGround(p,1.25),p);
   console.log('click',b.uid,x,y);
   await page.mouse.click(x,y);
   await page.waitForFunction(b=>{let v=window.__auraQA||{};return Object.keys(v).length>=2&&Object.entries(v).every(([id,g])=>g===(b.k===7&&Number(id)===b.uid?1:.3))},b,{timeout:90000});
   console.log('SELECTED',b.uid,await page.evaluate(()=>window.__auraQA));
 }
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>Object.values(window.__auraQA).every(g=>g===.3),null,{timeout:90000});
 console.log('PASS real scene clicks, switching aura, non-aura and Escape',errors);assert.deepEqual(errors,[]);
}finally{await browser.close();await worker.terminate();server.close();}

