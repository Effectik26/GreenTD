import assert from 'node:assert/strict'
globalThis.window=globalThis.document={addEventListener(){}};
Object.defineProperty(globalThis,'localStorage',{value:{}});
const starts=[];
class Node{connect(node){this.out=node}disconnect(){}start(t,offset){starts.push(this);this.offset=offset;this.time=t}stop(t){this.stopAt=t}}
class Param{setTargetAtTime(n){this.value=n}cancelAndHoldAtTime(){}linearRampToValueAtTime(){}setValueAtTime(){}}
window.AudioContext=globalThis.AudioContext=class {
 currentTime=1;state="running";destination=new Node();
 createBufferSource(){return Object.assign(new Node(),{playbackRate:new Param()})}
 createGain(){return Object.assign(new Node(),{gain:new Param()})}
 createStereoPanner(){return Object.assign(new Node(),{pan:new Param()})}
 createDynamicsCompressor(){return Object.assign(new Node(),{threshold:{},ratio:{},knee:{},attack:{},release:{}})}
 async decodeAudioData(a){return a}
}
globalThis.fetch=async p=>({ok:true,arrayBuffer:()=>p});
const m=await import("./app/public/sound.mjs");
const {clips}=await import("./app/public/audio-bank.mjs")
m.listenAt([1,1],10,5);
assert.equal(m.perspective([17,1])[0],0);
assert.equal(m.perspective([1,1],true)[0],.35);
assert(m.perspective([8,1])[1]>0&&m.perspective([-5,1])[1]<0);
assert(m.perspective([5,1])[0]>m.perspective([10,1])[0]);
m.environment("day");await new Promise(r=>setTimeout(r,10));
for(let k=0;k<7;k++)for(const kind of ['shot','hit'])m.cue(kind+k,[3,2]);
m.cue("crit",[2,1]);m.cue("death",[1,1]);m.cue("hurt",[-3,1]);m.cue("boss6");
await Promise.resolve()
assert.equal(starts.filter(v=>!v.loop).length,11)
assert(starts.some(v=>v.offset===clips.boss6[0][0]));
assert(starts.some(v=>clips.crit.some(([a])=>v.offset===a)&&v.out.out.pan.value>0));
const n=starts.length;
m.cue("wave",[100,2]);m.setVolume(0,"alert");m.cue("won");await Promise.resolve()
assert.equal(starts.length,n);
console.log('OK spatial falloff, pan, ally attenuation, mute, combat cap 10, crit and Veyron priority')
