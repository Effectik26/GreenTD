import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs');
const dir=resolve(process.env.APP_ROOT??fileURLToPath(new URL('.',import.meta.url)),'public');
const srv=createServer(async(req,res)=>{
 try{
  const name=new URL(req.url,'http://local').pathname;
  if(name==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Audio QA</title><button>Audio</button>');return;}
  const path=resolve(dir,'.'+name);
  assert(path.startsWith(dir+'/'));const b=await readFile(path);
  res.writeHead(200,{'Content-Type':extname(path)==='.ogg'?'audio/ogg':'text/javascript'}).end(b);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
let br;
try{
 br=await chromium.launch({executablePath:process.env.CHROMIUM??'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio','--autoplay-policy=no-user-gesture-required']});
 const page=await br.newPage();let errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+srv.address().port);
 const actual=await page.evaluate(async()=>{
   const {hdClips}=await import('/combat-hd-bank.mjs');
   const b=await new OfflineAudioContext(2,1,48000).decodeAudioData(await fetch('/combat-hd.ogg').then(r=>r.arrayBuffer()));
   const stats=Object.entries(hdClips).flatMap(([key,rows])=>rows.map(([s,d])=>{
     let peak=0,sum=0,total=0,side=0;
     const left=b.getChannelData(0),right=b.getChannelData(1);
     for(let i=Math.round(s*b.sampleRate);i<Math.round((s+d)*b.sampleRate);i++){peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));sum+=left[i]**2+right[i]**2;side+=(left[i]-right[i])**2;total+=2;}
     return {key,peak,rms:Math.sqrt(sum/total),side:Math.sqrt(side/total)};
   }));
   return {channels:b.numberOfChannels,duration:b.duration,stats};
 });
 assert.equal(actual.channels,2);assert.equal(actual.stats.length,8);
 assert(actual.stats.every(x=>x.peak>.1&&x.peak<1&&x.rms>.008&&x.side>.001),JSON.stringify(actual));
 const result=await page.evaluate(async()=>{
   const sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const starts=[],active=new Set(),decoded=[];
   let peak=0,context,meter;
   const AC=window.AudioContext, connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
   window.AudioContext=class extends AC{
    constructor(o){super(o);context=this;}
    async decodeAudioData(data){const b=await super.decodeAudioData(data);decoded.push(b.duration);return b;}
   };
   AudioNode.prototype.connect=function(out,...args){if(this instanceof DynamicsCompressorNode&&out instanceof AudioDestinationNode){meter=this.context.createAnalyser();meter.fftSize=2048;connect.call(this,meter);connect.call(meter,out);return out;}return connect.call(this,out,...args);};
   AudioBufferSourceNode.prototype.start=function(...args){const hd=this.buffer?.duration>10.70&&this.buffer?.duration<10.80&&!this.loop;starts.push({hd,offset:args[1],duration:args[2]});if(hd){active.add(this);peak=Math.max(peak,active.size);this.addEventListener('ended',()=>active.delete(this));}return start.apply(this,args);};
   const snd=await import('/sound.mjs');
   snd.setVolume(100);snd.setVolume(100,'combat');snd.setVolume(0,'music');snd.setVolume(0,'environment');snd.setVolume(0,'ui');snd.setVolume(0,'alert');
   snd.environment('day');
   for(let i=0;i<100&&!decoded.some(x=>x>10.70&&x<10.80);i++)await sleep(50);
   await sleep(100);
   const isolated=[];
   for(const [key,curse] of [['hit1','strike-fire'],['hit2','strike-ice'],['hit3','strike-electric'],['crit','strike-critical']]){
     for(const route of ['classic','curse']){
       const before=starts.length;
       if(route==='classic')snd.cue(key,[0,0]);else snd.cueCurse(curse,{pos:[0,0]});
       let rms=0;
       for(let j=0;j<35;j++){await sleep(30);if(meter){const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);rms=Math.max(rms,Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length));}}
       isolated.push({key,route,rms,starts:starts.slice(before)});
       await sleep(650);
     }
   }
   for(let i=0;i<80;i++){for(let j=0;j<20;j++){snd.cue('hit1');snd.cue('hit2');snd.cue('hit3');snd.cue('crit');}await sleep(40);}
   await sleep(1700);
   const before=starts.length;snd.setVolume(0,'combat');snd.cue('hit1');snd.cueCurse('strike-ice');await sleep(250);
   return {isolated,peak,decoded,muted:starts.length===before,state:context?.state};
 });
 assert.equal(result.state,'running');assert(result.isolated.every(x=>x.rms>.001&&x.starts.filter(s=>s.hd).length===1),JSON.stringify(result));assert(result.peak<=8,JSON.stringify(result));assert(result.muted);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({actual,result},null,2));console.log('Real Chromium WebAudio: all eight B takes decode, both modes make measurable output, dense-volley cap and mute PASS.');
}finally{await br?.close();srv.close();}
