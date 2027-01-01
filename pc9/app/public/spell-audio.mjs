// Local Web Audio presentation. Every combat cue is driven by a replicated
// event. Never infer a successful hit from a click or schedule damage here.
import {spellBank} from "./spell-bank.mjs";
const ult=new Set(["armageddon","permafrost","intervention","fury","loop","seal"]);
const hits={meteor:"meteor-hit",rift:"rift-echo",chain:"jump",hole:"collapse",ash:"cinder",death:"spread"};
export const spellKeys=new Set(Object.keys(spellBank).filter(k=>!k.includes("-")&&!["jump","collapse","cinder","spread"].includes(k)));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function space(pos,camera,ally=false) {
  if(!pos)return {pan:0,gain:ally?.64:1,hz:19400};
  const x=(pos[0]-camera.p[0])/Math.max(.1,camera.w),z=(pos[1]-camera.p[1])/Math.max(.1,camera.d);
  const r=Math.hypot(x,z),far=Math.min(1,r/1.6);
  // Leave some direct signal in both ears. Stereo room and width are in the bank.
  return {pan:.83*Math.tanh(1.46*x),gain:(ally?.42:1)*Math.max(ally?0:.14,1/(1+.65*r*r)-.105*r),
          hz:19400-14200*far**1.32};
}
export function createSpellAudio(ctx,bank,bus,camera){
 if(bank.numberOfChannels!==2||bank.duration<spellBank['bed-shield'][0]+spellBank['bed-shield'][1]-.01)throw Error("Invalid spell bank");
 const voices=new Set(),cool=new Map();
 const cap=10;
 let index=0,beamStamp=null,beamIndex=0;
 const positions=[1,.973,1.026,.987,1.013];
 function release(v,fade=.032){
  if(!voices.delete(v))return;
  const now=ctx.currentTime;
  if(v.at>now){v.src.stop(now);return;}
  v.vol.gain.cancelAndHoldAtTime(now);
  v.vol.gain.linearRampToValueAtTime(0,now+fade);
  v.src.stop(now+fade+.002);
 }
 function locate(v,start=false){
  const p=v.preview?{pan:v.testPan,hz:19350,gain:1}:space(v.pos,camera,v.ally);
  const now=ctx.currentTime;
  if(!start&&v.at>now)return;
  if(!start&&v.pan!=null&&Math.abs(v.pan-p.pan)<.009&&Math.abs(v.str-p.gain)<.009)return;
  v.pan=p.pan;v.str=p.gain;
  const set=(param,value)=>start?param.setValueAtTime(value,v.at):param.setTargetAtTime(value,now,.047);
  set(v.lr.pan,p.pan);set(v.vol.gain,v.level*p.gain);set(v.tone.frequency,Math.min(p.hz,ctx.sampleRate*.47));
 }
 function update(){for(const v of voices)if(!v.preview&&v.pos)locate(v);}
 function play(id,options={}){
  const {pos,ally=false,priority=3,level=.64,delay=0,rate=1,preview=false,testPan=0,offset=0}=options;
  if(!Object.hasOwn(spellBank,id))return false;
  if(!preview&&space(pos,camera,ally).gain<.026)return false;
  if(voices.size>=cap){
    let victim;
    for(const v of voices)if(!victim||v.priority<victim.priority)victim=v;
    if(victim.priority>priority)return false;
    release(victim,.02);
  }
  const src=ctx.createBufferSource(),tone=ctx.createBiquadFilter(),vol=ctx.createGain(),lr=ctx.createStereoPanner();
  const [start,length]=spellBank[id],at=ctx.currentTime+.005+delay;
  tone.type="lowpass";tone.Q.value=-3;
  src.buffer=bank;src.playbackRate.value=rate;
  src.connect(tone);tone.connect(lr);lr.connect(vol);vol.connect(bus);
  const v={src,tone,lr,vol,id,priority,level,at,pos,ally,preview,testPan};
  locate(v,true);voices.add(v);
  src.onended=()=>{voices.delete(v);src.disconnect();tone.disconnect();lr.disconnect();vol.disconnect();};
  src.start(at,start+offset,length-offset);
  return true;
 }
 function cue(key,{phase="activation",pos,ally=false,owner=0,at=0,age=0,speed=1,legendary=false}={}){
  if(!spellKeys.has(key)||phase==="sustain")return false;
  const now=ctx.currentTime,impact=phase==="impact",finish=phase==="finish";
  const id=impact?hits[key]:finish?key+"-end":key;
  if(!id||!Object.hasOwn(spellBank,id))return false;
  if(id==="jump"){
   // Beam snapshots contain the whole path together, including a zero-length first hop.
   const stamp=owner+":"+at;
   if(stamp!==beamStamp){beamStamp=stamp;beamIndex=0;}
   const i=beamIndex++;
   if(i===0||i>5)return false;
   return play(id,{pos,ally,delay:.054*i,rate:1+i*.062,priority:ally?0:1,level:.49-.037*i});
  }
  if(id==="rift-echo"&&now-(cool.get("rift:"+owner)??-10)<.13)return false;
  if(id==="hole-end"&&now-(cool.get("collapse:"+owner)??-10)<.3)return false;
  const keyId=id+":"+owner;
  if(now-(cool.get(keyId)??-10)<(finish?.28:impact?.085:.067))return false;
  cool.set(keyId,now);
  const big=ult.has(key);
  let priority=(big?8:finish?2:impact?6:5)-(ally?2:0);
  let level=(big?.83:finish?.45:impact?.72:.66)*(legendary?1.07:1);
  const rate=positions[(index++)%positions.length]*(legendary?.949:1);
  if(id==="meteor"){
   const left=clamp((1-age)/Math.max(.25,speed),.05,4);
   if(left<.1)return false;
   return play(id,{pos,ally,priority,level,rate:clamp(1/left,.51,2),offset:Math.max(0,1-left*2)});
  }
  return play(id,{pos,ally,priority,level,rate});
 }
 function cancelPreview(){for(const v of voices)if(v.preview)release(v);}
 function preview(key,pan=0){
  if(!spellKeys.has(key))return false;
  cancelPreview();
  const test=(id,delay=0,level=.66,lr=pan,rate=1)=>play(id,{preview:true,testPan:lr,priority:9,level,delay,rate});
  test(key,0,ult.has(key)?.83:.66);
  if(key==="meteor")test("meteor-hit",1,.72);
  if(key==="chain")for(let i=1;i<=5;i++)test("jump",i*.065,.49-.037*i,clamp(pan+i*.28-.72,-.8,.8),1+i*.062);
  if(key==="hole")test("collapse",2.12,.72);
  return true;
 }
 function stop(keepPreview=false){
  for(const v of voices)if(!keepPreview||!v.preview)release(v);
  cool.clear();beamStamp=null;beamIndex=0;
 }
 return {cue,preview,cancelPreview,stop,update,get active(){return voices.size;}};
}
