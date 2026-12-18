// Visual projection of authoritative events. No AI, damage or repeat timers.
import { box, gem, glow, ring, contour, orb, bar, shine, PI, TAU, sin, cos } from "./forge.mjs";
import { bossAbilities, bossPhases } from "./boss-abilities.mjs";
import { chiefs } from "./bosses.mjs";
import { cueBossAbility } from "./sound.mjs";

export const bossFxColors=[0xe9a66a,0xff8135,0x99d7fd,0xc485ff,0x83dc89,0xcb77ff,0x68ddff,0xf6cb63];
const phaseColors=[0x68ddff,0xda7bff,0xff6e94];
const colorHex=n=>"#"+n.toString(16).padStart(6,"0");
const definitions=new Map();
for(const [boss,list] of Object.entries(bossAbilities)) for(const a of list)definitions.set(boss+":"+a.id,a);
const sigils={undead:"✠",eruption:"▲",predator:"◒",chain:"ϟ",nature:"❧",veil:"◐",greed:"✧",suppression:"⊗","veyron-phase":"◈"};
const glyphPath={
 undead:"M5 13h14M7 8v8m5-10v15m5-13v8m-9 2h8",eruption:"M2 20l7-12 3 5 3-5 7 12M12 3v5m6-4-2 3M6 4l2 3",predator:"M3 7c5 0 6 5 9 11C12 9 8 5 6 4M12 7c4 0 5 4 7 8 0-6-3-9-5-10",chain:"m13 2-8 12h6l-1 8 9-12h-6z",nature:"M4 19C1 7 11 8 20 4c0 10-4 15-16 15m0 0 12-11",veil:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm4 3a8 8 0 0 1-8 12",greed:"M12 3 21 8v8l-9 5-9-5V8Zm0 3 4 6-4 6-4-6Z",suppression:"M5 5l14 14m0-14L5 19m7-16a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z","veyron-phase":"m12 2 9 10-9 10L3 12Zm0 4v12m-5-6h10",
};
const presentation=(e)=>definitions.get(e.boss+":"+e.skill) || (e.stage==="phase" ? bossPhases.find(p=>p.id===e.phase)??bossPhases[(Number(e.phase)||1)-1] : null);
const tint=(e)=>e.boss===6?phaseColors[Math.min(2,Math.max(0,(Number(e.phase)||1)-1))]:bossFxColors[e.boss]??0xeb77ff;
const active=(s)=>s && s.phase!=="won"&&s.phase!=="lost"&&s.bossEvents?.length ? s.bossEvents.filter(e=>e.until>s.elapsed && e.at<=s.elapsed+.15):[];
const validPos=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
const cap=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
let layer, roster=[], picked, heard=new Set(), highId=-Infinity;
function node(tag,cls,parent){
 const e=document.createElement(tag);e.className=cls;parent.append(e);return e;
}
function ensure(){
 if(layer)return;
 const l=document.createElement("link");l.rel="stylesheet";l.href=new URL("./boss-effects.css",import.meta.url).href;document.head.append(l);
 layer=node("section","boss-cast-layer",document.body);layer.setAttribute("aria-label","Способности боссов");layer.hidden=true;
 picked=node("div","boss-cast-announcement",layer);picked.setAttribute("aria-live","polite");
 for(let i=0;i<7;i++){
  const row=node("div","boss-cast-card",layer), stamp=node("i","boss-cast-sigil",row), details=node("div","boss-cast-details",row);
  const title=node("strong","",details), boss=node("small","",details), countdown=node("span","boss-cast-clock",row);
  roster.push({row,stamp,title,boss,countdown});
 }
}
export function resetBossEffects(){
 heard.clear();highId=-Infinity;
 if(layer){layer.hidden=true;picked.replaceChildren();delete picked.dataset.id;}
}
function sound(e){
 if(heard.has(e.id)||e.id<=highId-256)return;
 heard.add(e.id);
 if(typeof e.id==="number")highId=Math.max(highId,e.id);
 if(heard.size>300) for(const i of heard) if(i<highId-256)heard.delete(i);
 cueBossAbility(e.boss,e.stage);
}
export function labelBossEffects(s,project){
 const events=active(s);
 if(!events.length){if(layer){layer.hidden=true;picked.replaceChildren();delete picked.dataset.id;}return;}
 ensure();layer.hidden=false;
 for(const e of events) sound(e);
 for(const {row} of roster)row.hidden=true;
 let n=0, offscreen;
 for(const e of [...events].sort((a,b)=>(a.stage==="phase"?0:a.stage==="warning"?1:2)-(b.stage==="phase"?0:b.stage==="warning"?1:2))){
  if(!validPos(e.pos)||n>=roster.length)continue;
  const desc=presentation(e), [x,y]=project(e.pos,3.26), theme=colorHex(tint(e));
  if(e.stage==="phase" || (e.stage==="warning"&&(x<90||x>innerWidth-90||y<75||y>innerHeight-20))) offscreen??=e;
  if(x<50||x>innerWidth-50||y<70||y>innerHeight-20)continue;
  const r=roster[n++];
  r.row.hidden=false;r.row.dataset.stage=e.stage;
  r.row.style.setProperty("--boss-accent",theme);
  r.row.style.transform="translate("+Math.round(x)+"px,"+Math.round(y-10)+"px) translate(-50%,-100%)";
  const key=e.skill;
  if(r.stamp.dataset.skill!==key){
   r.stamp.dataset.skill=key;r.stamp.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(glyphPath[key]??glyphPath.suppression)+'"/></svg>';
  }
  r.title.textContent=desc?.name??(sigils[key]?"Способность":"Смена фазы");
  r.boss.textContent=chiefs[e.boss]?.[0]??"Босс";
  r.countdown.textContent=e.stage==="warning"?Math.max(.1,e.until-s.elapsed).toFixed(1).replace(".",",")+" с":e.stage==="phase"?"ФАЗА "+e.phase:"УДАР";
 }
 if(offscreen){
  if(picked.dataset.id!==String(offscreen.id)){
   picked.dataset.id=String(offscreen.id);
   picked.style.setProperty("--boss-accent",colorHex(tint(offscreen)));
   picked.textContent=(sigils[offscreen.skill]??"◆")+" "+(chiefs[offscreen.boss]?.[0]??"Босс")+" · "+(offscreen.stage==="phase"?"Фаза "+offscreen.phase+" · ":"")+(presentation(offscreen)?.name??"Способность");
  }
 }else {picked.replaceChildren();delete picked.dataset.id;}
}
function targetSeal(x,z,c,p){
 ring(shine+c,x,.171,z,1.78,1.78,1.78,0,PI/2);
 ring(shine+c,x,.187,z,1.49,1.49,1.49,0,PI/2,p);
}
const segments=(center,target,t,c)=>{
 const [x,z]=center,[a,b]=target;
 let start=[x,1.81,z];
 for(let i=1;i<=6;i++){
  const f=i/6,k=i===6?0:.27;
  const end=[x+(a-x)*f+sin(i*14+t*25)*k,1.8-f*.62+cos(i*4+t*31)*k,z+(b-z)*f+sin(i*6+t*18)*k];
  bar(shine+c,start,end,.047,.046); start=end;
 }
};
export function drawBossEffects(s,t,quality){
 const events=active(s);if(!events.length)return;
 const built=new Map(Object.values(s.built??{}).map(o=>[o.uid,o]));
 for(const e of events.slice(0,12)){
  if(!validPos(e.pos))continue;
  const [x,z]=e.pos,c=tint(e), age=Math.max(0,s.elapsed-e.at);
  const targets=(Array.isArray(e.targets)?e.targets:[]).slice(0,16).map(uid=>built.get(uid)).filter(o=>validPos(o?.pos));
  const r=Number.isFinite(e.radius)?cap(e.radius,0,24):0;
  if(e.stage==="warning"){
   const p=cap((s.elapsed-e.at)/Math.max(0.01,e.until-e.at),0,1);
   if(r){
    contour(shine+c,x,.179,z,r,r,r,0,PI/2);
    contour(c,x,.168,z,r*.97,r*.97,r*.97,0,PI/2,t*.36);
    const count=quality>0?28:18;
    for(let j=0;j<count;j++){
     const a=j*TAU/count;
     box(shine+(j/count<p?0xffeba9:c),x+cos(a)*r,.20,z+sin(a)*r,.096+Math.min(.18,r*.04),.028,.082,-a);
    }
   }
   for(const o of targets)targetSeal(...o.pos,c,t);
   gem(shine+c,x,2.98+sin(t*6)*.12,z,.18,.24,.18,t*2);
   continue;
  }
  const p=cap(age/.94,0,1);
  if(e.stage==="phase"){
   const rr=(.7+p*1.6);
   ring(shine+c,x,.21,z,rr*2,rr*2,rr*2,0,PI/2);
   if(age<1.8){glow(c,x,1.55,z,3.15);for(let j=0;j<10;j++){const a=j*TAU/10+t*.32;gem(shine+c,x+rr*.57*cos(a),.42+(j%3)*.57,z+rr*.57*sin(a),.12,.30,.12,a);}}
   continue;
  }
  if(age>1.3){
   for(const o of targets)if((o.disabledUntil??0)>s.elapsed||(o.bossSlowUntil??0)>s.elapsed||(o.bossPowerUntil??0)>s.elapsed)
    targetSeal(...o.pos,c,t);
   continue;
  }
  const size=(r||2.0)*(.25+.75*p), scale=1-p*.7;
  glow(c,x,.83+(e.skill==="chain"? .8:0),z,2.8*scale);
  switch(e.skill){
   case "chain": case "suppression":
    for(const o of targets){segments(e.pos,o.pos,t,c);targetSeal(...o.pos,c,t);}
    if(!targets.length)ring(shine+c,x,.23,z,size*2,size*2,size*2,0,PI/2);
    break;
   case "undead":
    for(let j=0;j<4;j++){const a=j*2.399, d=.45+j*.38;const xx=x+cos(a)*d,zz=z+sin(a)*d;
     ring(shine+c,xx,.20,zz,.67*scale,.67*scale,.67*scale,0,PI/2);
     gem(shine+c,xx,.40+p*.39,zz,.12*scale,.49*scale,.10*scale,a,.2);}
    break;
   case "nature":
    for(let j=0;j<8;j++){const a=j*.79+t*2.3, d=.58+size*.24;
     gem(shine+c,x+cos(a)*d,.3+(j%4)*.26,z+sin(a)*d,.19,.27,.076,a,.5);}
    break;
   case "predator":
    for(let j=0;j<3;j++){
     const dz=(j-1)*.35;
     bar(shine+c,[x-1.5*scale,.46,z+dz+.8],[x+1.2*scale,.81+p*.58,z+dz-.75],.086,.046);
    }break;
   case "veil":
    for(let j=0;j<3;j++)ring(shine+c,x,.24+j*.32,z,size*1.4,size*1.4,size*1.4,t*.5,PI/2,t*.9+j);
    break;
   case "greed":
    for(let j=0;j<10;j++){const a=j*TAU/10+t;orb(shine+c,x+size*.60*cos(a),.4+(j%3)*.51,z+size*.60*sin(a),.105*scale);}
    break;
   default:{
    const n=quality>0?14:9;
    ring(shine+c,x,.18,z,size*2,size*2,size*2,0,PI/2);
    for(let j=0;j<n;j++){
     const a=j*TAU/n+e.boss*.3, spread=size*(.57+.35*sin(j*71));
     const h=e.skill==="eruption"?1.30:e.skill==="nature"?.94:.71;
     gem(shine+c,x+spread*cos(a),.19+h*sin(PI*(p*.82+.16)),z+spread*sin(a),.16*scale,h*.52*scale,.16*scale,a,.2);
    }
   }
  }
 }
}

// Status art follows the unit, not the original cast point.  Shield lives
// until absorbed; channel art ends immediately when authority removes it.
export function drawBossStatus(u,x,y,z,size,t){
 if(u.abyss||u.k!==9)return;
 const id=u.bossSkill?.id;
 if(id==="greed"&&u.bossShield>0){
  const r=1.33*size;
  ring(shine+bossFxColors[7],x,y+.84,z,r,r,r,t*.52,.31,t*.64);
  ring(shine+bossFxColors[7],x,y+1.17,z,r*.92,r*.92,r*.92,-t*.37,.41,t*.71);
 }else if(id==="nature"){
  for(let j=0;j<5;j++){const a=t*2.2+j*TAU/5;gem(shine+bossFxColors[4],x+cos(a)*.63*size,y+.25+(t*.35+j*.19)%1.16,z+sin(a)*.63*size,.08,.19,.085,a);}
 }else if(id==="predator"||id==="veil"){
  const c=id==="predator"?bossFxColors[2]:bossFxColors[5];
  ring(shine+c,x,.142,z,1.26*size,1.26*size,1.26*size,0,PI/2,t*2.1);
 }
}
