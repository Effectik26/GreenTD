// Local-only combat cosmetics. The authority sends actual damage/kill events;
// nothing here writes to the match state, creates gameplay targets or rewards.
import { contour,ring,rim,box,gem,rock,orb,beam,glow,smoke,visibleCurseFx,remainingCurseFx,shockWave } from "./curse-fx-pool.mjs";
import { juiceSettings } from "./combat-juice-settings.mjs";
import { size,flyHeight } from "./creatures.mjs";
import { layouts,distance } from "./data.mjs";

export const DAMAGE_PALETTE=Object.freeze({
 physical:0xffede0,magic:0xbe79ff,fire:0xff752b,ice:0x83eafa,
 electric:0x378dff,poison:0x8dda44,abyss:0xb54cff,
 shield:0x9fb9d7,immune:0xaaa6b1,heal:0x63ed86,
});
const GOLD=0xffcf55,WHITE=0xfff8e8,VIOLET=0xc367ff,DARK=0x483052;
export const BOSS_DEATH_STYLES=Object.freeze([
 Object.freeze({name:"ashen",color:0x88eee8,accent:0xb8cad6,tail:0x66717e}),
 Object.freeze({name:"volcanic",color:0xff7830,accent:0xffd36c,tail:0x673029}),
 Object.freeze({name:"fang",color:0xa67bfc,accent:0xff4c78,tail:0x35284d}),
 Object.freeze({name:"storm",color:0x6fefff,accent:0xe1faff,tail:0x3972c3}),
 Object.freeze({name:"forest",color:0xa9e65c,accent:0xf7db95,tail:0x596f3c}),
 Object.freeze({name:"eclipse",color:0xea467d,accent:0xb761ff,tail:0x492040}),
 Object.freeze({name:"veyron",color:0xebf9ff,accent:0x8d55fb,tail:0x544ac5}),
 Object.freeze({name:"aurum",color:0xffce56,accent:0x6cebe5,tail:0x895625}),
 Object.freeze({name:"abyss",color:0x9e49ee,accent:0xf4adff,tail:0x3d205a})
]);
const TOWER_DAMAGE=["physical","fire","ice","electric","poison","physical","physical"];
export const COMBAT_VFX_LIMITS=Object.freeze({
 active:72,hitMemory:200,killMemory:256,muzzleMemory:80,
 corpses:[18,28,44,64],shotExtras:[4,8,14,20],
 maxImpactAge:.68,maxVisualAge:4.4
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), sin=Math.sin, cos=Math.cos, PI=Math.PI, TAU=PI*2;
const ease=x=>1-(1-clamp(x,0,1))**3;
const fade=p=>Math.max(0,1-p);
const lerp=(a,b,f)=>a+(b-a)*f;
const isPos=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
const isBoss=e=>e?.boss!==undefined&&e?.boss!==null||e?.unitKind===9;
const isFinal=e=>isBoss(e)&&e.boss===6;
const type=e=>Object.hasOwn(DAMAGE_PALETTE,e?.damageType)?e.damageType:"physical";
export const damageColor=e=>["heal","shield","immune"].includes(e?.kind)?DAMAGE_PALETTE[e.kind]:e?.critical?GOLD:DAMAGE_PALETTE[type(e)];
const mixColor=(a,b,f)=>{
 const r=Math.round(lerp((a>>16)&255,(b>>16)&255,f)),g=Math.round(lerp((a>>8)&255,(b>>8)&255,f)),bl=Math.round(lerp(a&255,b&255,f));
 return r<<16|g<<8|bl;
};
const dimColor=(c,p)=>mixColor(0x271f30,c,clamp(p,0,1));
const style=e=>BOSS_DEATH_STYLES[e.boss]??BOSS_DEATH_STYLES[8];
const grade=e=>e.kind==="kill"?(isFinal(e)?8:isBoss(e)?7:e.elite?6:3):e.critical?5:e.kind==="shield"?4:e.kind==="heal"||e.kind==="immune"?2:1;
const lifetime=e=>e.kind==="kill"?(isFinal(e)?3.75:isBoss(e)?2.55:e.elite?1.62:1.16):e.critical?.55:e.kind==="shield"?.44:.38;
const body=e=>{
 const k=isBoss(e)?9+(Number.isInteger(e.boss)?e.boss:0):Number(e.unitKind);
 const mass=size[k]??(isBoss(e)?1.5:.8);
 return {mass,y:.073+flyHeight(k)+mass*(isBoss(e)?1.2:.86)};
};
const own=(e,seat,settings)=>settings.allies||e.owner===seat||e.owner==null||e.owner<0||isBoss(e)||e.kind==="kill"&&e.elite;
const chooseParticleCount=(q,p)=>Math.max(1,Math.round([1,3,5,8][clamp(q,0,3)]*(p==="low"?.64:p==="high"?1.25:1)));
function trimMap(m,cap){
 while(m.size>cap)m.delete(m.keys().next().value);
}
function putRecent(m,key,value){m.delete(key);m.set(key,value);}
function eventAge(s,e){return Math.max(0,(s.elapsed??0)-e.at);}
function validEvent(e){return e&&Number.isSafeInteger(e.id)&&Number.isFinite(e.at)&&isPos(e.pos)&&["hit","kill","heal","shield","immune"].includes(e.kind);}

// Reusable inbox with an independent render clock. Repeated snapshots and
// reconnect frames do not spawn duplicate particles; old rows are not replayed.
export function createCombatJuiceVfx(){
 const rows=[],hits=new Map(),kills=new Map(),muzzles=new Map(),fireSeen=new Map();
 let lastId=-1,lastElapsed=-1,source=null,shotsDrawn=0,lastClock=0;
 function reset(){
  rows.length=0;hits.clear();kills.clear();muzzles.clear();fireSeen.clear();
  lastId=-1;lastElapsed=-1;source=null;shotsDrawn=0;lastClock=0;
 }
 function update(s,t,seat=0){
  if(!s||s.mode!=="curse"){if(source)reset();return;}
  const time=Number.isFinite(t)?t:lastClock;
  if((s.elapsed??0)<lastElapsed-.05||time<lastClock-.1)reset();
  lastClock=time;shotsDrawn=0;
  for(let j=rows.length-1;j>=0;j--)if(time-rows[j].born>=rows[j].life)rows.splice(j,1);
  for(const [key,e] of hits)if(time-e.born>COMBAT_VFX_LIMITS.maxImpactAge)hits.delete(key);
  for(const [key,e] of kills)if(time-e.born>COMBAT_VFX_LIMITS.maxVisualAge)kills.delete(key);
  for(const [key,e] of muzzles)if(time-e.born>.28)muzzles.delete(key);
  if(s===source&&s.elapsed===lastElapsed&&(s.curse?.combatEvents?.at(-1)?.id??-1)<=lastId)return;
  const first=source==null;
  source=s;lastElapsed=s.elapsed??0;
  const incoming=(s.curse?.combatEvents??[]).filter(e=>validEvent(e)&&e.id>lastId).sort((a,b)=>a.id-b.id);
  const settings=juiceSettings(),freshKills=new Set(incoming.filter(e=>e.kind==="kill").map(e=>e.target));
  for(const event of incoming){
   lastId=event.id;
   const lag=eventAge(s,event),life=lifetime(event);
   // A reconnect must not reflash old bosses or crits. A genuine initial match
   // at time zero may still display the first shot within the current frame.
   if(lag>life||first&&(s.elapsed>1||lag>.12)||s.sync)continue;
   const row={...event,life,born:time-Math.min(lag,.25)};
   if(event.kind==="kill"&&event.target!=null)putRecent(kills,event.target,row);
   if((event.kind==="hit"||event.kind==="shield")&&event.target!=null)putRecent(hits,event.target,row);
   if(event.kind==="hit"&&settings.deaths&&freshKills.has(event.target))continue;
   if(!own(event,seat,settings)||event.kind==="kill"&&!settings.deaths)continue;
   rows.push(row);
  }
  if(rows.length>COMBAT_VFX_LIMITS.active){
   rows.sort((a,b)=>grade(b)-grade(a)||b.id-a.id);
   rows.length=COMBAT_VFX_LIMITS.active;
  }
  trimMap(hits,COMBAT_VFX_LIMITS.hitMemory);trimMap(kills,COMBAT_VFX_LIMITS.killMemory);
  // Muzzle origins are the real fired projectiles. Track one flash per tower
  // firing time, not a flashing orb for every chain jump in a volley.
  const liveTowers=new Set(),shotByTower=new Map();
  for(const p of s.shots??[])if(Number.isFinite(p.tid)&&p.age<.24&&isPos(p.from)&&isPos(p.to)&&!shotByTower.has(p.tid))shotByTower.set(p.tid,p);
  for(const tower of Object.values(s.built??{})){
   liveTowers.add(tower.uid);
   const fired=tower.firedAt;
   if(!Number.isFinite(fired)||fired===fireSeen.get(tower.uid))continue;
   fireSeen.set(tower.uid,fired);
   const lag=Math.max(0,s.elapsed-fired),p=shotByTower.get(tower.uid);
   if(!p||lag>=.21||!own({owner:tower.i},seat,settings))continue;
   // A fresh client should not receive a muzzle from a volley older than a frame.
   if(first&&(s.elapsed>1||lag>.07)||s.sync)continue;
   putRecent(muzzles,tower.uid,{born:time-Math.min(.09,lag),pos:[...p.from],to:[...p.to],y:p.origin??1.1,
    col:DAMAGE_PALETTE[TOWER_DAMAGE[tower.k]??"magic"],level:tower.l??1,k:tower.k,id:tower.uid});
  }
  for(const key of fireSeen.keys())if(!liveTowers.has(key))fireSeen.delete(key);
  trimMap(muzzles,COMBAT_VFX_LIMITS.muzzleMemory);
 }
 function killFor(key){return kills.get(key);}
 function hitFor(key){return hits.get(key);}
 function events(t){return rows.filter(e=>t-e.born<e.life).sort((a,b)=>grade(b)-grade(a)||b.id-a.id);}
 function takeShot(q){return shotsDrawn++<COMBAT_VFX_LIMITS.shotExtras[clamp(q,0,3)];}
 function snapshot(){return {active:rows.length,hits:hits.size,kills:kills.size,muzzles:muzzles.size,lastId};}
 return {update,reset,killFor,hitFor,events,takeShot,muzzleRows:()=>muzzles.values(),snapshot};
}
const visuals=createCombatJuiceVfx();
export const resetCombatJuiceVfx=()=>visuals.reset();
export const updateCombatJuiceVfx=(s,t,seat)=>visuals.update(s,t,seat);
export const combatKillFor=id=>visuals.killFor(id);
export const combatHitFor=id=>visuals.hitFor(id);
// Model tint uses the independent fade material of a dying body. The passed
// mix is copied from source colours each frame; unrelated actors are untouched.
export function deathTint(e,p){
 if(!e)return null;
 p=clamp(p,0,1);
 const k=type(e),boss=isBoss(e),elite=!!e.elite;
 if(k==="physical"&&!boss&&!elite)return null;
 let c=DAMAGE_PALETTE[k],amount=k==="ice"?.86:k==="fire"?.42:k==="electric"?.68:.64,
  emission=k==="fire"?.63:k==="poison"?.35:.54,darken=k==="fire"?.55:k==="abyss"?.34:0;
 if(boss||elite){c=mixColor(c,boss?style(e).color:VIOLET,ease(p*.92));amount=Math.max(amount,.57);emission=Math.max(emission,.8);}
 const a=Math.max(.12,1-p*.66);
 return {color:c,amount:amount*a,emissive:c,emission:emission*Math.sin(Math.min(1,p+.15)*PI)*a,darken:darken*Math.min(1,p*3.4)};
}
export function pruneCombatCorpses(fallen,q,seat){
 const cap=COMBAT_VFX_LIMITS.corpses[clamp(q,0,3)];
 if(fallen.length<=cap)return fallen;
 // Preserve every boss, then elites, and retain only the newest ordinary bodies.
 const ranked=fallen.slice().sort((a,b)=>{
  const rank=o=>o.u.k===9?4:o.u.elite?3:o.juice?.owner===seat?2:1;
  return rank(b)-rank(a)||b.born-a.born;
 });
 return ranked.slice(0,Math.max(cap,ranked.filter(o=>o.u.k===9).length));
}
function shardBurst(x,y,z,c,accent,p,n,id,r=1,shape="gem"){
 const opacity=fade(p);
 for(let j=0;j<n;j++){
  const a=id*.781+j*2.39996;
  const rad=r*(.16+ease(p)*(.65+(j%4)*.28)),up=Math.max(.06, y+Math.sin(p*PI)*r*(.42+.18*(j%4))-.38*p);
  const w=r*(.045+(j%3)*.03)*opacity;
  const fn=shape==="rock"?rock:shape==="box"?box:gem;
  fn(dimColor(j%3===0?accent:c,opacity*.8+.2),x+cos(a)*rad,up,z+sin(a)*rad,w,w*(shape==="rock"?1.45:2.5),w*.8,a+p*3,p*2);
 }
}
function cracks(x,y,z,m,p,c,id,n){
 const R=m*(.56+.33*ease(p)),alpha=.047*m*fade(p);
 for(let j=0;j<n;j++){
  const a=id*.69+j*2.39996,a2=a+.22*sin(id+j*5);
  const a3=a2+.13;
  const p1=[x+.16*m*cos(a),y-.28*m,z+.16*m*sin(a)],p2=[x+.48*m*cos(a2),y+.12*m,z+.48*m*sin(a2)];
  const p3=[x+R*cos(a3),y+.38*m*fade(p),z+R*sin(a3)];
  beam(c,p1,p2,alpha);beam(dimColor(c,.72),p2,p3,alpha*.7);
 }
}
function death(s,e,p,q,settings){
 const [x,z]=e.pos,{mass:m,y}=body(e),k=type(e),color=DAMAGE_PALETTE[k],large=isBoss(e),elite=!!e.elite;
 const r=m*(large?2.3:elite?1.8:1.2),alpha=fade(p),n=chooseParticleCount(q,settings.particles);
 if(!visibleCurseFx(x,z,r*2.1))return;
 let c=color,a=WHITE;
 if(large){c=style(e).color;a=style(e).accent;}
 else if(elite){c=VIOLET;a=0xf8b5ff;}
 // Last-hit colour remains visible at the start even for uniquely styled bosses.
 if(p<.27)glow(e.critical?GOLD:color,x,y,z,Math.min(2.8,m*(large?2.1:e.critical?1.7:1.22)*(1-p*.8)));
 if(p<.68&&(large||elite||k!=="physical"))shockWave(x,z,r,c,clamp(p/.68,0,1),large?2:1);
 if(p<.45&&(elite||large)&&q>0)cracks(x,y,z,m,p,c,e.id,Math.min(4,n));
 // Ordinary bodies fall with their actual death clip (scene.mjs); these are
 // local, bounded elemental fragments around that body, not replacement meshes.
 switch(k){
 case "physical":
  if(q>0&&p>.13)smoke(x,.23,z,m*(1.1+p*.8),p,e.id);
  shardBurst(x,.18,z,0xa39482,0xdbcdc0,p,n,e.id,m*.84,"rock");
  break;
 case "fire":{
  const heat=dimColor(0xff6b23,alpha);
  for(let j=0;j<n;j++){
   const a=e.id*.5+j*2.4,r=m*(.24+.4*ease(p));
   gem(heat,x+sin(a)*r,y*(1-p*.45)+sin(p*PI)*(.5+j*.07),z+cos(a)*r,.045*m*alpha,.18*m*alpha,.047*m*alpha,a,p*4);
  }
  if(q>0)smoke(x,y*(.5+p*.45),z,m*(1+p*.65),p,e.id);
  if(p>.15)ring(dimColor(0xcc452b,alpha),x,.116,z,m*(1.16+p*.45),m*1.18,m*1.18,0,PI/2);
  break;
 }
 case "ice":{
  const release=clamp((p-.18)/.82,0,1);
  if(p<.42)for(let j=0;j<Math.max(2,n);j++){
   const a=e.id*.61+j*TAU/Math.max(2,n),rr=m*(.38+.2*release);
   gem(dimColor(0xa6f2ff,.86+.14*alpha),x+cos(a)*rr,.2+.44*m,z+sin(a)*rr,.11*m*(1-release),.72*m*(1-release),.10*m*(1-release),a,release);
  }
  if(p>.18)shardBurst(x,.48*m,z,0x81ddff,0xe4ffff,release,n+1,e.id,m*1.2);
  break;
 }
 case "electric":
  if(p<.62)cracks(x,y,z,m,p,0x6cbdff,e.id+1,Math.min(5,n+1));
  shardBurst(x,.5*m,z,0x398cff,WHITE,p,n,e.id,m*1.2);
  break;
 case "poison":
  if(q>0)smoke(x,.34+p*.34,z,m*(1+p*.84),p,e.id+.17);
  shardBurst(x,.25*m,z,0x84e347,0xc6ff88,p,n,e.id,m);
  if(p<.5)glow(0x63db52,x,.45*m,z,m*.8*alpha);
  break;
 case "abyss":
  if(q>0)cracks(x,y,z,m,p,0xbb69ff,e.id,Math.min(4,n));
  if(p>.22)contour(dimColor(0x9054da,alpha),x,.13,z,m*(.6+p*.65),m*(.6+p*.65),m*(.6+p*.65),0,PI/2,p*3);
  shardBurst(x,.5*m,z,0xa853ef,0xd6afff,p,n,e.id,m*1.14);
  break;
 default:
  shardBurst(x,.5*m,z,0xaa7eff,WHITE,p,n,e.id,m*1.17);
  if(p<.5)glow(0xa775f5,x,y,z,m*.9*alpha);
 }
 if(elite){
  // The crystalline surface ruptures after its pulse, leaving a fading rune.
  if(p<.36)glow(VIOLET,x,y*.9,z,m*2*fade(p));
  if(p>.15)shardBurst(x,.45*m,z,VIOLET,0xf9c9ff,clamp((p-.15)/.85,0,1),n+2,e.id+15,m*1.55);
  if(p>.24)rim(dimColor(VIOLET,alpha),x,.135,z,m*(1.9+p),m*(1.9+p),m*(1.9+p),p,PI/2);
 }
 if(!large)return;
 const theme=style(e).name,late=s.w>=30?1.15:1;
 if(p<.75)glow(c,x,m*.42,z,Math.min(3,m*(2.65-p)*late));
 if(p>.08)shardBurst(x,.56*m,z,c,a,clamp((p-.08)/.92,0,1),n+2,e.id+42,m*1.85*late,
  theme==="volcanic"?"rock":theme==="forest"?"box":"gem");
 const rad=r*(.7+ease(p));
 if(theme==="ashen"){
  if(q>0)smoke(x,.68+m*p,z,r*(.7+p*.2),p,e.id);
  for(let j=0;j<Math.min(4,n);j++){
   const ang=j*TAU/4+p*2;beam(dimColor(c,alpha),[x+.5*m*cos(ang),.14,z+.5*m*sin(ang)],[x+rad*cos(ang),m*(1+p),z+rad*sin(ang)],.045*m*alpha);
  }
 }else if(theme==="volcanic"){
  if(p<.4)shockWave(x,z,r*1.2,a,clamp(p/.4,0,1),2);
  if(q>0)smoke(x,1.13*m+p,z,r,p,e.id);
 }else if(theme==="fang"){
  for(let j=0;j<Math.min(3,n);j++)contour(dimColor(j%2?c:a,alpha),x,.18+m*p*.35,z,rad*.64,rad*.35,rad*.64,p*6+j*2.1,.88+p*.43);
 }else if(theme==="storm"){
  cracks(x,y,z,m*1.65,p,c,e.id,Math.min(6,n+1));
  if(p<.53)shockWave(x,z,r*1.35,a,clamp(p/.53,0,1),2);
 }else if(theme==="forest"){
  for(let j=0;j<Math.min(6,n+1);j++){
   const ang=e.id*.4+j*2.4,pitch=2+p*4;
   box(dimColor(j%2?c:a,alpha),x+rad*.65*cos(ang),.2+m*sin(p*PI)*.8,z+rad*.65*sin(ang),m*.10*alpha,.04,m*.26*alpha,ang,pitch);
  }
 }else if(theme==="eclipse"){
  contour(dimColor(c,alpha),x,.39+m*.1*p,z,rad*.84,rad*.84,rad*.84,p*3,PI/2);
  rim(dimColor(a,alpha),x,.13,z,rad,rad,rad,-p*3,PI/2);
 }else if(theme==="veyron"){
  for(const [start,end,rr,col] of [[0,.32,r,c],[.23,.63,r*1.25,a],[.54,1,r*1.45,c]])if(p>=start&&p<end)shockWave(x,z,rr,col,(p-start)/(end-start),2);
  if(p>.3&&p<.88){
   const power=Math.sin(clamp((p-.3)/.58,0,1)*PI);
   beam(c,[x,.15,z],[x,5*m*power,z],m*.13*power);
   ring(dimColor(a,alpha),x,.18,z,rad*.9,rad*.9,rad*.9,p*3,PI/2);
  }
 }else if(theme==="aurum"){
  for(let j=0;j<Math.min(8,n+2);j++){
   const ang=e.id*.3+j*TAU/8+p*2,rr=r*(.2+p*.52);
   ring(dimColor(j%2?c:a,alpha),x+rr*cos(ang),.4+m*.6*sin(p*PI),z+rr*sin(ang),.22*alpha,.32*alpha,.24*alpha,p*7+j,PI*.6);
  }
 }else{
  contour(dimColor(a,alpha),x,.15,z,rad*.76,rad*.76,rad*.76,p*3,PI/2);
  if(q>0)cracks(x,y,z,m*1.34,p,c,e.id+21,Math.min(5,n));
 }
 // Nearby environmental response is a local pulse on the existing structure,
 // never a new mesh/obstacle in the map or change to the weather simulation.
 const field=layouts[s.map];
 if(field&&p<.6){
  for(const pos of [field.core,...s.gates.map(g=>field.paths[g][0])])if(distance(pos,e.pos)<r*2.2)
   shockWave(pos[0],pos[1],1.6*m,c,clamp(p/.6,0,1),1);
 }
}
function impact(e,p,q,settings){
 const [x,z]=e.pos,{mass:m,y}=body(e),c=damageColor(e),alpha=fade(p);
 if(!visibleCurseFx(x,z,m*1.5))return;
 const weight=clamp(.65+Math.log2(1+Math.max(0,e.amount||0))*.055,.7,1.25)*(e.critical?1.5:1);
 const R=m*weight, n=Math.min(e.critical?5:3,chooseParticleCount(q,settings.particles));
 if(e.kind==="shield"||e.kind==="immune"||e.kind==="heal"){
  if(e.kind==="shield")ring(c,x,y,z,R*(.7+p*.55),R*(.7+p*.55),R*(.7+p*.55),p,PI/2);
  if(e.kind==="heal")for(let j=0;j<n;j++)gem(c,x+cos(j*2.4)*R*.31,y+p*.8,z+sin(j*2.4)*R*.31,.055*R*alpha,.21*R*alpha,.06*R*alpha);
  glow(c,x,y,z,R*alpha*.9);
  return;
 }
 glow(c,x,y,z,R*alpha*1.48);
 const heading=isPos(e.sourcePos)?Math.atan2(z-e.sourcePos[1],x-e.sourcePos[0]):e.id*.39;
 const d=R*(.1+p*.69), kind=type(e);
 for(let j=0;j<n;j++){
  const a=heading+j*2.39996,d2=d*(1.12+(j%3)*.14);
  const v=[x+cos(a)*d,y+.23*R*sin(p*PI),z+sin(a)*d];
  const w=R*.042*alpha;
  if(kind==="ice")gem(c,...v,w*1.4,w*3.6,w,a,p*3);
  else if(kind==="fire")orb(dimColor(c,.8+.2*alpha),...v,w*1.6);
  else if(kind==="electric")beam(j%2?WHITE:c,[x,y,z],v,w);
  else beam(c,v,[x+cos(a)*d2,v[1]+.12*R*alpha,z+sin(a)*d2],w);
 }
 if(e.critical||e.spell&&q>0&& e.amount>0)shockWave(x,z,R*(e.critical?1.05:.58),c,p,1);
}
function muzzle(f,p,q){
 const [x,z]=f.pos,a=Math.atan2(f.to[1]-z,f.to[0]-x),r=(f.k===1||f.k===5?.7:.45)*(1+f.level*.14)*fade(p);
 if(!visibleCurseFx(x,z,1))return;
 const end=[x+cos(a)*r,f.y+.06,z+sin(a)*r];
 beam(f.col,[x,f.y,z],end,.06*r);
 glow(f.col,x,f.y,z,.8*r);
 if(q>=2)gem(WHITE,...end,.10*r,.15*r,.10*r,a);
}
export function drawCombatJuiceVfx(s,t,seat,q){
 if(!s||s.mode!=="curse")return;
 const settings=juiceSettings(),detail=clamp(q??settings.quality,0,3);
 // Spell telegraphs/impacts already occupied the first part of the fixed pool.
 // Draw major deaths and crits before routine hits, then muzzle extras.
 const maxRows=[12,22,36,52][detail];let count=0;
 for(const e of visuals.events(t)){
  const p=clamp((t-e.born)/e.life,0,1);
  if(!own(e,seat,settings)||!visibleCurseFx(e.pos[0],e.pos[1],isBoss(e)?6:3))continue;
  if(count++>=maxRows||remainingCurseFx()<2)break;
  if(e.kind==="kill"){if(settings.deaths)death(s,e,p,detail,settings);}
  else impact(e,p,detail,settings);
 }
 for(const f of visuals.muzzleRows()){
  if(remainingCurseFx()<2)break;
  const p=(t-f.born)/.25;if(p>=0&&p<1)muzzle(f,p,detail);
 }
}
export function drawCombatUnitHit(s,u,x,y,z,m,t,seat){
 if(s.mode!=="curse")return;
 const e=visuals.hitFor(u.id);if(!e||!own(e,seat,juiceSettings()))return;
 const p=clamp((t-e.born)/.25,0,1);if(p>=1)return;
 // Align the flash with the interpolated body, not the old network position.
 glow(damageColor(e),x,y+.87*m,z,m*(e.critical?1.38:.81)*fade(p));
}
export function drawCombatShotFX(s,p,a,path,t,seat,q,tower){
 if(s.mode!=="curse"||!own({owner:p.source},seat,juiceSettings())||remainingCurseFx()<2)return;
 const v=path(a);if(!visibleCurseFx(v[0],v[2],1)||!visuals.takeShot(q))return;
 const b=path(Math.max(0,a-.14));
 const c=DAMAGE_PALETTE[TOWER_DAMAGE[p.k]??"magic"],level=tower?.l??1,r=(1+level*.13)*(.055+.015*(p.k===1));
 if([0,5,6].includes(p.k)){
  beam(p.k===5?GOLD:c,b,v,r*.69);
  if(level>=3&&q>0)gem(c,...b,r*.66,r*1.8,r*.66,t*6);
 }else if(p.k===1){
  const tail=path(Math.max(0,a-.09));
  orb(c,...tail,r*1.8);
  if(q>=2)smoke(b[0],b[1],b[2],.38+r,.24,t);
 }else if(p.k===2){
  gem(0xb4f4ff,...b,r,r*3.6,r,t*4,.6);
 }else if(p.k===3){
  const m=[(v[0]+b[0])*.5+.10*sin(t*31),v[1]+.18*cos(t*29),(v[2]+b[2])*.5];
  beam(c,b,m,r);beam(WHITE,m,v,r*.64);
 }else if(p.k===4){
  gem(c,...b,r,r*1.3,r,t*3);if(q>0)glow(c,...b,r*3.0);
 }
}
// Local camera jitter is opt-in, temporary and never mutates camera focus,
// zoom, controls or authority. A small lighting pulse is also opt-in.
export function combatShake(s,t,seat){
 if(s?.mode!=="curse"||!juiceSettings().shake)return [0,0];
 let amp=0;
 for(const e of visuals.events(t)){
  if(!own(e,seat,juiceSettings()))continue;
  const age=t-e.born;
  if(e.kind==="kill"&&isBoss(e)&&age<.56)amp=Math.max(amp,(isFinal(e)?.16:.092)*(1-age/.56));
  else if(e.kind==="hit"&&e.spell==="meteor"&&age<.22)amp=Math.max(amp,.065*(1-age/.22));
 }
 return amp?[amp*sin(t*61),amp*cos(t*53)]:[0,0];
}
export function combatLightPulse(s,t,seat){
 if(s?.mode!=="curse"||!juiceSettings().flash)return 0;
 let max=0;
 for(const e of visuals.events(t))if(own(e,seat,juiceSettings())&&(e.kind==="kill"&&isBoss(e)||e.spell==="armageddon"||e.critical)){
  const p=(t-e.born)/.31;if(p<1)max=Math.max(max,fade(p)*(isFinal(e)?.19:isBoss(e)?.14:.07));
 }
 return max;
}
