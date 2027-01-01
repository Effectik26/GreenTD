import { t as tr, formatNumber, localizeStatic } from "./i18n.mjs";
import {TREE,TREE_MAX_POINTS,treeTalents,treeSpent,rankLock,treeBonuses,readTree,specialization,talentEffectText} from "./talent-tree.mjs";
import {gauge,GEM,XP,MAX,profileStats,loadout,perks} from "./progression.mjs";
import {mapName,orderedMapEntries} from "./map-catalog.mjs";
import { layouts,levels } from "./data.mjs";
import {curseProfileDetails} from "./curse-profile-ui.mjs";
import {achievementRows,achievementSummary,achievementBonuses,achievementCategories} from "./achievements.mjs";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=v=>formatNumber(Number(v??0),{maximumFractionDigits:3});
const pct=v=>Math.min(100,Math.max(0,v));
const thresholds=[0,3,6,10,15,20], tierNames=["I","II","III","IV","V","Финал"];
const branchTag={power:"Урон и наступление",control:"Темп и ослабление",resilience:"Защита и экономика"};
const keys={damage:"Урон башен",speed:"Скорость атаки",crit:"Шанс крит. попадания",critDamage:"Крит. урон",penetration:"Пробитие сопротивления",giant:"Урон по боссам",magic:"Магический урон башен",spellDamage:"Урон обычных заклинаний",execute:"Урон цели ниже 20% HP",destroyer:"Разрушитель",range:"Дальность атаки",slow:"Эффективность замедления",aura:"Эффективность аур",auraRange:"Радиус аур",debuffDuration:"Длительность ослаблений",shred:"Ослабление сопротивления",stunDuration:"Длительность оглушения",spellCooldown:"Перезарядка заклинаний",spellRadius:"Радиус заклинаний",timeLord:"Повелитель времени",build:"Стоимость строительства",gold:"Доход золота",killGold:"Золото за убийства",sell:"Возврат при продаже",disable:"Длительность отключения",throneDamage:"Урон по трону",drop:"Шанс кристаллов фарта",merchantDiscount:"Цены торговца",heal:"Лечение трона",lowHp:"Последняя надежда",guardian:"Хранитель трона",xp:"Опыт",upgrade:"Стоимость улучшения",items:"Шанс предмета казино",discount:"Цена прокрутки",duration:"Длительность усиления",start:"Стартовое золото",fortune:"Шанс бесплатной прокрутки",guard:"Защита трона",ward:"Сопротивление штрафам",legacy:"Опыт и кристаллы уникальности"};
const negative=new Set(["build","upgrade","disable","throneDamage","merchantDiscount","spellCooldown"]);
const special=new Set(["destroyer","timeLord","guardian","lowHp"]);
export const modifierName=k=>tr(keys[k]??k);
export function modifierValue(k,v){
 if(special.has(k))return v?tr("Активно"):"—";
 if(k==="start"||k==="discount")return (k==="start"?"+":"−")+fmt(v);
 if(k==="guard")return fmt(v)+" "+tr("HP / матч");
 return (negative.has(k)?"−":"+")+fmt(v)+(["crit","sell"].includes(k)?" "+tr("п. п."):"%");
}
export function bonusLine(mods){const rows=Object.entries(mods??{}).filter(([,v])=>v);return rows.length?rows.map(([k,v])=>esc(modifierName(k))+" "+esc(modifierValue(k,v))).join(" · "):tr("Нет");}
function effects(t,r,mode){const text=talentEffectText(t,r,mode);if(!r)return esc(tr(text));const m=text.match(/^([+−][\d,.]+)(%| п\. п\.) · (.+)$/);return esc(m?m[1]+(m[2]==="%"?"%":" "+tr("п. п."))+" · "+tr(m[3]):tr(text));}
const iconPath=id=>"/talent-icons/"+esc(id)+".webp";
const lockIcon='<svg viewBox="0 0 24 28" aria-hidden="true"><path fill="#9b9fa5" stroke="#16171b" d="M4 12h16a2 2 0 0 1 2 2v12H2V14a2 2 0 0 1 2-2Z"/><path d="M6 12V7a6 6 0 0 1 12 0v5" stroke="#c4c5c8" stroke-width="3" fill="none"/><path d="M12 17v5" stroke="#29292f" stroke-width="3"/></svg>';
const btn=(a,label,extra="",cls="")=>`<button type="button" class="nt-button ${cls}" data-a="treeAction" data-tree-action="${a}" ${extra}>${tr(label)}</button>`;
export const createTreeView=(tab="talents")=>({tab,category:"all",filter:"all",sort:"progress",mode:"curse",selected:null,presets:false,confirm:false});
function node(t,b,ranks,points,view,ro){
 const cur=ranks[t.id]??0,why=rankLock(ranks,t.id,points),max=cur>=t.maxRank,locked=!!why&&!max&&!cur,available=!why&&!ro&&!max,finish=t.tier===6,
  status=max?"full":cur?"partial":locked?"locked":"available";
 const next=cur<t.maxRank?effects(t,cur+1,view.mode):tr("Максимальный ранг");
 const other=view.mode==="curse"?"classic":"curse", otherName=other==="curse"?"Проклятие Бездны":"Классика";
 return `<div class="nt-node-wrap ${finish?"final":t.tier>=4?"important":""} ${status}">
  <button type="button" data-a="treeAction" data-tree-action="buy" data-tree-id="${esc(t.id)}" class="nt-node ${available?"can-buy":""} ${view.selected===t.id?"inspected":""}" aria-label="${esc(tr("{name}, ранг {current} из {max}",{name:tr(t.name),current:cur,max:t.maxRank}))}" aria-disabled="${!available}">
  <span class="nt-hex"><img draggable="false" alt="" loading="eager" src="${iconPath(t.id)}">${locked?'<span class="nt-lock">'+lockIcon+'</span>':""}${finish?'<span class="nt-capmark"></span>':""}</span><span class="nt-node-name">${esc(tr(t.name))}</span>
  <span class="nt-ranks" aria-hidden="true">${Array.from({length:t.maxRank},(_,i)=>'<i class="'+(i<cur?"filled":"")+'"></i>').join("")}<small>${cur}/${t.maxRank}</small></span></button>
  <div class="nt-tip" role="tooltip"><header><img alt="" src="${iconPath(t.id)}"><div><b>${esc(tr(t.name))}</b><small>${esc(tr(b.name))} · ${tr(tierNames[t.tier-1])} · ${cur}/${t.maxRank}</small></div></header>
  <p>${esc(tr(t.description))}</p>${t.modeNotes?`<p>${esc(tr(t.modeNotes))}</p>`:""}<dl><dt>${tr("Текущий эффект")}</dt><dd>${effects(t,cur,view.mode)}</dd><dt>${tr("Следующий ранг")}</dt><dd>${next}</dd><dt>${tr("{mode}, следующий ранг",{mode:tr(otherName)})}</dt><dd>${cur<t.maxRank?effects(t,cur+1,other):effects(t,cur,other)}</dd></dl>
  <small>${tr("{n} очков в ветке · 1 свободное очко",{n:thresholds[t.tier-1]})}</small><strong class="${available?"ready":""}">${esc(tr(ro?"Таланты меняются до начала матча":max?"Полностью изучен":why.startsWith("Вложите ")?tr("Вложите {n} очков в нижние ярусы ветки",{n:t.requirement}):why||"Нажмите, чтобы изучить следующий ранг"))}</strong></div></div>`;
}
// Cumulative branch gates: each tier merges into a shared point requirement,
// then branches to the next available tier. No individual prerequisite is invented.
function paths(b,spent){
 const y=[0,566,473,380,287,194,74], xs=tier=>tier>=5?[300]:[180,420];
 let lines="";
 for(let tier=1;tier<6;tier++){
   const from=y[tier],to=y[tier+1],mid=(from+to)/2,active=spent>=thresholds[tier];
   const lower=xs(tier),upper=xs(tier+1);
   let d=`M300 ${mid+12} V${mid-12}`;
   if(lower.length===2)d+=` M180 ${from-10} C180 ${mid+35} 245 ${mid+12} 300 ${mid+12} M420 ${from-10} C420 ${mid+35} 355 ${mid+12} 300 ${mid+12}`;
   else d+=` M300 ${from-10} V${mid+12}`;
   if(upper.length===2)d+=` M300 ${mid-12} C245 ${mid-12} 180 ${mid-35} 180 ${to+10} M300 ${mid-12} C355 ${mid-12} 420 ${mid-35} 420 ${to+10}`;
   else d+=` M300 ${mid-12} V${to+10}`;
   lines+=`<g class="nt-energy ${active?"lit":""}"><path class="nt-energy-halo" d="${d}"/><path class="nt-energy-line" d="${d}"/><path class="nt-energy-rune" d="M300 ${mid-5} l5 5 -5 5 -5 -5Z"/></g>`;
 }
 return `<svg class="nt-energy-map" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
}
function branch(b,ranks,points,view,ro){
 const spent=treeSpent(ranks,b.id);
 return `<section class="nt-branch ${esc(b.id)}"><div class="nt-branch-head"><img alt="" src="/talent-ui-clean/herald-${b.id}.webp"><div><h2>${esc(tr(b.name))}</h2><small>${esc(tr(branchTag[b.id]))}</small></div><div class="nt-branch-progress"><b>${spent}<small> / 21</small></b><span><i style="width:${100*spent/21}%"></i></span><small>${tr("Вложено")}</small></div></div><div class="nt-tier-list">${paths(b,spent)}${[6,5,4,3,2,1].map(tier=>`<div class="nt-tier ${spent>=thresholds[tier-1]?"open":""}" data-tier="${tier}"><span class="nt-tier-mark">${tr(tierNames[tier-1])}<small>${tr("{n} оч.",{n:thresholds[tier-1]})}</small></span><div class="nt-tier-nodes">${b.talents.filter(t=>t.tier===tier).map(t=>node(t,b,ranks,points,view,ro)).join("")}</div></div>`).join("")}</div></section>`;
}
function totalPanel(p,view){
 const ranks=readTree(p).ranks, tree=treeBonuses(ranks,view.mode), permanent=achievementBonuses(p);
 const total=perks(loadout(p),view.mode);
 const mods=new Set([...Object.keys(tree),...Object.keys(permanent),...Object.keys(total)]);
 return `<section class="nt-bonuses"><header><h3>Итоговые постоянные характеристики</h3><div class="nt-mode-switch">${btn("mode","Классика",'data-value="classic"',view.mode==="classic"?"selected":"")}${btn("mode","Проклятие",'data-value="curse"',view.mode==="curse"?"selected":"")}</div></header><div class="nt-stat-line nt-stat-head"><span>Характеристика</span><span>${tr("Таланты")}</span><span>${tr("Достижения")}</span><span>Итого</span></div><div class="nt-stat-list">${[...mods].filter(k=>tree[k]||permanent[k]).map(k=>`<div class="nt-stat-line"><span>${esc(modifierName(k))}</span><span>${tree[k]?esc(modifierValue(k,tree[k])):"—"}</span><span>${permanent[k]?esc(modifierValue(k,permanent[k])):"—"}</span><b>${esc(modifierValue(k,total[k]??0))}</b></div>`).join("")||'<p class="nt-muted">Вложите очко таланта или получите награду достижения.</p>'}</div><p class="nt-muted">Предметы, артефакты и временные эффекты матча применяются дополнительно; их множители рассчитывает хост.</p></section>`;
}
function presets(p,view,ro){
 const tree=readTree(p);
 if(!view.presets)return "";
 return `<section class="nt-popover"><header><h3>Пресеты · три бесплатных слота</h3>${btn("presets","Закрыть")}</header>${tree.presets.map((p,i)=>`<div class="nt-preset-row" data-slot="${i}"><label>${tr("Слот {n}",{n:i+1})}<input maxlength="24" aria-label="${tr("Название пресета {n}",{n:i+1})}" value="${esc(p?.name??tr("Билд")+" "+(i+1))}" ${ro?"disabled":""}></label><span>${p?TREE.map(b=>treeSpent(p.ranks,b.id)).join(" / "):tr("Пусто")}${tree.activePreset===i?" "+tr("· активен"):""}</span>${btn("save","Сохранить",`data-slot="${i}" ${ro?"disabled":""}`)}${btn("load","Загрузить",`data-slot="${i}" ${ro||!p?"disabled":""}`)}${btn("delete","Удалить",`data-slot="${i}" ${ro||!p?"disabled":""}`)}</div>`).join("")}</section>`;
}
function treeContent(p,view,ro){
 const tree=readTree(p),ranks=tree.ranks,points=gauge(p.xp).points,spent=treeSpent(ranks),free=Math.max(0,points-spent);
 return `<div class="nt-info">Вкладывайте очки в любую специализацию. Новый ярус открывается по мере развития ветки.${ro?' <b>В матче только просмотр.</b>':""}</div>
 <div class="nt-tree">${TREE.map(b=>branch(b,ranks,points,view,ro)).join("")}</div>
 <footer class="nt-footer"><div class="nt-points"><span class="nt-crystal"></span><div>Свободные очки <small>${tr("Вложено {spent} / {points} · максимум 30",{spent,points}).replace("30",String(TREE_MAX_POINTS))}</small></div><strong>${free}</strong></div>
 <div class="nt-specialization">${specialization(ranks)?esc(tr(TREE.find(b=>b.id===specialization(ranks))?.name)):"Смешанный билд"}<div class="nt-spread">${TREE.map(b=>`<span class="${b.id}"><i></i>${treeSpent(ranks,b.id)}</span>`).join("")}</div></div>
 ${view.confirm?btn("reset","Подтвердить сброс",'', "warn")+btn("cancelReset","Отмена"):btn("askReset","Сбросить",ro||!spent?"disabled":"")}
 ${btn("presets","Пресеты ▾","","purple")}${btn("stats","Бонусы ▾","","purple")}</footer>
 ${view.stats?totalPanel(p,view):""}${presets(p,view,ro)}`;
}
const categoryNames=Object.fromEntries(achievementCategories.map(x=>[x.id,x.name]));
const categoryLabel=k=>tr(categoryNames[k]??k);
const filterNames={all:"Все",claimed:"Получены",earned:"Готовы",progress:"В процессе",none:"Не начаты",near:"Почти выполнены",classic:"Классика",curse:"Проклятие"};
const sortNames={progress:"Прогресс",category:"Категория",rarity:"Редкость"};
const artPath=name=>"/talent-ui-art/"+name+".webp";
const medalName={"Бронзовая":"bronze","Серебряная":"silver","Золотая":"gold","Эпическая":"epic","Легендарная":"legendary"};
const achRatio=r=>r.earned?1:r.goal>0?Math.min(1,Math.max(0,r.current/r.goal)):0;
const achMode=r=>r.mode==="curse"?"Проклятие":r.mode==="classic"?"Классика":"Все режимы";
function achMedal(r){
 const grade=medalName[r.rarity]??"bronze";
 return `<span class="ac-medal ac-${grade}"><img class="ac-medal-icon" alt="" src="/achievement-icons/${esc(r.icon??r.category)}.webp"><img class="ac-medal-frame" alt="" src="${artPath("medal-"+grade)}"></span>`;
}
function achStatus(r){return tr(r.claimed?r.inherited?"Уже получено":"Награда получена":r.earned?"Готово к получению":r.current>0?"В процессе":"Не начато");}
function achReward(r){
 const list=[];
 if(r?.xp)list.push(["progress",fmt(r.xp)+" XP"]);
 if(r?.gems)list.push(["economy",fmt(r.gems)+" "+tr("кр. уникальности")]);
 if(r?.title)list.push(["boss",tr("Титул:")+" "+tr(r.title)]);
 if(r?.frame)list.push(["challenge",tr("Рамка:")+" "+tr(r.frame)]);
 if(r?.badge)list.push(["combat",tr("Знак:")+" "+tr(r.badge)]);
 if(r?.mods&&Object.keys(r.mods).length)list.push(["spell",Object.entries(r.mods).filter(([,v])=>v).map(([k,v])=>modifierName(k)+" "+modifierValue(k,v)).join(" · ")]);
 if(!list.length)list.push(["progress",tr("Отметка профиля")]);
 return list.map(([icon,label])=>`<span class="ac-reward"><img alt="" src="/achievement-icons/${icon}.webp">${esc(label)}</span>`).join("");
}
function achMeter(r){
 return `<div class="ac-meter"><span style="--fill:${pct(100*achRatio(r))}%"></span><img alt="" src="/talent-ui-clean/progress.webp"></div><div class="ac-meter-numbers nt-ach-meter"><b>${fmt(r.current)} / ${fmt(r.goal)}</b><small>${fmt(Math.floor(100*achRatio(r)))}%</small></div>`;
}
const achModIcon=k=>({damage:"might",speed:"quick-strike",crit:"precision",critDamage:"precision",giant:"titan-hunter",range:"long-reach",spellDamage:"mage-fury",build:"economist",gold:"wealth",killGold:"wealth",drop:"luck",guard:"guardian",throneDamage:"guardian",heal:"recovery",start:"wealth",xp:"magic-might",discount:"merchant",merchantDiscount:"merchant",sell:"recycle",upgrade:"economist",items:"luck",fortune:"luck",ward:"defender",slow:"ice-grip",spellCooldown:"chronomancer"}[k]??"defender");
function achBonuses(p,view){
 const tree=treeBonuses(readTree(p).ranks,view.mode), permanent=achievementBonuses(p), total=perks(loadout(p),view.mode);
 const names=[...new Set(["damage","speed","crit","critDamage","gold","throneDamage",...Object.keys(permanent),...Object.keys(tree)])].filter(k=>["damage","speed","crit","critDamage","gold","throneDamage"].includes(k)||tree[k]||permanent[k]);
 return `<div class="ac-section-title">Сила героя</div><div class="ac-modes">${btn("mode","Классика",'data-value="classic"',view.mode==="classic"?"selected":"")}${btn("mode","Проклятие",'data-value="curse"',view.mode==="curse"?"selected":"")}</div><div class="ac-bonus-stack">${names.map(k=>`<div class="ac-bonus"><img alt="" src="${iconPath(achModIcon(k))}"><div><b>${esc(modifierName(k))}</b><small>${tr("Таланты {tree} · Награды {rewards}",{tree:tree[k]?esc(modifierValue(k,tree[k])):"—",rewards:permanent[k]?esc(modifierValue(k,permanent[k])):"—"})}</small></div><strong>${total[k]?esc(modifierValue(k,total[k])):"—"}</strong></div>`).join("")}</div><p class="ac-note">Только постоянные характеристики; временные эффекты применяются хостом во время матча.</p>`;
}
function achCosmetics(sum){
 const groups=[["Титулы",sum.titles,"medal-legendary"],["Рамки портрета",sum.frames,"medal-gold"],["Знаки",sum.badges,"medal-epic"]];
 return `<div class="ac-section-title">Коллекция героя</div>${groups.map(([title,items,medal])=>`<div class="ac-cosmetic"><img alt="" src="${artPath(medal)}"><div><b>${tr(title)} · ${items?.length??0}</b><p>${esc(items?.map(tr).join(" · ")||"Пока не открыты")}</p></div></div>`).join("")}<div class="ac-section-title">Недавние награды</div><p class="ac-note">${esc((sum.recent??[]).slice(0,3).map(x=>tr(typeof x==="string"?x:x.name??x.id??"")).join(" · ")||"Пока нет")}</p>`;
}
function achDetail(sel,sum,ro){
 return sel?`<section class="ac-detail">${achMedal(sel)}<small class="ac-detail-rarity">${esc(tr(sel.rarity))} · ${esc(categoryLabel(sel.category))}</small><h2>${esc(tr(sel.name))}</h2><p>${esc(tr(sel.description))}</p>${achMeter(sel)}<div class="ac-section-title">${tr("Награда")}</div><div class="ac-detail-rewards">${achReward(sel.reward)}</div><p class="ac-status">${esc(achStatus(sel))}</p>${sel.earned&&!sel.claimed?btn("claim","Забрать награду",`data-tree-id="${esc(sel.id)}" ${ro?"disabled":""}`,"purple"):""}<div class="ac-section-title">Постоянные бонусы</div>${Object.entries(sum.mods??{}).filter(([,v])=>v).map(([k,v])=>`<div class="ac-earned-mod"><img alt="" src="${iconPath(achModIcon(k))}"><b>${esc(modifierName(k))}</b><strong>${esc(modifierValue(k,v))}</strong></div>`).join("")||'<p class="ac-note">Боевые бонусы открываются получением наград.</p>'}</section>`:'<p class="ac-empty">Выберите достижение</p>';
}
// Inspecting a record does not alter the collection or its sort/filter,
// progress, rewards or layout. Keep its existing DOM (and keyboard focus).
// Only the selection and side card need changing.
export function refreshAchievementSelection(root,p,view,readOnly=false){
 if(view.tab!=="achievements")return false;
 const list=root.querySelector(".ac-list"),side=root.querySelector(".ac-side-scroll");
 if(!list||!side)return false;
 const prior=list.querySelector('.ac-entry-hit[aria-pressed="true"]');
 const next=[...list.querySelectorAll(".ac-entry-hit")].find(el=>el.dataset.treeId===view.achSelected);
 if(!next)return false;
 if(next===prior)return true;
 const sel=achievementRows(p).find(row=>row.id===view.achSelected);
 if(!sel)return false;
 prior?.setAttribute("aria-pressed","false");
 prior?.closest(".ac-entry")?.classList.remove("chosen");
 next.setAttribute("aria-pressed","true");
 next.closest(".ac-entry")?.classList.add("chosen");
 if(view.achPanel!=="bonuses"){
  const detail=side.querySelector(".ac-detail");
  if(!detail)return false;
  const scroll=side.scrollTop;
  detail.outerHTML=achDetail(sel,achievementSummary(p),readOnly);
  localizeStatic(side.querySelector(".ac-detail"));
  side.scrollTop=scroll;
 }
 return true;
}
function achievementContent(p,view,ro){
 const all=achievementRows(p),sum=achievementSummary(p),cats=achievementCategories.map(x=>x.id);
 let rows=all.filter(r=>(view.category==="all"||r.category===view.category)&&({all:true,claimed:r.claimed,earned:r.earned&&!r.claimed,progress:r.current>0&&!r.earned,none:!r.current&&!r.earned,near:achRatio(r)>=.8&&!r.earned,classic:r.mode==="classic",curse:r.mode==="curse"})[view.filter]);
 rows.sort((a,b)=>view.sort==="category"?categoryLabel(a.category).localeCompare(categoryLabel(b.category),"ru")||a.rank-b.rank:view.sort==="rarity"?({bronze:1,silver:2,gold:3,epic:4,legendary:5}[medalName[b.rarity]]??0)-({bronze:1,silver:2,gold:3,epic:4,legendary:5}[medalName[a.rarity]]??0):achRatio(b)-achRatio(a)||Number(b.earned&&!b.claimed)-Number(a.earned&&!a.claimed)||a.rank-b.rank);
 const claimIds=all.filter(r=>r.earned&&!r.claimed).map(r=>r.id),sel=rows.find(r=>r.id===view.achSelected)??rows[0],cards=view.achLayout==="cards",bonuses=view.achPanel==="bonuses";
 return `<div class="ac-hint">${tr("Летопись подвигов · постоянный прогресс во всех матчах")}${ro?" "+tr("· Только просмотр в матче"):""}</div>
 <div class="ac-layout">
 <aside class="ac-nav"><h2>Летопись</h2><div class="ac-section-title">Категории</div><nav aria-label="Категории достижений">${["all",...cats].map(k=>{const cat=k==="all"?all:all.filter(x=>x.category===k);return `<button type="button" class="ac-cat ${view.category===k?"active":""}" data-a="treeAction" data-tree-action="category" data-value="${esc(k)}" aria-pressed="${view.category===k}"><img alt="" src="/achievement-icons/${k==="all"?"progress":esc(k)}.webp"><span>${k==="all"?"Все достижения":esc(categoryLabel(k))}</span><small>${cat.filter(x=>x.earned).length}/${cat.length}</small></button>`}).join("")}</nav></aside>
 <section class="ac-collection"><header class="ac-collection-head"><div><small>Книга славы</small><h2>${view.category==="all"?"Все достижения":esc(categoryLabel(view.category))}</h2><span>${tr("{current} из {total}",{current:fmt(rows.length),total:fmt(all.length)})}</span></div><div class="ac-layout-switch">${btn("achLayout","Список",'data-value="list" aria-pressed="'+!cards+'"',!cards?"selected":"")}${btn("achLayout","Карточки",'data-value="cards" aria-pressed="'+cards+'"',cards?"selected":"")}</div></header>
 <div class="ac-filters">${Object.entries(filterNames).map(([k,label])=>btn("filter",label,`data-value="${k}" aria-pressed="${view.filter===k}"`,view.filter===k?"selected":"")).join("")}${btn("sort",tr("Сортировка: {value}",{value:tr(sortNames[view.sort])})+" ▾","","ac-sort")}</div>
 <div class="ac-list ${cards?"is-cards":"is-list"}">${rows.map(r=>`<article class="nt-ach-row ac-entry ac-entry-${medalName[r.rarity]??"bronze"} ${r.claimed?"claimed":r.earned?"earned":""} ${sel?.id===r.id?"chosen":""} ${view.claimFlash?.includes(r.id)?"ac-claim-flash":""}"><button type="button" class="ac-entry-hit" data-a="treeAction" data-tree-action="achSelect" data-tree-id="${esc(r.id)}" aria-label="${esc(tr(r.name))}, ${esc(achStatus(r))}" aria-pressed="${sel?.id===r.id}">${achMedal(r)}<div class="ac-entry-text"><small>${esc(tr(r.rarity))} · ${esc(tr(achMode(r)))}</small><h3>${esc(tr(r.name))}</h3><p>${esc(tr(r.description))}</p></div><div class="ac-entry-progress">${achMeter(r)}</div><div class="ac-entry-reward">${achReward(r.reward)}<small class="ac-status">${esc(achStatus(r))}</small></div></button>${r.earned&&!r.claimed?btn("claim","Получить",`data-tree-id="${esc(r.id)}" ${ro?"disabled":""}`,"ac-collect"):""}</article>`).join("")||'<p class="ac-empty">Нет достижений с выбранными параметрами.</p>'}</div></section>
 <aside class="ac-side"><header class="ac-profile-card"><img alt="" src="${artPath("medal-legendary")}"><div><small>Слава защитника</small><h2>${fmt(sum.earned)} <i>/ ${fmt(sum.total)}</i></h2><p>${tr("{n} наград получено",{n:fmt(sum.claimed)})}</p></div></header><div class="ac-overall">${achMeter({current:sum.earned,goal:sum.total,earned:sum.earned>=sum.total})}</div>
 <div class="ac-panel-tabs">${btn("achPanel","Подвиг",'data-value="detail"',!bonuses?"selected":"")}${btn("achPanel","Бонусы",'data-value="bonuses"',bonuses?"selected":"")}</div><div class="ac-side-scroll">
 ${bonuses?achBonuses(p,view):achDetail(sel,sum,ro)}
 ${achCosmetics(sum)}</div></aside></div>
 <footer class="ac-footer"><img alt="" src="${artPath("crystal")}"><div><small>Прогресс летописи</small><strong>${fmt(sum.earned)} / ${fmt(sum.total)}</strong></div><span class="ac-footer-note">Боевые бонусы вступают в силу со следующего матча.</span>${btn("claimAll",tr("Забрать награды ({n})",{n:claimIds.length}),ro||!claimIds.length?"disabled":"","purple")}</footer>`;
}

function overviewContent(p,view,totals){
 const s=profileStats(p),g=gauge(p.xp);
 return `<div class="nt-info">Военная летопись суммирует прогресс обоих режимов. Рекорды отдельных режимов остаются раздельными.</div><div class="nt-overview"><section class="nt-bonuses"><h2>Профиль героя</h2><p>${tr("Уровень {level} / {max}",{level:g.level,max:MAX})}</p><div class="nt-meter"><i style="width:${pct(g.percent)}%"></i></div><p>${g.need?fmt(g.have)+" / "+fmt(g.need)+" XP":"Максимум уровня"}</p><div class="nt-stat-table">${[["Матчи",s.matches],["Победы",s.wins],["Поражения",s.losses],["NPC",s.npc],["Боссы",s.boss],["Волны",s.waves],["Башни",s.built],["Улучшения",s.upgrades],["Золото",s.earned],["Прокрутки",s.spins],["Усиления",s.effects],["Крит. попадания",p.achievements?.stats?.critHits],["Нанесено урона",p.achievements?.stats?.damageDealt],["Заклинания",p.achievements?.stats?.spellCasts],["Элитные NPC",p.achievements?.stats?.eliteKills],["Кристаллы фарта",p.achievements?.stats?.luckEarned],["Врата Бездны",p.achievements?.stats?.abyssClears],["Кооп матчи",p.achievements?.stats?.coopMatches],["Кристаллы уникальности",Math.floor(p.gems/GEM)]].map(([k,v])=>`<div><span>${tr(k)}</span><b>${fmt(v)}</b></div>`).join("")}</div><h3 class="nt-record-title">Рекорды классических карт</h3><table class="nt-record-table"><thead><tr><th>Карта</th>${Object.values(levels).map(d=>"<th>"+esc(tr(d.name))+"</th>").join("")}</tr></thead><tbody>${orderedMapEntries().map(([id,m])=>"<tr><td>"+esc(mapName(id))+"</td>"+Object.keys(levels).map(d=>{const r=p.records?.[id+"."+d];return "<td>"+(r?esc(r.wins+" / "+r.best):"—")+"</td>"}).join("")+"</tr>").join("")}</tbody></table>${curseProfileDetails(p)}${totals?'<h3>'+tr('Текущий матч')+'</h3><p>'+tr('Убийств {kills} · Башен {towers} · Золото {gold}',{kills:fmt(totals.kills),towers:fmt(totals.deployed),gold:fmt(totals.earned)})+'</p>':""}</section>${totalPanel(p,view)}</div>`;
}
export function renderTreeProfile(p,view=createTreeView(),opts={}){
 const ro=!!opts.readOnly,g=gauge(p.xp),tab=view.tab;
 // One-shot animations come from confirmed profile changes, never a blocked click.
 const purchase=view.purchase, pendingClaims=view.pendingClaims??[];
 const selected=purchase&&(readTree(p).ranks[purchase.id]??0)>purchase.rank?purchase.id:null;
 const claimFlash=pendingClaims.filter(id=>p.achievements?.claimed?.includes(id)).slice(0,4);
 view.purchase=null;view.pendingClaims=null;
 view={...view,selected,claimFlash};
 return `<main class="nt-profile nt-v9 ${ro?"read-only":""} nt-tab-${tab}"><div class="nt-plinth"><span class="nt-crystal"></span><b>VOIDWARD TD</b><small>${tr("Уровень")} ${g.level} · ${fmt(Math.floor(p.gems/GEM))} ${tr("кр. уник.")}</small></div>
 <header class="nt-head"><div><h1>${tr(tab==="achievements"?"Достижения":tab==="overview"?"Профиль":"Таланты")}</h1></div><nav>${[["overview","Профиль"],["talents","Таланты"],["achievements","Достижения"]].map(([id,label])=>btn("tab",label,`data-value="${id}" aria-pressed="${tab===id}"`,tab===id?"selected":"")).join("")}</nav>
 <div class="nt-head-actions">${ro?'<b data-no-i18n>'+esc(p.name)+'</b><button class="nt-button" data-a="profileMatchClose">'+tr("В матч · Esc")+'</button>':`<label><input id="heroName" aria-label="${tr("Имя игрока")}" maxlength="16" value="${esc(p.name)}"></label><button class="nt-button" data-a="saveName">${tr("Сохранить имя")}</button><button class="nt-button" data-a="book">${tr("Атлас")}</button><button class="nt-button" data-a="return">${tr("Назад · Esc")}</button>`}</div></header>
 ${tab==="talents"?treeContent(p,view,ro):tab==="achievements"?achievementContent(p,view,ro):overviewContent(p,view,opts.totals)}
 </main>`;
}
// Reconcile the mounted talent profile, not its backdrop/image layers. The
// generated markup is the same authoritative render used for a fresh screen.
// Template contents are inert until inserted; unchanged images never reload.
function talentDomKey(n){
 if(n.nodeType!==1)return "";
 if(n.hasAttribute("data-tree-id"))return "talent:"+n.getAttribute("data-tree-id");
 if(n.hasAttribute("data-tree-action"))return "action:"+n.getAttribute("data-tree-action")+":"+(n.getAttribute("data-value")??"")+":"+(n.getAttribute("data-slot")??"");
 if(n.id)return "id:"+n.id;
 for(const k of ["nt-lock","nt-capmark","nt-info","nt-tree","nt-footer","nt-bonuses","nt-popover"])
   if(n.classList.contains(k))return k;
 return "";
}
function sameTalentNode(a,b){
 if(!a||!b||a.nodeType!==b.nodeType)return false;
 return a.nodeType!==1||(a.localName===b.localName&&a.namespaceURI===b.namespaceURI&&talentDomKey(a)===talentDomKey(b));
}
function patchTalentNode(live,fresh){
 if(live.nodeType!==1){if(live.nodeValue!==fresh.nodeValue)live.nodeValue=fresh.nodeValue;return;}
 for(const a of [...live.attributes])if(!fresh.hasAttributeNS(a.namespaceURI,a.localName))live.removeAttributeNS(a.namespaceURI,a.localName);
 for(const a of fresh.attributes)if(live.getAttributeNS(a.namespaceURI,a.localName)!==a.value)live.setAttributeNS(a.namespaceURI,a.name,a.value);
 let current=live.firstChild;
 for(const target of fresh.childNodes){
   // Lock and cap markers are the only variable children inside a node;
   // keep the icon, rank diamonds, button, tooltip and SVG path identities.
   if(!sameTalentNode(current,target)){
     if(sameTalentNode(current?.nextSibling,target)){const old=current;current=current.nextSibling;old.remove();}
     else{live.insertBefore(target.cloneNode(true),current);continue;}
   }
   patchTalentNode(current,target);
   current=current.nextSibling;
 }
 while(current){const next=current.nextSibling;current.remove();current=next;}
}
export function refreshTalentProfile(root,markup){
 const live=root.querySelector(".nt-profile.nt-tab-talents");
 if(!live)return false;
 const tpl=document.createElement("template");tpl.innerHTML=markup;
 const fresh=tpl.content.querySelector(".nt-profile.nt-tab-talents");
 if(!fresh||live.classList.contains("read-only")!==fresh.classList.contains("read-only"))return false;
 // Compare already-localized strings; otherwise every non-Russian receipt
 // would write Russian and then translate the unchanged elements again.
 localizeStatic(fresh);
 patchTalentNode(live,fresh);
 return true;
}
export function handleTreeAction(target,p,view,readOnly=false){
 const b=target?.closest?.("[data-tree-action]");if(!b)return null;
 const a=b.dataset.treeAction,v=b.dataset.value,id=b.dataset.treeId,slot=Number(b.dataset.slot);
 const repaint={op:null};
 if(a==="achLayout"){view.achLayout=v==="cards"?"cards":"list";return repaint;}
 if(a==="achSelect"){view.achSelected=id;return repaint;}
 if(a==="achPanel"){view.achPanel=v==="bonuses"?"bonuses":"detail";return repaint;}
 if(a==="tab"){if(["overview","talents","achievements"].includes(v))view.tab=v;view.confirm=false;return repaint;}
 if(a==="category"){view.category=v;return repaint;}if(a==="filter"){view.filter=v;return repaint;}
 if(a==="sort"){const list=Object.keys(sortNames);view.sort=list[(list.indexOf(view.sort)+1)%list.length];return repaint;}
 if(a==="mode"){if(["classic","curse"].includes(v))view.mode=v;return repaint;}
 if(a==="presets"){view.presets=!view.presets;return repaint;}if(a==="stats"){view.stats=!view.stats;return repaint;}
 if(a==="cancelReset"){view.confirm=false;return repaint;}
 if(readOnly)return null;
 if(a==="askReset"){view.confirm=true;return repaint;}
 if(a==="reset"){view.confirm=false;view.selected=null;return {op:"treeReset",arg:true};}
 if(a==="buy"){const tree=readTree(p);if(rankLock(tree.ranks,id,gauge(p.xp).points))return null;view.purchase={id,rank:tree.ranks[id]??0};return {op:"treeBuy",arg:id};}
 if(a==="save"){const name=b.closest(".nt-preset-row")?.querySelector("input")?.value??"Билд "+(slot+1);return {op:"treeSave",arg:{slot,name}};}
 if(a==="load")return {op:"treeLoad",arg:slot};
 if(a==="delete")return {op:"treeDelete",arg:slot};
 if(a==="claim"){view.pendingClaims=[id];return {op:"achievementClaim",arg:[id]};}
 if(a==="claimAll"){const ids=achievementRows(p).filter(r=>r.earned&&!r.claimed).map(r=>r.id);view.pendingClaims=ids;return {op:"achievementClaim",arg:ids};}
 return null;
}
