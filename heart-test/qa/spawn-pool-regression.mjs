import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright-core';
import sparticuz from '@sparticuz/chromium';
const publicDir=path.resolve('build/VOIDWARD-TD-Demo/resources/app/public');
const baselineDir=path.resolve('qa/spawn-baseline');
const server=http.createServer((req,res)=>{
 let p=new URL(req.url,'http://localhost').pathname;
 if(p==='/'){res.setHeader('Content-Type','text/html');res.end('<!DOCTYPE html><html><body>actor perf</body></html>');return;}
 let f=p==='/cast-v14.mjs'?path.join(baselineDir,'cast.mjs'):path.join(publicDir,p);
 if(!fs.existsSync(f)){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',/\.(js|mjs)$/.test(f)?'text/javascript':/\.glb$/.test(f)?'model/gltf-binary':'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:await sparticuz.executablePath(),args:sparticuz.args,headless:true});
try{

 const page=await browser.newPage();page.on('pageerror',e=>console.error('PAGE ERROR',e));
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
   const C=await import('/cast.mjs'),B=await import('/boss-cast.mjs'),T=await import('/three.js');
   const group=new T.Group();await C.warmNPCInstances([0],2);
   C.openStage(group,1,1/60,2,5);C.actor(1,0,0,0,0,0,1,'walk');C.endStage();
   const initial=group.children[0];let original;
   initial.traverse(o=>{if(o.isSkinnedMesh)original=o.material;});
   C.openStage(group,2,1/60,2,5);C.actor(1,0,0,0,0,0,1,'death',1,.5,.3,{color:0xff4444,amount:1});C.endStage();
   let fading;initial.traverse(o=>{if(o.isSkinnedMesh)fading=o.material;});
   if(fading===original)throw Error('death material not independent');
   C.resetNPCStage();if(group.children.length)throw Error('NPC stage reset leaked root');
   C.openStage(group,3,1/60,2,5);C.actor(2,0,0,0,0,0,1,'walk');C.endStage();
   if(group.children[0]!==initial)throw Error('NPC pool did not reuse clone');
   initial.traverse(o=>{if(o.isSkinnedMesh&&(!o.castShadow||o.material!==original))throw Error('NPC stale fade/shadow');});
   C.resetNPCStage();
   await B.bossStage.warm(9,2);
   B.bossStage.begin(group,1/60);if(!B.bossStage.draw(1,9,0,0,0,0,1,B.bossMotion(9)))throw Error('boss missing');B.bossStage.end();
   const boss=group.children[0];B.bossStage.reset();if(group.children.length)throw Error('boss stage reset leaked root');
   B.bossStage.begin(group,1/60);if(!B.bossStage.draw(2,9,0,0,0,0,1,B.bossMotion(9)))throw Error('boss missing after pool');B.bossStage.end();
   if(group.children[0]!==boss)throw Error('boss pool did not reuse clone');
   return {npc:C.npcPoolStats(),boss:B.bossStage.status(9),result:'PASS pool reset/reuse material/shadow/boss'};
 });console.log(JSON.stringify(result));await page.close();

}finally{await browser.close();server.close();}
