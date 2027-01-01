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
const map=process.argv[2]??'heart-solo';const out=path.resolve('qa/finale-v2-direct');await fs.mkdir(out,{recursive:true});let requests=0;
const server=http.createServer(async(req,res)=>{try{requests++;const response=await handle({url:'vale://game'+(req.url==='/'?'/index.html':req.url),method:req.method});let body=Buffer.from(await response.arrayBuffer());const headers=Object.fromEntries(response.headers);if(req.url==='/scene.mjs'){body=Buffer.from(body.toString().replace('const f = finaleClock.frame(s,ms);','if(s?.phase==="lost"&&Number.isFinite(globalThis.__captureAge)&&globalThis.__drawnAge===globalThis.__captureAge)return;const realAge=finaleClock.frame(s,ms);const f=s?.phase==="lost"&&Number.isFinite(globalThis.__captureAge)?globalThis.__captureAge:realAge;').replace('stats(ms);','stats(ms);globalThis.__drawnAge=f;if(s?.phase==="lost"&&Number.isFinite(globalThis.__captureAge))globalThis.__finaleCapture=r.domElement.toDataURL();'));delete headers['content-length'];}if(req.url==='/heart-finale.mjs'){body=Buffer.from(body.toString().replace('return true;\n }\n return {root', 'globalThis.__finaleStats=root.userData.finale;return true;\n }\n return {root'));delete headers['content-length'];}res.writeHead(response.status,headers);res.end(body);}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const worker=new Worker(path.join(root,'client.mjs'));let profile=createProfile(randomUUID(),'QA'),listening=false,page;
worker.on('message',m=>{if(listening)page.evaluate(m=>{if(m.type==='frame')window.__frame=m.frame;window.__receive?.(m)},m).catch(()=>{});});
const chrome=(await import('@sparticuz/chromium')).default; const browser=await chromium.launch({headless:true,executablePath:await chrome.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio','--no-zygote']});
const errors=[];let n=0;
try {
 page=await browser.newPage({viewport:{width:950,height:640}});
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR',e.message);});
 page.on('console',m=>{if(m.type()==='error'&&/WebGL|shader|TypeError|GLTFLoader|failed to load/i.test(m.text())){errors.push(m.text());console.log('ERROR',m.text());}});
 await page.exposeFunction('bridgeSend',m=>{if(m.type==='action'&&['create','join'].includes(m.action.op))m.action.profile=loadout(profile);worker.postMessage(m)});
 await page.exposeFunction('bridgeProfile',(op,arg)=>{if(op==='init')return{profile,message:null};const out=edit(profile,op,arg);profile=out.profile??profile;return out});
 await page.exposeFunction('bridgeListen',()=>{listening=true});
 await page.addInitScript(()=>{Object.assign(localStorage,{valeBackdrop:'still',valeQuality:'0',valeSound:'off',valeLanguage:'ru'});window.vale={listen(fn){window.__receive=fn;window.bridgeListen()},profile:(...a)=>window.bridgeProfile(...a),send:m=>window.bridgeSend(m),steam:async()=>({ok:false}),copy:async()=>true,window:()=>{}}});
 const click=sel=>page.evaluate(sel=>{let el=document.querySelector(sel);if(!el)throw Error('Missing '+sel);el.click()},sel);
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:90000});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await wait(()=>document.querySelector('.gateway.solo')&&(!document.querySelector('#crystal-loading')||document.querySelector('#crystal-loading').hidden));
 await click('.gateway.solo');await wait(()=>document.querySelector('#field'));
 await page.evaluate(map=>{let e=document.querySelector('#field');e.value=map;e.dispatchEvent(new Event('change',{bubbles:true}));},map);
 await click('[data-curse-mode="classic"]');await wait(()=>!document.querySelector('[data-a=start]')?.disabled);await click('[data-a=start]');
 await page.waitForFunction(()=>!!document.querySelector('canvas[data-map-ready=true]'),null,{timeout:300000});
 console.log('MAP READY',await page.evaluate(async()=> (await import('/cast.mjs')).npcPoolStats()));


 const act=async (op,data)=>page.evaluate(({op,data})=>window.bridgeSend({type:'action',action:{op,matchId:window.__frame.matchId,...data}}),{op,data});
 await act('lab',{action:'login',pin:'5291'});
 await wait(()=>!!window.__frame?.s?.lab);
 await page.evaluate(()=>{window.__captureAge=2.83;const style=document.createElement('style');style.textContent='dialog { visibility:hidden!important }';document.head.appendChild(style)});
 await act('lab',{action:'lose'});
 await wait(()=>window.__frame.s.phase==='lost');
 for(const age of [1.5,2.83,3.65,4.8]){
  await page.evaluate(a=>window.__captureAge=a,age);
  await page.waitForFunction(a=>window.__drawnAge===a&&window.__finaleStats?.age===a,age,{timeout:180000});
  console.log(map,age,await page.evaluate(()=>window.__finaleStats));
  const base64=await page.evaluate(()=>window.__finaleCapture);await fs.writeFile(path.join(out,map+'-'+age+'.png'),Buffer.from(base64.split(',')[1],'base64'));
 }
 assert.deepEqual(errors,[]);console.log('PASS',map,'real host lost, all deterministic preview poses drawn, no shader errors');
}finally{await browser.close();await worker.terminate();server.close();}

