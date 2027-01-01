import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import chrome from '@sparticuz/chromium';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
const app=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app');
const module=await fs.readFile(path.join(app,'public/hud-reconcile.mjs'),'utf8');
const server=http.createServer((req,res)=>{if(req.url==='/hud.mjs'){res.writeHead(200,{'content-type':'application/javascript'});res.end(module)}else{res.writeHead(200,{'content-type':'text/html'});res.end('<div id="ui"></div>')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:await chrome.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:700}});await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(async()=>{
  const {updateHUD}=await import('/hud.mjs'),ui=document.querySelector('#ui');
  window.markup=(n,id=0)=>`<div class="command"><header><span class="balanceGold">${n}</span><button class="mapname atlas-match-trigger" data-a="book">Atlas</button></header><nav><button data-a="construct">Construct</button></nav></div><section class="radar"><div id="map"></div></section><section class="commands forgeWindow"><button data-a="previewTower" data-j="0"><img src="/a"><span>${n}</span></button><button data-a="previewTower" data-j="2"><img src="/b"><span>${n}</span></button><select id="forgePlot"><option value="0" ${id===0?"selected":""}>0</option><option value="1" ${id===1?"selected":""}>1</option></select><details><summary>Stats</summary>${n}</details></section>`;
  window.refresh=(n,id=0)=>updateHUD(ui,window.markup(n,id),'plot/'+id);
  window.refresh(1);window.atlasBtn=document.querySelector('[data-a=book]');window.forgeBtn=document.querySelector('[data-a=previewTower][data-j="2"]');window.clicks=[];
  ui.addEventListener('click',e=>window.clicks.push(e.target.closest('button')?.dataset.a));
  document.querySelector('details').open=true;
  document.querySelector('#map').textContent='live radar';
 });
 for(const [name,sel] of [['atlas','[data-a=book]'],['forge','[data-a=previewTower][data-j="2"]']]){
  let b=await page.locator(sel).boundingBox();await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await page.mouse.down();
  await page.evaluate(()=>{for(let i=2;i<102;i++)refresh(i);});
  assert(await page.evaluate(name=>(name==='atlas'?atlasBtn:forgeBtn).isConnected&&document.querySelector(name==='atlas'?'[data-a=book]':'[data-a=previewTower][data-j="2"]')===(name==='atlas'?atlasBtn:forgeBtn),name));
  await page.mouse.up();
 }
 const out=await page.evaluate(()=>({clicks,details:document.querySelector('details').open,radar:document.querySelector('#map').textContent,gold:document.querySelector('.balanceGold').textContent}));
 assert.deepEqual(out,{clicks:['book','previewTower'],details:true,radar:'live radar',gold:'101'});
 await page.evaluate(()=>refresh(200,1));
 assert(await page.evaluate(()=>atlasBtn.isConnected&&!forgeBtn.isConnected&&document.querySelector('#forgePlot').value==='1'));
 console.log('PASS 200 simulated authoritative UI updates while real mouse pressed: exact Atlas and forge button identity, both clicks dispatched, radar and details preserved, actual selection identity changes replace panel');
}finally{await browser.close();server.close()}
