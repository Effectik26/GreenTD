import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {game,tick,command} from "./game.mjs";
import {battleAudio} from "./public/battle-audio.mjs";
import {clips} from "./public/audio-bank.mjs";
globalThis.localStorage={};
globalThis.document={hidden:false,addEventListener(){}};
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
 gain=new Param();frequency=new Param();pan=new Param();playbackRate=new Param();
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
 decodeAudioData(data){return Promise.resolve({name:data.name,duration:data.name==="sfx"?155:20});}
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
const active=n=>n.end===undefined;
const frames=(s,prev,seq)=>({s,seq,matchId:"test",players:[{level:1}],...prev});
snd.environment("day");await flush();advance(.25);
snd.cue("shot0");await flush();
assert(started.some(n=>n.buffer?.name==="sfx"));
const initial=game(1,{map:"solo"});command(initial,0,{op:"wave"});
const before=structuredClone(initial);initial.hp=0;tick(initial);assert.equal(initial.phase,"lost");
initial.effects.push({k:9,id:++initial.event,age:0,type:1,pos:[0,0]});
let seq=1,base=started.length,firstNow=now;
snd.setMatchAudioState(initial,"classic");battleAudio(frames(before,{},seq++),frames(initial,{},seq++),0,snd.cue,snd.environment);
await flush();
const collapse=started.slice(base).find(is("collapse")),lost=started.slice(base).find(is("lost"));
assert(collapse&&lost);assert.equal(collapse.playbackRate.value,1);assert.equal(lost.playbackRate.value,1);
assert(Math.abs(collapse.args[0]-firstNow-2.25)<.01);
assert(lost.args[0]>=collapse.args[0]+collapse.args[2]);assert.equal(lost.args[1],clips.lost[0][0]);
const count=started.length;for(let i=0;i<100;i++){advance(.065);initial.finale=Math.min(5,i*.065);snd.setMatchAudioState(initial,"classic");snd.cue("breach");snd.cue("shot0");snd.cue("collapse");snd.cueCurse("meteor");}
await flush();assert.equal(started.length,count,"defeat doesn't repeat or accept combat cues");
assert.equal(collapse.args[2],clips.collapse[0][1]);assert.equal(lost.args[2],clips.lost[0][1]);
// Fresh match allows normal audio again; leaving cancels queued finale.
snd.setMatchAudioState(game(1,{map:"solo"}),"second");snd.environment("night");await flush();advance(.3);snd.cue("shot1");await flush();assert(started.some(n=>n.buffer?.name==="sfx"&&n.args?.[1]===clips.shot1[0][0])||started.some(n=>n.buffer?.name==="sfx"&&clips.shot1.some(v=>v[0]===n.args?.[1])));
const late=structuredClone(initial);late.finale=5;snd.setMatchAudioState(late,"late");await flush();assert.equal(started.filter(is("collapse")).length,1,"late reconnect cannot replay crumbling sound");
snd.environment("hall");await flush();assert(!started.filter(is("lost")).some(n=>active(n)&&n.args[0]>now),"menu cancels queued defeat");
const calls=[],music=[],beds=[],mixer={cue:(k)=>calls.push(k),music:k=>music.push(k),sustain:r=>beds.push(r),reset(){},perspective:()=>[1,0]};
const ctl=createCombatJuiceAudio(mixer,()=>wall,()=>({allies:true,noticeVolume:1,music:true,damage:true}));
const curse=game(1,{map:"solo",mode:"curse"});
ctl.update(curse,0);curse.phase="fight";curse.elapsed=1;ctl.update(curse,0);
curse.curse.combatEvents=[{id:1,kind:"kill",owner:0,pos:[0,0],at:1,amount:10,boss:2,damageType:"physical"}];
curse.phase="lost";curse.hp=0;const n=calls.length;
for(let i=0;i<80;i++){advance(.05);ctl.update(curse,0);}
assert.equal(calls.length,n);assert.equal(music.filter(x=>x==="defeat").length,1);assert.deepEqual(beds.at(-1),[]);
console.log("Defeat audio: real host loss, single fixed-pitch collapse and defeat clip, zero overlap, no battle queue, stale reconnect/leave and Curse cleanup PASS.");
