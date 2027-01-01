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
const server=http.createServer(async(req,res)=>{try{requests++;const response=await handle({url:'vale://game'+(req.url==='/'?'/index.html':req.url),method:req.method});let body=Buffer.from(await response.arrayBuffer());const headers=Object.fromEntries(response.headers);if(req.url==='/scene.mjs'){let x=body.toString();x=x.replace('    if(book?.atlas&&atlasModelReady', '    if(window.__gateCaptureRequested&&!book){window.__gateCaptureRequested=false;window.__gateCapture={url:r.domElement.toDataURL(),frame:s.phase,units:s.units.map(u=>({d:u.d,pos:u.pos})),p:projectGround(fields[s.map].paths[0][0],.642),gate:actors.children.find(o=>o.name===\'Live Heart entrance portals\')?.children.map(o=>o.visible)};}\n    if(book?.atlas&&atlasModelReady');body=Buffer.from(x);delete headers['content-length'];}res.writeHead(response.status,headers);res.end(body);}catch(e){res.writeHead(500);res.end(String(e))}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const worker=new Worker(path.join(root,'client.mjs'));let profile=createProfile(randomUUID(),'QA'),listening=false,page;
worker.on('message',m=>{if(listening)page.evaluate(m=>{if(m.type==='frame')window.__frame=m.frame;window.__receive?.(m)},m).catch(()=>{});});
const chrome=(await import('@sparticuz/chromium')).default; const browser=await chromium.launch({headless:true,executablePath:await chrome.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--mute-audio','--no-zygote']});
const errors=[];let n=0;
try {
 page=await browser.newPage({viewport:{width:960,height:640}});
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
 await page.evaluate(()=>{let e=document.querySelector('#field');e.value='heart-solo';e.dispatchEvent(new Event('change',{bubbles:true}));});
 await click('[data-curse-mode="classic"]');await wait(()=>!document.querySelector('[data-a=start]')?.disabled);await click('[data-a=start]');
 await page.waitForFunction(()=>!!document.querySelector('canvas[data-map-ready=true]'),null,{timeout:300000});
 console.log('MAP READY',await page.evaluate(async()=> (await import('/cast.mjs')).npcPoolStats()));


 const act=async (op,data)=>page.evaluate(({op,data})=>window.bridgeSend({type:'action',action:{op,matchId:window.__frame.matchId,...data}}),{op,data});
 await act('lab',{action:'login',pin:'5291'});
 await wait(()=>!!window.__frame?.s?.lab);

 await act('lab',{action:'hold',value:true,seat:0});
 await act('lab',{action:'sky',value:'day'});
 await act('lab',{action:'freeze',value:true});
 await act('lab',{action:'prepare',value:1});
 await wait(()=>window.__frame?.s?.phase==='prep'&&window.__frame.s.lab?.freeze);
 const gate=await page.evaluate(async()=>{const s=window.__frame.s,d=await import('/data.mjs'),g=d.layouts[s.map].paths[0][0],sc=await import('/scene.mjs');sc.navigate(g);return g});
 console.log('GATE',gate);
 const capture=async(name)=>{await page.evaluate(()=>{window.__gateCapture=null;window.__gateCaptureRequested=true;});await wait(()=>!!window.__gateCapture);const a=await page.evaluate(()=>window.__gateCapture);await fs.writeFile('qa/'+name+'.png',Buffer.from(a.url.split(',')[1],'base64'));delete a.url;console.log(name,a);return a;};
 const before=await capture('gate-match-before');assert.equal(before.frame,'prep');assert.equal(before.gate[0],false);
 await act('wave',{});await wait(()=>window.__frame?.s?.phase==='fight'&&window.__frame.s.units.length>=1);
 const active=await capture('gate-match-active');assert.equal(active.frame,'fight');assert.ok(active.gate[0]);assert.ok(active.units.length);
 console.log('PASS actual Heart Solo, authoritative wave spawn, production shader and portal active',errors);assert.deepEqual(errors,[]);
}finally{await browser.close();await worker.terminate();server.close();}
