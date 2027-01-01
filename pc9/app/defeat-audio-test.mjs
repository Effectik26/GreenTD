import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {game,tick,command} from "./game.mjs";
import {battleAudio} from "./public/battle-audio.mjs";
import {clips} from "./public/audio-bank.mjs";
globalThis.localStorage={};
const listeners={};
globalThis.document={hidden:false,addEventListener(k,fn){listeners[k]=fn;}};
let now=0,wall=0;
const started=[],live=new Set(),params=[];
Object.defineProperty(globalThis,"performance",{value:{now:()=>wall},configurable:true});
class Param{
 value=1;
 setTargetAtTime(v,t,d){this.value=v;params.push([v,t,d]);}
 setValueAtTime(v){this.value=v;}
 linearRampToValueAtTime(v){this.value=v;}
 exponentialRampToValueAtTime(v){this.value=v;}
 cancelAndHoldAtTime(){} cancelScheduledValues(){}
}
class AudioNode{
 Q=new Param();gain=new Param();frequency=new Param();pan=new Param();playbackRate=new Param();
 threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
 connect(){return this;}disconnect(){}
 start(...a){this.args=a;started.push(this);live.add(this);}
 stop(t=now){this.end=t;}
}
class Context{
 state="running";sampleRate=32000;destination=new AudioNode();
 get currentTime(){return now;}
 createDynamicsCompressor(){return new AudioNode();}createGain(){return new AudioNode();}
 createOscillator(){return new AudioNode();}createBufferSource(){return new AudioNode();}
 createStereoPanner(){return new AudioNode();}createBiquadFilter(){return new AudioNode();}
 createBuffer(ch,len,rate){return{duration:len/rate,getChannelData:()=>new Float32Array(len)};}
 decodeAudioData({name}){
  return Promise.resolve({name,numberOfChannels:2,duration:name==="throne-fall"?5:210});
 }
 suspend(){return Promise.resolve();}
 resume(){return Promise.resolve();}
}
globalThis.AudioContext=Context;
globalThis.window={AudioContext:Context,addEventListener(){}};
globalThis.fetch=async path=>{
 const file=readFileSync(new URL("./public"+path,import.meta.url));assert.equal(file.subarray(0,4).toString(),"OggS");
 return{ok:true,arrayBuffer:async()=>({name:path.slice(1,-4)})};
};
const snd=await import("./public/sound.mjs");
const {createCombatJuiceAudio}=await import("./public/curse-juice-audio.mjs");
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
const advance=t=>{now+=t;wall+=t*1000;for(const n of [...live])if(n.end!==undefined&&n.end<=now){live.delete(n);n.onended?.();}};
const is=name=>n=>n.buffer?.name==="sfx"&&n.args?.[1]===clips[name][0][0];
const throne=n=>n.buffer?.name==="throne-fall";
const frames=(s,prev,seq)=>({s,seq,matchId:"test",players:[{level:1}],...prev});
snd.environment("day");await flush();advance(.25);
snd.cue("shot0");await flush();
assert(started.some(n=>n.buffer?.name==="battle-stereo"));
const initial=game(1,{map:"solo"});command(initial,0,{op:"wave"});
const before=structuredClone(initial);initial.hp=0;tick(initial);assert.equal(initial.phase,"lost");
initial.effects.push({k:9,id:++initial.event,age:0,type:1,pos:[0,0]});
let seq=1,base=started.length,firstNow=now;
snd.setMatchAudioState(initial,"classic");battleAudio(frames(before,{},seq++),frames(initial,{},seq++),0,snd.cue,snd.environment);
await flush();
const loss=started.slice(base).filter(throne);
assert.equal(loss.length,1);assert.equal(loss[0].playbackRate.value,1);
assert.deepEqual(loss[0].args,[firstNow,0,5]);assert.equal(loss[0].loop,false);
const count=started.length;
for(let i=0;i<140;i++){
 advance(.056);initial.finale=Math.min(5,i*.056);
 snd.setMatchAudioState(initial,"classic");
 for(const name of ["breach","shot0","collapse","lost","warn1"])snd.cue(name);
 snd.cueCurse("meteor");snd.cueBossAbility(0,"warning");
}
await flush();assert.equal(started.length,count,"duplicate loss or queued battle sounds");
snd.setMatchAudioState(null,null);snd.environment("hall");
snd.environment("day");snd.setMatchAudioState({...initial,finale:.06},"classic");
await flush();assert.equal(started.filter(throne).length,1,"same match after lobby");
const next=game(1,{map:"solo",mode:"curse"});
snd.setMatchAudioState(next,"second");snd.environment("night");await flush();
snd.setMatchAudioState({...next,phase:"lost",finale:1.3},"second");
await flush();const second=started.filter(throne).at(-1);
assert.equal(started.filter(throne).length,2);
assert(Math.abs(second.args[1]-1.3)<.001);
snd.environment("hall");assert(second.end<=now+.061,"exit fades active collapse");
snd.environment("day");
snd.setMatchAudioState({...initial,finale:2.4},"late");
snd.setMatchAudioState({...initial,finale:.05},"late");
assert.equal(started.filter(throne).length,2);
snd.setMatchAudioState({...initial,finale:0},"third");
document.hidden=true;listeners.visibilitychange();advance(.3);
document.hidden=false;listeners.visibilitychange();
snd.setMatchAudioState({...initial,finale:.3},"third");
snd.toggleSound();snd.toggleSound();
snd.setMatchAudioState({...initial,finale:.6},"third");
await flush();assert.equal(started.filter(throne).length,3,"no replay after hidden/mute");
snd.setMatchAudioState({...initial,phase:"won"},"won");await flush();
assert.equal(started.filter(throne).length,3,"victory never uses defeat mix");
assert(!started.some(is("collapse"))&&!started.some(is("lost")),"no legacy cues");
const calls=[],music=[],beds=[],mixer={cue:(k)=>calls.push(k),music:k=>music.push(k),sustain:r=>beds.push(r),reset(){},perspective:()=>[1,0]};
const ctl=createCombatJuiceAudio(mixer,()=>wall,()=>({allies:true,noticeVolume:1,music:true,damage:true}));
const curse=game(1,{map:"solo",mode:"curse"});
ctl.update(curse,0);curse.phase="fight";curse.elapsed=1;ctl.update(curse,0);
curse.curse.combatEvents=[{id:1,kind:"kill",owner:0,pos:[0,0],at:1,amount:10,boss:2,damageType:"physical"}];
curse.phase="lost";curse.hp=0;const n=calls.length;
for(let i=0;i<80;i++){advance(.05);ctl.update(curse,0);}
assert.equal(calls.length,n);assert.equal(music.filter(x=>x==="defeat").length,1);assert.deepEqual(beds.at(-1),[]);
console.log("Single stereo defeat, snapshots, menu, hidden window, late reconnect, new match, victory and Curse cleanup PASS");
