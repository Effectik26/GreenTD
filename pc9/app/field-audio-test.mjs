import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fieldBank} from './public/field-bank.mjs';
import {fieldChannel,createFieldAudio} from './public/field-audio.mjs';
import {battleAudio} from './public/battle-audio.mjs';
import {game} from './game.mjs';
const data=readFileSync('./public/battle-stereo.ogg');
const header=data.indexOf(Buffer.from([1,...Buffer.from("vorbis")]));
assert(header>0);assert.equal(data.readUInt8(header+11),2);assert.equal(data.readUInt32LE(header+12),48000);
const duration=Number(data.readBigUInt64LE(data.lastIndexOf('OggS')+6))/48000;
let prev=0;
for(const [k,[offset,d]] of Object.entries(fieldBank)){
 assert(offset>prev&&d>0&&offset+d<=duration,k);prev=offset+d;
 assert(['bosses','creatures','combat','ui','alert'].includes(fieldChannel(k)));
}
assert.equal(Object.keys(fieldBank).length,163);
const snapshot=(s,seq=1)=>({s:JSON.parse(JSON.stringify(s)),matchId:1,seq,players:[{level:1},{level:1}]});
function sounds(a,b){
 const out=[];
 battleAudio(a,b,0,(...args)=>out.push(args),()=>{});
 return out;
}
for(const mode of ['classic','curse']){
 const s=game(2,{map:'pass',mode});
 for(let boss=0;boss<8;boss++){
  const before=snapshot(s),frame=snapshot(s,2);
  frame.s.units.push({id:120+boss,boss,k:9,pos:[1,2],i:1,max:100,hp:100});
  assert(sounds(before,frame).some(([k,pos,ally])=>k==='boss'+boss&&pos&&ally),'boss '+boss);
  assert.deepEqual(sounds(null,frame),[]);
  assert.deepEqual(sounds(frame,frame),[]);
  assert.deepEqual(sounds({...before,matchId:2},frame),[]);
 }

 const a=snapshot(s),b=snapshot(s,2),pos=[0,2];
 b.s.effects=[];b.s.units=[];b.s.bossEvents=[];
 const when=b.s.elapsed;
 const expected=new Set();
 for(let j=0;j<7;j++){
  b.s.built[j]={i:0,uid:j+100,k:j,l:2,pos,firedAt:when};
  b.s.effects.push({id:++b.s.event,k:j,pos,age:.02,source:0});
  expected.add('shot'+j).add('hit'+j);
  for(const stem of ['shot','hit'])assert(fieldBank[stem+j+'B']);
 }
 for(let j=0;j<9;j++){
  b.s.built[20+j]={i:0,uid:j+200,k:7,aura:j,l:1,pos};expected.add('aura'+j);
 }
 b.s.built[50]={i:0,uid:500,k:8,l:1,pos};expected.add('mine');
 for(let j=0;j<11;j++){
  const k=j===10?8:j===9?1:j,abyss=j>=9?2:undefined;
  b.s.units.push({id:900+j,k,pos,abyss,hp:100,max:100,i:0});
  b.s.effects.push({id:++b.s.event,k:9,type:k,abyss,pos,age:.02,source:0});
  expected.add('arrive'+j).add('death'+j);
 }
 for(let j=0;j<9;j++){
  const abyss=j===8?3:undefined;
  b.s.effects.push({id:++b.s.event,k:9,type:9,boss:j%8,abyss,pos,age:.02,source:0});
  expected.add('fall'+j);
  if(!abyss)for(const stage of ['warning','cast']){
    b.s.bossEvents.push({id:++b.s.event,boss:j,stage,pos,at:when});
    expected.add((stage==='warning'?'warn':'skill')+j);
  }
 }
 for(const phase of [2,3]){
  b.s.bossEvents.push({id:++b.s.event,boss:6,stage:'phase',pos,at:when,phase});
  expected.add('phase'+phase);
 }
 const first=sounds(a,b).map(v=>v[0]);
 for(const k of expected){assert(fieldBank[k],k);assert.equal(first.filter(n=>n===k).length,1,k);}
 const c=structuredClone(b);c.seq++;
 c.s.units.forEach(u=>u.hp--);
 const hp=sounds(b,c);
 assert.equal(hp.length,11);
 for(let j=0;j<11;j++)assert(hp.some(([k])=>k==='hurt'+j));
 const d=structuredClone(c);d.seq++;d.s.units=[];
 assert.deepEqual(sounds(c,d),[],'leaks have no death cue');
 for(const flag of ['sync','paused'])assert.deepEqual(sounds(a,{...b,s:{...b.s,[flag]:true}}),[]);
}
import {ELITES,MUTATIONS} from './public/hardcore-enemies.mjs';
import {elites,changes} from './public/field-variants.mjs';
assert.deepEqual(new Set(elites),new Set(Object.keys(ELITES)));
assert.deepEqual(new Set(changes),new Set(Object.keys(MUTATIONS)));
{
 const s=game(1,{mode:'curse',map:'solo'});
 const initial=snapshot(s,0);
 s.merchant={wave:5,until:s.elapsed+18,bought:[[]]};
 s.curseEconomy.market={wave:5,until:s.elapsed+18,bought:[[]]};
 s.curseEconomy.deal={deadline:s.elapsed+30,eligible:[true],status:'pending'};
 const visit=sounds(initial,snapshot(s,1)).map(v=>v[0]);
 for(const key of ['merchant','market','deal'])assert(visit.includes(key));
 const a=snapshot(s,1),b=snapshot(s,2),pos=[-1,1];
 b.s.curse.alerts=[];
 b.s.merchant.bought[0].push(1);
 b.s.curseEconomy.players[0].lastSpin={order:1,done:false,id:'jackpot'};
 for(let i=0;i<9;i++){
   b.s.units.push({k:3,id:500+i,pos,hp:100,max:100,i:0,elite:elites[i]});
   if(changes[i]!=='fury')b.s.curse.alerts.push({type:'mutation-cast',kind:changes[i],id:++b.s.event,pos,at:b.s.elapsed,until:b.s.elapsed+1});
   b.s.units.push({k:9,id:600+i,pos,hp:100,max:100,i:0,boss:i%8,abyss:i===8?3:null});
 }
 const c=structuredClone(b);c.seq=3;
 c.s.curseEconomy.players[0].lastSpin.done=true;
 c.s.units.forEach(u=>u.hp=65);
 const d=structuredClone(c);d.seq=4;
 const boss=d.s.units.find(u=>u.k===9);
 boss.mutations=['fury'];boss.hp=30;
 const heard=[...sounds(a,b),...sounds(b,c),...sounds(c,d)].map(row=>row[0]);
 for(let i=0;i<9;i++)for(const prefix of ['mutation','wound','elite'])assert(heard.includes(prefix+i),prefix+i);
 for(const k of ['trade','spin','jackpot'])assert.equal(heard.filter(v=>v===k).length,1,k);
 assert.deepEqual(sounds(d,{...d,seq:5}),[]);
}
const param=()=>({setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},cancelAndHoldAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(){}});
const starts=[],pans=[];
const node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),connect(n){return n},disconnect(){},start(t,o,d){starts.push(o)},stop(){}});
const ctx={sampleRate:48000,currentTime:1,createGain:node,createBiquadFilter:node,createBufferSource:node,createStereoPanner(){const p=param();pans.push(p);return {...node(),pan:p}}};
const cam={p:[0,0],w:10,d:10};
const m=createFieldAudio(ctx,{numberOfChannels:2,duration},{combat:node(),bosses:node(),creatures:node(),ui:node()},cam);
for(let i=0;i<500;i++)m.cue('shot3',[7,2],true);
m.cue('shot0',[-6,0]);m.cue('warn1',[8,0]);m.cue('hit6',[1,1]);
await Promise.resolve();
assert.deepEqual(starts,['warn1','shot0','hit6'].map(k=>fieldBank[k][0]));
assert(pans[1].value<0);cam.p=[-12,0];m.update();assert(pans[1].value>0);
ctx.currentTime+=.2;m.cue('shot0');await Promise.resolve();
assert.equal(starts.at(-1),fieldBank.shot0B[0]);
m.cue('boss1');m.stop();await Promise.resolve();assert.equal(starts.length,4);
// Volume at the centre before bus gain. A different creature must not bypass
// the shared cooldown, while a boss's reaction must still play immediately.
const gains=[];
ctx.createGain=()=>{const v=node();gains.push(v.gain);return v;};
const checkLevel=(value)=>assert(Math.abs(gains.at(-1).value-value)<1e-6);
cam.p=[0,0];
for(let i=0;i<11;i++){
 ctx.currentTime+=.56;
 m.cue('hurt'+i,[0,0]);await Promise.resolve();
 assert.equal(starts.at(-1),fieldBank['hurt'+i][0]);checkLevel(.088);
}
const count=starts.length;
ctx.currentTime+=.3;m.cue('hurt1',[0,0]);await Promise.resolve();assert.equal(starts.length,count);
m.cue('wound6',[0,0]);await Promise.resolve();assert.equal(starts.length,count+1);checkLevel(.44);
m.cue('death1',[0,0]);await Promise.resolve();checkLevel(.37);
m.preview('hurt1');checkLevel(.3);
m.preview('wound6');checkLevel(.75);
m.stop();
console.log('Battle stereo passed: 163 recordings, both modes, co-op positions, all launches, auras, bosses, abilities, damage, replay and stress');
