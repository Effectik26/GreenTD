// Optional full WebGL regression. Use CHROMIUM and PLAYWRIGHT_MODULE to locate the browser and dependency.
// Test-only observational hooks sample the production scene and altar without patching their source files.
// Simulated rAF timestamps check animation progress, not actual hardware frame rate.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {createReadStream} from "node:fs";
import {join,extname} from "node:path";
import {fileURLToPath} from "node:url";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
import {game} from "./game.mjs";
const root=fileURLToPath(new URL("./public/",import.meta.url));
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".css":"text/css",".webp":"image/webp",".woff2":"font/woff2",".ogg":"audio/ogg",".glb":"model/gltf-binary",".png":"image/png",".svg":"image/svg+xml"};
const srv=createServer(async(req,res)=>{try{
 const path=new URL(req.url,"http://local").pathname;
 const p=join(root,path);
 if(path==="/index.html"){let x=await readFile(p,"utf8");return res.writeHead(200,{"Content-Type":"text/html"}).end(x.replace(/<script type="module" src="\/boot\.mjs"><\/script>/,""))}
 if(path==="/scene.mjs"){
 let x=await readFile(p,"utf8");
 const marker='paint(view + (soft && !book ? skyKey : ""), book);';
 assert(x.includes(marker));x=x.replace(marker,marker+'\n globalThis.__rendered.push({age:f,host:s?.finale,phase:s?.phase,tri:r.info.render.triangles,calls:r.info.render.calls,zoom,soft:!!soft});');
 return res.writeHead(200,{"Content-Type":"text/javascript"}).end(x);
 }
 if(path==="/world.mjs"){
 let x=await readFile(p,"utf8");
 const marker='const fall = Math.min(1, Math.max(0, (f - 2.15) / 0.83)) ** 2;';
 assert(x.includes(marker));x=x.replace(marker,marker+'\n globalThis.__altar.push({age:f,fall});');
 return res.writeHead(200,{"Content-Type":"text/javascript"}).end(x);
 }
 await stat(p);res.setHeader("Content-Type",mime[extname(p)]??"application/octet-stream");createReadStream(p).pipe(res);
}catch(e){res.writeHead(404).end();}});
await new Promise((r,j)=>srv.listen(0,"127.0.0.1",r).once("error",j));
let br;
try {
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage","--mute-audio","--disable-gpu-sandbox"]});
 const page=await br.newPage({viewport:{width:640,height:360}});
 const errors=[];page.on("pageerror",e=>{errors.push(e.message);console.error("PAGE",e.message);});page.on("console",e=>{if(e.type()==="error")console.error("console",e.text())});
 await page.addInitScript(()=>{localStorage.valeQuality="0";localStorage.valeSound="off";localStorage.valeBackdrop="still";let q=[];globalThis.requestAnimationFrame=f=>q.push(f);globalThis.__step=ms=>{const old=q;q=[];for(const f of old)f(ms);};globalThis.__rendered=[];globalThis.__altar=[];});
 await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");
 const mode=process.env.FINALE_MODE??"curse";
 const state=game(1,{mode,map:"solo",difficulty:"normal"});state.sync=false;state.paused=false;
 await page.evaluate(async (s)=>{const scene=await import("/scene.mjs");globalThis.__s=s;globalThis.__scene=scene;scene.center(null,s);scene.setup(()=>({s:__s,id:-1,book:null,atlasOpen:false,selectedUnit:null,localPlayer:0}),()=>{});},JSON.parse(JSON.stringify(state)));
 console.log("scene ready, warming");
 await page.evaluate(()=>__step(1000));
 console.log("warm",await page.evaluate(()=>__rendered.at(-1)));
 await page.evaluate(()=>{globalThis.__s={...__s,phase:"lost",hp:0,finale:2.2};__rendered.length=0;__altar.length=0;});
 for(let i=0;i<6;i++){await page.evaluate(ms=>__step(ms),1200+i*1000/60);console.log("frame",i);}
 const samples=await page.evaluate(()=>({r:__rendered,a:__altar}));
 console.log(JSON.stringify(samples));assert.equal(samples.r.length,6);assert.equal(samples.a.length,6);
 assert.equal(new Set(samples.a.map(x=>x.fall)).size,6);assert(samples.r.every(x=>x.host===2.2&&x.phase==="lost"&&x.calls>0&&x.tri>0));assert.deepEqual(errors,[]);
 console.log("Actual complete scene, "+mode+" loss: six render/altar poses over one frozen host snapshot, software draw calls/triangles verified.");
}finally{await br?.close();srv.close();}
