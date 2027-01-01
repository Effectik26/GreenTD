// Tactical atlas: all visible routes and build sockets are the authoritative
// world coordinates. Decorative cartographic shading is purely illustrative.
import { getLanguage, t } from "./i18n.mjs";
import { catalog, available, mapName, mapDescription } from "./map-catalog.mjs";
import { merchantSite } from "./merchant-site.mjs";

const familyIds=["heart-solo","heart-duo","heart-trio","heart"];
const lanes=["#65d9f4","#ffc37d","#dd9cff","#81eeac"];
const themes={
 amber:{accent:"#f2ba71",ground:"#303521",dark:"#191d17",tree:"#657140"},
 emerald:{accent:"#77e4ac",ground:"#223d32",dark:"#172d28",tree:"#527c55"},
 amethyst:{accent:"#d6a5ff",ground:"#353349",dark:"#242332",tree:"#6d6581"},
};
const choose=(ru,en)=>getLanguage()==="ru"?ru:en;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=n=>(Math.round(n*100)/100).toFixed(2).replace(/\.00$/,"");
const coords=p=>p.map(num).join(",");
const length=path=>path.slice(1).reduce((acc,p,j)=>acc+Math.hypot(p[0]-path[j][0],p[1]-path[j][1]),0);
const bounds=f=>f.bounds?.length===2?f.bounds:[f.camera?.[4]??30,f.camera?.[5]??26];
const view=f=>{const [w,h]=bounds(f);return [-w-1,-h-1,(w+1)*2,(h+1)*2]};
const theme=f=>themes[f.theme]??themes.amethyst;
const gateLabel=(f,g)=>getLanguage()==="ru"?f.sectors[g]:(f.sectorsEn?.[g]??(t(f.sectors[g])===f.sectors[g]?choose(f.sectors[g],"Sector "+(g+1)):t(f.sectors[g])));
const playerCount=r=>Number.isInteger(r.n)&&r.n>0?r.n:Math.max(1,r.players?.length||1);
export const isFamilyLobbyMap=id=>familyIds.includes(id);
const allowed=(r,id)=>available(id,playerCount(r),r.lab)&&(!r.lan||available(id,2,r.lab));
const atlasSignature=(r,i)=>JSON.stringify([r.map,r.n,r.lan,!!r.lab,i,getLanguage(),r.players.map(p=>[p.gate,p.name])]);

function compress(path,step=.23){
 const out=[path[0]];let last=path[0];
 for(let i=1;i<path.length-1;i++){
  const p=path[i];if(Math.hypot(p[0]-last[0],p[1]-last[1])>=step){out.push(p);last=p;}
 }
 out.push(path.at(-1));return out;
}
function routeD(path,step=.23){
 return compress(path,step).map((p,i)=>(i?"L":"M")+coords(p)).join("");
}
function colorsFor(f,r){
 const occupied=f.paths.map((_,g)=>r.players.findIndex(p=>p.gate===g));
 const used=new Set(occupied.filter(i=>i>=0).map(i=>lanes[i]));
 const free=lanes.filter(c=>!used.has(c));
 return occupied.map((i,g)=>i>=0?lanes[i]:(free.shift()??lanes[g]));
}
function radialBridges(f) {
 if(f.bridgeAngles?.length) return f.bridgeAngles;
 const unique=[];
 for(const p of f.paths){
  const q=p.find(([x,z])=>Math.hypot(x-f.core[0],z-f.core[1])<=7.5);
  if(!q)continue;
  const a=Math.atan2(q[1]-f.core[1],q[0]-f.core[0]);
  if(unique.every(b=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))>.25))unique.push(a);
 }
 return unique;
}
function roomStatus(r,i,f,g){
 const j=r.players.findIndex(p=>p.gate===g);
 const selected=i===j;
 return {j,selected,disabled:j>=0&&(f.paths.length===1||!selected),
  status:selected?choose("Ваш сектор","Your sector"):j<0? t("Свободно") :String(r.players[j].name||"").replace(/[^а-яёa-z0-9 _-]/gi,"").slice(0,16)};
}
function tinyMap(f){
 const [vx,vy,w,h]=view(f);
 const core=f.core,
  m=theme(f);
 return '<svg viewBox="'+[vx,vy,w,h].join(" ")+'" aria-hidden="true" focusable="false"><rect x="'+vx+'" y="'+vy+'" width="'+w+'" height="'+h+'" rx="2" fill="'+m.dark+'"/><ellipse cx="'+core[0]+'" cy="'+core[1]+'" rx="7.3" ry="7.3" fill="#170f24" stroke="#9261bf" stroke-width=".65"/>'+f.paths.map((p,g)=>'<path d="'+routeD(p,1)+'" fill="none" stroke="'+lanes[g]+'" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"/><circle cx="'+p[0][0]+'" cy="'+p[0][1]+'" r="1.4" fill="'+lanes[g]+'" stroke="#070c13" stroke-width=".45"/>').join("")+'<path d="M0 -1.8L1.5 0 0 1.8 -1.5 0Z" transform="translate('+core.join(" ")+')" fill="#e8beff" stroke="#ffefc4" stroke-width=".3"/></svg>';
}
export function familyChoices(r,i){
 const ids=familyIds.filter(id=>Object.hasOwn(catalog,id));
 if(!ids.length) return "";
 return '<nav class="hf-map-list" aria-label="'+esc(choose("Карты Сердца","Heart arenas"))+'">'+ids.map(id=>{
  const f=catalog[id],selected=r.map===id, enabled=!i&&allowed(r,id), label=mapName(id);
  const count=f.paths.length;
  const title=label+" · "+(count===1?t("1 игрок"):t("До {n} игроков",{n:count}))+(i?" · "+choose("Выбор ведущего","Host selection"):!enabled?" · "+choose("Недоступно для размера отряда","Not available for this party size"):"");
  return '<button type="button" class="hf-map-tab" data-a="atlasMap" data-map="'+id+'" data-hf-key="map-'+id+'" aria-pressed="'+selected+'" aria-label="'+esc(title)+'" title="'+esc(title)+'" '+(!enabled?"disabled":"")+' style="--hf-accent:'+theme(f).accent+'">'+tinyMap(f)+'<span class="hf-map-num">'+count+' <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM2 14.5V12a6 6 0 0 1 12 0v2.5Z" fill="currentColor"/></svg></span><span class="hf-map-name">'+esc(label)+'</span></button>';
 }).join("")+'</nav>';
}
const data=(key,heading,detail,sect)=>' data-hf-inspect="'+esc(key)+'" data-hf-title="'+esc(heading)+'" data-hf-detail="'+esc(detail)+'"'+(sect==null?"":' data-hf-sector="'+sect+'"');
const access=heading=>' tabindex="0" role="button" aria-label="'+esc(heading)+'"';
function outline(f,scale=1){
 const [w,h]=bounds(f);const pts=[];
 const seed=f.seed??1723;
 for(let i=0;i<96;i++){
  const a=i*Math.PI/48, c=Math.cos(a),s=Math.sin(a);
  const k=(Math.abs(c)**5+Math.abs(s)**5)**(-.2);
  const jag=1-(.018+.02*Math.sin(i*2.47+seed)+.016*Math.sin(i*.83+seed*.44));
  pts.push([c*w*k*scale*jag,s*h*k*scale*jag]);
 }
 return pts.map(coords).join(" ");
}
function symbols(){
 return `
 <defs>
  <linearGradient id="hf-land" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--hf-ground)"/><stop offset="1" stop-color="var(--hf-dark)"/></linearGradient>
  <linearGradient id="hf-rock" x1="0" x2=".75" y1="0" y2="1"><stop stop-color="#3e4148"/><stop offset=".3" stop-color="#2c3038"/><stop offset=".68" stop-color="#1a2029"/><stop offset="1" stop-color="#494752"/></linearGradient>
  <radialGradient id="hf-pit"><stop stop-color="#342644"/><stop offset=".48" stop-color="#491d5f"/><stop offset=".72" stop-color="#22102e"/><stop offset="1" stop-color="#07060c"/></radialGradient>
  <radialGradient id="hf-citadel"><stop stop-color="#70617c"/><stop offset=".7" stop-color="#382d42"/><stop offset="1" stop-color="#24202f"/></radialGradient>
  <linearGradient id="hf-gold" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fff0bd"/><stop offset=".52" stop-color="#be9254"/><stop offset="1" stop-color="#6e4c2e"/></linearGradient>
  <linearGradient id="hf-crystal"><stop stop-color="#fbdaff"/><stop offset=".35" stop-color="#d08aff"/><stop offset=".8" stop-color="#6f37b5"/><stop offset="1" stop-color="#321b73"/></linearGradient>
  <pattern id="hf-grid" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M4 0H0V4" fill="none" stroke="#d4bca8" stroke-width=".038" opacity=".23"/><circle cx="2" cy="2" r=".035" fill="#c1b8a7" opacity=".20"/></pattern>
  <filter id="hf-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation=".35" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <g id="hf-fir"><path d="M0 1.4V-.9" stroke="#40362c" stroke-width=".22"/><path d="M0-1.6L-.72-.22-.4-.22-.97.75.97.75.4-.22.72-.22Z" fill="var(--hf-tree)" stroke="#141e22" stroke-width=".13"/><path d="M0-1.38V.67L.66.62.3-.11.5-.19Z" fill="#c5c3a0" opacity=".17"/></g>
  <g id="hf-mineral"><path d="M0-1.6L.75-.2.48 1.05-.52 1.05-.76-.12Z" fill="url(#hf-crystal)" stroke="#ae77d2" stroke-width=".12"/><path d="M0-1.6L.08 .4.48 1.05M.08.4-.52 1.05" stroke="#f5adff" opacity=".65" fill="none" stroke-width=".13"/></g>
  <g id="hf-ruin"><path d="M-1.3 1V-1.1H-.86V-.65H.86V-1.1H1.3V1L.7 1 .7.2-.7.2-.7 1Z" fill="#948474" stroke="#16141d" stroke-width=".15"/><path d="M-1.1-.42H1.1M-1.1 .18H-.7M.7 .18H1.1" stroke="#d3ba9c" stroke-width=".13" opacity=".5"/></g>
  <g id="hf-shop"><circle r="1.58" fill="#241e24" stroke="#eac18b" stroke-width=".16"/><path d="M-1.12-.15 0-1.03 1.12-.15Z" fill="#bf9562" stroke="#ffe2aa" stroke-width=".1"/><path d="M-.84-.12V.9M.84-.12V.9M-.92.92H.92" stroke="#f2ce91" stroke-width=".18" stroke-linecap="round"/><path d="M-.61.13H.61V.65H-.61Z" fill="#805440" stroke="#e7b978" stroke-width=".10"/><path d="M0-1.03V-.15" stroke="#fbda9d" stroke-width=".12"/></g>
  <g id="hf-dice"><circle r="1.58" fill="#2d1a3d" stroke="#d6a5f5" stroke-width=".16"/><rect x="-.9" y="-.9" width="1.8" height="1.8" rx=".3" transform="rotate(14)" fill="url(#hf-crystal)" stroke="#ead2ff" stroke-width=".09"/><g fill="#402253"><circle cx="-.48" cy="-.48" r=".17"/><circle cx=".48" cy="-.48" r=".17"/><circle r=".17"/><circle cx="-.48" cy=".48" r=".17"/><circle cx=".48" cy=".48" r=".17"/></g></g>
  <g id="hf-crown"><path d="M-1.75 1.1-2.18-1.4-.95-.5 0-1.92.95-.5 2.18-1.4 1.75 1.1Z" fill="#372146" stroke="url(#hf-gold)" stroke-width=".28" stroke-linejoin="round"/><path d="M-1.6.71H1.6M-1.78 1.35H1.78" stroke="#f4dca8" stroke-width=".17"/><path d="M0-1.10.72 0 0 1.1-.72 0Z" fill="url(#hf-crystal)" stroke="#ffd7ff" stroke-width=".16" filter="url(#hf-glow)"/></g>
 </defs>`;
}
function terrain(f){
 const [vx,vy,w,h]=view(f),[bx,bz]=bounds(f);
 const all=f.paths.flat(),pads=f.pads.flat(),shops=[f.ogre,f.merchant??merchantSite(f.id??"heart")].filter(Boolean);
 const away=(x,z)=>Math.hypot(x,z)>9&&all.every(p=>Math.hypot(x-p[0],z-p[1])>1.6)&&pads.every(p=>Math.hypot(x-p[0],z-p[1])>1.2)&&shops.every(p=>Math.hypot(x-p[0],z-p[1])>2.6)&&f.paths.every(p=>Math.hypot(x-p[0][0],z-p[0][1])>2.6);
 let s=(f.seed??2671)>>>0;
 const rng=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 let forest="";
 for(let n=0;n<92;n++){
  let a=rng()*Math.PI*2;const c=Math.cos(a),d=Math.sin(a),k=(Math.abs(c)**5+Math.abs(d)**5)**(-.2);
  const shade=.70+rng()*.22,x=c*bx*k*shade,z=d*bz*k*shade;
  if(!away(x,z))continue;
  forest+='<use href="#hf-fir" transform="translate('+num(x)+' '+num(z)+') scale('+num(.55+rng()*.45)+')" opacity="'+num(.43+rng()*.27)+'"/>';
 }
 const landmarks=(f.landmarks??[]).map(l=>{
  const def=l.type==="crystals"?"hf-mineral":l.type==="ruin"?"hf-ruin":"hf-fir";
  const [x,z]=l.pos;let scale=Math.min(1.4,Math.max(.7,l.scale??1));
  const spread=l.type==="grove"?[-.65,.2,.72]:[-.4,.4];
  return spread.map((dx,j)=>'<use href="#'+def+'" transform="translate('+num(x+dx*scale)+' '+num(z+(j%2?.55:-.38)*scale)+') scale('+num(scale*(j===1?1:.68))+')" opacity=".78"/>').join("");
 }).join("");
 return `<rect x="${vx}" y="${vy}" width="${w}" height="${h}" fill="#0a0d16"/><polygon points="${outline(f,1.01)}" fill="#111620" stroke="#ad8456" stroke-width=".23"/><polygon points="${outline(f,.97)}" fill="url(#hf-rock)" stroke="#786e70" stroke-width=".14"/><polygon points="${outline(f,.89)}" fill="url(#hf-land)" stroke="#a29a83" stroke-opacity=".35" stroke-width=".22"/><polygon points="${outline(f,.89)}" fill="url(#hf-grid)" opacity=".32"/>${[.76,.65,.52].map((v,j)=>'<polygon points="'+outline(f,v)+'" fill="none" stroke="#c1b79d" opacity="'+(.11-j*.025)+'" stroke-width=".06"/>').join("")}<g aria-hidden="true">${forest}${landmarks}</g>`;
}
function chevrons(path,color,g,merged){
 const total=length(path);let pieces="",distance=4+(g%2)*1.8,run=0;
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],n=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(n<.0001)continue;
  while(distance<=run+n&&distance<total-2.5){
   const u=(distance-run)/n,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
   // Leave bridge and crown legible rather than covering them with arrows.
   if(Math.hypot(x,z)>8.4)pieces+='<path d="M-.38 -.27L.18 0-.38 .27" transform="translate('+num(x)+' '+num(z)+') rotate('+num(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)+')" fill="none" stroke="'+color+'" stroke-width=".16" stroke-linejoin="round" stroke-linecap="round" opacity=".95"/>';
   distance+=5.5;
  }
  run+=n;
 }
 return pieces;
}
function actualMap(r,i,f,routeColors){
 const [vx,vy,width,height]=view(f),angles=radialBridges(f),core=f.core;
 const stat=(g)=>roomStatus(r,i,f,g);
 const paths=f.paths.map((p,g)=>routeD(p));
 const base=paths.map(d=>'<path d="'+d+'" fill="none" stroke="#0b0b11" stroke-width="1.68" stroke-linecap="round" stroke-linejoin="round" opacity=".89"/><path d="'+d+'" fill="none" stroke="#817061" stroke-width="1.30" stroke-linecap="round" stroke-linejoin="round" opacity=".67"/>').join("");
 const routes=paths.map((d,g)=>{
  const st=stat(g),color=routeColors[g],label=gateLabel(f,g);
  const desc=choose("Движение противников от ворот к трону. ","Enemy movement from gate to throne. ")+Math.round(length(f.paths[g]))+" "+choose("ед. · ","u · ")+st.status;
  return '<g class="hf-route"'+data("route-"+g,label,desc,g)+access(label+" · "+desc)+'><title>'+esc(label+" · "+desc)+'</title><path d="'+d+'" stroke="'+color+'" opacity="'+(st.selected?".37":".23")+'" stroke-width=".84" fill="none" stroke-linecap="round"/><path d="'+d+'" stroke="'+color+'" opacity="'+(st.selected?"1":".88")+'" stroke-width=".32" '+(r.map==="heart"?'stroke-dasharray="1.02 .72" stroke-dashoffset="'+num(g*.43)+'"':"")+' fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="hf-route-hit" d="'+d+'" stroke="transparent" stroke-width="1.37" fill="none"/><g pointer-events="none">'+chevrons(f.paths[g],color,g,r.map==="heart")+'</g></g>';
 }).join("");
 const bridges=angles.map((a,g)=>{
  const label=choose("Мост "+(g+1),"Bridge "+(g+1));
  return '<g class="hf-bridge" transform="translate('+core.join(" ")+') rotate('+num(a*180/Math.PI)+')"'+data("bridge-"+g,label,choose("Переправа через разлом к общему трону.","Crosses the rift to the shared throne."))+access(label)+'><title>'+label+'</title><rect x="3.9" y="-1.26" width="3.88" height="2.52" rx=".12" fill="#221c27" stroke="#b68a57" stroke-width=".20"/><rect x="4.03" y="-.96" width="3.62" height="1.92" rx=".08" fill="#a19385" fill-opacity=".6"/>'+Array.from({length:11},(_,j)=>'<path d="M'+num(4.07+j*.34)+' -.92V.92" stroke="#211b27" stroke-width=".09" opacity=".69"/>').join("")+'<path d="M4 -1.1H7.65M4 1.1H7.65" stroke="#f3cf8b" stroke-width=".15"/></g>';
 }).join("");
 const padIndex=f.starter??Math.min(8,f.pads[0]?.length??8);
 const pads=f.pads.map((row,g)=>row.map(([x,z],j)=>{
  const free=j<padIndex, color=routeColors[g],label=choose("Участок ","Plot ")+(j+1);
  const title=gateLabel(f,g)+" · "+label;
  const detail=free?choose("Открыт с начала матча.","Unlocked at match start."):choose("Платный участок. Откроется после покупки за золото или токен.","Paid plot. Unlock with gold or a construction token.");
  return '<g class="hf-pad '+(free?"hf-free":"hf-paid")+'" transform="translate('+num(x)+' '+num(z)+')"'+data("pad-"+g+"-"+j,title,detail,g)+' role="img" aria-label="'+esc(title+" · "+detail)+'"><title>'+esc(title+" · "+detail)+'</title><circle r=".64" fill="'+(free?"#1c2a2b":"#171624")+'" stroke="'+(free?color:"#d4b47c")+'" stroke-width="'+(free?".14":".12")+'"/>'+(free?'<circle r=".25" fill="'+color+'" opacity=".7"/>':'<path d="M-.22-.05v-.12a.22.22 0 0 1 .44 0v.12M-.30-.05h.6v.43h-.6Z" fill="none" stroke="#e1c38e" stroke-width=".10" stroke-linejoin="round"/>')+'</g>';
 }).join("")).join("");
 const markers=[];
 function symbolAt(key,xy,heading,detail,symbol){
  if(!xy)return "";
  return '<g class="hf-landmark"'+data(key,heading,detail)+access(heading+" · "+detail)+' transform="translate('+coords(xy).replace(","," ")+')"><title>'+esc(heading+" · "+detail)+'</title><circle r="1.95" fill="#15121d" opacity=".72" stroke="#c6b58e" stroke-opacity=".33" stroke-width=".12"/><use href="#'+symbol+'"/></g>';
 }
 markers.push(symbolAt("throne",core,choose("Общий трон","Shared throne"),choose("Конечная цель всех маршрутов. Защищайте Сердце.","End of every route. Defend the Heart."),"hf-crown"));
 markers.push(symbolAt("merchant",f.merchant??merchantSite(r.map),t("Торговец"),choose("Лавка открывается во время визитов каждые 5 волн.","The shop opens on visits every 5 waves."),"hf-shop"));
 markers.push(symbolAt("casino",f.ogre,t("Казино"),choose("Огр и игры за кристаллы фарта.","Ogre and luck-crystal games."),"hf-dice"));
 const gates=f.paths.map((p,g)=>{
  const st=stat(g),[x,z]=p[0],label=gateLabel(f,g),full=label+" · "+st.status;
  return '<button type="button" class="hf-gate '+(st.selected?"hf-chosen":"")+'" title="'+esc(full)+'" aria-label="'+esc(full+(st.disabled?"":" · "+(st.selected?choose("снять выбор","clear selection"):choose("выбрать сектор","choose sector"))))+'" aria-pressed="'+st.selected+'" data-a="gate" data-j="'+(st.selected?-1:g)+'" data-hf-key="gate-'+g+'"'+data("gate-"+g,label,st.status+" · "+choose("Начало маршрута","Route entrance"),g)+' style="left:'+num((x-vx)/width*100)+'%;top:'+num((z-vy)/height*100)+'%;--hf-lane:'+routeColors[g]+'" '+(st.disabled?"disabled":"")+'><span class="hf-gate-core">'+(st.j<0?(g+1):"P"+(st.j+1))+'</span></button>';
 }).join("");
 const compass='<g transform="translate('+num(vx+3.15)+' '+num(vy+3.25)+')" aria-hidden="true"><path d="M0-1.4 .45.35 0 .07-.45.35Z" fill="#d2bfa6"/><path d="M0 1.04 .34-.2 0-.04-.34-.2Z" fill="#655e74"/><text y="-1.7" text-anchor="middle" font-size=".85" fill="#e3d6c7">'+choose("С","N")+'</text></g>';
 return '<div class="hf-atlas" style="--hf-ratio:'+num(width/height)+'"><svg viewBox="'+[vx,vy,width,height].join(" ")+'" role="group" aria-label="'+esc(choose("Интерактивная схема карты ","Interactive map ")+mapName(r.map))+'">'+symbols()+terrain(f)+'<circle cx="'+core[0]+'" cy="'+core[1]+'" r="7.58" fill="#0d0a17" stroke="#9275ae" stroke-width=".15"/><circle cx="'+core[0]+'" cy="'+core[1]+'" r="7.15" fill="url(#hf-pit)" stroke="#c46afe" stroke-opacity=".72" stroke-width=".22"/><circle cx="'+core[0]+'" cy="'+core[1]+'" r="5.65" fill="none" stroke="#df8bff" stroke-width=".055" stroke-dasharray=".8 .72" opacity=".6"/><circle cx="'+core[0]+'" cy="'+core[1]+'" r="4.14" fill="url(#hf-citadel)" stroke="#bf9e82" stroke-width=".18"/><circle cx="'+core[0]+'" cy="'+core[1]+'" r="3.56" fill="none" stroke="#b994ce" stroke-width=".13" stroke-dasharray=".25 .55"/>'+base+bridges+routes+pads+markers.join("")+compass+'</svg>'+gates+'</div>';
}
function legend(f){
 const parts=[
  ["route",choose("Маршрут","Route")],["free",choose("Открыт","Free plot")],["paid",choose("Платный","Paid plot")],
  ["bridge",choose("Мост","Bridge")],["throne",choose("Трон","Throne")],["shop",t("Торговец")],["dice",t("Казино")]];
 return '<div class="hf-legend" aria-label="'+choose("Обозначения карты","Map legend")+'">'+parts.map(([icon,label])=>'<span><i class="hf-key-'+icon+'"></i>'+esc(label)+'</span>').join("")+'</div>';
}
export function familyGatesCard(r,i,previous){
 const f=catalog[r.map];if(!f||!isFamilyLobbyMap(r.map))return null;
 const signature=atlasSignature(r,i);
 // Re-use the actual DOM node between identical authoritative lobby frames.
 // This preserves keyboard/pointer focus and avoids re-parsing the SVG.
 if(previous?.signature===signature&&previous.element?.classList.contains("hf-council"))return '<aside class="gate-card hf-reuse"></aside>';
 const col=colorsFor(f,r),angles=radialBridges(f);
 const selected=r.players[i]?.gate??-1;
 const heading=selected>=0?gateLabel(f,selected):choose("Выберите сектор","Choose a sector");
 const detail=selected>=0?(f.paths.length===1?choose("Ваша позиция выбрана. Маршрут ведёт от ворот к трону.","Your position is selected. The route leads from the gate to the throne."):choose("Выбран вами. Нажмите на любой свободный сектор, чтобы сменить позицию.","Selected by you. Click any free sector to change your position.")):choose("Нажмите на свободные ворота или сектор под картой. Наведите на объекты для справки.","Click an available gate or a sector below. Hover over objects for details.");
 const total=f.pads.reduce((sum,p)=>sum+p.length,0),free=f.pads.reduce((sum,p)=>sum+Math.min(p.length,f.starter??8),0);
 const rows=f.paths.map((p,g)=>{
  const st=roomStatus(r,i,f,g),label=gateLabel(f,g),n=f.pads[g].length,open=Math.min(n,f.starter??8);
  const desc=Math.round(length(p))+" "+choose("ед. пути","u route")+" · "+open+" + "+(n-open)+" "+choose("площадок","plots");
  return '<button type="button" class="station hf-station '+(st.selected?"hf-selected":"")+'" data-a="gate" data-j="'+(st.selected?-1:g)+'" data-hf-key="station-'+g+'"'+data("station-"+g,label,desc+" · "+st.status,g)+' aria-pressed="'+st.selected+'" style="--hf-lane:'+col[g]+'" '+(st.disabled?"disabled":"")+'><span class="hf-lane-badge">'+(g+1)+'</span><span class="hf-station-label"><strong>'+esc(label)+'</strong><small>'+esc(desc)+'</small></span><b>'+esc(st.selected?"✓ "+choose("Ваш","Yours"):st.j<0?choose("Выбрать","Choose"):"P"+(st.j+1)+" · "+st.status)+'</b></button>';
 }).join("");
 const m=theme(f);
 return '<aside class="gate-card hf-council" data-hf-map="'+r.map+'" data-hf-signature="'+esc(signature)+'" style="--hf-accent:'+m.accent+';--hf-ground:'+m.ground+';--hf-dark:'+m.dark+';--hf-tree:'+m.tree+'"><div class="hf-atlas-title"><div><small>'+choose("АТЛАС РУБЕЖЕЙ","ATLAS OF THE FRONTIER")+' ◆ VOIDWARD</small><h2>'+esc(mapName(r.map))+'</h2></div><span class="hf-capacity">'+esc(f.paths.length===1?t("1 игрок"):t("До {n} игроков",{n:f.paths.length}))+'</span></div>'+familyChoices(r,i)+'<div class="hf-map-stats"><span><b>'+f.paths.length+'</b> '+choose("маршр.","routes")+'</span><span><b>'+angles.length+'</b> '+choose(angles.length===1?"мост":"моста",angles.length===1?"bridge":"bridges")+'</span><span><b>'+total+'</b> '+choose("площадок","plots")+'</span><span><b>'+free+' / '+(total-free)+'</b> '+choose("откр. / плат.","free / paid")+'</span></div>'+actualMap(r,i,f,col)+legend(f)+'<div class="hf-inspector" role="status" aria-live="polite" data-hf-default-title="'+esc(heading)+'" data-hf-default-detail="'+esc(detail)+'"><strong>'+esc(heading)+'</strong><span>'+esc(detail)+'</span></div><div class="hf-sectors" aria-label="'+choose("Выбор позиции","Choose position")+'">'+rows+'</div></aside>';
}

// Lobby frames can repaint the shell as readiness/occupancy changes. Keep
// keyboard focus, inspection and scroll when the authoritative map stays put.
export function captureFamilyLobby(ui){
 const card=ui.querySelector(".hf-council")??ui.querySelector(".gate-card");
 if(!card)return null;
 const active=document.activeElement;
 return {element:card,signature:card.dataset.hfSignature,map:card.dataset.hfMap??"",scroll:card.scrollTop,key:card.contains(active)?(active.dataset.hfKey??active.dataset.hfInspect):null,inspect:card.dataset.hfInspectCurrent??null};
}
export function bindFamilyLobby(ui,previous){

 let card=ui.querySelector(".hf-council")??ui.querySelector(".gate-card");
 if(!card)return;
 if(card.classList.contains("hf-reuse")&&previous?.element){
  card.replaceWith(previous.element);card=previous.element;card.scrollTop=previous.scroll;
  if(previous.key){
   const el=[...card.querySelectorAll("[data-hf-key],[data-hf-inspect]")].find(n=>(n.dataset.hfKey??n.dataset.hfInspect)===previous.key&&!n.disabled);
   if(el)el.focus({preventScroll:true});
  }
  return;
 }
 const info=card.querySelector(".hf-inspector");
 let last;
 const update=el=>{
  if(!info||!el?.dataset.hfInspect||last===el)return;
  last=el;card.dataset.hfInspectCurrent=el.dataset.hfInspect;
  info.querySelector("strong").textContent=el.dataset.hfTitle;
  info.querySelector("span").textContent=el.dataset.hfDetail;
  card.querySelectorAll(".hf-inspected").forEach(n=>n.classList.remove("hf-inspected"));
  const sector=el.dataset.hfSector;
  if(sector!=null)card.querySelectorAll('.hf-route[data-hf-sector="'+sector+'"],.hf-station[data-hf-sector="'+sector+'"]').forEach(n=>n.classList.add("hf-inspected"));
  else el.classList.add("hf-inspected");
 };
 const inspect=e=>{const el=e.target.closest?.("[data-hf-inspect]");if(el&&card.contains(el))update(el);};
 card.addEventListener("pointerover",inspect,{passive:true});
 card.addEventListener("focusin",inspect);
 card.addEventListener("click",inspect);
 card.addEventListener("keydown",e=>{
  if(e.target.matches?.("svg [data-hf-inspect]")&&(e.key==="Enter"||e.key===" ")){e.preventDefault();inspect(e);}
 });
 if(previous){
  if(previous.map===(card.dataset.hfMap??"")){
   card.scrollTop=previous.scroll;
   if(previous.inspect){const el=[...card.querySelectorAll("[data-hf-inspect]")].find(n=>n.dataset.hfInspect===previous.inspect);if(el)update(el);}
  }
  if(previous.key){
   const el=[...card.querySelectorAll("[data-hf-key],[data-hf-inspect]")].find(n=>(n.dataset.hfKey??n.dataset.hfInspect)===previous.key&&!n.disabled);
   if(el)el.focus({preventScroll:true});
  }
 }
}
