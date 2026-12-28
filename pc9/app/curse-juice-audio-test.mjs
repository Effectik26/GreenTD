// Browser mixer integration through deterministic WebAudio doubles. No real audio
// hardware/listening is represented. Each start/stop/route is observable.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
globalThis.localStorage={};
globalThis.document={hidden:false,addEventListener(){}};
let currentTime=0, pendingTime=0, nextId=0;
const started=[],live=new Set(),fetches=[],params=[];
class Param{
 value=1;
 setTargetAtTime(v,t,d){this.value=v;params.push([v,t,d])}
 setValueAtTime(v){this.value=v}
 linearRampToValueAtTime(v){this.value=v}
 exponentialRampToValueAtTime(v){this.value=v}
 cancelAndHoldAtTime(){} cancelScheduledValues(){}
}
class AudioNode {
 id=++nextId;gain=new Param();frequency=new Param();pan=new Param();playbackRate=new Param();
 threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
 connect(){return this}disconnect(){}
 start(...a){this.args=a;started.push(this);live.add(this);}
 stop(t=currentTime){this.end=t;}
}
function advance(t){
 currentTime+=t; pendingTime+=t*1000;
 for(const n of [...live])if(n.end!==undefined&&n.end<=currentTime){live.delete(n);n.onended?.()}
}
const dur={"curse-theme":57.6,"curse-finale":38.4,"curse-calm":38.4,"curse-pulse":57.6,"curse-finale-pulse":38.4,"curse-alarm":4.8,"curse-victory":9};
let decodeName;
class Context{
 state="running";sampleRate=32000;destination=new AudioNode();
 get currentTime(){return currentTime}
 createDynamicsCompressor(){return new AudioNode()}createGain(){return new AudioNode()}
 createOscillator(){return new AudioNode()}createBufferSource(){return new AudioNode()}
 createStereoPanner(){return new AudioNode()}createBiquadFilter(){return new AudioNode()}
 createBuffer(ch,len,rate){const d=new Float32Array(len);return {duration:len/rate,getChannelData:()=>d,synth:true};}
 decodeAudioData(data){assert(data.byteLength>32);return Promise.resolve({name:data.name,duration:dur[data.name]??1});}
 resume(){this.state="running";return Promise.resolve()}suspend(){this.state="suspended";return Promise.resolve()}
}
globalThis.window={AudioContext:Context,addEventListener(){}};
globalThis.AudioContext=Context;
globalThis.fetch=async path=>{
 const f=readFileSync(new URL("./public"+path,import.meta.url));
 const name=path.slice(1,-4);
 assert.equal(f.subarray(0,4).toString(),"OggS");
 fetches.push(name);
 return {ok:true,arrayBuffer:async()=>({byteLength:f.length,name})};
};
const sound=await import("./public/sound.mjs"),settings=await import("./public/combat-juice-settings.mjs"),
 audio=await import("./public/curse-juice-audio.mjs");
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
const playing=()=>[...live].filter(n=>n.buffer?.name&&n.end===undefined).map(n=>n.buffer.name).sort();
const sustainSources=()=>[...live].filter(n=>n.loop&&n.buffer?.synth&&n.end===undefined);
sound.environment("hall");await flush();
assert.deepEqual(playing(),["hall","theme"]);
sound.menuMusic(false);sound.environment("day");sound.setCurseMusic("prep");await flush();advance(3);
assert.deepEqual(playing(),["curse-calm","day"]);
sound.setCurseMusic("battle");await flush();advance(3);
assert.deepEqual(playing(),["curse-theme","day"]);
const original=started.find(n=>n.buffer?.name==="curse-theme");
sound.setCurseMusic("tension");await flush();advance(1);
assert.deepEqual(playing(),["curse-pulse","curse-theme","day"]);
assert.equal(started.filter(n=>n.buffer?.name==="curse-theme").length,1);
const layer=started.find(n=>n.buffer?.name==="curse-pulse");
assert(Math.abs(layer.args[1]-(layer.args[0]-original.args[0]+original.args[1])%57.6)<1e-4);
sound.setCurseMusic("boss",{critical:true});await flush();advance(1);
assert.deepEqual(playing(),["curse-alarm","curse-finale","curse-finale-pulse","day"]);
sound.setCurseMusic("final",{critical:true});await flush();
assert.equal(started.filter(n=>n.buffer?.name==="curse-finale").length,1);
sound.setCurseMusic("victory");await flush();advance(1);
const won=started.find(n=>n.buffer?.name==="curse-victory");assert(won&&!won.loop);
settings.setJuiceSetting("music",false);sound.setCurseMusic("victory");advance(1);
assert.deepEqual(playing(),["day"]);
settings.setJuiceSetting("music",true);
sound.resetCurseAudio();advance(2);
for(const name of ["curse-calm","curse-pulse","curse-finale-pulse","curse-alarm","curse-victory"])
 assert(fetches.includes(name));
const ids=Object.keys((await import("./public/curse-spell-defs.mjs")).SPELLS)
 .concat(Object.keys((await import("./public/curse-spell-defs.mjs")).ULTIMATES));
for(const key of ids){
 for(const phase of ["prepare","activation","impact","sustain","finish"]){
  advance(2.2);assert(sound.cueCurse(key,{phase}),key+" "+phase);
 }
 advance(2.2);assert(sound.cueCurse("ready",{spell:key}),key+" ready");
}
// A simultaneous readiness wave is coalesced and local notice volume is used.
advance(2.2);assert(sound.cueCurse("ready",{spell:"meteor"}));assert(!sound.cueCurse("ready",{spell:"freeze"}));
advance(1);settings.setJuiceSetting("ready",false);assert(!sound.cueCurse("ready",{spell:"meteor"}));
settings.setJuiceSetting("ready",true);settings.setJuiceSetting("noticeVolume",0);
assert(!sound.cueCurse("ready",{spell:"meteor"}));assert(!sound.cueCombatStreak(20));
settings.setJuiceSetting("noticeVolume",.65);
for(const threshold of [2,3,5,10,20,35,50]){advance(2);assert(sound.cueCombatStreak(threshold));}
assert(!sound.cueCombatStreak(50));advance(2);assert(!sound.cueCombatStreak(3,true));
settings.setJuiceSetting("streaks",false);assert(!sound.cueCombatStreak(50));settings.setJuiceSetting("streaks",true);
sound.listenAt([0,0],20,20);
const active=[
 {spell:"ash",pos:[0,0]},{spell:"ash",pos:[1,0]},{spell:"meteor",pos:[2,0]},
 {spell:"hole",pos:[0,0]},{spell:"ward",pos:[0,0]},{spell:"greed",pos:[2,0]},
];
sound.setCurseSustain(active);assert.equal(sustainSources().length,3);
const sustainStarts=started.length;
for(let i=0;i<8;i++)sound.setCurseSustain(active);
assert.equal(started.length,sustainStarts);
sound.setCurseSustain([]);advance(.4);assert.equal(sustainSources().length,0);
sound.resetCurseAudio();advance(2);

// Controller dependency injection verifies the exact state and event policy,
// independent of browser frame/timing and its shared mixer throttling.
const calls=[],music=[],beds=[],mixer={cue:(key,options)=>{calls.push([key,options]);return true;},
 music:(key,options)=>music.push([key,options]),sustain:r=>beds.push(r),reset:()=>calls.push(["reset"]),
 perspective:()=>[1,0]};
const ctl=audio.createCombatJuiceAudio(mixer,()=>pendingTime,settings.juiceSettings);
const s={mode:"curse",phase:"prep",elapsed:1,w:0,n:4,hp:16,maxHp:16,map:"solo",units:[],built:{},
 curse:{combatEvents:[],spells:{zones:[]}}};
let id=0;
function e(kind,extra={}){return{id:++id,kind,at:s.elapsed,owner:0,pos:[0,0],amount:20,damageType:"physical",...extra};}
function frame(dt=.15){s.elapsed+=dt;pendingTime+=dt*1000;ctl.update(s,0);}
s.curse.combatEvents.push(e("kill",{boss:6}));ctl.update(s,0);
assert.equal(calls.length,0);assert.equal(music.at(-1)[0],"prep"); // no replay on first sight
s.phase="fight";s.w=6;frame();
s.curse.combatEvents.push(e("hit",{critical:true}),e("kill",{damageType:"ice"}));frame();frame();
assert(calls.some(x=>x[0]==="strike-critical"));assert(calls.some(x=>x[0]==="death-ice"));
const after=calls.length;for(let i=0;i<4;i++)frame();assert.equal(calls.length,after);
s.curse.combatEvents.push(e("kill",{elite:"berserker",damageType:"fire"}));frame();
assert.equal(calls.at(-1)[0],"death-elite");
s.curse.combatEvents.push(e("kill",{boss:3,owner:1}));frame();assert.equal(calls.at(-1)[0],"boss-death3");
s.curse.combatEvents.push(e("kill",{at:s.elapsed-2,damageType:"magic"}));frame();
assert.equal(calls.at(-1)[0],"boss-death3"); // stale reconnect history
s.hp=3;frame();assert(music.at(-1)[1].critical);s.hp=4;frame();assert(music.at(-1)[1].critical);
s.hp=6;frame();assert(!music.at(-1)[1].critical);
s.units=Array.from({length:65},()=>({hp:2,k:0}));frame();assert.equal(music.at(-1)[0],"battle");
frame(2.1);frame(5);assert.equal(music.at(-1)[0],"tension");
s.units=[];frame();assert.equal(music.at(-1)[0],"tension"); // no oscillation
s.units=[{hp:20,k:9}];frame();assert.equal(music.at(-1)[0],"boss");
s.w=40;frame();assert.equal(music.at(-1)[0],"final");
s.curse.spells.zones=[{kind:"hole",owner:0,pos:[0,0],until:s.elapsed+5}];frame();assert.equal(beds.at(-1)[0].spell,"hole");
s.paused=true;s.curse.combatEvents.push(e("hit",{damageType:"electric"}));frame(0);
assert.equal(music.at(-1)[0],"paused");assert.equal(beds.at(-1).length,0);
const paused=calls.length;s.paused=false;frame();assert.equal(calls.length,paused);
s.phase="won";frame();assert.equal(music.at(-1)[0],"victory");assert.equal(beds.at(-1).length,0);
ctl.update(null);assert.equal(calls.at(-1)[0],"reset");
const reset=calls.length;ctl.update({mode:"classic",phase:"fight"});assert.equal(calls.length,reset);
settings.setJuiceSetting("allies",false);
assert.equal(audio.combatCueFor(e("hit",{owner:3}),0,settings.juiceSettings(),mixer.perspective),null);
assert(audio.combatCueFor(e("kill",{owner:3,boss:6}),0,settings.juiceSettings(),mixer.perspective));
settings.resetJuiceSettings();
sound.environment("hall");await flush();advance(3);assert.deepEqual(playing(),["hall","theme"]);
console.log("Curse Juice audio: 18×5 distinct stage routes, 18 readiness cues, 7 streaks, mixer stems, synchronized layers, hysteresis, heartbeat, pause/reset/dedup and original OGG headers OK (mock WebAudio)");
// The journal handles statuses. The host effects own projectile contacts,
// creature deaths and criticals, with or without a journal. Preserve
// the identical sample fallback used by the classic game.
const {game}=await import("./game.mjs"), {battleAudio}=await import("./public/battle-audio.mjs");
const sample=game(1,{map:"solo"}),snapshot=(s,seq)=>({s,seq,matchId:"audio",players:[{level:1}]});
sample.elapsed=0;
const old=structuredClone(sample);
const newer=structuredClone(sample);
newer.effects=[{id:1,k:0,pos:[0,0],age:0},{id:2,k:9,type:0,pos:[0,0],age:0},{id:3,k:13,pos:[0,0],age:0}];
newer.event=3;
function legacy(before,after){const keys=[];battleAudio(snapshot(before,1),snapshot(after,2),0,k=>keys.push(k),()=>{});return keys;}
assert.deepEqual(legacy(old,newer),["hit0","death0","crit"]);
old.mode=newer.mode="curse";old.curse={};newer.curse={};
assert.deepEqual(legacy(old,newer),["hit0","death0","crit"]);
old.curse.combatEvents=[];newer.curse.combatEvents=[];
assert.deepEqual(legacy(old,newer),["hit0","death0","crit"]);
const muted=[];
const fxController=audio.createCombatJuiceAudio({...mixer,cue:k=>muted.push(k)},()=>pendingTime,settings.juiceSettings);
const current={...s,phase:"fight",effects:[],curse:{...s.curse,combatEvents:[]}};
fxController.update(current);
current.curse.combatEvents.push(e("hit",{tower:1}),e("kill",{boss:3}),e("hit",{spell:"meteor"}));
for(let j=0;j<3;j++){pendingTime+=150;fxController.update(current);}
assert.deepEqual(muted,[],"no second journal sample");
console.log("New journal avoids duplicate sample voices; legacy Curse/classic fallback unchanged");
