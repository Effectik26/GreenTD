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
 for(const lod of ['low','high'])for(const version of ['v14','v15']){
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error('PAGE ERROR',e));
  await page.goto('http://127.0.0.1:'+server.address().port);
  const result=await page.evaluate(async({version,lod})=>{
   const C=await import(version==='v14'?'/cast-v14.mjs':'/cast.mjs');
   const T=await import('/three.js');
   const group=new T.Group(),q=lod==='low'?0:2,zoom=lod==='low'?1:5;
   await C.preload([0,2]);
   if(version==='v15')await C.warmNPCInstances([0,2],16);
   const rows=[];
   for(let trial=0;trial<7;trial++){
    const k=trial%2===0?0:2;
    const frames=[],before=C.npcPoolStats?.();
    // Four streams spawn simultaneously every interval; 16 bodies per type.
    for(let frame=0;frame<8;frame++){
     const t=performance.now(),n=Math.min(16,(frame+1)*4);
     C.openStage(group,frame/60,1/60,q,zoom);
     for(let i=0;i<n;i++)if(!C.actor(1000*trial+i,k,i,0,0,0,1,'walk'))throw Error('missing actor');
     C.endStage();frames.push(performance.now()-t);
    }
    C.openStage(group,1,1/60,q,zoom);C.endStage();
    rows.push({trial,k,spawnFrames:frames.slice(0,4),steadyFrames:frames.slice(4),newCold:(C.npcPoolStats?.()?.cold??0)-(before?.cold??0)});
   }
   const births=rows.flatMap(r=>r.spawnFrames),sort=births.slice().sort((a,b)=>a-b);
   return {version,lod,median:sort[Math.floor(sort.length/2)],p95:sort[Math.ceil(sort.length*.95)-1],max:Math.max(...births),rows,stats:C.npcPoolStats?.()};
  },{version,lod});
  console.log(JSON.stringify(result));await page.close();
 }
}finally{await browser.close();server.close();}
