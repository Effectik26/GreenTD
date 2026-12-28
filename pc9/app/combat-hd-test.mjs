import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {hdClips} from "./public/combat-hd-bank.mjs";
import {clips} from "./public/audio-bank.mjs";
import {setJuiceSetting} from "./public/combat-juice-settings.mjs";
let t=1, decoded=[], starts=[], live=new Set(), peak=0, fail=false;
globalThis.localStorage={};
globalThis.document={hidden:false,addEventListener(){}};
class Param { value=1; setTargetAtTime(v){this.value=v;} setValueAtTime(v){this.value=v;} linearRampToValueAtTime(v){this.value=v;} exponentialRampToValueAtTime(v){this.value=v;} cancelAndHoldAtTime(){} cancelScheduledValues(){} }
class Node {
 gain=new Param();frequency=new Param();pan=new Param();playbackRate=new Param();threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
 connect(){return this;} disconnect(){}
 start(...args){this.args=args;this.end=args.length===3?args[0]+args[2]/this.playbackRate.value:Infinity; starts.push(this);live.add(this);peak=Math.max(peak,[...live].filter(n=>n.buffer?.name==='combat-hd').length);}
 stop(when=t){this.end=when;if(when<=t){live.delete(this);this.onended?.();}}
}
class Context {
 state='running';sampleRate=48000;destination=new Node();get currentTime(){return t;}
 createDynamicsCompressor(){return new Node();}createGain(){return new Node();}createBufferSource(){return new Node();}createStereoPanner(){return new Node();}createOscillator(){return new Node();}createBiquadFilter(){return new Node();}
 createBuffer(_,len,rate){return{duration:len/rate,getChannelData:()=>new Float32Array(len)};}
 decodeAudioData(x){decoded.push(x.name);return Promise.resolve({name:x.name,duration:x.name==='combat-hd'?10.74:160});}
 resume(){return Promise.resolve();} suspend(){return Promise.resolve();}
}
globalThis.AudioContext=Context;globalThis.window={AudioContext:Context,addEventListener(){}};
globalThis.fetch=async url=>{const name=url.slice(1,-4);if(fail&&name==='combat-hd')return{ok:false,status:404};assert.equal(readFileSync(new URL('./public'+url,import.meta.url)).subarray(0,4).toString(),'OggS');return{ok:true,arrayBuffer:async()=>({name})};};
const flush=async()=>{for(let n=0;n<24;n++)await Promise.resolve();};
const advance=(s)=>{t+=s;for(const n of [...live])if(n.end<=t){live.delete(n);n.onended?.();}};
const used=(name,key,after)=>starts.slice(after).some(n=>n.buffer?.name===name&&(name==='combat-hd'?hdClips:clips)[key]?.some(([offset])=>offset===n.args?.[1]));
assert.deepEqual(Object.keys(hdClips).sort(),['crit','hit1','hit2','hit3']);
let end=0;for(const [start,len] of Object.values(hdClips).flat().sort((a,b)=>a[0]-b[0])){assert(start>=end&&len>.5);end=start+len;}assert(end<=10.74);
const snd=await import('./public/sound.mjs');
snd.environment('day');await flush();assert.equal(decoded.filter(x=>x==='combat-hd').length,1);
for(const [legacy,curse] of [['hit1','strike-fire'],['hit2','strike-ice'],['hit3','strike-electric'],['crit','strike-critical']]){
  advance(2);let n=starts.length;snd.cue(legacy,[0,0]);await flush();assert(used('combat-hd',legacy,n));assert(!used('sfx',legacy,n));
  advance(2);n=starts.length;assert(snd.cueCurse(curse,{pos:[0,0],strength:1.2}));await flush();assert(used('combat-hd',legacy,n));assert(!used('sfx',legacy,n));
}
advance(2);let n=starts.length;snd.cue('shot1');snd.cue('shot0');await flush();assert(used('sfx','shot1',n)&&used('sfx','shot0',n));
advance(2);setJuiceSetting('allies',false);n=starts.length;assert(!snd.cueCurse('strike-fire',{ally:true,pos:[0,0]}));await flush();assert.equal(starts.length,n);
setJuiceSetting('allies',true);
// Dense overlapping volley; all four cues share the real combat voice budget.
for(let frame=0;frame<150;frame++){advance(.04);for(let j=0;j<20;j++){snd.cue('hit1',[0,0]);snd.cue('hit2',[0,0]);snd.cue('hit3',[0,0]);snd.cue('crit',[0,0]);snd.cueCurse('strike-fire',{pos:[0,0]});}await flush();}
assert(peak<=8,'seven voices plus de-click handover only: '+peak);assert.equal(decoded.filter(x=>x==='combat-hd').length,1);
snd.setVolume(0,'combat');advance(2);n=starts.length;snd.cue('hit1');assert(!snd.cueCurse('strike-electric'));await flush();assert.equal(starts.length,n);snd.setVolume(70,'combat');
snd.menuMusic(true);await flush();advance(2);n=starts.length;snd.cue('hit1');assert(!snd.cueCurse('strike-electric'));await flush();assert.equal(starts.length,n);
// Faulted bank retains the old sound instead of losing attacks altogether.
fail=true;const fallback=await import('./public/sound.mjs?hd-fallback');fallback.environment('day');await flush();advance(2);n=starts.length;fallback.cue('hit1');await flush();assert(used('sfx','hit1',n));
console.log('Approved B takes: Classic + Curse routing, dense volleys, ally/mute/menu guards, single decode and legacy fallback PASS; peak='+peak);
