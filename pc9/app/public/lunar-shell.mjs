import {chaosHint} from "./chaos-ui.mjs";
import { matchWaves } from "./playtest.mjs";
import { t as tr, formatNumber } from "./i18n.mjs";
import { trainingName } from "./training-ui.mjs";
import { mapName } from "./map-catalog.mjs";
import { lunarIcon as icon, title } from "./lunar-art.mjs";
import { gauge } from "./progression.mjs";
import { displayThroneHp } from "./talent-resilience.mjs";
import { layouts, isOpen, slotOf, strideOf, towers } from "./data.mjs";
import { buildAdvice, evolution } from "./build-advice.mjs";
import { amethystTowerPortrait as portrait } from "./amethyst-variants.mjs";
import { stats } from "./defense.mjs";
import { names } from "./tower-names.mjs";
import { dial } from "./sky-ui.mjs";
import { ribbon } from "./wave-ui.mjs";
import { channels, volume, soundOn } from "./sound.mjs";

const sep='<i class="sep"></i>';
const fmt=n=>formatNumber(n);
const commands=[
 ["matchProfile","shield","Профиль","P"],["matchTalents","star","Таланты","T"],
 ["bag","bag","Сумка","B"],["construct","tower","Строительство","C"]
];
export function shell(s,i,w,lan){
 const day=dial(s,i);
 const waveLabel=s.abyss?.status==="active"?tr("Врата бездны"):tr("Волна")+" "+w+" / "+(matchWaves(s));
 const wave=ribbon(s,w).replace("<b>",icon("flag")+waveLabel+'<div class="forecast"><b>').replace("</button>","</div></button>");
 return `<div class="moonHUD">
 <header class="top">
 <div class="ribbon">
 <span class="group" id="core-score" title="${tr("Прочность цитадели")}">${icon("heart")}${displayThroneHp(s.hp)} / ${displayThroneHp(s.maxHp)}</span>${sep}
 <button class="group gold" data-a="${s.n>1?"give":"bag"}" title="${tr(s.n>1?"Передать золото · G":"Золото · Открыть сумку")}">${icon("coin")}<span class="balanceGold"></span></button>${sep}
 <button class="group violet" data-a="casino" title="${tr("Кристаллы фарта · Огр · R")}">${icon("crystal")}${s.crystals[i]}</button></div>
 ${day.replace('class="solar ','class="ribbon mid solar ')}
 <div class="ribbon">${wave}${sep}<button data-a="fieldSettings" title="${tr("Настройки матча")}" aria-label="${tr("Настройки матча")}">${icon("settings")}</button></div>
 </header>
 <button class="mini" data-a="matchProfile" aria-label="${tr("Открыть профиль")}"><i></i><span><strong></strong><small></small><em></em></span></button>
 <nav class="dock" aria-label="${tr("Командная панель")}">${commands.map(([k,ic,label,key])=>`<button data-a="${k}" class="${k==='matchProfile'?'profileLive':''}" title="${tr(label)} · ${key}">${icon(ic)}${tr(label)}<kbd>${key}</kbd></button>`).join(sep)}</nav>
 <button class="mapname atlas-match-trigger" data-a="book" title="${tr("Открыть Атлас мира")}">${s.training?trainingName():mapName(s.map)}<span>${lan?`${tr("Кооператив")} · ${tr(s.n===1?"1 игрок":"{n} игрока",{n:s.n})}`:tr("Одиночная игра")}</span></button>
 </div>`;
}
export function updateCompact(ui,account){
 const el=ui.querySelector(".mini");
 if(!el||el.dataset.value===account.xp+":"+account.name)return;
 el.dataset.value=account.xp+":"+account.name;
 const g=gauge(account.xp);
 el.querySelector("strong").textContent=account.name;
 el.querySelector("small").textContent=tr("Ур.")+" "+g.level;
 el.querySelector("em").style.setProperty("--amount",g.percent+"%");
 el.title=account.name+" · "+(g.need?fmt(g.have)+" / "+fmt(g.need)+" XP":tr("Максимальный уровень"));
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
 const buttons=towers.map(([name],j)=>`<button class="build" title="${tr(towers[j][0])}" data-a="previewTower" data-j="${j}" aria-pressed="${k===j}">
 <kbd>${keys[j]}</kbd><img src="${portrait({k:j})}" alt=""><strong class="towerName">${tr(names[j])}</strong>
 <span class="${s.gold[i]<fee(j)?"costly":""}">${icon("coin")}${fee(j)}${j===7?"+":""}</span></button>`).join("");
 return `<section class="commands forgeWindow" aria-label="${tr("Строительство")}">
 ${ornaments}<button class="lunarClose" data-a="close" aria-label="${tr("Закрыть")}"><svg><use href="#lunar-close"/></svg></button>
 ${title(tr("Строительство"),"tower")}
 <div class="forgeCols"><div class="choices">${buttons}</div>
 <div class="rightWing"><div class="plotHead"><select aria-label="${tr("Участок строительства")}" id="forgePlot">${plots.map(n=>`<option value="${n}" ${id===n?"selected":""}>${tr("Участок")} ${slotOf(n,s.map)+1}</option>`).join("")}</select>
 <span>${icon("coin")}${fmt(s.gold[i])}</span></div>
 <div class="inspection">${inspect(s,i,k,fee(k))}</div>
 <button data-a="close" class="plotBack">${tr("Выбрать участок на карте")}</button></div></div></section>`;
}
export function inspect(s,i,k,cost){
 const price=cost>s.gold[i]?tr("Не хватает")+" "+(cost-s.gold[i])+" "+tr("зол."):k===7?tr("Выбрать ауру"):tr("Построить за")+" "+cost+" "+tr("зол.");
 const base=stats({k,l:1});
 return `<div class="sample"><img alt="" src="${portrait({k})}"><div><h3>${tr(names[k])}</h3>${tr(towers[k][5])}</div></div>
 <div class="power">${base.power?tr("Урон")+"　"+base.power+"　　 "+tr("Дальность")+"　"+fmt(base.range):k===7?tr("Девять аур на выбор"):tr("Доход за волну")+"　"+base.income}</div>
 <div class="targets">${k===3&&!s.training?'<b class="chaosHint">✦ '+chaosHint(s)+'</b>':tr(buildAdvice[k][1])}</div>${evolution(k,!s.training)}
 <button class="forgeBuy" data-a="build" data-j="${k}" ${cost>s.gold[i]?"disabled":""}>${price}</button>`;
}
export const ornaments=`<svg class="diadem"><use href="#lunar-diadem"/></svg>`+["nw","ne","sw","se"].map(c=>`<svg class="gilt ${c}"><use href="#lunar-filigree"/></svg>`).join("");
export function controls(s,advanced=""){
 return ornaments+`<button class="lunarClose" data-action="dismiss" aria-label="${tr("Закрыть")}"><svg><use href="#lunar-close"/></svg></button>
 ${title(tr("Настройки матча"),"settings")}
 <div class="fieldSettingsBody" tabindex="0" role="region" aria-label="${tr("Параметры звука и боевых эффектов")}"><div class="switches">${Object.keys(channels).map(k=>`<label>${tr(channels[k])} <input type="range" data-mix="${k}" min="0" max="100" value="${volume(k)}"><output>${volume(k)}%</output></label>`).join("")}</div>${advanced}</div>
 <div class="fieldButtons"><button data-action="sound">${tr("Звук")} · ${tr(soundOn()?"вкл":"выкл")}</button><button data-action="pause" ${s.sync?"disabled":""}>${tr(s.paused?"Продолжить":"Пауза")}</button><button data-action="book">${tr("Атлас мира")}</button><button data-action="exit">${tr("Выйти")}</button></div>`;
}
