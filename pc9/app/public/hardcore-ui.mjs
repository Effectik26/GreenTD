import { t as tr, formatNumber, getLanguage } from "./i18n.mjs";
import { juiceSettings, setJuiceSetting } from "./combat-juice-settings.mjs";
import { setCombatJuiceNames } from "./combat-juice-ui.mjs";
import { spellIllustration } from "./curse-spell-art.mjs";
// Curse of the Abyss — client presentation only. The host owns all gameplay.
import { layouts, towers } from "./data.mjs";
import { SPELLS, ULTIMATES, SYNERGIES, spellSpec, SPELL_TUNING } from "./curse-spell-defs.mjs";
import { CURSES, ELITES, MUTATIONS, hardcoreCooldownFactor, activeCurse } from "./hardcore-enemies.mjs";
import { CURSE_CASINO, ABYSS_ARTIFACTS, ABYSS_DEALS, CURSED_TOWER_BOOSTS, ABYSS_KNOWLEDGE, CURSE_ECONOMY, curseSpellModifiers } from "./curse-economy-config.mjs";
import { cue } from "./sound.mjs";
import { merchantTalentPrice } from "./talent-resilience.mjs";

const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = v => Number.isFinite(Number(v)) ? formatNumber(v,{maximumFractionDigits:1}) : "—";
const rankNames = {common:"Обычная",rare:"Редкая",epic:"Эпическая",legendary:"Легендарная",ultimate:"Ультимативная"};
const colors={common:"#c0cbd1",rare:"#6dc9ff",epic:"#d088ff",legendary:"#ffce70",ultimate:"#ffae73"};
const rankKey = v => ({0:"common",1:"rare",2:"epic",3:"legendary",4:"ultimate","Обычная":"common","Редкая":"rare","Эпическая":"epic","Легендарная":"legendary","Ультимативная":"ultimate"}[v] ?? (Object.hasOwn(colors,v)?v:"common"));
const roman=["—","I","II","III","IV","V"];
const clamped=(n,min,max)=>Math.max(min,Math.min(max,n));
const get=(all,id)=>Array.isArray(all)?all.find(v=>v.id===id):all?.[id];
const all=defs=>Array.isArray(defs)?defs:Object.entries(defs??{}).map(([id,d])=>({id,...d}));
const desc=d=>tr(d?.description??d?.desc??d?.text??d?.effect??"");
const label=d=>tr(d?.name??d?.title??d?.label??"");
const glyphs=[
 "M7 26 24 9l6-4-2 7-17 17m2-13 9 9M5 24l5 5M18 5l3 4M31 17l4 3",
 "M20 5v30M7 12l26 16M7 28 33 12M20 9l-5 4m5-4 5 4M20 31l-5-4m5 4 5-4M10 14v6m20 6v-6",
 "M23 3 9 23h10l-2 14 15-21H21z",
 "M10 6h20M10 34h20M13 6c0 11 14 16 14 22v6M27 6c0 11-14 16-14 22v6m4-14h6",
 "M20 3 35 10v10c-2 8-7 13-15 17C12 33 7 28 5 20V10zM20 11v16M12 19h16",
 "M7 18 12 8l8 4 8-4 5 10-4 13H11zM13 20l5 3m9-3-5 3M17 29h6",
 "M18 34C0 27 9 13 16 18c-1-6 5-10 7-15 3 8 13 13 9 23-3 5-6 7-14 8Zm2-6c6-1 8-6 3-10 1 6-6 4-3 10",
 "M20 5 23 15 34 20 23 24 20 35 17 24 6 20l11-5zM7 7l4 4m18 18 4 4M33 7l-4 4M7 33l4-4",
 "M20 4 35 12v16l-15 8-15-8V12ZM20 11 28 20 20 29 12 20z",
 "M20 6a14 14 0 1 1-14 14M6 20l-3-6m3 6 6-2M20 12v9l7 4",
 "M22 3 9 17h9L9 26h11l-3 11 15-18H22l8-10H20",
 "M20 6c17 0 20 23 4 27S2 16 15 12c12-6 20 10 8 13-8 3-11-8-4-8m-6-7 7-4",
 "M20 3 37 15 32 33H8L3 15zM20 7v25M9 13l11 10 11-10M11 33l9-10 9 10",
];
const symbolKeys=["meteor","freeze","overload","rift","ward","death","ash","cleanse","greed","distortion","chain","hole"];
const ultGlyphs={armageddon:"M5 6l5 7m8-9 2 8m15-4-5 6M20 16l3 5 8 5-8 3-3 7-3-7-8-3 8-5z",permafrost:"M20 3v34M4 12l32 16M4 28 36 12M8 5l4 7-8 2M32 5l-4 7 8 2M8 35l4-7-8-2M32 35l-4-7 8-2",intervention:"M16 4h8v12h12v8H24v12h-8V24H4v-8h12z",fury:"M7 6l24 24M33 6 9 30M5 10l5-5m20 0 5 5M5 30l5 5m20 0 5-5",loop:"M10 12a14 14 0 1 1-3 12M10 12 4 12 9 5M20 10v10l6 6",seal:"M20 4 36 31H4ZM20 13v10M20 28v2"};
const iconSvg=(id,def)=>{let n=symbolKeys.findIndex(k=>String(id).toLowerCase().includes(k));if(n<0)n=[...String(id)].reduce((s,x)=>s+x.charCodeAt(0),0)%glyphs.length;const path=ultGlyphs[id]??glyphs[n]??glyphs.at(-1);return `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="sigil" d="M20 1 39 20 20 39 1 20Z"/><circle cx="20" cy="20" r="15"/><path d="${path}"/></svg>`;};
const gameModeCards=(room,i)=>{
 const curse=room?.mode==="curse";
 return `<section class="curse-mode-pick" aria-label="${tr("Игровой режим")}"><header>${tr("Режим обороны")} ${i ? `<small>${tr("Выбирает ведущий")}</small>`:""}</header><div class="curse-mode-grid">
 <button type="button" data-curse-mode="classic" aria-pressed="${!curse}" ${i?"disabled":""} style="--mode-image:url('/heart-solo.webp');--accent:#82e6c3"><i>${iconSvg("ward")}</i><strong>${tr("Классический")}</strong><small>${room.lab?"40 волн · тест":getLanguage()==="ru"?"40 волн · обычные правила":"40 waves · standard rules"}</small></button>
 <button type="button" data-curse-mode="curse" aria-pressed="${curse}" ${i?"disabled":""} style="--mode-image:url('/heart.webp');--accent:#d28dff"><i>${iconSvg("hole")}</i><strong>${tr("Проклятие Бездны")}</strong><small>${room.lab?"40 волн · тест":getLanguage()==="ru"?"40 волн · заклинания · ×2 XP":"40 waves · spells · ×2 XP"}</small></button></div><p>${getLanguage()==="ru"?(curse?"Трон вдвое слабее. Заклинания и обязательные Врата Бездны после 10-й, 20-й и 30-й волн.":"Защити трон. После 10-й, 20-й и 30-й волн можно открыть Врата Бездны."):(curse?"Half throne health. Spells and mandatory Abyss Gates after waves 10, 20 and 30.":"Defend the throne. Optional Abyss Gates after waves 10, 20 and 30.")}</p></section>`;
};
export const curseFXMode=()=>juiceSettings().quality===0?"off":juiceSettings().quality===1?"reduced":"full";
const optionList=(options,selected)=>options.map(([value,caption])=>`<option value="${value}" ${String(selected)===String(value)?"selected":""}>${tr(caption)}</option>`).join("");
const optsHTML=()=>{
 const p=juiceSettings();
 const toggle=(key,name)=>`<label>${tr(name)}<input type="checkbox" data-juice-setting="${key}" ${p[key]?"checked":""}></label>`;
 return `<details class="curse-juice-settings"><summary>${tr("Боевые эффекты · Проклятие Бездны")}</summary><div class="curse-juice-settings-grid">
 <label class="curse-juice-wide">${tr("Качество эффектов")}<select id="curseFX" data-juice-setting="quality">${optionList([[0,"Низкое"],[1,"Среднее"],[2,"Высокое"],[3,"Ультра"]],p.quality)}</select></label>
 <label class="curse-juice-wide">${tr("Цифры урона")}<select data-juice-setting="damage">${optionList([["all","Весь урон"],["critical","Только критический"],["spells","Только заклинания"],["off","Отключено"]],p.damage)}</select></label>
 <label class="curse-juice-wide">${tr("Интенсивность частиц")}<select data-juice-setting="particles">${optionList([["low","Малая"],["normal","Обычная"],["high","Высокая"]],p.particles)}</select></label>
 ${toggle("shake","Тряска камеры")}${toggle("flash","Вспышки экрана")}${toggle("deaths","Эффекты смерти")}${toggle("allies","Эффекты союзников")}${toggle("streaks","Серии убийств")}${toggle("ready","Звуки готовности")}${toggle("music","Динамическая музыка")}
 <label class="curse-juice-wide">${tr("Громкость уведомлений")}<input type="range" min="0" max="100" value="${Math.round(p.noticeVolume*100)}" data-juice-setting="noticeVolume"><output>${Math.round(p.noticeVolume*100)}%</output></label></div><p>${tr("Меняет только изображение и звук; правила матча и сервер остаются неизменными.")}</p></details>`;
};
const keyNames=()=>{try{let v=JSON.parse(localStorage.valeCurseKeys??"null");if(Array.isArray(v)&&v.length===4&&new Set(v).size===4&&v.every(k=>/^Digit[1-9]$/.test(k)))return v;}catch{}return ["Digit1","Digit2","Digit3","Digit4"];};
function keysHTML(){const keys=keyNames();return `<details class="curse-setting"><summary>${tr("Клавиши заклинаний")}</summary><div class="curse-key-settings">${keys.map((k,i)=>`<label>${i===3?tr("Ультиматум"):tr("Слот")+" "+(i+1)}<select data-curse-key="${i}">${Array.from({length:9},(_,j)=>`<option value="Digit${j+1}" ${k==="Digit"+(j+1)?"selected":""}>${j+1}</option>`).join("")}</select></label>`).join("")}</div><p>${tr("Цифры 1–9, без конфликтов с клавишами строительства.")}</p></details>`;}
const settingsHTML=()=>optsHTML()+keysHTML();

function cardHTML(card,k,selected) {
 const rk=rankKey(Object.hasOwn(ULTIMATES,card.spell)?"ultimate":card.rarity), d=get(SPELLS,card.spell)??get(ULTIMATES,card.spell), metrics=[card.cooldown!=null?["Пауза",fmt(card.cooldown)+" с"]:null,card.radius>0?["Радиус",fmt(card.radius)]:null,card.duration>0?["Действие",fmt(card.duration)+" с"]:null,card.level?["Уровень",roman[card.level]??card.level]:null].filter(Boolean);
 return `<button type="button" class="curse-draft-card" data-curse-card="${esc(card.id)}" data-rarity="${rk}" style="--rank:${colors[rk]};--delay:${k*70}ms" aria-pressed="${card.id===selected}"><span class="curse-rarity">${tr(rankNames[rk])}</span><span class="curse-card-emblem">${spellIllustration(card.spell??card.id)||iconSvg(card.spell??card.id,d)}</span><h3>${esc(tr(card.name))}</h3><p>${esc(tr(card.description??desc(d)))}</p>${metrics.length?`<dl>${metrics.map(([a,b])=>`<div><dt>${tr(a)}</dt><dd>${b}</dd></div>`).join("")}</dl>`:""}${card.boss?`<small>Боссы: ${esc(tr(card.boss))}</small>`:""}</button>`;
}
function isCurse(s){return s?.mode==="curse" && s.curse?.spells;}
function modal(id){const d=document.createElement("dialog");d.id=id;d.className="curse-modal";document.body.append(d);return d;}
function mount(id,tag="div"){const d=document.createElement(tag);d.id=id;d.hidden=true;document.body.append(d);return d;}
const remaining=(end,now)=>Math.max(0,Math.ceil((end??0)-now-1e-6));
function descRows(def){return [label(def),desc(def)].filter(Boolean).join(" · ");}

export function createHardcoreUI({send,note,groundAt,projectGround,enemyAt,closeAtlas,isAtlasOpen}) {
 const bar=mount("curse-spellbar","section"),status=mount("curse-status"),announce=mount("curse-announcement"),targetGuide=mount("curse-target","div");
 announce.setAttribute("role","status");
 targetGuide.innerHTML='<svg aria-hidden="true"><polygon class="curse-target-outer"></polygon><polygon class="curse-target-inner"></polygon>'+Array.from({length:12},()=>'<path class="curse-target-rune" hidden></path>').join("")+Array.from({length:24},()=>'<circle class="curse-target-unit" r="10" hidden></circle>').join("")+'</svg><div></div>';
 const targetOuter=targetGuide.querySelector(".curse-target-outer"),targetInner=targetGuide.querySelector(".curse-target-inner"),targetRunes=[...targetGuide.querySelectorAll(".curse-target-rune")],targetUnits=[...targetGuide.querySelectorAll(".curse-target-unit")],targetText=targetGuide.querySelector("div");
 const draftDlg=modal("curse-draft"),economyDlg=modal("curse-economy");
 draftDlg.setAttribute("aria-label","Дар Бездны");economyDlg.setAttribute("aria-label","Сделки Бездны");
 let s,room,seat,connected=false,selected=null,selectedSlot=null,draftKey="",barKey="",statusKey="",announceKey="",dealKey="",marketKey="",mode="",targetPos=null,mouse=null,lastAlert=0,lastFx=0,lastReady=[],lastMatch="",pendingUntil=0,lastSelectedTower=null,announceTimeout;
 let localSlots=[],snapWall=0,snapElapsed=0,raf=0,lastAimDraw=0,routeKey="",routeGeometry=null,wasConnected=false,cancelRightUntil=0;
 const pend=new Map(),prior=new Map();
 const state=()=>s?.curse?.spells;
 const draftPending=()=>state()?.draft?.players?.some(p=>p?.chosen===null);
 const player=()=>state()?.players?.[seat];
 const ability=slot=>slot===3?player()?.ultimate:player()?.normal?.[slot];
 const defFor=(slot,ab)=>get(slot===3?ULTIMATES:SPELLS,ab?.id);
 function effective(slot,ab){if(!ab)return null;if(slot===3)return defFor(slot,ab);try{return spellSpec(ab,player(),{...curseSpellModifiers(s,seat,ab.id),cooldown:curseSpellModifiers(s,seat,ab.id).cooldown * hardcoreCooldownFactor(s)})??defFor(slot,ab);}catch{return defFor(slot,ab);}}
 const blocked=()=>!connected||!s||s.paused||s.sync||!["prep","fight"].includes(s.phase);
 const inOverlay=()=>document.querySelector("dialog[open]")||isAtlasOpen?.();
 const ready=(slot,ab)=>!!ab&&(slot===3?ab.charge>0:(ab.readyAt??0)<=s.elapsed+1e-6);
 const range=(slot,ab)=>Number(effective(slot,ab)?.radius)||0;
 const theme={meteor:"#ff965b",freeze:"#a9edff",overload:"#6bafff",rift:"#c4a0f5",ward:"#ffe29c",death:"#dc90ff",ash:"#ff926e",cleanse:"#c8fbff",greed:"#ffdf96",distortion:"#d6b5ff",chain:"#64baef",hole:"#c57cff"};
 function fixedGeometry(){
  const key=s.map+":"+(s.gates??[]).join(",");
  if(routeKey===key&&routeGeometry)return routeGeometry;
  routeKey=key;const f=layouts[s.map],points=[...f.paths.flat(),...f.pads.flat(),f.core];
  routeGeometry={min:[0,1].map(i=>Math.min(...points.map(x=>x[i]))-2),max:[0,1].map(i=>Math.max(...points.map(x=>x[i]))+2),paths:(s.gates??[]).map(g=>f.paths[g]).filter(Boolean)};
  return routeGeometry;
 }
 const within=(a,b,r)=>!!a&&!!b&&Math.hypot(a[0]-b[0],a[1]-b[1])<=r+1e-6;
 function roadNear(paths,pos,r){
  for(const path of paths)for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],vx=b[0]-a[0],vz=b[1]-a[1],den=vx*vx+vz*vz,k=den?clamped(((pos[0]-a[0])*vx+(pos[1]-a[1])*vz)/den,0,1):0;
   if(Math.hypot(pos[0]-a[0]-k*vx,pos[1]-a[1]-k*vz)<=r+1.1)return true;
  }
  return false;
 }
 function validateTarget(ab,d,pos,target){
  if(!pos||!Array.isArray(pos)||!pos.every(Number.isFinite))return "Цель за пределами карты";
  const g=fixedGeometry(),r=d?.radius??0;
  if(d?.target==="enemy")return target&&s.units.some(u=>u.id===target.id&&!u.hidden&&u.hp>0)?"":"Нужно указать видимого противника";
  if(pos.some((x,i)=>x<g.min[i]||x>g.max[i]))return "Цель за пределами поля";
  if(["overload","cleanse"].includes(ab?.id))return d?.globalCleanse||Object.values(s.built).some(t=>within(t.pos,pos,r))?"":"В области нет башен";
  return roadNear(g.paths,pos,r)?"":"Область должна пересекать путь врагов";
 }
 function directFailure(slot,ab,d){
  if(!s)return "Матч завершён";
  if(!connected)return "Нет связи с отрядом";
  if(s.paused||s.sync)return "Игра на паузе или синхронизируется";
  if(draftPending()||inOverlay())return "Сначала завершите текущий выбор";
  if(!ab)return "Слот ещё не открыт";
  if(pend.has(slot))return "Ожидается подтверждение заклинания";
  if(!ready(slot,ab))return slot===3?"Ультимативная способность уже использована":"Заклинание ещё не готово";
  if(ab.id==="ward"&&(state()?.throneLockUntil>s.elapsed||s.hp<=0))return "Последний рубеж ещё не восстановился";
  if(slot===3){
   const alive=s.units??[];
   if(["armageddon","permafrost","loop","seal"].includes(ab.id)&&!alive.some(u=>u.hp>0&&(ab.id!=="loop"||u.k!==9)))return "Нет подходящих противников";
   if(ab.id==="intervention"&&(s.hp<=0||s.hp>=s.maxHp))return "Трон не нуждается в лечении";
   if(ab.id==="fury"&&!Object.values(s.built).some(t=>t.power))return "Нет атакующих башен";
  }
  if(ab.id==="distortion"&&!s.lab?.noCooldown){
   const f=layouts[s.map],pos=f.views?.[s.gates[seat]]??Object.values(s.built).find(t=>t.i===seat)?.pos??f.paths[s.gates[seat]][0],nearby=Object.values(s.built).filter(t=>within(t.pos,pos,d.radius));
   const cd=p=>p.normal.some(x=>x.id!=="distortion"&&x.readyAt>s.elapsed);
   if(!cd(player())&&!(d.allies&&state().players.some((x,j)=>j!==seat&&cd(x)&&nearby.some(t=>t.i===j)))&&!(d.haste&&nearby.length))return "Нет перезаряжающихся способностей";
  }
  return "";
 }
 function burst(b,kind){
  if(!b)return;
  for(const cl of ["burst-ready","burst-cast","burst-accelerate"])b.classList.remove(cl);
  b.dataset.burstUntil=String(performance.now()+680);
  b.classList.add("burst-"+kind);
 }
 function fail(text,slot){note?.(text);if(slot!=null){const b=localSlots[slot]?.b;if(b){b.title=text;}}}
 function requestCast(slot,data){
  const ab=ability(slot),d=effective(slot,ab),why=directFailure(slot,ab,d);
  if(why){fail(why,slot);return false;}
  // The UI never spends charges or sets a cooldown. A confirmed snapshot must
  // show readyAt/charge changing before we animate successful activation.
  if(!s.lab?.noCooldown)pend.set(slot,{id:ab.id,readyAt:ab.readyAt,charge:ab.charge,sent:performance.now()});
  if(!s.lab?.noCooldown)localSlots[slot]?.b.classList.add("pending");
  send("curseCast",{slot,...data});return true;
 }
 function clearTarget(){selectedSlot=null;mouse=null;targetPos=null;targetGuide.hidden=true;targetOuter.setAttribute("points","");targetInner.setAttribute("points","");for(const m of [...targetRunes,...targetUnits])m.setAttribute("hidden","");bar.querySelectorAll("[data-curse-slot]").forEach(b=>b.classList.remove("aiming"));document.body.classList.remove("curse-aiming");}
 function tell(text){announce.textContent=text;announce.hidden=false;clearTimeout(announceTimeout);announceTimeout=setTimeout(()=>announce.hidden=true,4200);}
 function castSlot(slot){
  if(!s||inOverlay())return;
  const ab=ability(slot),d=defFor(slot,ab),eff=effective(slot,ab),why=directFailure(slot,ab,eff);
  if(why){fail(why,slot);return;}
  if(selectedSlot===slot){clearTarget();return;}
  clearTarget();
  if(["self","throne","global"].includes(eff.target)||slot===3){requestCast(slot,{pos:layouts[s.map].core});return;}
  selectedSlot=slot;document.body.classList.add("curse-aiming");
  bar.querySelectorAll("[data-curse-slot]").forEach(b=>b.classList.toggle("aiming",Number(b.dataset.curseSlot)===slot));
  targetGuide.hidden=false;targetGuide.style.setProperty("--target-color",theme[ab.id]??"#d99aff");
  targetText.textContent=d.name+" · ЛКМ — применить, ПКМ / Esc — отменить";
  ensureFrame();
 }
 bar.addEventListener("click",e=>{const b=e.target.closest("[data-curse-slot]");if(b)castSlot(+b.dataset.curseSlot);});
 function canvasTarget(e){return e.target instanceof HTMLCanvasElement;}
 function drawTarget(){
  if(selectedSlot===null||!mouse||!s){targetOuter.setAttribute("points","");targetInner.setAttribute("points","");return;}
  const pos=groundAt?.(mouse),ab=ability(selectedSlot),d=effective(selectedSlot,ab),r=Number(d?.radius)||.9;
  if(!pos?.every(Number.isFinite)){targetGuide.setAttribute("data-invalid","");targetOuter.setAttribute("points","");targetInner.setAttribute("points","");for(const m of [...targetRunes,...targetUnits])m.setAttribute("hidden","");return;}
  const target=d?.target==="enemy"?enemyAt?.(mouse):null,valid=target?.pos??pos;
  targetPos=valid;const why=validateTarget(ab,d,valid,target),ok=!why;
  targetGuide.toggleAttribute("data-invalid",!ok);
  const msg=why||((d?.name??"Заклинание")+" · ЛКМ — применить, ПКМ / Esc — отменить");
  if(targetText.textContent!==msg)targetText.textContent=msg;
  const ring=(rr,n)=>Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n;return projectGround?.([valid[0]+Math.cos(a)*rr,valid[1]+Math.sin(a)*rr]);}).filter(Boolean).map(v=>v.join(",")).join(" ");
  targetOuter.setAttribute("points",ring(r,56));targetInner.setAttribute("points",ring(r*.85,40));
  const spin=performance.now()/1800;
  for(let i=0;i<targetRunes.length;i++){
   const a=i*Math.PI*2/targetRunes.length+spin*(s.paused?0:1),q=projectGround([valid[0]+Math.cos(a)*r*.94,valid[1]+Math.sin(a)*r*.94]);const m=targetRunes[i];
   if(!q?.every(Number.isFinite)){m.setAttribute("hidden","");continue;}
   m.removeAttribute("hidden");m.setAttribute("d",`M${q[0]},${q[1]-3} l3,3 -3,3 -3,-3z`);
  }
  let hits=[];
  if(ok){if(["overload","cleanse"].includes(ab?.id))hits=Object.values(s.built).filter(t=>within(t.pos,valid,r));
   else if(d?.target==="enemy")hits=target?[{pos:target.pos}]:[];
   else hits=(s.units??[]).filter(u=>!u.hidden&&u.hp>0&&within(u.pos,valid,r));}
  for(let i=0;i<targetUnits.length;i++){const m=targetUnits[i],u=hits[i];if(!u){m.setAttribute("hidden","");continue;}
   const p=projectGround(u.pos,1.2);if(!p?.every(Number.isFinite)){m.setAttribute("hidden","");continue;}
   m.removeAttribute("hidden");m.setAttribute("cx",String(p[0]));m.setAttribute("cy",String(p[1]));}
 }
 document.addEventListener("pointermove",e=>{if(selectedSlot!==null&&canvasTarget(e)){mouse={clientX:e.clientX,clientY:e.clientY};drawTarget();}},true);
 document.addEventListener("pointerdown",e=>{if(selectedSlot===null||!canvasTarget(e))return;e.preventDefault();e.stopImmediatePropagation();if(e.button===2){cancelRightUntil=performance.now()+400;clearTarget();}},true);
 document.addEventListener("pointerup",e=>{
  if(!canvasTarget(e))return;
  if(selectedSlot===null){if(e.button===2&&performance.now()<cancelRightUntil){e.preventDefault();e.stopImmediatePropagation();}return;}
  e.preventDefault();e.stopImmediatePropagation();
  if(e.button===2){clearTarget();return;}
  if(e.button!==0||blocked()||inOverlay()){clearTarget();return;}
  const slot=selectedSlot,ab=ability(slot),d=effective(slot,ab),pos=groundAt?.(e),target=d?.target==="enemy"?enemyAt?.(e):null;
  mouse=e;drawTarget();
  const why=validateTarget(ab,d,target?.pos??pos,target);
  if(why){fail(why,slot);return;}
  if(requestCast(slot,{pos:target?.pos??pos,...(target?{target:target.id}:{})}))clearTarget();
 },true);
 document.addEventListener("contextmenu",e=>{if(canvasTarget(e)&&(selectedSlot!==null||performance.now()<cancelRightUntil)){e.preventDefault();e.stopImmediatePropagation();clearTarget();}},true);
 function onKey(e){
  if(!isCurse(s))return false;
  if(e.key==="Escape"&&selectedSlot!==null){e.preventDefault();clearTarget();return true;}
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target?.matches?.("input,select,textarea,[contenteditable]")||inOverlay())return false;
  const j=keyNames().indexOf(e.code);
  if(j<0)return false;e.preventDefault();castSlot(j);return true;
 }
 function refreshBar(){
  const list=Array.from({length:4},(_,j)=>ability(j));
  const specs=list.map((a,j)=>effective(j,a));
  const next=JSON.stringify(list.map((a,j)=>[a?.id,a?.level,a?.upgrades,a?.charge,specs[j]?.cooldown,specs[j]?.radius,specs[j]?.duration]))+JSON.stringify(keyNames());
  if(next!==barKey){
   barKey=next;
   bar.innerHTML='<span class="curse-bar-title">Дары Бездны</span>'+list.map((a,j)=>{
    const d=defFor(j,a),eff=effective(j,a),rk=rankKey(j===3?"ultimate":d?.rarity);
    return `<button data-curse-slot="${j}" class="curse-slot" data-slot-type="${j===3?"ultimate":"normal"}" style="--rank:${colors[rk]}" ${a?"":"disabled"} aria-label="${esc(tr(d?.name??"Незаполненный слот"))}"><kbd>${keyNames()[j].slice(-1)}</kbd><span class="curse-slot-art">${a?(spellIllustration(a.id)||iconSvg(a.id,d)):'◇'}</span><span class="curse-slot-cool"></span><span class="curse-slot-level">${j===3?(a?"⚡ "+(a.charge??0):"УЛЬТ"):(a?roman[a.level]??a.level:"—")}</span><span class="curse-tooltip"><strong>${esc(tr(d?.name??(j===3?"Ультимативное заклинание":"Дар ещё не открыт")))}</strong><small>${tr(rankNames[rk])} ${a&&j<3?" · Ур. "+(roman[a.level]??a.level):""}</small><p>${esc(desc(d)||(j===3?"Выбор после волны 30.":"Получите заклинание за зачистку волн."))}</p>${eff?.cooldown?`<p>Перезарядка ${fmt(eff.cooldown)} с · радиус ${fmt(eff.radius)}${eff.duration?" · действие "+fmt(eff.duration)+" с":""}</p>`:""}${d?.boss?`<p>Боссы: ${esc(tr(d.boss))}</p>`:""}${a?.upgrades?.length?`<p>Улучшения: ${a.upgrades.map(u=>esc(tr((d?.upgrades??[]).find(v=>v.id===u)?.name??u))).join(" · ")}</p>`:""}</span></button>`;
   }).join("");
  }
  localSlots=list.map((a,j)=>{const b=bar.querySelector('[data-curse-slot="'+j+'"]');return {b,read:b?.querySelector(".curse-slot-cool"),a,d:specs[j]};});
  for(let j=0;j<4;j++){
   const {b,a}=localSlots[j];if(!b)continue;
   const old=prior.get(j),r=ready(j,a),q=pend.get(j);
   if(q&&a?.id===q.id&&(j===3?a.charge<q.charge:(a.readyAt??0)>(q.readyAt??0)+1e-6)){
    pend.delete(j);burst(b,"cast");
   }else if(old&&old.id===a?.id&&a&&wasConnected&&connected&&!s.sync){
    if(!old.ready&&r)burst(b,"ready");
    else if(j<3&&old.readyAt>(a.readyAt??0)+.15&&!r)burst(b,"accelerate");
   }else if(j===3&&a&&r&&wasConnected&&connected&&!s.sync&&!old?.id)burst(b,"ready");
   prior.set(j,{id:a?.id,ready:r,readyAt:a?.readyAt??0,charge:a?.charge});
   b.disabled=!a;b.setAttribute("aria-disabled",String(blocked()||!a||!r));b.classList.toggle("ready",!!a&&r);b.classList.toggle("aiming",j===selectedSlot);b.classList.toggle("pending",pend.has(j));
  }
  wasConnected=connected&&!s.sync;
  renderLocal(performance.now());
  ensureFrame();
 }
 function renderLocal(now){
  if(!s||!isCurse(s)||bar.hidden)return;
  // Interpolate only appearance. Readiness comes from the host snapshot.
  // Freeze on pause/disconnect, and cap extrapolation across packet gaps.
  const predicted=snapElapsed+(blocked()?0:clamped((now-snapWall)/1000,0,.55));
  for(let j=0;j<4;j++){
   const row=localSlots[j];if(!row?.b)continue;const {b,read,a,d}=row,r=ready(j,a);
   const end=a?.readyAt??0,rem=j===3||r?0:Math.max(.001,end-Math.min(predicted,end));
   const pct=j===3?(a?.charge?0:100):a?clamped(100*rem/Math.max(1,d?.cooldown??1),0,100):100;
   const value=pct.toFixed(2)+"%";if(b.style.getPropertyValue("--cool")!==value)b.style.setProperty("--cool",value);
   const text=a?(j===3?(r?"":"Израсх."):(r?"":Math.max(1,Math.ceil(rem-1e-6))+" с")):"";
   if(read.textContent!==text)read.textContent=text;
   const q=pend.get(j);
   if(q&&now-q.sent>2200&&!blocked()){pend.delete(j);b.classList.remove("pending");fail("Заклинание не подтверждено ведущим",j);}
   if(Number(b.dataset.burstUntil)<now){b.classList.remove("burst-ready","burst-cast","burst-accelerate");delete b.dataset.burstUntil;}
  }
  if(selectedSlot!==null&&mouse&&!blocked()&&now-lastAimDraw>32){lastAimDraw=now;drawTarget();}
 }
 function ensureFrame(){if(raf)return;raf=requestAnimationFrame(function frame(now){raf=0;if(!s||!isCurse(s)||bar.hidden)return;renderLocal(now);ensureFrame();});}
 function showDialog(d){if(d.open)return true;if(document.querySelector("#exitPanel[open],#network[open]"))return false;closeAtlas?.();for(const other of document.querySelectorAll("dialog[open]"))if(other!==d)other.close();clearTarget();d.showModal();return true;}
 const draftNames={learn:"Новое заклинание",upgrade:"Улучшение заклинания",ultimate:"Ультимативная сила",legendary:"Легендарное перерождение"};
 function refreshDraft(){
  const d=state()?.draft,p=d?.players?.[seat];if(!d||!draftPending()||!p||!connected||s.sync||!["prep","fight"].includes(s.phase)){if(draftDlg.open)draftDlg.close();draftKey="";return false;}
  if(!showDialog(draftDlg))return true;
  const next=JSON.stringify([d.wave,d.kind,p.cards,p.chosen]);
  if(next!==draftKey){
   const changed=draftKey!=="";draftKey=next;selected=p.chosen??null;pendingUntil=0;
   draftDlg.innerHTML=`<header><i>${iconSvg("hole")}</i><small>Проклятие Бездны · ${d.wave?"После волны "+d.wave:"Начало матча"}</small><h2 id="curse-draft-title">Дар Бездны</h2><p>${draftNames[d.kind]??"Выберите дар"} · одна карточка на игрока</p></header><div class="curse-draft-cards">${(p.cards??[]).map((c,k)=>cardHTML(c,k,selected)).join("")}</div><div class="curse-draft-party"></div><footer><span class="curse-clock"></span><button type="button" data-curse-reroll>Перебросить</button><button type="button" data-curse-confirm class="main">Подтвердить</button></footer><output class="curse-draft-message" role="status"></output>`;
   if(changed)cue("choose");
  }
  const chosen=p.chosen!=null;
  draftDlg.querySelector(".curse-clock").textContent=(s.paused?"Пауза · ":"Осталось ")+remaining(d.deadline,s.elapsed)+" с";
  draftDlg.querySelector(".curse-draft-party").innerHTML=d.players.map((v,j)=>`<span class="${v?.chosen!=null?"yes":""}">${esc(room?.players?.[j]?.name??"P"+(j+1))}: ${v?.chosen!=null?"✓ готов":"выбирает"}</span>`).join("");
  for(const b of draftDlg.querySelectorAll("[data-curse-card]")){b.disabled=chosen||blocked();b.setAttribute("aria-pressed",b.dataset.curseCard===String(selected));}
  const confirm=draftDlg.querySelector("[data-curse-confirm]"),reroll=draftDlg.querySelector("[data-curse-reroll]");
  confirm.disabled=chosen||selected===null||blocked()||performance.now()<pendingUntil;confirm.textContent=chosen?"Выбор сделан":"Подтвердить";
  reroll.hidden=!(["learn","upgrade"].includes(d.kind)&&!chosen);
  reroll.disabled=blocked()||p.rerolls>=SPELL_TUNING.rerollsPerDraft||s.gold[seat]<(p.cost??0)||performance.now()<pendingUntil;
  reroll.textContent="Перебросить · "+(p.cost===0?"бесплатно":fmt(p.cost)+" зол.")+" ("+Math.max(0,SPELL_TUNING.rerollsPerDraft-(p.rerolls??0))+")";
  draftDlg.querySelector(".curse-draft-message").textContent=chosen?"Ожидание отряда. Следующая волна не начнётся до завершения выбора.":"По истечении времени ведущий автоматически выберет карту.";
  return true;
 }
 draftDlg.addEventListener("cancel",e=>e.preventDefault());
 draftDlg.addEventListener("click",e=>{
  const b=e.target.closest("button"),d=state()?.draft;if(!b||b.disabled||!d||blocked())return;
  if(b.hasAttribute("data-curse-card")){selected=b.dataset.curseCard;refreshDraft();cue("choose");return;}
  if(b.hasAttribute("data-curse-confirm")&&selected!=null){pendingUntil=performance.now()+1200;send("cursePick",{card:selected,wave:d.wave});refreshDraft();}
  if(b.hasAttribute("data-curse-reroll")){pendingUntil=performance.now()+1200;send("curseReroll",{wave:d.wave});refreshDraft();}
 });
 function refreshStatus(){
   const c=s.curse?.curse,m=s.curse?.mutations,w=s.w+(s.phase==="prep"?1:0),def=c&&w>=c.start&&w<=c.end?get(CURSES,c?.id):null;
   const suspended=!!def&&!activeCurse(s,w);
   const mut=Object.values(m?.wave===w?m.byBoss??{}:{}).flat().map(id=>label(get(MUTATIONS,id))).filter(Boolean);
   const next=JSON.stringify([c,mut,w,suspended,getLanguage(),marketOpen()?.wave,s.curseEconomy?.deal?.event,s.curseEconomy?.deal?.status]);
   if(next!==statusKey){
    statusKey=next;status.innerHTML=`<span class="curse-mode-tag">✦ ${esc(tr("Проклятие Бездны"))}</span>${def?`<div class="curse-effect" ${suspended?'data-suspended="true"':""}><span class="curse-effect-title"><b>${esc(label(def))}</b><small>${esc(tr("До конца волны {wave}",{wave:c.end}))}</small></span><span class="curse-effect-desc">${esc(desc(def))}</span><small class="curse-effect-kind">${esc(tr(suspended?"Приостановлено во Вратах Бездны":"Отрицательный эффект"))}</small></div>`:""}${mut.length?`<span class="curse-mutation" title="${esc(mut.join(", "))}">Мутации босса: ${esc(mut.join(" · "))}</span>`:""}<button type="button" data-curse-menu title="${esc(tr("Проклятые усиления и артефакты"))}">${esc(tr("Артефакты"))}</button>${dealOpen()?`<button type="button" data-curse-open="deal">Сделка · ${remaining(dealOpen().deadline,s.elapsed)} с</button>`:""}${marketOpen()?`<button type="button" data-curse-open="market">Чёрный рынок</button>`:""}`;
   }
   const dt=status.querySelector("[data-curse-open=deal]");if(dt&&dealOpen())dt.textContent="Сделка · "+remaining(dealOpen().deadline,s.elapsed)+" с";
   if(def&&announceKey!==String(c.start)+":"+c.id){announceKey=String(c.start)+":"+c.id;tell("Проклятие · "+label(def)+" — "+desc(def));}
   for(const a of s.curse?.alerts??[])if(a.id>lastAlert){lastAlert=a.id; if(a.type!=="curse"&&a.name&&a.until>s.elapsed)tell(a.name);}

 }
 function eco(){return s?.curseEconomy;}
 function ownerEconomy(){return eco()?.players?.[seat];}
 function marketOpen(){const m=eco()?.market;return m&&m.until>s.elapsed?m:null;}
 const dealOpen=()=>{const d=eco()?.deal;return d?.status==="pending"?d:null;};
 function tradeAudio(){
  if(economyDlg.open&&mode==="casino")cue("dealer");
  if(economyDlg.open&&mode==="market")cue("shop");
 }
 function openEconomy(tab){if(blocked()||draftPending())return;mode=tab;marketKey="";refreshEconomy(true);tradeAudio();}
 const cta=(txt,attrs)=>`<button type="button" ${attrs}>${txt}</button>`;
 const shopRows=()=>{
  const m=marketOpen();if(!m)return "<p>Чёрный рынок открывается вместе со странствующим торговцем.</p>";
  const bought=new Set(m.bought?.[seat]??[]);
  const free=Object.entries(s.built).filter(([,t])=>t.i===seat&&t.k<7&&!t.curseBoost);
  return `<p>До закрытия: <span data-curse-market-time>${remaining(m.until,s.elapsed)}</span> с · Ваше золото: ${fmt(s.gold[seat])}</p><div class="curse-shop-grid">${m.offers.map(raw=>{
   const o={...raw,price:merchantTalentPrice(s,seat,raw)};
   const tower=o.type==="tower",eligibleTowers=free.filter(([,t])=>o.id!=="magic"||[2,3,4].includes(t.k)),d=tower?get(CURSED_TOWER_BOOSTS,o.id):get(ABYSS_ARTIFACTS,o.id),done=bought.has(o.id);
   return `<article><i>${iconSvg(o.id)}</i><b>${esc(label(d)||o.id)}</b><p>${esc(desc(d))}</p>${tower?`<label>Выберите башню<select data-curse-tower-for="${esc(o.id)}">${eligibleTowers.map(([id,t])=>`<option value="${id}" ${String(id)===String(lastSelectedTower)?"selected":""}>№${Number(id)+1} · ${esc(tr(t.chaos?"Сердце Хаоса":towers[t.k]?.[0]))} · ур.${t.l}</option>`).join("")}</select></label>` :o.id==="book"?`<label>Заклинание<select data-curse-book-spell>${(player()?.normal??[]).map(a=>`<option value="${esc(a.id)}">${esc(label(get(SPELLS,a.id)))}</option>`).join("")}</select></label><label>Параметр<select data-curse-book-param>${ABYSS_KNOWLEDGE.map(k=>`<option value="${esc(k.id)}">${esc(tr(k.name))}</option>`).join("")}</select></label>`:""}${cta(done?"✓ Куплено":"Купить · "+fmt(o.price)+" зол.",`data-curse-purchase="${esc(o.id)}" data-curse-type="${esc(o.type)}" ${blocked()||done||s.gold[seat]<o.price||(tower&&!eligibleTowers.length)||(o.id==="book"&&!player()?.normal?.length)||(!tower&&(ownerEconomy()?.artifacts?.length??0)>=CURSE_ECONOMY.artifactLimit)?"disabled":""}`)}</article>`;
  }).join("")}</div>`;
 };
 function casinoRows(){
  const p=ownerEconomy(),spin=p?.lastSpin,prizes=Array.isArray(CURSE_CASINO.prizes)?CURSE_CASINO.prizes:all(CURSE_CASINO.outcomes??CURSE_CASINO.results??[]);
  const price=CURSE_CASINO.price??CURSE_CASINO.cost??5;
  return `<div class="curse-reel ${spin?.done?"resolved":spin?"rolling":""}">${iconSvg(spin?.done?spin.id:"hole")}<b>${esc((spin?.done?label(get(prizes,spin.id)):spin?"Барабан вращается…":"Грум · Сделка с Бездной"))}</b><p>${esc(spin?.done?(desc(get(prizes,spin.id))+(spin.amount!=null?" · "+fmt(spin.amount):"")):"Результат определяется ведущим.")}</p></div><p>Ваши кристаллы: ${fmt(s.crystals[seat])}. Ультимативные заряды не восстанавливаются.</p><div class="curse-odds">${prizes.map(d=>`<div><span>${esc(label(d))}</span><b>${fmt((d.chance??d.weight??d.probability??0)*(Number(d.chance??d.weight??d.probability??0)<=1?100:1))}%</b></div>`).join("")}</div>${cta("Проклятая прокрутка · "+price+" крист.",`data-curse-spin class="main wide" ${blocked()||s.crystals[seat]<price||p?.pendingSpin||(spin&&s.elapsed<spin.at+CURSE_CASINO.cooldown)?"disabled":""}`)}`;
 }
 function dealRows(){
  const d=dealOpen(),def=get(ABYSS_DEALS,d?.id);if(!d)return "<p>Следующие сделки открываются после 15-й и 25-й волн.</p>";
  const vote=d.votes?.[seat],own=vote!=null;
  return `<header><i>${iconSvg("greed")}</i><h3>${esc(label(def)||d.id)}</h3><p>${esc(desc(def))}</p></header><p>${d.team?"Требуется единогласие отряда":"Персональная сделка"} · <span data-curse-deal-time>${remaining(d.deadline,s.elapsed)}</span> с</p>${d.team?`<div class="curse-draft-party">${room.players.map((p,j)=>`<span>${esc(p.name)}: ${d.votes?.[j]===true?"✓ согласен":d.votes?.[j]===false?"× отказ":"ожидание"}</span>`).join("")}</div>`:""}<footer>${cta("Отказаться",`data-curse-vote="no" ${own||blocked()||!d.eligible?.[seat]?"disabled":""}`)}${cta("Принять жертву",`data-curse-vote="yes" class="main" ${own||blocked()||!d.eligible?.[seat]?"disabled":""}`)}</footer>`;
 }
 function artifactRows(){
  const p=ownerEconomy(),values=p?.artifacts??[];
  return `<h3>Артефакты этого матча</h3><div class="curse-shop-grid">${values.length?values.map(x=>{const d=get(ABYSS_ARTIFACTS,typeof x==="string"?x:x.id);return `<article><i>${iconSvg(d?.id??x)}</i><b>${esc(label(d)||x)}</b><p>${esc(desc(d))}</p></article>`;}).join(""):"<p>Пока нет артефактов. Они действуют до окончания матча.</p>"}</div>`;
 }
 function refreshEconomy(force=false){
  if(!eco()||!s||draftPending()){if(economyDlg.open)economyDlg.close();return;}
  const d=dealOpen();
  if(d&&dealKey!==String(d.event)){
   dealKey=String(d.event);mode="deal";force=!!d.eligible?.[seat];
  }
  if(force&&!showDialog(economyDlg))return;
  if(!economyDlg.open)return;
  const signature=JSON.stringify([mode,eco(),ownerEconomy()?.lastSpin? s.elapsed>=ownerEconomy().lastSpin.at+CURSE_CASINO.cooldown:0,s.gold[seat],s.crystals[seat],s.paused,Object.entries(s.built).map(([i,t])=>[i,t.i,t.cursedBoost,t.curseBoost,t.l])]);
  if(signature!==marketKey){
   const previousChoices=new Map([...economyDlg.querySelectorAll("select")].map(el=>[el.dataset.curseTowerFor??(el.hasAttribute("data-curse-book-spell")?"book-spell":"book-param"),el.value])); lastSelectedTower=economyDlg.querySelector("[data-curse-tower-for]")?.value??lastSelectedTower;marketKey=signature;
   const tabs=[["artifact","Артефакты"],["market","Чёрный рынок"],["casino","Казино"],["deal","Сделки"]];
   economyDlg.innerHTML=`<button class="curse-close" type="button" data-curse-close aria-label="Закрыть">×</button><header><small>Тёмный договор</small><h2>Сделки Бездны</h2></header><nav>${tabs.map(([id,name])=>cta(name,`data-curse-tab="${id}" aria-pressed="${mode===id}"`)).join("")}</nav><section class="curse-economy-content">${mode==="market"?shopRows():mode==="casino"?casinoRows():mode==="deal"?dealRows():artifactRows()}</section>`;
   for(const el of economyDlg.querySelectorAll("select")){const k=el.dataset.curseTowerFor??(el.hasAttribute("data-curse-book-spell")?"book-spell":"book-param");if(previousChoices.has(k)&&[...el.options].some(o=>o.value===previousChoices.get(k)))el.value=previousChoices.get(k);}
  }
   const mt=economyDlg.querySelector("[data-curse-market-time]");if(mt)mt.textContent=remaining(marketOpen()?.until,s.elapsed);
   const dt=economyDlg.querySelector("[data-curse-deal-time]");if(dt)dt.textContent=remaining(dealOpen()?.deadline,s.elapsed);
 }
 economyDlg.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;
  if(b.hasAttribute("data-curse-close"))return economyDlg.close();
  if(b.dataset.curseTab){mode=b.dataset.curseTab;marketKey="";refreshEconomy();tradeAudio();return;}
  if(blocked())return;
  if(b.dataset.cursePurchase){
   const id=b.dataset.cursePurchase,wave=marketOpen()?.wave;
   if(b.dataset.curseType==="tower"){const target=[...economyDlg.querySelectorAll("[data-curse-tower-for]")].find(x=>x.dataset.curseTowerFor===id)?.value;if(target!=null)send("curseTower",{wave,id:Number(target),boost:id,uid:s.built[target]?.uid});}
   else send("abyssArtifact",{wave,id,...(id==="book"?{spellId:economyDlg.querySelector("[data-curse-book-spell]")?.value,param:economyDlg.querySelector("[data-curse-book-param]")?.value}:{})});
  }
  if(b.hasAttribute("data-curse-spin"))send("curseSpin",{order:(ownerEconomy()?.spinOrder??0)+1});
  if(b.dataset.curseVote)send("abyssDealVote",{event:dealOpen()?.event,yes:b.dataset.curseVote==="yes"});
 });
 document.addEventListener("click",e=>{
  const b=e.target.closest("[data-curse-mode],[data-curse-menu],[data-curse-open]");if(!b||b.disabled)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(b.dataset.curseMode){if(seat===0&&room&&!s&&connected)send("mode",{mode:b.dataset.curseMode});return;}
  if(isCurse(s))openEconomy(b.dataset.curseOpen||"artifact");
 },true);
 document.addEventListener("input",e=>{if(e.target.dataset.juiceSetting==="noticeVolume"){const n=Number(e.target.value);if(setJuiceSetting("noticeVolume",n/100)){const out=e.target.parentElement.querySelector("output");if(out)out.textContent=n+"%";}}});
 document.addEventListener("change",e=>{
  const k=e.target.dataset.juiceSetting;
  if(k){const value=e.target.type==="checkbox"?e.target.checked:k==="noticeVolume"?Number(e.target.value)/100:k==="quality"?Number(e.target.value):e.target.value;
   if(setJuiceSetting(k,value)){document.body.dataset.curseFx=curseFXMode();if(k==="noticeVolume"){const o=e.target.parentElement.querySelector("output");if(o)o.textContent=Math.round(value*100)+"%";}}
  }else if(e.target.id==="curseFX"){setJuiceSetting("quality",e.target.value==="off"?0:e.target.value==="reduced"?1:2);document.body.dataset.curseFx=curseFXMode();}
  if(e.target.dataset.curseKey!=null){const keys=keyNames(),j=Number(e.target.dataset.curseKey),k=e.target.value,old=keys.indexOf(k);if(old>=0)keys[old]=keys[j];keys[j]=k;localStorage.valeCurseKeys=JSON.stringify(keys);document.querySelectorAll("[data-curse-key]").forEach(x=>x.value=keys[Number(x.dataset.curseKey)]);barKey="";}
 });
 function ensureTabs(){
  const d=document.querySelector("#vault[open][data-tab=casino] .tabs");if(d&&!d.querySelector("[data-curse-open]"))d.insertAdjacentHTML("beforeend",'<button type="button" data-curse-open="casino">Сделка с Бездной</button>');
  const m=document.querySelector("#merchant-dialog[open] footer");if(m&&!m.querySelector("[data-curse-open]"))m.insertAdjacentHTML("afterbegin",'<button type="button" data-curse-open="market">Чёрный рынок</button>');
 }
 function reset(nextMatch=""){
  clearTarget();if(raf)cancelAnimationFrame(raf);raf=0;pend.clear();prior.clear();localSlots=[];wasConnected=false;routeKey="";routeGeometry=null;barKey=statusKey=draftKey=announceKey=marketKey=dealKey="";lastAlert=lastFx=0;lastReady=[];lastMatch=nextMatch;
  for(const d of [draftDlg,economyDlg])if(d.open)d.close();
  for(const el of [bar,status,announce])el.hidden=true;
  clearTimeout(announceTimeout);
 }
 // Curse, plot counters, and active boosts share a real vertical layout.
 // The match HUD is rebuilt on state changes, so reattach the persistent
 // status node to the new stack without rebuilding its buttons or timers.
 function placeStatus(){
  const land=document.querySelector("#ui .landStats"), boosts=document.querySelector("#ui .effectBar");
  if(!land||!boosts)return;
  let stack=land.parentElement;
  if(!stack.classList.contains("curse-info-stack")){
   stack=document.createElement("div");stack.className="curse-info-stack";
   land.before(stack);stack.append(land,boosts);
  }
  if(status.parentElement!==stack)stack.append(status);
 }
 function update(next,nextRoom,i,online){
  s=next;room=nextRoom;seat=i;connected=online;snapWall=performance.now();snapElapsed=s?.elapsed??0;setCombatJuiceNames(nextRoom?.players);
  if(!online||s?.sync){pend.clear();prior.clear();wasConnected=false;}
  const match=room?.matchId??"";
  if(!isCurse(s)||!["prep","fight"].includes(s?.phase)){if(lastMatch||!bar.hidden)reset();document.body.classList.remove("curse-mode");return;}
  if(match!==lastMatch)reset(match);
  document.body.classList.add("curse-mode");document.body.dataset.curseFx=curseFXMode();
  bar.hidden=status.hidden=false;
  placeStatus();refreshBar();refreshStatus();
  if(blocked()||inOverlay())clearTarget();
  const drafting=refreshDraft();
  if(!drafting)refreshEconomy();
  if(selectedSlot!==null&&mouse)drawTarget();
  ensureTabs();
 }
 return {update,lobby:gameModeCards,settingsHTML,onKey};
}
