// Curse of the Abyss: presentation-only, instanced effects on the existing
// moving forge batch. Each event comes from the authoritative snapshot.
// No gameplay state is mutated and classic mode exits before rendering.
import * as T from "./three.js";
import { createCurseFxClock } from "./curse-fx-clock.mjs";
const effectClock=createCurseFxClock();
import { PI,TAU,sin,cos,shine } from "./forge.mjs";
import { box,gem,jewel,orb,rock,ring,rim,contour,beam,glow,smoke,visibleCurseFx,remainingCurseFx,shockWave } from "./curse-fx-pool.mjs";
import { layouts } from "./data.mjs";
import { juiceSettings } from "./combat-juice-settings.mjs";
import { ELITES,MUTATIONS } from "./hardcore-enemies.mjs";
import { cueCurse,resetCurseAudio } from "./sound.mjs";
const COLORS=Object.freeze({
 meteor:0xff9854,freeze:0x79e1ff,overload:0xffca68,rift:0xa18aff,
 ward:0x9cd2ff,death:0xce69ef,ash:0xff653a,cleanse:0xa7ffd0,greed:0xffd16a,
 distortion:0x8b91ff,chain:0xb8e5ff,hole:0xa967e8,
 armageddon:0xff914f,permafrost:0x91e9ff,intervention:0xffe5a3,fury:0xffb456,
 loop:0xa3a5ff,seal:0xd078ff,thermal:0xffbc86,electric:0xa6dfff,
 "cursed-flame":0xff8ba0,"second-wind":0xcaffbb,"space-break":0xb590ff
});
const eliteColor={armored:0xc1d8ff,berserker:0xff6b8f,regenerating:0x70f3a1,desecrator:0xcf81ff,ghostly:0xa5dafa,magicShield:0xb0a1ff,volatile:0xffa35b,commander:0xffd780,destroyer:0xea5f86};
const mutationColor={vampire:0xe46798,suppression:0xce80ff,shell:0x82b8ff,fury:0xff826c,summon:0x92d58a,pulse:0xd7a1ff,barrier:0xa7a9ff,drain:0xffa56e,adaptation:0x8ddced};
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const valid=p=>Array.isArray(p)&&p.length>=2&&p.every(Number.isFinite);
const curse=s=>s?.mode==="curse"&&s.curse;
const active=(s,x,k)=>x?.[k]>s.elapsed;
let frameDetail=2;
export function curseDetail(q){return Math.min(juiceSettings().quality,q===0?1:3);}
export function setCurseDetail(d){frameDetail=Math.max(0,Math.min(3,Math.round(d)));}
const tint=c=>shine+(c??0xbb75ff);
const mix=(a,b,k)=>Math.round(((a>>16)&255)*(1-k)+((b>>16)&255)*k)*65536+Math.round(((a>>8)&255)*(1-k)+((b>>8)&255)*k)*256+Math.round((a&255)*(1-k)+(b&255)*k);
const light=(c,f)=>mix(0x080617,c,clip(f));
const ease=p=>1-(1-clip(p))**3;
const scaleCount=(d,n,min=1)=>d===0?0:Math.max(min,Math.round(n*[0,.45,.8,1][d]*(juiceSettings().particles==="low"?.50:juiceSettings().particles==="high"?1.14:1)));
const ally=e=>e?.owner!=null&&e.owner!==frameSeat;
let frameSeat=0;
const cosmeticDetail=(e,d)=>ally(e)&&!juiceSettings().allies?0:d;
function circle(x,z,r,c,y=.2){
 if(r<=.015)return;
 contour(tint(c),x,y,z,r,r,r,0,PI/2);
}
function seal(x,z,r,c,t,count=8,spin=.4){
 circle(x,z,r,c);circle(x,z,r*.83,light(c,.70),.218);
 for(let j=0;j<count;j++){
  const a=j*TAU/count+t*spin,rr=r*.91;
  box(tint(j%3?c:0xf7dcaa),x+cos(a)*rr,.24,z+sin(a)*rr,.072,.024,.17,-a);
 }
}
function dust(x,z,r,c,p,d,n=14,gravity=true,seed=0){
 const count=scaleCount(d,n);
 for(let j=0;j<count;j++){
  const a=j*2.399+seed*.171,frac=.35+(j%7)/11,rr=r*ease(p)*frac,
   f=(1-p),y=.22+(gravity?sin(PI*clip(p))*(.45+j%3*.4):p*1.4);
  gem(tint(light(j%3?c:0xffe9c9,.55+.45*f)),x+cos(a)*rr,y,z+sin(a)*rr,.08*f+.025,.19*f+.03,.065*f+.02,a+p*5,j*.37);
 }
}
function gather(x,z,r,c,t,d,n=11,reverse=false){
 const count=scaleCount(d,n);
 for(let j=0;j<count;j++){
  const a=j*2.399+t*(reverse?-.62:.62),f=((j*.618+t*.71)%1+1)%1,rr=r*(reverse?f:1-f);
  gem(tint(light(c,.55+f*.45)),x+cos(a)*rr,.28+1.15*f,z+sin(a)*rr,.06,.18,.06,a);
 }
}
export { shockWave } from "./curse-fx-pool.mjs";
function lightning(from,to,c,t,d=1,p=0,seed=0){
 if(!valid(from)||!valid(to))return;
 const fade=1-.8*clip(p),n=[1,3,4,5][d],a0=[from[0],1.18,from[1]];
 let a=a0;
 for(let j=1;j<=n;j++){
  const f=j/n,w=j===n?0:.18;
  const b=[from[0]+(to[0]-from[0])*f+w*sin(j*9+t*26+seed),1.15+.47*sin(f*PI)+w*cos(j*5+t*31+seed),from[1]+(to[1]-from[1])*f+w*sin(j*14+t*22)];
  beam(tint(light(c,.55+.45*fade)),a,b,.045+.06*fade);
  if(d>=2&&j===Math.ceil(n/2))beam(tint(light(0xffffff,fade)),a,b,.027);
  if(d===3&&j!==n){const side=[b[0]+w*2*cos(seed+t*11+j),b[1]+.24,b[2]+w*2*sin(seed+t*13+j)];beam(tint(light(c,.75)),b,side,.031*fade);}
  a=b;
 }
 if(d)glow(c,to[0],1.16,to[1],.85*fade);
}
function flame(x,z,r,c,t,d,p=0){
 const count=scaleCount(d,12);
 for(let i=0;i<count;i++){
  const a=i*2.399,rr=r*.84*((i%5+1)/5),b=((t*.91+i*.139)%1+1)%1,sz=1-.72*p;
  const xx=x+rr*cos(a),zz=z+rr*sin(a);
  gem(tint(i%3?c:0xffde83),xx,.20+.95*b*sz,zz,.11*sz*(1-b*.6),.42*sz*(1-b*.42),.10*sz,a,t);
  if(d>=2&&i%3===0)smoke(xx,.7+b*.45,zz,.85*sz,b,t);
 }
}
function fissures(x,z,r,c,t,n){
 for(let i=0;i<n;i++){
  const a=i*2.399,rr=r*(.24+(i%4)*.12),rr2=Math.min(r*.88,rr+.42);
  beam(tint(light(c,.75)),[x+cos(a)*rr,.20,z+sin(a)*rr],[x+cos(a+.19)*rr2,.2,z+sin(a+.19)*rr2],.036);
 }
}
function frost(x,z,r,c,t,d,p){
 for(let j=0,n=scaleCount(d,12);j<n;j++){
  const a=j*TAU/n+t*.06,rr=r*(.45+(j%3)*.20),h=(.45+(j%4)*.14)*(1-.55*p);
  jewel(tint(j%2?0xddf8ff:c),x+rr*cos(a),.25+h*.5,z+rr*sin(a),.16,h,.16,a,.14);
 }
 if(d>=2)glow(0x8adef3,x,.28,z,Math.min(r*1.1,3.4)*(1-.55*p));
}
function dome(x,z,r,c,t,d,p){
 if(!d)return;
 ring(tint(light(c,.9)),x,.25,z,r*1.92,r*1.92,r*1.92,t*.13,0);
 if(d>=2)ring(tint(0xc8e9ff),x,.25,z,r*1.86,r*1.86,r*1.86,PI/2+t*.11,0);
 if(d>=3)ring(tint(light(c,.65)),x,.32,z,r*1.78,r*1.78,r*1.78,t*.12+PI*.25,0);
 gather(x,z,r*.88,c,t,d,8,true);
}
function timeRune(x,z,r,c,t,d,p){
 seal(x,z,r*.90,c,-t,scaleCount(d,12,2),-.78);
 if(!d)return;
 const a=t*(-1.7),rr=r*.75;
 beam(tint(c),[x,.27,z],[x+cos(a)*rr,.27,z+sin(a)*rr],.037);
 beam(tint(0xe1c8ff),[x,.29,z],[x+cos(a*.64)*rr*.61,.29,z+sin(a*.64)*rr*.61],.043);
 gather(x,z,r*.70,c,t,d,10,true);
}
function areaFx(id,pos,r,c,t,p,d,zone=false){
 const [x,z]=pos,fade=zone?clip((1-p)*8):clip(1-p*.90);
 if(!d)return;
 switch(id){
  case "freeze":
   shockWave(x,z,r,c,p,d);frost(x,z,r,c,t,d,p);break;
  case "hole":{
   const h=.93+.18*sin(t*3),f=zone?Math.min(1,fade):ease(p);
   orb(0x130721,x,h,z,.86*f,.86*f,.86*f);
   ring(tint(light(c,fade)),x,h,z,2.3*f,1.5*f,2.3*f,t*.7,.57+t*.14);
   if(d>=2)ring(tint(0xe6b0ff),x,h,z,2.05*f,1.3*f,2.05*f,-t*.55,-.49);
   for(let j=0,n=scaleCount(d,14);j<n;j++){
    const a=j*2.399-t*2.4,f=((j*.618-t*.83)%1+1)%1,rr=r*(.16+.77*f);
    gem(tint(light(j%2?c:0xe5b5ff,.65+.35*f)),x+cos(a)*rr,.33+.66*(1-f),z+sin(a)*rr,.07,.17,.06,a,t);
   }
   if(d>=2)glow(light(c,fade),x,h,z,2.3*f);
   break;}
  case "ash":
   fissures(x,z,r,light(c,fade),t,scaleCount(d,10));flame(x,z,r,c,t,d,1-fade);break;
  case "ward":
   seal(x,z,r,c,t,scaleCount(d,9));dome(x,z,r,c,t,d,p);break;
  case "greed":
   seal(x,z,r,c,t,scaleCount(d,10));
   for(let i=0,n=scaleCount(d,8);i<n;i++){
    const a=i*TAU/n+t*.80,rr=r*.64;
    rim(tint(i%2?c:0xfff5a6),x+cos(a)*rr,.55+.15*sin(t*4+i),z+sin(a)*rr,.20,.20,.20,t+i,PI/2);
   }break;
  case "rift":case "distortion":
   timeRune(x,z,r,c,t,d,p);shockWave(x,z,r,c,p,d);break;
  case "overload":
   seal(x,z,r,c,t,scaleCount(d,12),1.45);
   for(let j=0,n=scaleCount(d,3);j<n;j++){
    const a=j*TAU/n+t*1.1,rr=r*.77;
    // Decorative arcs inside the known activation area; never target another unit.
    lightning([x+cos(a)*rr*.35,z+sin(a)*rr*.35],[x+cos(a+.55)*rr,z+sin(a+.55)*rr],c,t,1,p,j);
   }break;
  case "cleanse":
   shockWave(x,z,r,0xeafffa,p,d);seal(x,z,r*.82,c,t,scaleCount(d,8));dust(x,z,r,c,p,d,11,false);break;
  case "death":
   seal(x,z,r,c,-t,scaleCount(d,10),-.48);
   for(let j=0,n=scaleCount(d,8);j<n;j++){const a=j*TAU/n-t*.26;
    const rr=r*.78;gem(tint(c),x+cos(a)*rr,.37,z+sin(a)*rr,.16,.43,.13,a);
   }break;
  default: if(!zone)shockWave(x,z,r,c,p,d);
 }
}
function synergyFx(e,t,p,d){
 const [x,z]=e.position,c=COLORS[e.spell]??0xce9cff,r=1.2;
 shockWave(x,z,r,c,p,d);
 if(!d)return;
 switch(e.spell){
  case "thermal":frost(x,z,r,0x98dfff,t,d,p);dust(x,z,r,0xff9454,p,d,10);break;
  case "electric":ring(tint(0xc987ff),x,.8,z,1.30,1.10,1.30,t*2,.35);lightning([x-.45,z],[x+.45,z],0xb1eaff,t,d,p,e.id);break;
  case "cursed-flame":flame(x,z,r,0xde69ff,t,d,p);dust(x,z,r,0xff9854,p,d,8);break;
  case "second-wind":seal(x,z,r,0xc9ffce,t,scaleCount(d,8));gather(x,z,r,c,t,d,8);break;
  case "space-break":timeRune(x,z,r,0xd5baff,t,d,p);dust(x,z,r,c,p,d,9,false);break;
 }
}
const nonAreaCast=new Set(["chain","ward","distortion"]);
function isArea(e){return e.kind==="impact"||e.kind==="cast"&&e.radius>0&&!nonAreaCast.has(e.spell);}
function ultimateFx(s,e,t,p,d){
 const [x,z]=e.position,c=COLORS[e.spell]??0xc58eff;
 // Global spells have no gameplay radius. Their decorative central pulse,
 // gate motifs and actual status/impact markers are not target telegraphs.
 shockWave(x,z,e.spell==="intervention"?2.65:3.2,c,p,d);
 if(!d)return;
 switch(e.spell){
  case "armageddon":{
   // Authoritative combat journal contains actual victims, including the ones
   // already removed; the display only samples those recorded hit positions.
   const seen=new Set();let n=0;
   for(const hit of s.curse.combatEvents??[]){
    if(hit.spell!=="armageddon"||hit.owner!==e.owner||hit.kind!=="hit"||Math.abs(hit.at-e.at)>.30||seen.has(hit.target)||!valid(hit.pos)||!visibleCurseFx(...hit.pos,2))continue;
    seen.add(hit.target);if(n++>=scaleCount(d,6))break;
    const [a,b]=hit.pos,f=clip(p*1.6-(n%3)*.075);
    if(f<.42){const h=2.6+8*(1-f/.42)**2;rock(0x966039,a+h*.16,h,b-h*.09,.63,.60,.64,t);beam(tint(c),[a+h*.16,h,b-h*.09],[a+h*.24,h+1.6,b-h*.15],.16);}
    else {const zf=clip((f-.42)/.58);shockWave(a,b,1.65,c,zf,d);dust(a,b,1.6,c,zf,d,7);}
   }break;}
  case "permafrost":
   frost(x,z,2.4,c,t,d,p);
   for(const g of s.gates){const q=layouts[s.map]?.paths[g]?.[0];if(valid(q)&&visibleCurseFx(...q,2))frost(q[0],q[1],1.15,c,t,1,p);}
   break;
  case "intervention":{
   seal(x,z,2.1,0xffd98a,t,scaleCount(d,12),.7);
   const h=5.5*(1-.55*p);beam(tint(light(0xffe4a6,1-.38*p)),[x,.63,z],[x,h,z],.28+.27*sin(PI*p));
   if(d>=2)beam(tint(0xfff5e2),[x,.75,z],[x,h+.3,z],.095);
   gather(x,z,2.1,c,t,d,14);break;}
  case "fury":
   seal(x,z,2.9,c,t,scaleCount(d,12),1.6);gather(x,z,2.7,c,t,d,11,true);break;
  case "loop":
   timeRune(x,z,2.8,c,-t,d,p);
   for(const g of s.gates){const q=layouts[s.map]?.paths[g]?.[0];if(valid(q)&&visibleCurseFx(...q,2))timeRune(q[0],q[1],1.20,c,-t,1,p);}
   break;
  case "seal":
   seal(x,z,2.85,c,-t,scaleCount(d,15),-.82);
   if(d>=2)ring(tint(0x9c54df),x,.55,z,4.3,4.3,4.3,t*.4,.42);
   gather(x,z,2.7,c,t,d,14);break;
 }
}
const violetFog=new T.Color(0x30154c), bloodFog=new T.Color(0x5a1739);
export function curseAtmosphereVisual(s,scene,sun,hemi,mist){
 if(!curse(s))return;
 // daylight() initializes these each frame. We only add a small color grade,
 // never replace lights, environment, fog distances or the day/night cycle.
 const health=clip(s.hp/Math.max(1,s.maxHp)),q=juiceSettings();
 const late=clip((s.w-20)/20)*.10;
 let a=Math.max(s.w===40?.12:late,(.35-health)*.28);
 if(a>0&&mist?.color){mist.color.lerp(health<.22?bloodFog:violetFog,a);hemi.intensity*=1-a*.15;}
 if(!q.quality)return;
 let dominant=null,weight=0;
 for(const e of s.curse.spells?.fx??[]){
  if(e.kind!=="ultimate"||e.at>s.elapsed||e.until<=s.elapsed||cosmeticDetail(e,q.quality)===0)continue;
  const f=clip((s.elapsed-e.at)/Math.max(.01,e.until-e.at)),w=sin(PI*clip(f+.09))*.08;
  if(w>weight){dominant=e;weight=w;}
 }
 if(dominant&&sun?.color){const c=COLORS[dominant.spell]??0xb875ff;sceneTint.setHex(c);sun.color.lerp(sceneTint,weight);hemi.color?.lerp(sceneTint,weight*.45);}
}
const sceneTint=new T.Color();
let unitBudget=0,frameTime=0;
const unitLabels=new Map(),frozenSeen=new Map(),burned=new Set(),chainTouched=new Set();
const expiredZones=new Map(),activeZones=new Map();
export function drawCurseUnit(s,u,x,y,z,height,t,quality){
 if(!curse(s)||u.hidden||u.hp<=0||!visibleCurseFx(x,z,2)||remainingCurseFx()===0)return;
 const elite=ELITES[u.elite],mutation=u.mutations?.length?u.mutations[0]:null,d=frameDetail,h=y+height;
 const rich=d&&unitBudget<([0,5,12,18][d]),rr=u.k===9?.83:.43;
 if(elite||mutation){
  const c=eliteColor[u.elite]??mutationColor[mutation]??0xb675ff;
  unitLabels.set(u.id,{x,z,h:h+.52});
  gem(tint(c),x,h+.32,z,.19,.25,.19,t*1.3);
  circle(x,z,rr,c,.145);
  if(rich){unitBudget++;if(d>=2)glow(c,x,y+.45,z,u.k===9?2.15:1.05);
   for(let j=0,n=scaleCount(d,3);j<n;j++){const a=j*TAU/n+t*1.45+u.id*.17;gem(tint(c),x+cos(a)*rr,y+.21+j*.26,z+sin(a)*rr,.075,.19,.07,a);}
  }
 }
 const frozen=active(s,u,"spellFrozenUntil");
 const was=frozenSeen.get(u.id);
 if(frozen){if(!was||was.until!==u.spellFrozenUntil||was.shatter!=null)frozenSeen.set(u.id,{until:u.spellFrozenUntil});}
 else if(was&&was.until<=s.elapsed&&was.shatter==null){was.shatter=frameTime;}
 const mark=frozen?COLORS.freeze:active(s,u,"spellSealUntil")?COLORS.seal:active(s,u,"spellDeathUntil")?COLORS.death:
  active(s,u,"spellHoleUntil")?COLORS.hole:active(s,u,"spellRiftUntil")?COLORS.rift:burned.has(u.id)?COLORS.ash:chainTouched.has(u.id)?COLORS.chain:null;
 if(mark!==null){
  circle(x,z,rr,mark,.19);
  if(rich){
   unitBudget++;
   if(frozen){
    // Actual frozen state only: translucent-looking crystalline facets along
    // the existing silhouette, never replace or hide its animated model.
    for(let j=0,n=scaleCount(d,5);j<n;j++){const a=j*TAU/n+u.id*.17;
     gem(tint(j%2?0xe3f8ff:0x6ebde8),x+cos(a)*rr*.78,y+.32+(j%3)*height*.16,z+sin(a)*rr*.78,.13,.42+(j%2)*.18,.12,a,.19);
    }
   }else if(mark===COLORS.ash){
    flame(x,z,rr,mark,t,d,.30);
   }else if(mark===COLORS.chain){
    lightning([x-.24,z],[x+.24,z],mark,t,1,.2,u.id);
   }else {
    const a=t*1.5+u.id*.17;
    gem(tint(mark),x+cos(a)*rr,y+.43,z+sin(a)*rr,.10,.31,.10,a);
    if(d>=2&&(mark===COLORS.death||mark===COLORS.seal))ring(tint(mark),x,h-.26,z,.36,.36,.36,t*1.3,PI/2);
   }
  }
 }else if(u.k===9&&active(s,u,"spellSlowUntil")){
  // A slowed boss is never given a frozen shell.
  circle(x,z,rr,0x9ac7d8,.19);
 }
 if(d&&was?.shatter!=null&&!frozen){
  const p=clip((frameTime-was.shatter)/.55);if(p<1&&unitBudget++<18)dust(x,z,rr*1.7,COLORS.freeze,p,d,6);
  else if(p>=1)frozenSeen.delete(u.id);
 }
}
function meteor(x,z,r,e,age,p,d,t){
 if(!d)return;
 const f=clip(age/1),h=1+9*(1-f)**1.55,dx=h*.20,dz=-h*.12;
 if(f<1){
  rock(0xa35a36,x+dx,h,z+dz,.69,.67,.69,t*2);
  orb(tint(0xffbd63),x+dx,h,z+dz,.43,.43,.43);
  // Compact head/tapered tail, moves on local renderer clock.
  for(let j=0,n=scaleCount(d,7);j<n;j++){
   const a=j*2.399,tall=.25+j*.24,sz=.16*(1-j/(n+1));
   gem(tint(j%3?0xff9e46:0xffec9a),x+dx+j*.075+sin(a)*.10,h+tall,z+dz-j*.05+cos(a)*.10,sz,.23+sz,sz,a,t);
  }
  if(d>=2)glow(0xff8a45,x+dx,h,z+dz,1.7);
 }else circle(x,z,r*.95,0xffbe77,.24);
}
function finishZone(z,t,d){
 if(!valid(z.pos)||!visibleCurseFx(...z.pos,z.radius??2))return;
 const p=clip((frameTime-z.fadeAt)/.68),[x,zz]=z.pos,c=COLORS[z.kind]??0xc58aff,r=clip(z.radius??1.3,.3,10);
 if(p>=1)return;
 if(z.kind==="hole"){
  // A benign contraction, not an expanding damage pulse; explosive wave is
  // exclusively the host's upgraded 'impact' event.
  const rr=r*(1-ease(p));circle(x,zz,rr,light(c,1-p),.23);
  if(d)gather(x,zz,rr,c,t,d,8);
 }else{
  circle(x,zz,r,light(c,1-p),.19);
  if(d&&z.kind==="ash")fissures(x,zz,r,light(c,1-p),t,scaleCount(d,4));
  else if(d)dust(x,zz,r*.7,c,p,d,5,false);
 }
}
export function drawCurseEffects(s,t,quality,seat=0,spellPass=null){
 unitBudget=0;frameSeat=seat;frameTime=t;
 if(!curse(s)){unitLabels.clear();frozenSeen.clear();activeZones.clear();expiredZones.clear();burned.clear();chainTouched.clear();effectClock.reset();return;}
 unitLabels.clear();burned.clear();chainTouched.clear();
 const d=frameDetail,sp=s.curse.spells,clock=s.elapsed,field=layouts[s.map];
 effectClock.begin(clock,t,!!(s.paused||s.sync));frameTime=effectClock.time();
 if(!field)return;
 const live=new Set(s.units.map(x=>x.id));
 for(const id of frozenSeen.keys())if(!live.has(id))frozenSeen.delete(id);
 for(const hit of s.curse.combatEvents??[]){
  if(hit.kind==="hit"&&clock-hit.at<.42&&live.has(hit.target)){
   if(hit.spell==="ash"&&(sp?.zones??[]).some(z=>z.kind==="ash"&&z.until>clock&&valid(hit.pos)&&Math.hypot(z.pos[0]-hit.pos[0],z.pos[1]-hit.pos[1])<=z.radius))burned.add(hit.target);
   if(hit.spell==="chain"||hit.spell==="electric")chainTouched.add(hit.target);
  }
 }
 const zones=(sp?.zones??[]).filter(z=>z.until>clock&&valid(z.pos));
 const known=new Set(zones.map(z=>z.id));
 for(const z of zones)activeZones.set(z.id,z);
 for(const [id,z] of activeZones)if(!known.has(id)){
  if(clock>=z.until-.02&&clock-z.until<1)expiredZones.set(id,{...z,fadeAt:frameTime});
  activeZones.delete(id);
 }
 for(const [id,z] of expiredZones)if(frameTime-z.fadeAt>=.68)expiredZones.delete(id);
 const events=(sp?.fx??[]).filter(e=>e.until>clock&&valid(e.position)&&e.kind!=="zone"&&e.kind!=="draft"&&visibleCurseFx(e.position[0],e.position[1],Math.max(1,e.radius??2)));
 const visibleZones=zones.filter(z=>visibleCurseFx(z.pos[0],z.pos[1],z.radius??2));
 // The host already transmits scheduled meteor/echo jobs. Additional meteors
 // only appear for the actual upgraded jobs, with their actual centers and due
 // times. No new game event or damage prediction is produced by the renderer.
 const pendingMeteors=(sp?.jobs??[]).filter(j=>j.kind==="meteor"&&j.at>clock&&j.at-clock<=1.001&&valid(j.pos)&&visibleCurseFx(j.pos[0],j.pos[1],j.d?.radius??2));

 const enhanced=spellPass?.(events,visibleZones,pendingMeteors,sp,field.core,seat,juiceSettings(),effectClock,clock);
 // PRIORITY PASS: exact active zones and cast/impact positions remain visible
 // at LOW and when ally decorative effects are disabled.
 for(const z of visibleZones){const [x,zz]=z.pos,r=clip(z.radius??2,.3,10);circle(x,zz,r,COLORS[z.kind]??0xb875ff);}
 for(let j=events.length-1;j>=0;j--){
  const e=events[j],[x,z]=e.position,c=COLORS[e.spell]??0xc58aff;
  if(isArea(e)&&e.kind!=="impact"){const match=visibleZones.some(zone=>zone.kind===e.spell&&Math.hypot(zone.pos[0]-x,zone.pos[1]-z)<.25);
   if(!match)circle(x,z,clip(e.radius,.3,10),c);
  }else if(e.kind==="beam"){if(!enhanced?.has(e)&&remainingCurseFx()>4)lightning(e.from,e.to,c,t,0,effectClock.progress(e),e.id);}
  else if(e.kind==="impact")shockWave(x,z,clip(e.radius||1.1,.3,10),c,effectClock.progress(e),0);
  else if(e.kind==="cast"&&nonAreaCast.has(e.spell))shockWave(x,z,e.spell==="chain"?.48:1.6,c,effectClock.progress(e),0);
  else if(e.kind==="ultimate"||e.kind==="synergy"||e.kind==="spread")shockWave(x,z,e.kind==="ultimate"?2.9:1.1,c,effectClock.progress(e),0);
 }
 for(const job of pendingMeteors){
  const cast=events.find(e=>e.spell==="meteor"&&e.kind==="cast"&&e.owner===job.i&&Math.abs(e.at+1-job.at)<.005);
  if(!cast)circle(job.pos[0],job.pos[1],clip(job.d?.radius??2,.3,10),COLORS.meteor);
 }
 // Authoritative boss warning rings take precedence over cosmetic spell trails.
 for(const a of (s.curse.alerts??[]).slice(-12))if(a.until>clock&&a.type==="warning"&&valid(a.pos))circle(a.pos[0],a.pos[1],clip(a.radius||1.45,.5,8),mutationColor[a.kind]??eliteColor[a.kind]??COLORS.seal);
 // Actual moving projectiles, exact beams, and impact animation. Fair share
 // across simultaneous casts by capping each spell and reserving room for statuses.
 let count=0,beams=0;
 for(const job of pendingMeteors){
  if(enhanced?.has(job))continue;
  if(remainingCurseFx()<14)break;
  const e={id:"meteor-job:"+job.i+":"+job.pos.join(","),owner:job.i,at:job.at-1,until:job.at};
  const localD=cosmeticDetail(e,d);if(!localD)continue;
  const age=effectClock.age(e,"job");
  meteor(job.pos[0],job.pos[1],clip(job.d?.radius??2,.3,10),e,age,clip(age),localD,t);
 }

 for(let j=events.length-1;j>=0&&remainingCurseFx()>[2,8,18,26][d];j--){
  const e=events[j],[x,z]=e.position,c=COLORS[e.spell]??0xbc94ff,r=clip(e.radius||2.2,.3,10);
  if(enhanced?.has(e))continue;
  const age=effectClock.age(e),p=effectClock.progress(e),localD=cosmeticDetail(e,d);
  if(count++>=[8,12,18,24][d])break;
  if(e.kind==="beam"){if(localD&&beams++<[1,3,5,8][d])lightning(e.from,e.to,c,t,localD,p,e.id);continue;}
  if(e.kind==="impact"){if(localD)shockWave(x,z,r,c,p,localD);
   if(localD){dust(x,z,r,c,p,localD,e.spell==="meteor"?16:10);if(e.spell==="meteor"||e.spell==="ash"){fissures(x,z,r,light(c,1-p),t,scaleCount(localD,4));if(localD>=2)smoke(x,.8,z,Math.min(r,3)*1.2,p,t);}
    else if(e.spell==="rift")timeRune(x,z,r,c,t,localD,p);
    else if(e.spell==="hole")gather(x,z,r,c,t,localD,8,true);
   }continue;
  }
  if(e.kind==="ultimate"){if(localD)ultimateFx(s,e,t,p,localD);continue;}
  if(e.kind==="synergy"||e.kind==="spread"){if(localD)synergyFx(e,t,p,localD);continue;}
  if(e.spell==="meteor"&&e.kind==="cast"){if(!pendingMeteors.some(job=>job.i===e.owner&&Math.abs(job.at-e.at-1)<.005))meteor(x,z,r,e,age,p,localD,t);continue;}
  if(e.spell==="chain"){if(localD)gather(x,z,.55,c,t,localD,5);continue;}
  if(!localD)continue;
  const persistent=visibleZones.some(v=>v.kind===e.spell&&Math.hypot(v.pos[0]-x,v.pos[1]-z)<.25);
  if(!persistent)areaFx(e.spell,e.position,nonAreaCast.has(e.spell)?1.6:r,c,t,p,localD);
  else if(p<.25)shockWave(x,z,r,c,p*4,localD);
  if(e.legendary&&remainingCurseFx()>22){circle(x,z,r*.92,0xffd477,.30);gather(x,z,r*.75,0xffd477,t,localD,7);}
 }
 // Active zones keep full duration and follow authoritative coordinates.
 for(const zone of visibleZones){
  if(remainingCurseFx()<[2,7,16,24][d])break;
  if(enhanced?.has(zone))continue;
  const localD=cosmeticDetail(zone,d);if(!localD)continue;
  const r=clip(zone.radius??2,.3,10),p=effectClock.progress(zone,"zone");
  areaFx(zone.kind,zone.pos,r,COLORS[zone.kind]??0xb875ff,t,p,localD,true);
 }
 for(const z of expiredZones.values())if(remainingCurseFx()>12)finishZone(z,t,cosmeticDetail(z,d));
 // A shield always remains visible while the host's throne protection is active.
 if(sp?.throneUntil>clock&&valid(field.core)){
  const [x,z]=field.core;circle(x,z,1.55,COLORS.ward,.21);
  if(!enhanced?.has("throne")&&remainingCurseFx()>8)dome(x,z,1.6,COLORS.ward,t,d,0);
 }
 // Compact persistent geometry: existing route entrances only. Strong
 // pulses follow actual global spell activation and later-wave intensity.
 let surge=0;
 for(const e of events)if(e.kind==="ultimate"&&cosmeticDetail(e,d))surge=Math.max(surge,1-effectClock.progress(e));
 const gateColor=mix(0xa656dc,0xf0b7ff,clip((s.w-20)/45+surge*.55));
 for(const gate of s.gates){
  const pos=field.paths[gate]?.[0];if(!valid(pos)||!visibleCurseFx(...pos,1.4)||remainingCurseFx()<5)continue;
  const [x,z]=pos,rr=1.14,c=gateColor;
  circle(x,z,rr,c);
  if(d&&remainingCurseFx()>18){
   for(let j=0,n=scaleCount(d,4);j<n;j++){const a=j*TAU/n+gate*.73;
    jewel(tint(c),x+cos(a)*rr,.41+.10*sin(t*2+j),z+sin(a)*rr,.18,.44,.18,a,.19);}
   if(surge>.3)shockWave(x,z,1.9,c,1-surge,1);
  }
 }
 const core=field.core,health=s.hp/Math.max(1,s.maxHp);
 if(valid(core)&&(health<.38||s.w===40||surge>.3)&&visibleCurseFx(...core,2)&&remainingCurseFx()>4){
  const [x,z]=core,c=health<.20?0xf04f91:0xb584ff;
  const r=1.56+.26*sin(t*2.2);circle(x,z,r,c);
  if(d&&remainingCurseFx()>14)glow(c,x,.82,z,1.7+.35*sin(t*3));
 }
 let visibleTowers=0;
 for(const tower of Object.values(s.built)){
  if(!valid(tower.pos)||!visibleCurseFx(...tower.pos,1.2)||remainingCurseFx()<3||!(tower.curseBoost||active(s,tower,"spellHasteUntil")||active(s,tower,"spellFuryUntil")||active(s,tower,"spellCleanseUntil")||active(s,tower,"spellCleanseImmuneUntil")))continue;
  if(visibleTowers++>=[6,8,12,16][d])break;
  const [x,z]=tower.pos,c=active(s,tower,"spellCleanseUntil")?COLORS.cleanse:active(s,tower,"spellFuryUntil")?COLORS.fury:active(s,tower,"spellHasteUntil")?COLORS.overload:0xb871ff;
  circle(x,z,.78,c,.24);
  if(d&&remainingCurseFx()>16&&(juiceSettings().allies||(tower.i??tower.owner)===seat||(tower.i??tower.owner)==null)){
   const a=t*2.5+tower.uid*.07;
   gem(tint(c),x+.60*cos(a||0),.60,z+.60*sin(a||0),.11,.33,.11,t);
   if(d>=2&&active(s,tower,"spellCleanseUntil"))glow(c,x,.9,z,1.03);
  }
 }
 for(const a of (s.curse.alerts??[]).slice(-12)){
  if(a.until<=clock||!valid(a.pos)||a.type==="warning"||!["mutation-cast","elite-cast"].includes(a.type)||remainingCurseFx()<6)continue;
  const [x,z]=a.pos,c=mutationColor[a.kind]??eliteColor[a.kind]??COLORS.seal;
  shockWave(x,z,clip(a.radius||1.45,.5,8),c,effectClock.progress(a,"alert"),d);
 }
}
let lastElapsed=-1,lastDraft=null,lastActive=false,priorReady=[];
const heard=new Set();
let labelLayer,pool=[];
function labelNodes(){
 if(labelLayer)return;
 labelLayer=document.createElement("div");labelLayer.id="curse-elite-tags";
 Object.assign(labelLayer.style,{position:"fixed",inset:"0",zIndex:12,pointerEvents:"none",overflow:"hidden"});
 for(let j=0;j<20;j++){
  const node=document.createElement("span");
  Object.assign(node.style,{position:"absolute",padding:"1px 5px",borderRadius:"7px",border:"1px solid #bc91fc",background:"rgba(16,8,37,.84)",font:"600 11px sans-serif",textShadow:"0 1px 3px #000",color:"#e9d4ff",transform:"translate(-50%,-100%)",whiteSpace:"nowrap"});
  labelLayer.append(node);pool.push(node);
 }
 document.body.append(labelLayer);
}
function hideLabels(){if(labelLayer)labelLayer.hidden=true;}
export function resetCurseEffects(){
 heard.clear();lastElapsed=-1;lastDraft=null;lastActive=false;priorReady=[];
 unitLabels.clear();frozenSeen.clear();activeZones.clear();expiredZones.clear();burned.clear();chainTouched.clear();effectClock.reset();hideLabels();resetCurseAudio();
}
function once(id,fn){if(heard.has(id))return;heard.add(id);fn();}
export function labelCurseEffects(s,seat=0,project){
 if(!curse(s)||!["prep","fight"].includes(s.phase)){lastActive=false;hideLabels();return;}
 const first=lastElapsed<0||s.elapsed+1e-5<lastElapsed;
 if(first){heard.clear();priorReady=[];lastDraft=null;}
 lastElapsed=s.elapsed;lastActive=true;
 const settings=juiceSettings();
 const data=s.curse.spells;
 const draft=data?.draft;
 if(draft&&draft.players?.some(p=>p.chosen==null)){
  const dk=draft.wave+":"+draft.kind;
  if(dk!==lastDraft){lastDraft=dk;cueCurse("draft",{urgent:false});}
 }
 for(const e of data?.fx??[]){
  if(e.until<=s.elapsed)continue;
  once("fx"+e.id,()=>{
   if(first&&s.elapsed-e.at>.35)return;
   if(e.kind==="draft"&&e.owner===seat)cueCurse(e.rarity==="legendary"?"legendary":"rarity");
   else if(e.kind==="synergy"&&(e.owner===seat||settings.allies))cueCurse("synergy",{spell:e.spell,pos:e.position,ally:e.owner!==seat,phase:"impact"});
   else if(e.kind==="cast"||e.kind==="ultimate"||e.kind==="impact"||e.kind==="beam"||e.kind==="zone"){
    const foreign=e.owner!=null&&e.owner!==seat;
    if((foreign&&!settings.allies)||s.paused||s.sync)return;
    const phase=e.kind==="impact"||e.kind==="beam"?"impact":e.kind==="zone"?"sustain":e.spell==="meteor"&&e.kind==="cast"?"prepare":"activation";
    cueCurse(e.spell,{spell:e.spell,phase,pos:e.kind==="ultimate"?undefined:e.position,ally:foreign,urgent:e.kind==="ultimate",impact:phase==="impact",owner:e.owner,at:e.at,age:Math.max(0,s.elapsed-e.at),legendary:e.legendary});
   }
  });
 }
 for(const e of s.curse.alerts??[]){
  if(e.until<=s.elapsed)continue;
  if(e.type==="curse")once("alert"+e.id,()=>{if(!first||s.elapsed-e.at<.35)cueCurse("curse",{urgent:true});});
 }
 if(heard.size>340){const live=new Set([...(data?.fx??[]).map(e=>"fx"+e.id),...(s.curse.alerts??[]).map(e=>"alert"+e.id),...[...expiredZones.keys()].map(id=>"finish"+id)]);for(const id of heard)if(!live.has(id))heard.delete(id);}
 for(const z of expiredZones.values())once("finish"+z.id,()=>{if(z.owner===seat||settings.allies)cueCurse(z.kind,{spell:z.kind,phase:"finish",pos:z.pos,ally:z.owner!==seat,owner:z.owner});});
 const normal=data?.players?.[seat]?.normal??[];
 for(let j=0;j<normal.length;j++){
  const q=normal[j],ready=s.elapsed>=q.readyAt;
  if(priorReady[j]===false&&ready&&settings.ready)cueCurse("ready",{spell:q.id});
  priorReady[j]=ready;
 }
 if(typeof project!=="function"||curseDetail(1)===0){hideLabels();return;}
 const eligible=s.units.filter(u=>u.hp>0&&!u.hidden&&(u.elite||u.mutations?.length));
 if(!eligible.length){hideLabels();return;}
 labelNodes();labelLayer.hidden=false;let n=0;
 for(const u of eligible){
  if(n>=pool.length)break;
  const loc=unitLabels.get(u.id),pos=loc?[loc.x,loc.z]:u.pos;
  if(!valid(pos))continue;
  const p=project(pos,loc?.h??(u.k===9?3.62:2.90));
  if(!valid(p)||p[0]<30||p[0]>innerWidth-30||p[1]<72||p[1]>innerHeight-20)continue;
  const node=pool[n++],def=ELITES[u.elite]??MUTATIONS[u.mutations?.[0]],color=eliteColor[u.elite]??mutationColor[u.mutations?.[0]]??0xb875ff;
  node.hidden=false;
  node.textContent=(def?.icon??"◆")+(u.k===9?" "+(def?.name??"Мутация"):"");
  node.title=def?.description??"";
  node.style.left=Math.round(p[0])+"px";node.style.top=Math.round(p[1])+"px";
  node.style.color="#"+color.toString(16).padStart(6,"0");
 }
 for(let j=n;j<pool.length;j++)pool[j].hidden=true;
}
