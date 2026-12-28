// Deterministic regression for menu startup/retry and persisted mixer values.
// Context and clock are instrumented; shipped Vorbis headers are checked.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const timers=new Map(), listeners={}, starts=[], stopped=[], requests={}, rateAttempts=[];
let nextTimer=1, badRate=true, contextFails=0;
globalThis.setTimeout=(cb,ms)=>{const id=nextTimer++;timers.set(id,{cb,ms});return id;};
globalThis.clearTimeout=id=>timers.delete(id);
globalThis.localStorage={valeMix_music:"0",valeLevel:""};
globalThis.document={hidden:false,addEventListener:(key,fn)=>{listeners[key]=fn;}};
class Param{
 value=1;
 setTargetAtTime(v){this.value=v;}
 setValueAtTime(v){this.value=v;}
 linearRampToValueAtTime(v){this.value=v;}
 cancelAndHoldAtTime(){} cancelScheduledValues(){}
}
class AudioNode{
 gain=new Param();frequency=new Param();pan=new Param();playbackRate=new Param();
 threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
 connect(){return this;}disconnect(){}
 start(){starts.push(this.buffer?.name);}
 stop(){stopped.push(this.buffer?.name);this.onended?.();}
}
class Context{
 state="running";sampleRate=48000;currentTime=0;destination=new AudioNode();
 constructor(options){
  rateAttempts.push(options.sampleRate??null);
  if(badRate&&options.sampleRate)throw new Error("test sample-rate rejection");
  if(contextFails-->0)throw new Error("test temporary device rejection");
 }
 createDynamicsCompressor(){return new AudioNode();}
 createGain(){return new AudioNode();}
 createBufferSource(){return new AudioNode();}
 createStereoPanner(){return new AudioNode();}
 decodeAudioData(data){if(data.name==="theme"&&requests.theme===2)return Promise.reject(Error("test transient decode failure"));return Promise.resolve({name:data.name,duration:20});}
 resume(){this.state="running";return Promise.resolve();}
 suspend(){this.state="suspended";return Promise.resolve();}
}
globalThis.AudioContext=Context;
globalThis.window={AudioContext:Context,addEventListener:(key,fn)=>{listeners[key]=fn;}};
globalThis.fetch=async path=>{
 const name=path.slice(1,-4),count=requests[name]=(requests[name]??0)+1;
 const bytes=readFileSync(new URL("./public"+path,import.meta.url));
 assert.equal(bytes.subarray(0,4).toString(),"OggS");
 if(name==="theme"&&count===1)return{ok:false,status:503};
 return{ok:true,arrayBuffer:async()=>({name})};
};
const flush=async()=>{for(let i=0;i<24;i++)await Promise.resolve();};
const go=async ms=>{const [id,timer]=[...timers.entries()].find(([,timer])=>timer.ms===ms)??[];assert(timer,`expected retry at ${ms} ms`);timers.delete(id);timer.cb();await flush();};
const sound=await import("./public/sound.mjs");
assert.equal(sound.volume("music"),0,"explicit user mute preserved");
assert.equal(sound.volume("master"),60,"malformed empty preference ignores blank");
sound.menuMusic(true);await flush();
assert.deepEqual(rateAttempts,[48000,null],"native-rate fallback");
assert.deepEqual(starts,["hall"]);
assert.equal(requests.theme,1);
assert.equal(timers.size,1);
await go(1000);
assert.equal(requests.theme,2);
assert.equal(starts.filter(x=>x==="theme").length,0);
assert.equal(timers.size,1);
await go(2000);
assert.equal(requests.theme,3);
assert.deepEqual(starts,["hall","theme"]);
assert.equal(timers.size,0);
sound.setVolume(47,"music");sound.menuMusic(true);listeners.pointerdown();await flush();
assert.equal(localStorage.valeMix_music,47);
assert.equal(starts.filter(x=>x==="theme").length,1,"same-scene wake cannot duplicate");
document.hidden=true;listeners.visibilitychange();await flush();
document.hidden=false;listeners.visibilitychange();await flush();
assert.equal(starts.filter(x=>x==="theme").length,1,"visibility restore cannot duplicate");
sound.menuMusic(false);await flush();
assert(stopped.includes("theme"),"menu music stops leaving menu");
sound.menuMusic(true);await flush();
assert.equal(starts.filter(x=>x==="theme").length,2,"return to title restarts exactly one");
assert.equal(requests.theme,3,"successful read remains cached");
sound.toggleSound();assert(!sound.soundOn());assert.equal(timers.size,0);
sound.toggleSound();await flush();assert(sound.soundOn());assert.equal(starts.filter(x=>x==="theme").length,2);
console.log("Menu audio: failed read and decode retry, native sample-rate fallback, saved mute/volume, visibility, scene transitions and dedup PASS (mock WebAudio).");
