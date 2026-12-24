import { mapName } from "./map-catalog.mjs";
import { lunarIcon as icon, title } from "./lunar-art.mjs";
import { gauge } from "./progression.mjs";
import { displayThroneHp } from "./talent-resilience.mjs";
import { layouts, isOpen, slotOf, strideOf, towers } from "./data.mjs";
import { buildAdvice, evolution } from "./build-advice.mjs";
import { amethystTowerPortrait as portrait } from "./amethyst-variants.mjs";
import { stats } from "./defense.mjs";
import { dial } from "./sky-ui.mjs";
import { ribbon } from "./wave-ui.mjs";
import { channels, volume, soundOn } from "./sound.mjs";

const sep='<i class="sep"></i>';
const fmt=n=>n.toLocaleString('ru');
const commands=[
 ["matchProfile","shield","Профиль","P"],["matchTalents","star","Таланты","T"],
 ["bag","bag","Сумка","B"],["construct","tower","Строительство","C"]
];
export function shell(s,i,w,lan){
 const day=dial(s,i);
 const waveLabel=s.abyss?.status==="active"?"Врата бездны":"Волна "+w+" / 40";
 const wave=ribbon(s,w).replace("<b>",icon("flag")+waveLabel+'<div class="forecast"><b>').replace("</button>","</div></button>");
 return `<div class="moonHUD">
 <header class="top">
 <div class="ribbon">
 <span class="group" id="core-score" title="Прочность цитадели">${icon("heart")}${displayThroneHp(s.hp)} / ${displayThroneHp(s.maxHp)}</span>${sep}
 <button class="group gold" data-a="${s.n>1?"give":"bag"}" title="${s.n>1?"Передать золото · G":"Золото · Открыть сумку"}">${icon("coin")}<span class="balanceGold"></span></button>${sep}
 <button class="group violet" data-a="casino" title="Кристаллы фарта · Огр · R">${icon("crystal")}${s.crystals[i]}</button></div>
 ${day.replace('class="solar ','class="ribbon mid solar ')}
 <div class="ribbon">${wave}${sep}<button data-a="fieldSettings" title="Настройки матча" aria-label="Настройки матча">${icon("settings")}</button></div>
 </header>
 <button class="mini" data-a="matchProfile" aria-label="Открыть профиль"><i></i><span><strong></strong><small></small><em></em></span></button>
 <nav class="dock" aria-label="Командная панель">${commands.map(([k,ic,label,key])=>`<button data-a="${k}" class="${k==='matchProfile'?'profileLive':''}" title="${label} · ${key}">${icon(ic)}${label}<kbd>${key}</kbd></button>`).join(sep)}</nav>
 <button class="mapname atlas-match-trigger" data-a="book" title="Открыть Атлас мира">${mapName(s.map)}<span>${lan?`Кооператив · ${s.n} ${s.n===1?"игрок":"игрока"}`:"Одиночная игра"}</span></button>
 </div>`;
}
export function updateCompact(ui,account){
 const el=ui.querySelector(".mini");
 if(!el||el.dataset.value===account.xp+":"+account.name)return;
 el.dataset.value=account.xp+":"+account.name;
 const g=gauge(account.xp);
 el.querySelector("strong").textContent=account.name;
 el.querySelector("small").textContent="Ур. "+g.level;
 el.querySelector("em").style.setProperty("--amount",g.percent+"%");
 el.title=account.name+" · "+(g.need?fmt(g.have)+" / "+fmt(g.need)+" XP":"Максимальный уровень");
}
export function fit(){
 document.documentElement.style.setProperty("--fit",Math.min(innerWidth/1480,innerHeight/864,1.8));
}
export function sites(s,i){
 const base=s.gates[i]*strideOf(s.map);
 return layouts[s.map].pads[s.gates[i]].map((_,k)=>base+k).filter(n=>!s.built[n]);
}
export function forge(s,i,id,keys,fee,k){
 const plots=sites(s,i).filter(n=>isOpen(s,n));
 const buttons=towers.map(([name],j)=>`<button class="build" data-a="previewTower" data-j="${j}" aria-pressed="${k===j}">
 <kbd>${keys[j]}</kbd><img src="${portrait({k:j})}" alt="">${name}
 <span class="${s.gold[i]<fee(j)?"costly":""}">${icon("coin")}${fee(j)}${j===7?"+":""}</span></button>`).join("");
 return `<section class="commands forgeWindow" aria-label="Строительство">
 ${ornaments}<button class="lunarClose" data-a="close" aria-label="Закрыть"><svg><use href="#lunar-close"/></svg></button>
 ${title("Строительство","tower")}
 <div class="forgeCols"><div class="choices">${buttons}</div>
 <div class="rightWing"><div class="plotHead"><select aria-label="Участок строительства" id="forgePlot">${plots.map(n=>`<option value="${n}" ${id===n?"selected":""}>Участок ${slotOf(n,s.map)+1}</option>`).join("")}</select>
 <span>${icon("coin")}${fmt(s.gold[i])}</span></div>
 <div class="inspection">${inspect(s,i,k,fee(k))}</div>
 <button data-a="close" class="plotBack">Выбрать участок на карте</button></div></div></section>`;
}
export function inspect(s,i,k,cost){
 const price=cost>s.gold[i]?"Не хватает "+(cost-s.gold[i])+" зол.":k===7?"Выбрать ауру":"Построить за "+cost+" зол.";
 const base=stats({k,l:1});
 return `<div class="sample"><img alt="" src="${portrait({k})}"><div><h3>${towers[k][0]}</h3>${towers[k][5]}</div></div>
 <div class="power">${base.power?"Урон　"+base.power+"　　 Дальность　"+fmt(base.range):k===7?"Девять аур на выбор":"Доход за волну　"+base.income}</div>
 <div class="targets">${buildAdvice[k][1]}</div>${evolution(k)}
 <button class="forgeBuy" data-a="build" data-j="${k}" ${cost>s.gold[i]?"disabled":""}>${price}</button>`;
}
export const ornaments=`<svg class="diadem"><use href="#lunar-diadem"/></svg>`+["nw","ne","sw","se"].map(c=>`<svg class="gilt ${c}"><use href="#lunar-filigree"/></svg>`).join("");
export function controls(s,advanced=""){
 return ornaments+`<button class="lunarClose" data-action="dismiss" aria-label="Закрыть"><svg><use href="#lunar-close"/></svg></button>
 ${title("Настройки матча","settings")}
 <div class="fieldSettingsBody" tabindex="0" role="region" aria-label="Параметры звука и боевых эффектов"><div class="switches">${Object.keys(channels).map(k=>`<label>${channels[k]} <input type="range" data-mix="${k}" min="0" max="100" value="${volume(k)}"><output>${volume(k)}%</output></label>`).join("")}</div>${advanced}</div>
 <div class="fieldButtons"><button data-action="sound">Звук · ${soundOn()?"вкл":"выкл"}</button><button data-action="pause" ${s.sync?"disabled":""}>${s.paused?"Продолжить":"Пауза"}</button><button data-action="book">Атлас мира</button><button data-action="exit">Выйти</button></div>`;
}
