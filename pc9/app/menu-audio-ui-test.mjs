// Real Chromium, actual packaged audio and title-screen app, narrow IPC shim.
// APP_ROOT permits using the exact verified Windows package's app files.
// No Windows speakers/physical device are asserted by this test.
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {extname,join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {randomUUID} from "node:crypto";
import {Worker} from "node:worker_threads";
import {createProfile,loadout,edit,applyReceipt} from "./public/progression.mjs";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??"../../node_modules/playwright-core/index.mjs");
const here=fileURLToPath(new URL(".",import.meta.url));
const appRoot=process.env.APP_ROOT??here;
const publicDir=resolve(appRoot,"public"), soundFile=process.env.SOUND_MODULE??join(here,"public","sound.mjs");
const themeFile=process.env.THEME_FILE??join(publicDir,"theme.ogg"),expectedDuration=Number(process.env.THEME_SECONDS??191.6865);
const mime={".mjs":"text/javascript",".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".woff2":"font/woff2",".ogg":"audio/ogg",".webp":"image/webp",".glb":"model/gltf-binary",".png":"image/png"};
const srv=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://local"), name=decodeURIComponent(url.pathname).replace(/^\/+/,"")||"index.html", path=resolve(publicDir,name);
  if(!path.startsWith(publicDir+"/"))throw Error("outside");
  const file=await readFile(name==="sound.mjs"?soundFile:name==="theme.ogg"?themeFile:path);
  res.writeHead(200,{"Content-Type":mime[extname(path)]??"application/octet-stream"}).end(file);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>srv.listen(0,"127.0.0.1",r));
let br,workers=new Set();
const original=process.env.BASELINE==="1";
try{
 br=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??"/usr/bin/chromium",args:["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage","--mute-audio","--autoplay-policy=no-user-gesture-required"]});
 async function open({failed=false,muted=false,badRate=false}={}){
  const page=await br.newPage({viewport:{width:1360,height:830}});
  let attempts=0,errors=[],worker;
  const profile=createProfile(randomUUID(),"Audio QA");
  const startWorker=()=>{
   const current=worker=new Worker(new URL("./client.mjs",import.meta.url));workers.add(current);
   current.on("message",m=>{
    if(current!==worker)return;
    if(m.type==="progress"){if(applyReceipt(profile,m.receipt))page.evaluate(m=>window._testListen?.(m),{type:"profile",profile,fresh:true}).catch(()=>{});return;}
    if(["left","expired"].includes(m.type)){worker=null;void current.terminate();}
    page.evaluate(m=>window._testListen?.(m),m).catch(()=>{});
   });
  };
  await page.exposeFunction("testSend",m=>{if(m.type==="init"&&!worker)startWorker();if(m.type==="action"&&["create","join"].includes(m.action.op))m.action.profile=loadout(profile);worker?.postMessage(m);});
  await page.exposeFunction("testProfile",(op,arg)=>{if(op==="init")return {profile,message:""};edit(profile,op,arg);worker?.postMessage({type:"profileLoadout",profile:loadout(profile)});return profile;});
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/theme.ogg",r=>++attempts===1&&failed?r.fulfill({status:503,body:"test temporary read failure"}):r.continue());
  await page.addInitScript(({muted,badRate})=>{
   localStorage.valeBackdrop="still";localStorage.valeQuality="0";localStorage.valeSound=muted?"off":"on";
   if(muted)localStorage.valeMix_music="0";
   window.audioStarts=[];window.audioEnds=[];window.rateAttempts=[];
   const Context=window.AudioContext;
   window.AudioContext=class extends Context {
    constructor(options){window.rateAttempts.push(options?.sampleRate??null);if(badRate&&options?.sampleRate)throw new Error("test rejected audio rate");super(options);window.testAudioContext=this;}
   };
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(destination,...ports){
    if(this instanceof DynamicsCompressorNode&&destination instanceof AudioDestinationNode){
     const meter=this.context.createAnalyser();meter.fftSize=1024;connect.call(this,meter);connect.call(meter,destination);window.masterMeter=meter;return destination;
    }
    return connect.call(this,destination,...ports);
   };
   window.mixRms=()=>{if(!window.masterMeter)return 0;const samples=new Float32Array(window.masterMeter.fftSize);window.masterMeter.getFloatTimeDomainData(samples);return Math.sqrt(samples.reduce((n,x)=>n+x*x,0)/samples.length);};
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){window.audioStarts.push({offset:args[1],duration:args[2],length:this.buffer?.duration,loop:this.loop,time:this.context.currentTime});this.addEventListener("ended",()=>window.audioEnds.push(this.buffer?.duration));return start.apply(this,args)};
   window.vale={profile:(op,arg)=>window.testProfile(op,arg),send:m=>window.testSend(m),listen:f=>window._testListen=f,copy:async()=>true,window:()=>{}};
  },{muted,badRate});
  await page.goto("http://127.0.0.1:"+srv.address().port+"/index.html");
  await page.locator(".gateway.solo").waitFor();
  return {page,errors,attempts:()=>attempts};
 }
 const themes=p=>p.evaluate(()=>window.audioStarts.filter(e=>e.loop&&e.length>150));
 const waitTheme=p=>p.waitForFunction(()=>window.audioStarts.some(e=>e.loop&&e.length>150),undefined,{timeout:12000});
 const fail=await open({failed:true});
 if(original){
  await fail.page.waitForTimeout(4000);
  assert.equal(fail.attempts(),1);
  assert.equal((await themes(fail.page)).length,0);
  assert(await fail.page.evaluate(()=>window.testAudioContext.state==="running"&&window.audioStarts.some(e=>e.loop&&e.length<150)));
  console.log("RC11 baseline reproduces absent music after temporary first read failure despite successful hall/SFX initialization.");
 }else{
  await waitTheme(fail.page);
  assert.equal(fail.attempts(),2);
  assert.equal((await themes(fail.page)).length,1);
  assert(Math.abs((await themes(fail.page))[0].length-expectedDuration)<.05);
  await fail.page.waitForFunction(()=>window.mixRms()>.002,undefined,{timeout:12000});
  assert(await fail.page.evaluate(()=>window.testAudioContext.state==="running"));
  // Open/close real settings menu. The music must not be restarted.
  await fail.page.locator(".gateway.options").click();
  await fail.page.locator('[data-mix="music"]').waitFor();
  await fail.page.locator('[data-a="return"]').click();
  await fail.page.locator(".gateway.solo").waitFor();
  await fail.page.waitForTimeout(1500);
  assert.equal((await themes(fail.page)).length,1);
  assert.deepEqual(fail.errors,[]);
  console.log("Transient theme read failure: automatic retry without a click; real menu transitions preserve one loop. Decoded seconds:",(await themes(fail.page))[0].length,"; nonzero master mix confirmed.");

 }
 await fail.page.close();
 if(!original){
  const noRate=await open({badRate:true});
  await waitTheme(noRate.page);
  assert.deepEqual(await noRate.page.evaluate(()=>window.rateAttempts),[32000,null]);
  assert.deepEqual(noRate.errors,[]);
  console.log("Audio context retries with the native sample rate and plays the menu track.");
  await noRate.page.close();
  const mute=await open({muted:true});
  await mute.page.waitForTimeout(700);
  assert.equal(mute.attempts(),0);
  await mute.page.locator(".gateway.options").click();
  assert.equal(await mute.page.locator('[data-mix="music"]').inputValue(),"0");
  await mute.page.locator('[data-a="sound"]').click();
  await waitTheme(mute.page);
  assert.equal(await mute.page.locator('[data-mix="music"]').inputValue(),"0");
  await mute.page.locator('[data-mix="music"]').fill("47");
  assert.equal(await mute.page.evaluate(()=>localStorage.valeMix_music),"47");
  assert.equal((await themes(mute.page)).length,1);
  assert.deepEqual(mute.errors,[]);
  console.log("Stored mute and explicit 0% music are respected; real settings restore volume without duplicating the loop.");
  await mute.page.close();
 }
}finally{await Promise.all([...workers].map(w=>w.terminate()));await br?.close();srv.close();}
