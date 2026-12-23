// Headless Three.js instance-write and mixer-routing regression test.
// No GPU or audio playback is claimed; all mixer nodes below are doubles.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
globalThis.localStorage={};
const node=()=>({style:{},children:[],append(x){this.children.push(x)},getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}});
globalThis.document={hidden:false,body:node(),createElement:node,addEventListener(){}};
let audioNow=0,loopStarts=0,liveVoices=0;
const fetched=[],scheduled=[];
class Param {
 value=1;
 setTargetAtTime(value){this.value=value}
 setValueAtTime(value){this.value=value}
 linearRampToValueAtTime(value){this.value=value}
 exponentialRampToValueAtTime(value){this.value=value}
 cancelAndHoldAtTime(){}
}
class AudioNode {
 gain=new Param();pan=new Param();frequency=new Param();playbackRate=new Param();
 threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
 connect(){return this}disconnect(){}
 start(){if(this.loop)loopStarts++;else {liveVoices++;scheduled.push(this)}}
 stop(){if(this.loop)loopStarts--;else if(this.onended){const f=this.onended;this.onended=null;liveVoices--;f()}}
}
class Context {
 state="running";sampleRate=32000;destination=new AudioNode();
 get currentTime(){return audioNow}
 createDynamicsCompressor(){return new AudioNode()}
 createGain(){return new AudioNode()}
 createOscillator(){return new AudioNode()}
 createBufferSource(){return new AudioNode()}
 createStereoPanner(){return new AudioNode()}
 createBiquadFilter(){return new AudioNode()}
 createBuffer(){return {getChannelData:()=>new Float32Array(32000)}}
 decodeAudioData(data){assert(data.byteLength>32);return Promise.resolve(data)}
 resume(){return Promise.resolve()} suspend(){return Promise.resolve()}
}
globalThis.window={AudioContext:Context,addEventListener(){}};
globalThis.AudioContext=Context;
globalThis.fetch=async name=>{
 fetched.push(name);
 const data=readFileSync(new URL("./public"+name,import.meta.url));
 return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};
};
const F=await import("./public/forge.mjs"),T=await import("./public/three.js");
const E=await import("./public/curse-effects.mjs"),S=await import("./public/sound.mjs");
const L=await import("./public/data.mjs"),D=await import("./public/curse-spell-defs.mjs");
const group=new T.Group(),batch=F.batch(group),site=L.layouts.solo.paths[0][0];
const fixture={mode:"curse",curse:{spells:{fx:[],zones:[],players:[{normal:[]}]},alerts:[]},map:"solo",hp:16,maxHp:16,elapsed:1,w:3,phase:"fight",gates:[0],units:[],built:{}};
fixture.curse.spells.fx=Object.keys(D.SPELLS).concat(Object.keys(D.ULTIMATES)).map((spell,id)=>({id,spell,position:site,radius:2.2,at:0,until:2,kind:id<12?"cast":"ultimate",legendary:id%2===0}));
fixture.curse.spells.fx.push({id:99,spell:"chain",position:site,radius:.5,at:.9,until:2,kind:"beam",from:site,to:[site[0]+1,site[1]+1]});
fixture.curse.spells.zones=[{id:100,kind:"hole",pos:site,radius:2,at:0,until:10}];
const elite={id:9,k:1,elite:"berserker",hp:15,max:18,pos:site};
fixture.units=[elite];fixture.built={"0":{curseBoost:"ruin",pos:site}};
const count=()=>group.children.reduce((n,m)=>n+(m.visible?m.count:0),0);
const instanceCounts={};
for(const pref of ["full","reduced","off"]){
 localStorage.valeCurseFX=pref;
 F.begin(batch);E.drawCurseEffects(fixture,1,1);E.drawCurseUnit(fixture,elite,site[0],0,site[1],2,1,1);F.end();
 instanceCounts[pref]=count();
}
F.begin(batch);E.drawCurseEffects({...fixture,mode:"classic"},1,1);F.end();instanceCounts.classic=count();
assert(instanceCounts.full>instanceCounts.reduced&&instanceCounts.reduced>instanceCounts.off&&instanceCounts.classic===0);
localStorage.valeCurseFX="full";
// Existing classic scene must not request any Curse tracks.
S.environment("day");await new Promise(r=>setImmediate(r));assert(!fetched.some(n=>n.includes("curse-")));
E.labelCurseEffects(fixture);await new Promise(r=>setImmediate(r));assert(fetched.includes("/curse-theme.ogg"));
fixture.elapsed=2;fixture.w=40;E.labelCurseEffects(fixture);await new Promise(r=>setImmediate(r));assert(fetched.includes("/curse-finale.ogg"));
for(const id of [...Object.keys(D.SPELLS),...Object.keys(D.ULTIMATES)]){audioNow+=1;const before=scheduled.length;S.cueCurse(id);assert(scheduled.length>before,id);}
E.resetCurseEffects();assert.equal(loopStarts,1);
S.environment("hall");await new Promise(r=>setImmediate(r));assert(fetched.includes("/hall.ogg")&&fetched.includes("/theme.ogg"));
for(const name of ["curse-theme","curse-finale"]){const b=readFileSync(new URL("./public/"+name+".ogg",import.meta.url));assert.equal(b.subarray(0,4).toString(),"OggS");}
console.log("Curse instanced effect density",instanceCounts,"classic isolation, music switching and all spell cue paths verified (headless)");
