// Curse of the Abyss: presentation-only, instanced effects on the existing
// moving forge batch. Each event comes from the authoritative snapshot.
// No gameplay state is mutated and classic mode exits before rendering.
import * as T from "./three.js";
import { createCurseFxClock } from "./curse-fx-clock.mjs";
const effectClock=createCurseFxClock();
import { PI,TAU,sin,cos,shine } from "./forge.mjs";
import { box,gem,jewel,orb,rock,ring,rim,contour,beam,glow,smoke,visibleCurseFx } from "./curse-fx-pool.mjs";
import { layouts } from "./data.mjs";
import { ELITES,MUTATIONS } from "./hardcore-enemies.mjs";
import { cueCurse,setCurseMusic,resetCurseAudio } from "./sound.mjs";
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
export function curseDetail(q){const pref=localStorage.valeCurseFX??"full";return pref==="off"?0:pref==="reduced"||q===0?1:2;}
export function setCurseDetail(d){frameDetail=d;}
const tint=c=>shine+(c??0xbb75ff);
function circle(x,z,r,c,y=.20){
 if(r<=.01)return;
 contour(tint(c),x,y,z,r,r,r,0,PI/2);
}
function seal(x,z,r,c,t,count=10){
 circle(x,z,r,c);circle(x,z,r*.84,c,.218);
 for(let j=0;j<count;j++){
  const a=j*TAU/count+t*.3,rr=r*.92;
  box(tint(c),x+cos(a)*rr,.24,z+sin(a)*rr,.095,.025,.20,-a);
 }
}
function sparks(x,z,r,c,t,n,size=.13){
 for(let j=0;j<n;j++){
  const a=j*2.399+t*.65,b=(j*.613+t*.37)%1;
  gem(tint(c),x+cos(a)*r*b,.35+1.8*b,z+sin(a)*r*b,size*(.65+b*.35),size*2,size*.8,a,t);
 }
}
function pulse(x,z,r,c,p,d){
 const a=r*(.2+.8*p);
 circle(x,z,a,c,.27);
 if(d>0){circle(x,z,a*.85,c,.30);glow(c,x,.85,z,Math.min(5.6,r*2)*(1-.6*p));}
}
function lightning(from,to,c,t,wide=false,progress=0){
 if(!valid(from)||!valid(to))return;
 let a=[from[0],1.22,from[1]];
 const n=wide?5:4,fade=1-.65*clip(progress);
 for(let j=1;j<=n;j++){
  const f=j/n,w=j===n?0:.19*(wide?1.5:1);
  const b=[from[0]+(to[0]-from[0])*f+w*sin(j*9+t*26),1.2+.55*sin(f*PI)+w*cos(j*5+t*21),from[1]+(to[1]-from[1])*f+w*sin(j*14+t*22)];
  beam(tint(c),a,b,(wide?.10:.085)*fade);a=b;
 }
 glow(c,to[0],1.16,to[1],1.3*fade);
}
function areaFx(id,pos,r,c,t,p,d,zone=false){
 const [x,z]=pos;
 circle(x,z,r,c);
 if(!d)return;
 switch(id){
  case "freeze":case "permafrost":
   circle(x,z,r*.76,c,.29);
   for(let i=0;i<(d===2?13:6);i++){
    const a=i*TAU/(d===2?13:6)+t*.06,rr=r*(.48+(i%3)*.19);
    jewel(tint(c),x+rr*cos(a),.26+.24*sin(PI*p),z+rr*sin(a),.24,.64+((i%3)*.21),.20,a,.17);
   }
   glow(c,x,.32,z,Math.min(r*1.55,6));break;
  case "hole":{
   const h=.92+.22*sin(t*3);
   orb(0x120d2b,x,h,z,.84,.84,.84);
   glow(c,x,h,z,2.6);circle(x,z,r*.56,c,.32);
   for(let i=0;i<(d===2?12:5);i++){
    const a=i*2.399-t*1.7,dist=r*(.35+(i%5)*.10)*(1-.14*sin(t*3+i));
    gem(tint(i%2?c:0xe3a0ff),x+cos(a)*dist,.75+(i%3)*.19,z+sin(a)*dist,.065,.19,.055,a);
    if(d===2&&i%3===0)beam(tint(c),[x+cos(a)*dist,.29,z+sin(a)*dist],[x+cos(a+.32)*dist*.69,.55,z+sin(a+.32)*dist*.69],.04);
   }
   break;}
  case "ash":
   for(let i=0;i<(d===2?10:5);i++){
    const a=i*2.399,rr=r*.83*((i%5+1)/5),b=(t*.67+i*.139)%1;
    const xx=x+rr*cos(a),zz=z+rr*sin(a);
    gem(tint(i%2?0xffd46f:c),xx,.22+.87*b,zz,.12*(1-b*.7),.37*(1-b*.32),.11);
    if(d===2&&i%3===0)smoke(xx,.65,zz,1.08,b,t);
   }break;
  case "ward":case "intervention":
   seal(x,z,r,c,t,d===2?14:7);
   ring(tint(c),x,.38,z,r*1.9,r*1.9,r*1.9,t*.22,0);
   if(d===2)ring(tint(0xc9ecff),x,.38,z,r*1.8,r*1.8,r*1.8,PI/2+t*.13,0);
   glow(c,x,.85,z,Math.min(4.6,r));break;
  case "greed":
   seal(x,z,r,c,t,d===2?12:6);
   for(let i=0;i<(d===2?8:4);i++){
    const a=i*TAU/(d===2?8:4)+t*.8;
    rim(tint(c),x+cos(a)*r*.60,.52+.10*sin(t*3+i),z+sin(a)*r*.60,.18,.18,.18,a,PI/2);
   }break;
  case "rift":case "loop":case "distortion":{
   seal(x,z,r,c,-t,d===2?16:7);
   const a=t*(-1.1);beam(tint(c),[x,.29,z],[x+cos(a)*r*.79,.29,z+sin(a)*r*.79],.032);
   beam(tint(0xd4c8ff),[x,.30,z],[x+cos(a*.63)*r*.51,.30,z+sin(a*.63)*r*.51],.04);
   sparks(x,z,r*.7,c,-t,d===2?9:3,.08);break;}
  case "overload":case "fury":
   seal(x,z,r,c,t,d===2?14:6);
   for(let i=0;i<(d===2?4:2);i++){const a=i*TAU/(d===2?4:2)+t*.7,rr=r*.84;
    lightning([x,z],[x+cos(a)*rr,z+sin(a)*rr],c,t);
   }break;
  case "cleanse":
   pulse(x,z,r,c,p,d);
   sparks(x,z,r*.85,c,t,d===2?12:4,.09);break;
  case "death":case "seal":
   seal(x,z,r,c,-t,d===2?14:7);
   for(let i=0;i<(d===2?6:3);i++){const a=i*TAU/(d===2?6:3)-t*.20;
    gem(tint(c),x+cos(a)*r*.82,.34,z+sin(a)*r*.82,.18,.46,.17,a);}
   break;
  default: if(!zone)pulse(x,z,r,c,p,d);
 }
}
const violetFog=new T.Color(0x30154c), bloodFog=new T.Color(0x5a1739);
export function curseAtmosphereVisual(s,scene,sun,hemi,mist){
 if(!curse(s))return;
 // daylight() already supplies the purple grading. Low-HP and the finale
 // add slight feedback without forcing nighttime or changing exposure.
 const health=clip(s.hp/Math.max(1,s.maxHp));
 const a=Math.max(s.w===40?.12:0,(.35-health)*.28);
 if(a>0&&mist?.color){mist.color.lerp(health<.22?bloodFog:violetFog,a);hemi.intensity*=1-a*.15;}
}
let unitBudget=0;
const unitLabels=new Map();
export function drawCurseUnit(s,u,x,y,z,height,t,quality){
 if(!curse(s)||u.hidden||u.hp<=0||!visibleCurseFx(x,z,2))return;
 const elite=ELITES[u.elite],mutation=u.mutations?.length?u.mutations[0]:null;
 const d=frameDetail,h=y+height;
 if(elite||mutation){
  const c=eliteColor[u.elite]??mutationColor[mutation]??0xb675ff;
  unitLabels.set(u.id,{x,z,h:h+.52});
  // Distinguishable luminous diamond just above the existing HP bar.
  gem(tint(c),x,h+.34,z,.19,.27,.19,t*1.3);
  circle(x,z,u.k===9?.81:.49,c,.145);
  if(d&&unitBudget++<(d===2?10:4)){
   glow(c,x,y+.5,z,u.k===9?2.8:1.25);
   const rr=u.k===9?.85:.42;
   const n=d===2?3:1;
   for(let j=0;j<n;j++){const a=j*TAU/n+t*1.45+u.id*.17;
    gem(tint(c),x+cos(a)*rr,y+.21+j*.27,z+sin(a)*rr,.07,.19,.07,a);
   }
  }
 }
 if(active(s,u,"spellFrozenUntil")||active(s,u,"spellDeathUntil")||active(s,u,"spellSealUntil")){
  const c=active(s,u,"spellFrozenUntil")?COLORS.freeze:active(s,u,"spellSealUntil")?COLORS.seal:COLORS.death;
  circle(x,z,u.k===9?.86:.48,c,.19);
  if(d&&unitBudget++<(d===2?12:5)){
   const rr=u.k===9?.86:.39;
   for(let j=0;j<(d===2?3:1);j++){const a=j*2.1+t*.2;gem(tint(c),x+cos(a)*rr,y+.3,z+sin(a)*rr,.11,.37,.1,a);}
  }
 }
}
export function drawCurseEffects(s,t,quality){
 unitBudget=0;
 if(!curse(s)){unitLabels.clear();effectClock.reset();return;}
 unitLabels.clear();
 const d=frameDetail,sp=s.curse.spells,clock=s.elapsed;
 effectClock.begin(clock,t,!!(s.paused||s.sync));
 const field=layouts[s.map];
 if(!field)return;
 let zones=0;
 for(const zone of sp?.zones??[]){
  if(zone.until<=clock||!valid(zone.pos)||!visibleCurseFx(zone.pos[0],zone.pos[1],zone.radius??2))continue;
  if(zones++>=(d===2?5:3))break;
  const r=clip(zone.radius??2,.3,10),p=effectClock.progress(zone,"zone");
  areaFx(zone.kind,zone.pos,r,COLORS[zone.kind]??0xb875ff,t,p,d,true);
 }
 let events=0,beams=0;
 const fx=sp?.fx??[];
 for(let i=fx.length-1;i>=0;i--){
  const e=fx[i];
  if(e.until<=clock||!valid(e.position)||e.kind==="zone"||e.kind==="draft")continue;
  if(!visibleCurseFx(e.position[0],e.position[1],Math.max(1,e.radius??2)))continue;
  if(e.kind==="cast"&&(sp?.zones??[]).some(z=>z.kind===e.spell&&z.until>clock&&Math.hypot(z.pos[0]-e.position[0],z.pos[1]-e.position[1])<.25))continue;
  if(events++>=(d===2?10:d===1?6:4))break;
  const [x,z]=e.position,c=COLORS[e.spell]??0xbc94ff;
  const age=effectClock.age(e),p=clip(age/Math.max(.01,e.until-e.at)),r=clip(e.radius||2.2,.3,10);
  if(e.kind==="beam"){if(beams++<(d===2?5:2))lightning(e.from,e.to,c,t,false,p);continue;}
  if(e.spell==="meteor"&&e.kind==="cast"){
   circle(x,z,r,c);
   if(d){const h=1+9*(1-clip(age/1))**1.7;
    rock(0x7b4739,x+h*.20,h,z-h*.12,.65,.62,.68,t*2);
    glow(0xff984f,x+h*.20,h,z-h*.12,2.15);
    if(d===2)for(let j=0;j<5;j++)gem(tint(j<2?0xffd07c:c),x+h*.20+j*.13,h+j*.41,z-h*.12-j*.078,.13,.25,.12,j);
   }continue;
  }
  if(e.kind==="impact"){
   pulse(x,z,r,c,p,d);
   if(d){sparks(x,z,r,c,t*2,d===2?13:5,.12);if(e.spell==="meteor"||e.spell==="ash")smoke(x,.75,z,Math.min(r*1.3,4.5),p,t);}
   continue;
  }
  if(e.kind==="ultimate"){
   areaFx(e.spell,e.position,Math.max(r,3.0),c,t,p,d);
   const sites=s.units.filter(u=>!u.hidden&&u.hp>0).slice(0,d===2?5:2);
   if(d)for(const u of sites){const pos=u.pos;if(!valid(pos))continue;
    pulse(pos[0],pos[1],u.k===9?1.7:1.05,c,p,d);
    if(e.spell==="armageddon")beam(tint(c),[pos[0]+.5,4*(1-p)+2,pos[1]],[pos[0],.35,pos[1]],.14);
   }
   continue;
  }
  if(e.kind==="synergy"||e.kind==="spread"){pulse(x,z,Math.min(1.5,r),c,p,d);continue;}
  areaFx(e.spell,e.position,r,c,t,p,d);
  if(e.legendary&&d){seal(x,z,r*1.065,0xffd477,-t,d===2?10:5);sparks(x,z,r*.75,0xffd477,t*1.5,d===2?8:3,.10);}
 }
 // Compact persistent geometry: only active route entrances.
 for(const gate of s.gates){
  const pos=field.paths[gate]?.[0];if(!valid(pos))continue;
  const [x,z]=pos,rr=1.14,c=0xb56af5;
  seal(x,z,rr,c,t,d===2?10:d===1?5:3);
  if(d){
   for(let j=0;j<(d===2?4:2);j++){
    const a=j*TAU/(d===2?4:2)+gate*.73;
    jewel(tint(c),x+cos(a)*rr,.46+.1*sin(t*2+j),z+sin(a)*rr,.23,.57,.19,a,.19);
   }
   if(d===2)sparks(x,z,1.30,0xcd88ff,t+gate,6,.06);
  }
 }
 const core=field.core,health=s.hp/Math.max(1,s.maxHp);
 if(valid(core)&&(health<.38||s.w===40)){
  const [x,z]=core,c=health<.20?0xf04f91:0xb584ff;
  const r=1.75+.23*sin(t*2.2);
  seal(x,z,r,c,t,d===2?12:5);
  if(d)glow(c,x,1.2,z,2.2+.45*sin(t*3));
 }
 // Buff/debuff silhouettes on existing towers and the boss's mutation casts.
 let visibleTowers=0;
 for(const tower of Object.values(s.built)){
  if(!valid(tower.pos)||!(tower.curseBoost||active(s,tower,"spellHasteUntil")||active(s,tower,"spellFuryUntil")||active(s,tower,"spellCleanseImmuneUntil")))continue;
  if(visibleTowers++>=(d===2?12:6))break;
  const [x,z]=tower.pos,c=tower.curseBoost?0xb871ff:active(s,tower,"spellCleanseImmuneUntil")?COLORS.cleanse:COLORS.overload;
  circle(x,z,.78,c,.24);
  if(d){gem(tint(c),x+.60,.60,z+.60,.12,.36,.12,t);glow(c,x,.9,z,1.35);}
 }
 for(const alert of (s.curse.alerts??[]).slice(-12)){
  if(alert.until<=clock||!valid(alert.pos)||!["warning","mutation-cast","elite-cast"].includes(alert.type))continue;
  const [x,z]=alert.pos,c=mutationColor[alert.kind]??eliteColor[alert.kind]??COLORS.seal;
  const r=clip(alert.radius||1.45,.5,8),p=effectClock.progress(alert,"alert");
  if(alert.type==="warning")seal(x,z,r,c,t,d===2?12:5);
  else pulse(x,z,r,c,p,d);
 }
}
let lastElapsed=-1,lastDraft=null,lastSpin=null,lastActive=false,priorReady=[];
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
 heard.clear();lastElapsed=-1;lastDraft=null;lastSpin=null;lastActive=false;priorReady=[];
 unitLabels.clear();effectClock.reset();hideLabels();resetCurseAudio();
}
function once(id,fn){if(heard.has(id))return;heard.add(id);fn();}
export function labelCurseEffects(s,seat=0,project){
 if(!curse(s)||!["prep","fight"].includes(s.phase)){if(lastActive){lastActive=false;resetCurseAudio();}hideLabels();return;}
 const first=lastElapsed<0||s.elapsed+1e-5<lastElapsed;
 if(first){heard.clear();priorReady=[];lastDraft=null;lastSpin=null;}
 lastElapsed=s.elapsed;lastActive=true;
 const mode=s.w>=40&&s.phase==="fight"?"final":"battle";
 setCurseMusic(mode);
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
   else if(e.kind==="synergy"&&e.owner===seat)cueCurse("synergy");
   else if(e.kind==="cast"||e.kind==="ultimate"||e.kind==="impact")
    cueCurse(e.spell,{pos:e.kind==="ultimate"?undefined:e.position,ally:e.owner!=null&&e.owner!==seat&&e.kind!=="ultimate",urgent:e.kind==="ultimate",impact:e.kind==="impact"});
  });
 }
 for(const e of s.curse.alerts??[]){
  if(e.until<=s.elapsed)continue;
  once("alert"+e.id,()=>{if(!first||s.elapsed-e.at<.35)cueCurse(e.type==="curse"?"curse":"mutation",{pos:e.type==="curse"?undefined:e.pos,urgent:e.type==="curse"||e.type==="warning"||e.type==="mutation"});});
 }
 if(heard.size>340){const live=new Set([...(data?.fx??[]).map(e=>"fx"+e.id),...(s.curse.alerts??[]).map(e=>"alert"+e.id)]);for(const id of heard)if(!live.has(id))heard.delete(id);}
 const normal=data?.players?.[seat]?.normal??[];
 for(let j=0;j<normal.length;j++){
  const q=normal[j],ready=s.elapsed>=q.readyAt;
  if(priorReady[j]===false&&ready)cueCurse("ready");
  priorReady[j]=ready;
 }
 const spin=s.curseEconomy?.players?.[seat]?.lastSpin;
 if(spin?.order&&spin.order!==lastSpin){if(!first)cueCurse("casino");lastSpin=spin.order;}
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
