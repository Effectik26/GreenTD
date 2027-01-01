import {isChaosCue, renderRift} from "./chaos-audio.mjs";
import { fieldBank } from "./field-bank.mjs";
import { space } from "./spell-audio.mjs";

// Family, gain, retrigger gap, concurrent voices, priority. Boss warnings have
// short priority over the battlefield. Spell volume settings stay independent.
// Keep non-boss pain reactions below impacts, including during isolated preview tests.
// The longest hurt take is 0.49 s, slightly longer at the slowest playback rate.
export const hurtTrim=.4;
const rules={
 rift:["combat",.56,.143,3,4],
 shot:["combat",.32,.067,4,3], hit:["combat",.25,.073,4,2],
 crit:["combat",.29,.23,1,3], aura:["combat",.53,.14,2,5],
 arrive:["creatures",.34,.97,1,2],hurt:["creatures",.22,.55,1,1],
 death:["creatures",.37,.135,3,3],elite:["creatures",.43,.58,1,4],
 mutate:["bosses",.42,.34,2,4],mutation:["bosses",.63,.22,2,6],
 wound:["bosses",.44,.7,1,4],breach:["alert",.64,.48,1,7],
 boss:["bosses",.78,.45,2,7],fall:["bosses",.78,.35,2,7],
 warn:["bosses",1.04,.18,2,9],skill:["bosses",.72,.17,2,8],
 phase:["bosses",.79,.25,1,8],gate:["bosses",.74,.7,1,7],
 reel:["ui",.23,.115,1,2],jackpot:["ui",.67,.5,1,6],
 rock:["combat",.18,.33,1,1],wall:["combat",.36,.22,1,3],
 wardblock:["combat",.28,.21,2,2],resist:["combat",.22,.32,1,2],
 regen:["combat",.29,.38,1,2],
};
for(const k of ["dealer","merchant","shop","deal","market","trade"])
 rules[k]=["creatures",.6,.45,1,5];
for(const k of ["spin","loot","miss","income"])rules[k]=["ui",.52,.28,1,5];
const group=k=>k.replace(/\d+B?$/,"");
const spec=k=>rules[group(k)]??["combat",.51,.18,2,5];
export const fieldChannel=k=>spec(k)[0];
export function createFieldAudio(ctx,bank,buses,camera,spellTrim){
 if(bank.numberOfChannels!==2||Object.values(fieldBank).some(([a,d])=>a+d>bank.duration+.01))
   throw Error("Incomplete battlefield audio");
 const rifts=new Map();
 const voices=new Set(),queued=new Map(),last=new Map(),takes=new Map();
 const bed={};
 for(const id of ["combat","creatures"]){
   bed[id]=ctx.createGain(); bed[id].connect(buses[id]);
 }
 let pending=false,duckUntil=0;
 function duck(now,warning){
   duckUntil=Math.max(duckUntil,now+.55);
   for(const bus of Object.values(bed)){
     bus.gain.cancelAndHoldAtTime(now);
     bus.gain.linearRampToValueAtTime(warning?.37:.58,now+.023);
     bus.gain.setTargetAtTime(1,duckUntil,.21);
   }
   if(warning&&spellTrim){
     const g=spellTrim.gain;
     g.cancelAndHoldAtTime(now);
     g.linearRampToValueAtTime(.38,now+.022);
     g.setTargetAtTime(1,now+.44,.13);
   }
 }
 function cut(v){
   if(!voices.delete(v))return;
   const t=ctx.currentTime;
   v.vol.gain.cancelAndHoldAtTime(t);
   v.vol.gain.linearRampToValueAtTime(0,t+.022);
   v.src.stop(t+.025);
 }
 function locate(v,first=false){
   const p=v.test?{pan:v.testPan,gain:1,hz:19300}:space(v.pos,camera,v.ally);
   const gain=v.bus==="bosses"?Math.max(p.gain,v.ally?.3:.73):
     ["dealer","merchant","shop","breach"].includes(v.family)?Math.max(.58,p.gain):p.gain;
   if(!first&&Math.abs(v.pan-p.pan)<.008&&Math.abs(v.distance-gain)<.006)return;
   v.pan=p.pan;v.distance=gain;
   const set=(param,value)=>first?param.value=value:param.setTargetAtTime(value,ctx.currentTime,.045);
   set(v.panner.pan,p.pan); set(v.vol.gain,v.gain*gain);
   set(v.filter.frequency,Math.min(ctx.sampleRate*.47,p.hz));
 }
 function start(row,test=false,testPan=0){
   const {key,family,priority,bus}=row,now=ctx.currentTime;
   const [_,volume,gap,limit]=spec(key);
   if(!test){
     if(now-(last.get(family)??-99)<gap)return;
     if(now-(last.get(key+"#")??-99)<Math.max(gap,.128))return;
     const same=[...voices].filter(v=>!v.test&&v.family===family);
     if(same.length>=limit)cut(same[0]);
     if(voices.size>=15){
       const victim=[...voices].filter(v=>!v.test&&v.priority<=priority)
         .sort((a,b)=>a.priority-b.priority||a.distance-b.distance)[0];
       if(!victim)return;
       cut(victim);
     }
     last.set(family,now);last.set(key+"#",now);
     if(bus==="bosses"&&!row.ally&&(priority>=6||family==="mutate"))duck(now,family==="warn"||(family==="mutate"&&row.strength>=1));
   }
   const n=takes.get(key)||0;
   if(!test)takes.set(key,n+1);
   const take=!test&&n%2&&fieldBank[key+"B"]?key+"B":key;
   if(isChaosCue(key)&&!rifts.has(key))rifts.set(key,renderRift(ctx,key));
   const clip=rifts.get(key);
   const [offset,duration]=clip ? [0,clip.duration] : fieldBank[take];
   const src=ctx.createBufferSource(),panner=ctx.createStereoPanner(),vol=ctx.createGain(),filter=ctx.createBiquadFilter();
   src.buffer=clip??bank;
   src.playbackRate.value=test||priority>=5?1:[1,.974,1.019,.987,1.032][n%5];
   filter.type="lowpass";filter.Q.value=-3;
   src.connect(filter).connect(panner).connect(vol).connect(test?buses[bus]:bed[bus]??buses[bus]);
   const gain=(test?.75:volume*row.strength)*(family==="hurt"?hurtTrim:1);
   const v={...row,src,panner,vol,filter,test,testPan,gain};
   locate(v,true);voices.add(v);
   src.onended=()=>{voices.delete(v);src.disconnect();filter.disconnect();panner.disconnect();vol.disconnect();};
   src.start(now+.004,offset,duration);
 }
 function flush(){
   pending=false;
   // One closest source per family in this snapshot, even at 4x speed.
   const selected=[...queued.values()].sort((a,b)=>b.priority-a.priority||b.score-a.score);
   queued.clear();
   for(const row of selected)start(row);
 }
 function cue(key,pos,ally=false,strength=1){
   if(!Object.hasOwn(fieldBank,key)&&!isChaosCue(key))return false;
   const [bus,,,,priority]=spec(key),family=group(key);
   const score=space(pos,camera,ally).gain*strength;
   if(score<.09&&bus!=="bosses")return false;
   if(!queued.has(family)||queued.get(family).score<score)
     queued.set(family,{key,family,bus,priority,pos,ally,strength,score});
   if(!pending){pending=true;queueMicrotask(flush);}
   return true;
 }
 function cancelPreview(){for(const v of voices)if(v.test)cut(v);}
 return {cue,cancelPreview,
   update(){for(const v of voices)if(!v.test&&v.pos)locate(v);},
   stop(keepPreview=false){
     queued.clear();last.clear();takes.clear();
     for(const v of voices)if(!keepPreview||!v.test)cut(v);
     duckUntil=0;
     if(spellTrim){
       spellTrim.gain.cancelScheduledValues(ctx.currentTime);
       spellTrim.gain.setValueAtTime(1,ctx.currentTime);
     }
     for(const bus of Object.values(bed)){
       bus.gain.cancelScheduledValues(ctx.currentTime);
       bus.gain.setValueAtTime(1,ctx.currentTime);
     }
   },
   preview(key,pan=0){
     if(!Object.hasOwn(fieldBank,key))return false;
     cancelPreview();start({key,family:group(key),priority:10,bus:fieldChannel(key)},true,pan);
     return true;
   }
 };
}
