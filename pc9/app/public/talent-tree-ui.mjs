import {TREE,treeTalents,treeSpent,rankLock,treeBonuses,readTree,specialization,talentEffectText} from "./talent-tree.mjs";
import {gauge,GEM,XP,MAX,profileStats,loadout,perks} from "./progression.mjs";
import { layouts,levels } from "./data.mjs";
import {curseProfileDetails} from "./curse-profile-ui.mjs";
import {achievementRows,achievementSummary,achievementBonuses,achievementCategories} from "./achievements.mjs";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=v=>Number(v??0).toLocaleString("ru-RU",{maximumFractionDigits:3});
const pct=v=>Math.min(100,Math.max(0,v));
const thresholds=[0,3,6,10,15,20], tierNames=["I","II","III","IV","V","Финал"];
const branchIcon={power:"might",control:"chronomancer",resilience:"defender"};
const keys={damage:"Урон башен",speed:"Скорость атаки",crit:"Шанс крит. попадания",critDamage:"Крит. урон",penetration:"Пробитие сопротивления",giant:"Урон по боссам",magic:"Магический урон башен",spellDamage:"Урон обычных заклинаний",execute:"Урон цели ниже 20% HP",destroyer:"Разрушитель",range:"Дальность атаки",slow:"Эффективность замедления",aura:"Эффективность аур",auraRange:"Радиус аур",debuffDuration:"Длительность ослаблений",shred:"Ослабление сопротивления",stunDuration:"Длительность оглушения",spellCooldown:"Перезарядка заклинаний",spellRadius:"Радиус заклинаний",timeLord:"Повелитель времени",build:"Стоимость строительства",gold:"Доход золота",killGold:"Золото за убийства",sell:"Возврат при продаже",disable:"Длительность отключения",throneDamage:"Урон по трону",drop:"Шанс кристаллов фарта",merchantDiscount:"Цены торговца",heal:"Лечение трона",lowHp:"Последняя надежда",guardian:"Хранитель трона",xp:"Опыт",upgrade:"Стоимость улучшения",items:"Шанс предмета казино",discount:"Цена прокрутки",duration:"Длительность усиления",start:"Стартовое золото",fortune:"Шанс бесплатной прокрутки",guard:"Защита трона",ward:"Сопротивление штрафам",legacy:"Опыт и кристаллы уникальности"};
const negative=new Set(["build","upgrade","disable","throneDamage","merchantDiscount","spellCooldown"]);
const special=new Set(["destroyer","timeLord","guardian","lowHp"]);
export const modifierName=k=>keys[k]??k;
export function modifierValue(k,v){
 if(special.has(k))return v?"Активно":"—";
 if(k==="start"||k==="discount")return (k==="start"?"+":"−")+fmt(v);
 if(k==="guard")return fmt(v)+" HP / матч";
 return (negative.has(k)?"−":"+")+fmt(v)+(["crit","sell"].includes(k)?" п. п.":"%");
}
export function bonusLine(mods){const rows=Object.entries(mods??{}).filter(([,v])=>v);return rows.length?rows.map(([k,v])=>esc(modifierName(k))+" "+esc(modifierValue(k,v))).join(" · "):"Нет";}
function effects(t,r,mode){return esc(talentEffectText(t,r,mode));}
const iconPath=id=>"/talent-icons/"+esc(id)+".webp";
const lockIcon='<svg viewBox="0 0 24 28" aria-hidden="true"><path fill="#9b9fa5" stroke="#16171b" d="M4 12h16a2 2 0 0 1 2 2v12H2V14a2 2 0 0 1 2-2Z"/><path d="M6 12V7a6 6 0 0 1 12 0v5" stroke="#c4c5c8" stroke-width="3" fill="none"/><path d="M12 17v5" stroke="#29292f" stroke-width="3"/></svg>';
const btn=(a,label,extra="",cls="")=>`<button type="button" class="nt-button ${cls}" data-a="treeAction" data-tree-action="${a}" ${extra}>${label}</button>`;
export const createTreeView=(tab="talents")=>({tab,category:"all",filter:"all",sort:"progress",mode:"curse",selected:null,presets:false,confirm:false});
function node(t,b,ranks,points,view,ro){
 const cur=ranks[t.id]??0,why=rankLock(ranks,t.id,points),max=cur>=t.maxRank,locked=!!why&&!max&&!cur,available=!why&&!ro&&!max,finish=t.tier===6,
  status=max?"full":cur?"partial":locked?"locked":"available";
 const next=cur<t.maxRank?effects(t,cur+1,view.mode):"Максимальный ранг";
 const other=view.mode==="curse"?"classic":"curse", otherName=other==="curse"?"Проклятие Бездны":"Классика";
 return `<div class="nt-node-wrap ${finish?"final":""} ${status}">
  <button type="button" data-a="treeAction" data-tree-action="buy" data-tree-id="${esc(t.id)}" class="nt-node ${available?"can-buy":""} ${view.selected===t.id?"inspected":""}" aria-label="${esc(t.name)}, ранг ${cur} из ${t.maxRank}" aria-disabled="${!available}">
  <span class="nt-hex"><img draggable="false" alt="" loading="eager" src="${iconPath(t.id)}">${locked?'<span class="nt-lock">'+lockIcon+'</span>':""}${finish?'<span class="nt-capmark">✦</span>':""}</span><span class="nt-node-name">${esc(t.name)}</span>
  <span class="nt-ranks" aria-hidden="true">${Array.from({length:t.maxRank},(_,i)=>'<i class="'+(i<cur?"filled":"")+'"></i>').join("")}<small>${cur}/${t.maxRank}</small></span></button>
  <div class="nt-tip" role="tooltip"><header><img alt="" src="${iconPath(t.id)}"><div><b>${esc(t.name)}</b><small>${esc(b.name)} · ${tierNames[t.tier-1]} · ${cur}/${t.maxRank}</small></div></header>
  <p>${esc(t.description)}</p>${t.modeNotes?`<p>${esc(t.modeNotes)}</p>`:""}<dl><dt>Текущий эффект</dt><dd>${effects(t,cur,view.mode)}</dd><dt>Следующий ранг</dt><dd>${next}</dd><dt>${otherName}, следующий ранг</dt><dd>${cur<t.maxRank?effects(t,cur+1,other):effects(t,cur,other)}</dd></dl>
  <small>${thresholds[t.tier-1]} очков в ветке · 1 свободное очко</small><strong class="${available?"ready":""}">${esc(ro?"Таланты меняются до начала матча":max?"Полностью изучен":why||"Нажмите, чтобы изучить следующий ранг")}</strong></div></div>`;
}
function branch(b,ranks,points,view,ro){
 const spent=treeSpent(ranks,b.id);
 return `<section class="nt-branch ${esc(b.id)}"><div class="nt-branch-head"><img alt="" src="${iconPath(branchIcon[b.id])}"><h2>${esc(b.name)}</h2><b>${spent}/21</b></div><div class="nt-rail"></div><div class="nt-tier-list">${[6,5,4,3,2,1].map(tier=>`<div class="nt-tier ${spent>=thresholds[tier-1]?"open":""}" data-tier="${tier}"><span class="nt-tier-mark">${tierNames[tier-1]}<small>${thresholds[tier-1]} оч.</small></span><div class="nt-tier-nodes">${b.talents.filter(t=>t.tier===tier).map(t=>node(t,b,ranks,points,view,ro)).join("")}</div></div>`).join("")}</div></section>`;
}
function totalPanel(p,view){
 const ranks=readTree(p).ranks, tree=treeBonuses(ranks,view.mode), permanent=achievementBonuses(p);
 const total=perks(loadout(p),view.mode);
 const mods=new Set([...Object.keys(tree),...Object.keys(permanent),...Object.keys(total)]);
 return `<section class="nt-bonuses"><header><h3>Итоговые постоянные характеристики</h3><div class="nt-mode-switch">${btn("mode","Классика",'data-value="classic"',view.mode==="classic"?"selected":"")}${btn("mode","Проклятие",'data-value="curse"',view.mode==="curse"?"selected":"")}</div></header><div class="nt-stat-line nt-stat-head"><span>Характеристика</span><span>Таланты</span><span>Достижения</span><span>Итого</span></div><div class="nt-stat-list">${[...mods].filter(k=>tree[k]||permanent[k]).map(k=>`<div class="nt-stat-line"><span>${esc(modifierName(k))}</span><span>${tree[k]?esc(modifierValue(k,tree[k])):"—"}</span><span>${permanent[k]?esc(modifierValue(k,permanent[k])):"—"}</span><b>${esc(modifierValue(k,total[k]??0))}</b></div>`).join("")||'<p class="nt-muted">Вложите очко таланта или получите награду достижения.</p>'}</div><p class="nt-muted">Предметы, артефакты и временные эффекты матча применяются дополнительно; их множители рассчитывает хост.</p></section>`;
}
function presets(p,view,ro){
 const tree=readTree(p);
 if(!view.presets)return "";
 return `<section class="nt-popover"><header><h3>Пресеты · три бесплатных слота</h3>${btn("presets","Закрыть")}</header>${tree.presets.map((p,i)=>`<div class="nt-preset-row" data-slot="${i}"><label>Слот ${i+1}<input maxlength="24" aria-label="Название пресета ${i+1}" value="${esc(p?.name??"Билд "+(i+1))}" ${ro?"disabled":""}></label><span>${p?TREE.map(b=>treeSpent(p.ranks,b.id)).join(" / "):"Пусто"}${tree.activePreset===i?" · активен":""}</span>${btn("save","Сохранить",`data-slot="${i}" ${ro?"disabled":""}`)}${btn("load","Загрузить",`data-slot="${i}" ${ro||!p?"disabled":""}`)}${btn("delete","Удалить",`data-slot="${i}" ${ro||!p?"disabled":""}`)}</div>`).join("")}</section>`;
}
function treeContent(p,view,ro){
 const tree=readTree(p),ranks=tree.ranks,points=gauge(p.xp).points,spent=treeSpent(ranks),free=Math.max(0,points-spent);
 return `<div class="nt-info">Очки талантов — свободная специализация. Достижения — постоянные награды за игровой прогресс.${ro?' <b>В матче только просмотр.</b>':""}</div>
 <div class="nt-tree">${TREE.map(b=>branch(b,ranks,points,view,ro)).join("")}</div>
 <footer class="nt-footer"><div class="nt-points"><span class="nt-crystal"></span> Очки талантов <strong>${free}</strong><small>Вложено ${spent} / ${points} · максимум 30</small></div>
 <div class="nt-specialization">${specialization(ranks)?esc(TREE.find(b=>b.id===specialization(ranks))?.name):"Смешанный билд"}<small>Классика и Проклятие</small></div>
 ${view.confirm?btn("reset","Подтвердить сброс",'', "warn")+btn("cancelReset","Отмена"):btn("askReset","Сбросить",ro||!spent?"disabled":"")}
 ${btn("presets","Пресеты ▾","","purple")}${btn("stats","Бонусы ▾","","purple")}</footer>
 ${view.stats?totalPanel(p,view):""}${presets(p,view,ro)}`;
}
const categoryNames=Object.fromEntries(achievementCategories.map(x=>[x.id,x.name]));
const categoryLabel=k=>categoryNames[k]??k;
const filterNames={all:"Все",claimed:"Получены",earned:"Готовы",progress:"В процессе",none:"Не начаты",near:"Почти выполнены",classic:"Классика",curse:"Проклятие"};
const sortNames={progress:"Прогресс",category:"Категория",rarity:"Редкость"};
function rewardText(r){
 const list=[];if(r?.xp)list.push(fmt(r.xp)+" XP");if(r?.gems)list.push(fmt(r.gems)+" кр.");if(r?.title)list.push("Титул: "+r.title);if(r?.frame)list.push("Рамка: "+r.frame);if(r?.badge)list.push("Значок: "+r.badge);if(r?.mods&&Object.keys(r.mods).length)list.push(bonusLine(r.mods));return list.length?esc(list.join(" · ")):"Отметка профиля";
}
function achievementContent(p,view,ro){
 const all=achievementRows(p),sum=achievementSummary(p),cats=[...new Set(all.map(x=>x.category))], ratio=r=>r.goal>0?Math.min(1,r.current/r.goal):r.earned?1:0;
 let rows=all.filter(r=>(view.category==="all"||r.category===view.category)&&({all:true,claimed:r.claimed,earned:r.earned&&!r.claimed,progress:r.current>0&&!r.earned,none:!r.current&&!r.earned,near:ratio(r)>=.8&&!r.earned,classic:r.mode==="classic",curse:r.mode==="curse"})[view.filter]);
 rows.sort((a,b)=>view.sort==="category"?categoryLabel(a.category).localeCompare(categoryLabel(b.category),"ru")||a.rank-b.rank:view.sort==="rarity"?b.rank-a.rank:ratio(b)-ratio(a)||Number(b.earned&&!b.claimed)-Number(a.earned&&!a.claimed)||a.rank-b.rank);
 const claimIds=all.filter(r=>r.earned&&!r.claimed).map(r=>r.id);
 return `<div class="nt-info">Достижения автоматически отслеживают реальные игровые действия. Награды сохраняются после смены билда.</div>
 <div class="nt-ach-layout"><div class="nt-ach-main"><nav class="nt-ach-categories">${["all",...cats].map(k=>btn("category",esc(k==="all"?"Все категории":categoryLabel(k)),`data-value="${esc(k)}"`,view.category===k?"selected":"")).join("")}</nav><div class="nt-ach-filters">${Object.entries(filterNames).map(([k,label])=>btn("filter",label,`data-value="${k}"`,view.filter===k?"selected":"")).join("")}${btn("sort","Сортировка: "+sortNames[view.sort]+' ▾')}</div>
 <div class="nt-ach-list">${rows.map(r=>`<article class="nt-ach-row grade-${r.rank} ${r.claimed?"claimed":r.earned?"earned":""}"><img alt="" src="/achievement-icons/${esc(r.icon??r.category)}.webp"><div><h3>${esc(r.name)} <span>${esc(r.rarity??"")}</span></h3><p>${esc(r.description)}</p><small>${esc(categoryLabel(r.category))} · ${r.mode==="curse"?"Проклятие":r.mode==="classic"?"Классика":"Все режимы"}</small></div><div class="nt-ach-meter"><span class="nt-meter"><i style="width:${pct(ratio(r)*100)}%"></i></span><b>${fmt(r.current)} / ${fmt(r.goal)}</b></div><div class="nt-reward">${rewardText(r.reward)}</div><div>${r.claimed?'<b class="nt-claimed" aria-label="Награда получена">✓</b>':r.earned?btn("claim","Получить",`data-tree-id="${esc(r.id)}" ${ro?"disabled":""}`):'<span class="nt-pending">✧</span>'}</div></article>`).join("")||'<p class="nt-muted">Нет достижений по выбранному фильтру.</p>'}</div>
 </div><aside class="nt-ach-side"><header><img alt="" src="/talent-icons/guardian.webp"><h2>Постоянные бонусы</h2></header><div class="nt-ach-completion"><b>${fmt(sum.earned)} / ${fmt(sum.total)}</b><div class="nt-meter"><i style="width:${pct(sum.total?100*sum.earned/sum.total:0)}%"></i></div><small>Выполнено ${fmt(sum.total?Math.round(1000*sum.earned/sum.total)/10:0)}% · наград получено ${fmt(sum.claimed)}</small></div>
 ${Object.keys(sum.mods??{}).length?`<div class="nt-permanent-list">${Object.entries(sum.mods).map(([k,v])=>`<strong>${esc(modifierName(k))} ${esc(modifierValue(k,v))}</strong>`).join("")}</div>`:'<p class="nt-muted">Получите награды за достижения, чтобы усилить профиль.</p>'}${totalPanel(p,view)}<h3>Открытые титулы</h3><p>${esc(sum.titles?.join?.(" · ")||"Пока нет")}</p><h3>Рамки и знаки</h3><p>${esc([...(sum.frames??[]),...(sum.badges??[])].join(" · ")||"Пока нет")}</p><h3>Последние награды</h3><p>${esc((sum.recent??[]).slice(0,3).map(x=>typeof x==="string"?x:x.name??x.id??"").join(" · ")||"Пока нет")}</p>
 </aside></div><footer class="nt-footer"><div class="nt-points"><span class="nt-crystal"></span> Достижения <strong>${sum.earned}/${sum.total}</strong></div>${btn("claimAll","Забрать награды ("+claimIds.length+")",ro||!claimIds.length?"disabled":"","purple")}<span class="nt-muted">Боевые бонусы вступают в силу со следующего матча.</span></footer>`;
}
function overviewContent(p,view,totals){
 const s=profileStats(p),g=gauge(p.xp);
 return `<div class="nt-info">Военная летопись суммирует прогресс обоих режимов. Рекорды отдельных режимов остаются раздельными.</div><div class="nt-overview"><section class="nt-bonuses"><h2>Профиль героя</h2><p>Уровень ${g.level} / ${MAX}</p><div class="nt-meter"><i style="width:${pct(g.percent)}%"></i></div><p>${g.need?fmt(g.have)+" / "+fmt(g.need)+" XP":"Максимум уровня"}</p><div class="nt-stat-table">${[["Матчи",s.matches],["Победы",s.wins],["Поражения",s.losses],["NPC",s.npc],["Боссы",s.boss],["Волны",s.waves],["Башни",s.built],["Улучшения",s.upgrades],["Золото",s.earned],["Прокрутки",s.spins],["Усиления",s.effects],["Крит. попадания",p.achievements?.stats?.critHits],["Нанесено урона",p.achievements?.stats?.damageDealt],["Заклинания",p.achievements?.stats?.spellCasts],["Элитные NPC",p.achievements?.stats?.eliteKills],["Кристаллы фарта",p.achievements?.stats?.luckEarned],["Врата Бездны",p.achievements?.stats?.abyssClears],["Кооп матчи",p.achievements?.stats?.coopMatches],["Кристаллы уникальности",Math.floor(p.gems/GEM)]].map(([k,v])=>`<div><span>${k}</span><b>${fmt(v)}</b></div>`).join("")}</div><h3 class="nt-record-title">Рекорды классических карт</h3><table class="nt-record-table"><thead><tr><th>Карта</th>${Object.values(levels).map(d=>"<th>"+esc(d.name)+"</th>").join("")}</tr></thead><tbody>${Object.entries(layouts).map(([id,m])=>"<tr><td>"+esc(m.name)+"</td>"+Object.keys(levels).map(d=>{const r=p.records?.[id+"."+d];return "<td>"+(r?esc(r.wins+" / "+r.best):"—")+"</td>"}).join("")+"</tr>").join("")}</tbody></table>${curseProfileDetails(p)}${totals?'<h3>Текущий матч</h3><p>Убийств '+fmt(totals.kills)+' · Башен '+fmt(totals.deployed)+' · Золото '+fmt(totals.earned)+'</p>':""}</section>${totalPanel(p,view)}</div>`;
}
export function renderTreeProfile(p,view=createTreeView(),opts={}){
 const ro=!!opts.readOnly,g=gauge(p.xp),tab=view.tab;
 return `<main class="nt-profile ${ro?"read-only":""} nt-tab-${tab}"><div class="nt-plinth"><span class="nt-crystal"></span><b>GreenTD</b><small>Уровень ${g.level} · ${fmt(Math.floor(p.gems/GEM))} кр. уник.</small></div>
 <header class="nt-head"><div><small>Изумрудный рубеж</small><h1>${tab==="achievements"?"Достижения":tab==="overview"?"Профиль":"Таланты"}</h1></div><nav>${[["overview","Профиль"],["talents","Таланты"],["achievements","Достижения"]].map(([id,label])=>btn("tab",label,`data-value="${id}" aria-pressed="${tab===id}"`,tab===id?"selected":"")).join("")}</nav>
 <div class="nt-head-actions">${ro?'<b>'+esc(p.name)+'</b><button class="nt-button" data-a="profileMatchClose">В матч · Esc</button>':`<label><input id="heroName" aria-label="Имя игрока" maxlength="16" value="${esc(p.name)}"></label><button class="nt-button" data-a="saveName">Сохранить имя</button><button class="nt-button" data-a="book">Атлас</button><button class="nt-button" data-a="return">Назад · Esc</button>`}</div></header>
 ${tab==="talents"?treeContent(p,view,ro):tab==="achievements"?achievementContent(p,view,ro):overviewContent(p,view,opts.totals)}
 </main>`;
}
export function handleTreeAction(target,p,view,readOnly=false){
 const b=target?.closest?.("[data-tree-action]");if(!b)return null;
 const a=b.dataset.treeAction,v=b.dataset.value,id=b.dataset.treeId,slot=Number(b.dataset.slot);
 const repaint={op:null};
 if(a==="tab"){if(["overview","talents","achievements"].includes(v))view.tab=v;view.confirm=false;return repaint;}
 if(a==="category"){view.category=v;return repaint;}if(a==="filter"){view.filter=v;return repaint;}
 if(a==="sort"){const list=Object.keys(sortNames);view.sort=list[(list.indexOf(view.sort)+1)%list.length];return repaint;}
 if(a==="mode"){if(["classic","curse"].includes(v))view.mode=v;return repaint;}
 if(a==="presets"){view.presets=!view.presets;return repaint;}if(a==="stats"){view.stats=!view.stats;return repaint;}
 if(a==="cancelReset"){view.confirm=false;return repaint;}
 if(readOnly)return null;
 if(a==="askReset"){view.confirm=true;return repaint;}
 if(a==="reset"){view.confirm=false;view.selected=null;return {op:"treeReset",arg:true};}
 if(a==="buy"){const tree=readTree(p);view.selected=id;if(rankLock(tree.ranks,id,gauge(p.xp).points))return repaint;return {op:"treeBuy",arg:id};}
 if(a==="save"){const name=b.closest(".nt-preset-row")?.querySelector("input")?.value??"Билд "+(slot+1);return {op:"treeSave",arg:{slot,name}};}
 if(a==="load")return {op:"treeLoad",arg:slot};
 if(a==="delete")return {op:"treeDelete",arg:slot};
 if(a==="claim")return {op:"achievementClaim",arg:[id]};
 if(a==="claimAll")return {op:"achievementClaim",arg:achievementRows(p).filter(r=>r.earned&&!r.claimed).map(r=>r.id)};
 return null;
}
