import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright-core';
const root=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app','public');
const server=http.createServer(async(req,res)=>{try{if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html><body style="margin:0"></body></html>')}const p=path.join(root,req.url);res.setHeader('Content-Type',p.endsWith('.mjs')||p.endsWith('.js')?'text/javascript':'application/octet-stream');res.end(await fs.readFile(p));}catch(e){res.writeHead(404);res.end(String(e))}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const chrome=(await import('@sparticuz/chromium')).default;
const browser=await chromium.launch({headless:true,executablePath:await chrome.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--no-zygote']});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:800,height:600}});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
  const T=await import('/three.js'),{createHeartGateStage}=await import('/heart-gates.mjs'),{heart}=await import('/heart-map.mjs'),{newHeartMaps}=await import('/heart-family-maps.mjs');
  const renderer=new T.WebGLRenderer({alpha:false,preserveDrawingBuffer:true});renderer.setSize(800,600);
  document.body.append(renderer.domElement);const scene=new T.Scene();scene.background=new T.Color(0x171519);
  const camera=new T.OrthographicCamera(-4,4,3,-3,.1,100);
  const group=new T.Group();scene.add(group);const stage=createHeartGateStage(group);
  const counts=[];
  for(const [map,spec] of Object.entries({heart,...newHeartMaps})){
   const gates=spec.paths.map((_,g)=>g),s={map,phase:'fight',gates,elapsed:1.1,left:12,units:[{originGate:0,d:.1}]};
   stage.update(s,spec,1.1,2,false);
   const [x,z]=spec.paths[0][0];camera.position.set(x,7,z+7);camera.lookAt(x,1,z);renderer.render(scene,camera);
   let pixel=new Uint8Array(800*600*4);const gl=renderer.getContext();gl.readPixels(0,0,800,600,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   let lit=0;for(let i=0;i<pixel.length;i+=4)if(pixel[i]>80||pixel[i+1]>80||pixel[i+2]>90)lit++;
   counts.push({map,lit,calls:renderer.info.render.calls,glError:gl.getError()});
  }
  return counts;
 });
 console.log(result);assert.equal(errors.length,0,JSON.stringify(errors));assert.ok(result.every(x=>x.lit>500&&x.calls>=3&&x.glError===0));console.log('PASS real WebGL threshold, rune and spark shaders on all four maps');
 await page.screenshot({path:'qa/gate-shader-fixture.png'});
}finally{await browser.close();server.close()}
