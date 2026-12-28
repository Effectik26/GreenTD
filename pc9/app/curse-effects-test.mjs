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
 cancelAndHoldAtTime(){} cancelScheduledValues(){}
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
const P=await import("./public/curse-fx-pool.mjs"),Q=await import("./public/combat-juice-settings.mjs");
const group=new T.Group(),pool=P.createCurseFxPool(group),site=L.layouts.solo.paths[0][0];
const fixture={mode:"curse",curse:{spells:{fx:[],zones:[],players:[{normal:[]}]},alerts:[]},map:"solo",hp:16,maxHp:16,elapsed:1,w:3,phase:"fight",gates:[0],units:[],built:{}};
fixture.curse.spells.fx=Object.keys(D.SPELLS).concat(Object.keys(D.ULTIMATES)).map((spell,id)=>({id,spell,position:site,radius:2.2,at:0,until:2,kind:id<12?"cast":"ultimate",legendary:id%2===0}));
fixture.curse.spells.fx.push({id:99,spell:"chain",position:site,radius:.5,at:.9,until:2,kind:"beam",from:site,to:[site[0]+1,site[1]+1]});
fixture.curse.spells.zones=[{id:100,kind:"hole",pos:site,radius:2,at:0,until:10}];
const elite={id:9,k:1,elite:"berserker",hp:15,max:18,pos:site};
fixture.units=[elite];fixture.built={"0":{curseBoost:"ruin",pos:site}};
const count=()=>pool.group.visible?pool.group.children.reduce((n,m)=>n+(m.visible?m.count:0),0):0;
const triangles=()=>pool.group.children.reduce((n,m)=>n+(m.visible?m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3:0),0);
const originalMeshes=pool.group.children.slice();
const instanceCounts={};
for(const [pref,tier] of [["ultra",3],["full",2],["reduced",1],["off",0]]){
 Q.setJuiceSetting("quality",tier);
 const d=E.curseDetail(1);E.setCurseDetail(d);P.beginCurseFx(pool,true,d);E.drawCurseEffects(fixture,1,1);E.drawCurseUnit(fixture,elite,site[0],0,site[1],2,1,1);P.endCurseFx();
 assert(count()<=pool.limit);assert(pool.alpha<=pool.alphaLimit&&pool.alphaArea<=pool.areaLimit);assert(triangles()<(tier===3?32000:20000));
 assert(pool.group.children.every(m=>!m.castShadow&&!m.receiveShadow));
 instanceCounts[pref]=count();
}
P.beginCurseFx(pool,false);E.drawCurseEffects({...fixture,mode:"classic"},1,1);P.endCurseFx();instanceCounts.classic=count();
assert(instanceCounts.ultra>=instanceCounts.full&&instanceCounts.full>instanceCounts.reduced&&instanceCounts.reduced>instanceCounts.off&&instanceCounts.classic===0);
// Every spell, including both targeted and global ultimates, must retain
// an actual visible effect on its own at all quality levels.
for(const event of fixture.curse.spells.fx){
 const single={...fixture,gates:[],units:[],built:{},curse:{...fixture.curse,spells:{...fixture.curse.spells,fx:[event],zones:[]}}};
 for(const d of [3,2,1,0]){
  E.setCurseDetail(d);P.beginCurseFx(pool,true,d);E.drawCurseEffects(single,1,2);P.endCurseFx();assert(count()>0,event.spell+":"+d);
 }
}
// Hold one authoritative snapshot completely still. The meteor and pulse
// must move at the rendering cadence, not wait for the next network packet.
E.drawCurseEffects({mode:"classic"},0,2);
const frozenSnapshot={...fixture,elapsed:0,gates:[],units:[],built:{},curse:{...fixture.curse,spells:{...fixture.curse.spells,zones:[],fx:[{id:777,spell:"meteor",kind:"cast",position:site,radius:2,at:0,until:1.2}]}}};
const mat=new T.Matrix4(),heights=[];
function drawAt(s,t){E.setCurseDetail(2);P.beginCurseFx(pool,true,2);E.drawCurseEffects(s,t,2);P.endCurseFx();}
for(let i=0;i<6;i++){drawAt(frozenSnapshot,i/60);assert.equal(pool.items.rock.mesh.count,1);pool.items.rock.mesh.getMatrixAt(0,mat);heights.push(mat.elements[13]);}
assert(heights.every((h,i)=>!i||h<heights[i-1]),JSON.stringify(heights));
const updated={...frozenSnapshot,elapsed:.1};
drawAt(updated,6/60);pool.items.rock.mesh.getMatrixAt(0,mat);assert(mat.elements[13]<heights.at(-1)&&heights.at(-1)-mat.elements[13]<.4);
// Hold authoritative elapsed fixed through a pause; local visual time freezes.
drawAt({...updated,paused:true},.2);pool.items.rock.mesh.getMatrixAt(0,mat);const pausedHeight=mat.elements[13];
drawAt({...updated,paused:true},.6);pool.items.rock.mesh.getMatrixAt(0,mat);assert.equal(mat.elements[13],pausedHeight);
drawAt(updated,.7);drawAt(updated,.7+1/60);pool.items.rock.mesh.getMatrixAt(0,mat);assert(mat.elements[13]<pausedHeight);
E.drawCurseEffects({mode:"classic"},0,2);
const pulseSnapshot={...frozenSnapshot,curse:{...frozenSnapshot.curse,spells:{...frozenSnapshot.curse.spells,fx:[{id:778,spell:"meteor",kind:"impact",position:site,radius:2,at:0,until:1.15}]}}};
const radii=[];
for(let i=0;i<6;i++){drawAt(pulseSnapshot,i/60);pool.items.contour.mesh.getMatrixAt(0,mat);radii.push(Math.hypot(mat.elements[0],mat.elements[1],mat.elements[2]));}
assert(radii.every((r,i)=>!i||r>radii[i-1]),JSON.stringify(radii));
// Scheduled upgraded meteors share their authoritative job addresses. The
// renderer shows one meteor for the basic cast and additional ones only when
// the host really queued them; no duplicate initial cast.
E.drawCurseEffects({mode:"classic"},0,2);
const queued={...frozenSnapshot,elapsed:.66,curse:{...frozenSnapshot.curse,spells:{...frozenSnapshot.curse.spells,fx:[{id:779,owner:0,spell:"meteor",kind:"cast",position:site,radius:2,at:0,until:1.2}],jobs:[{i:0,kind:"meteor",pos:site,at:1,d:{radius:2}}]}}};
drawAt(queued,0);assert.equal(pool.items.rock.mesh.count,1);
const upgraded={...queued,curse:{...queued.curse,spells:{...queued.curse.spells,jobs:[...queued.curse.spells.jobs,{i:0,kind:"meteor",pos:[site[0]+.75,site[1]],at:1.55,d:{radius:2}}]}}};
drawAt(upgraded,1/60);assert.equal(pool.items.rock.mesh.count,2);
console.log("Fixed snapshot animation: 6 distinct 60 Hz meteor heights and pulse radii",heights.map(x=>x.toFixed(3)),radii.map(x=>x.toFixed(3)));
const budget=P.createCurseFrameBudget();assert.equal(budget.sample(16,true,2),2);
for(let i=0;i<6;i++)budget.sample(100,true,2);
assert.equal(budget.sample(100,true,2),0);
for(let i=0;i<46;i++)budget.sample(16,false,2);
assert.equal(budget.sample(16,false,2),2);
const fullStress={...fixture,units:Array.from({length:216},(_,i)=>({...elite,id:i,spellFrozenUntil:5})),built:Object.fromEntries(Array.from({length:40},(_,i)=>[i,{curseBoost:"ruin",pos:site}]))};
const times=[];
for(let i=0;i<160;i++){const t=performance.now();E.setCurseDetail(2);P.beginCurseFx(pool,true,2);E.drawCurseEffects(fullStress,i/60,2);for(const u of fullStress.units)E.drawCurseUnit(fullStress,u,site[0],0,site[1],2,i/60,2);P.endCurseFx();times.push(performance.now()-t);assert(count()<=180);assert(pool.alpha<=10&&pool.alphaArea<=54);}
assert.deepEqual(pool.group.children,originalMeshes);
P.beginCurseFx(pool,true,2,[100,101,100,101]);E.drawCurseEffects(fullStress,1,2);P.endCurseFx();assert.equal(count(),0);
times.sort((a,b)=>a-b);console.log("Curse FX CPU only stress p95",times[Math.floor(times.length*.95)].toFixed(3),"ms, fixed instance pools");
// Four players cast the same high-load families simultaneously. Authoritative
// circle/beam positions remain present on low quality and without ally cosmetics.
const crowd={...fullStress,elapsed:.45,w:39,phase:"fight",gates:[0],curse:{...fixture.curse,spells:{...fixture.curse.spells,fx:[],zones:[]}}};
for(let owner=0;owner<4;owner++){
 const loc=[site[0]+owner*.8,site[1]+owner*.4];
 for(const spell of ["meteor","freeze","chain","armageddon"]){
  const kind=spell==="chain"?"beam":spell==="armageddon"?"ultimate":"cast";
  crowd.curse.spells.fx.push({id:1000+crowd.curse.spells.fx.length,owner,spell,kind,position:loc,radius:2.75,at:0,until:2,from:loc,to:[loc[0]+1,loc[1]+1]});
 }
 crowd.curse.spells.zones.push({id:1100+owner,owner,kind:"hole",pos:loc,radius:2.6,at:0,until:8});
}
for(const d of [0,1,2,3]){
 Q.setJuiceSetting("quality",d);
 const timings=[];
 for(let i=0;i<100;i++){
  const now=performance.now();E.setCurseDetail(d);P.beginCurseFx(pool,true,d);E.drawCurseEffects(crowd,i/60,d,0);P.endCurseFx();timings.push(performance.now()-now);
  assert(count()<=pool.limit);assert(pool.items.contour.mesh.count>=8);
 }
 timings.sort((a,b)=>a-b);console.log("4-player spell FX quality",d,"instance",count(),"CPU p95",timings[95].toFixed(3),"ms");
}
Q.setJuiceSetting("allies",false);E.setCurseDetail(3);P.beginCurseFx(pool,true,3);E.drawCurseEffects(crowd,3,3,0);P.endCurseFx();
assert(pool.items.contour.mesh.count>=8);Q.setJuiceSetting("allies",true);
Q.setJuiceSetting("quality",2);
// Existing classic scene must not request any Curse tracks.
S.environment("day");await new Promise(r=>setImmediate(r));assert(!fetched.some(n=>n.includes("curse-")));
S.setCurseMusic("battle");E.labelCurseEffects(fixture);await new Promise(r=>setImmediate(r));assert(fetched.includes("/curse-theme.ogg"));
fixture.elapsed=2;fixture.w=40;S.setCurseMusic("final");E.labelCurseEffects(fixture);await new Promise(r=>setImmediate(r));assert(fetched.includes("/curse-finale.ogg"));
for(const id of [...Object.keys(D.SPELLS),...Object.keys(D.ULTIMATES)]){audioNow+=1;const before=scheduled.length;S.cueCurse(id);assert(scheduled.length>before,id);}
E.resetCurseEffects();assert.equal(loopStarts,1);
S.environment("hall");await new Promise(r=>setImmediate(r));assert(fetched.includes("/hall.ogg")&&fetched.includes("/theme.ogg"));
for(const name of ["curse-theme","curse-finale"]){const b=readFileSync(new URL("./public/"+name+".ogg",import.meta.url));assert.equal(b.subarray(0,4).toString(),"OggS");}
console.log("Curse instanced effect density",instanceCounts,"classic isolation, music switching and all spell cue paths verified (headless)");
