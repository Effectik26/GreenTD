import { chapters,talents,gauge,ranks,perks,profileStats } from "./progression.mjs";
import { bonuses,description,records,time } from "./profile-ui.mjs";
import { curseProfileDetails,curseBadge } from "./curse-profile-ui.mjs";
import { frame,hero,lunarIcon as icon,title,rule,pair } from "./lunar-art.mjs";

const fmt=n=>n.toLocaleString("ru-RU",{maximumFractionDigits:3});
const tabs=[["shield","Обзор"],["star","Таланты"],["chart","Статистика"]];
const art=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,3,15,12,0,4];
function tile(j,count,selected){
 const t=talents[j], k=art[j], locked=j>=count;
 return `<button class="tile ${locked?"locked":""} ${j===selected?"on":""}" data-skill="${j}"
   aria-label="${t.name}" title="${t.name} · ${description(t)}"><i style="--p:${k%4*100/3}% ${Math.floor(k/4)*100/3}%"></i>${locked?icon("lock"):""}</button>`;
}
function overview(count){
 return `<section class="xp">
 <div class="level"><svg><use href="#lunar-level"/></svg><span data-level></span></div>
 <div class="progress"><div class="lunarLabel"><strong data-title></strong><small data-xp></small></div>
 <div class="track"><i></i></div><div class="note" data-next></div></div></section>
 ${rule("В этом матче")}
 <div class="metrics">${[["swords","kills","Убийств"],["tower","deployed","Башен"],["coin","earned","Заработано"]].map(([ic,k,t])=>
   `<div class="metric">${icon(ic)}<div><strong data-total="${k}"></strong><small>${t}</small></div></div>`).join("")}</div>
 ${rule(count?"Активные таланты":"Первые таланты",'<button data-page="1">Все таланты　›</button>')}
 <div class="tiles ${count>8?"many":""}">${Array.from({length:count||5},(_,j)=>tile(j,count)).join("")}</div>
 ${count?"":'<p class="note" style="margin-top:12px">Изучение доступно между матчами с 3-го уровня.</p>'}`;
}
function skills(p,count,id){
 const c=Math.floor(id/5),t=talents[id];
 return `<div class="lunarLabel"><strong>${chapters[c]}</strong><small>Изучено　<b>${count} / ${talents.length}</b></small></div>
 <div class="chapter">${chapters.map((name,i)=>`<button title="${name}" data-skill="${i*5}" class="${i===c?"on":""}">${["I","II","III","IV"][i]}</button>`).join("")}</div>
 <div class="talentgrid">${Array.from({length:5},(_,j)=>tile(c*5+j,count,id)).join("")}</div>
 <div class="detail"><div class="lunarLabel"><h3>${t.name}</h3><span class="mint">${id<count?"Изучено":"Уровень "+t.level}</span></div>
 <p>${description(t)}</p><small>${t.quest} · <b data-goal></b> / ${fmt(t.goal)}　·　${t.price} кр. уникальности</small></div>
 <p class="note">Прогресс из обоих режимов. Изучение между матчами. Свободных очков　<b data-points></b></p>
 ${rule("Все активные бонусы")}${bonuses(perks(count))||"Пока нет"}`;
}
function stats(p){
 const a=profileStats(p);
 return rule("Военная летопись")+'<div class="record">'+[
 ["Матчи",a.matches],["Победы",a.wins],["Поражения",a.losses],["Победы, %",a.matches?fmt(100*a.wins/a.matches)+"%":"—"],
 ["NPC",a.npc],["Боссы",a.boss],["Волны",a.waves],["Золото",a.earned],["Башни",a.built],["Улучшения",a.upgrades],
 ["Прокрутки",a.spins],["Усиления",a.effects],["Без потерь",a.perfect],["Время",time(a.seconds)]].map(([k,v])=>pair(k,v)).join("")+
 '</div>'+rule("Рекорды классических карт")+'<p class="note">Победы / лучшая волна</p>'+records(p)+curseProfileDetails(p);
}
export function attachProfile(dialog,state){
 let page=0,id=0,section,revision,previous;
 const q=selector=>dialog.querySelector(selector);
 function update(){
  const {p,totals}=state();
  if(previous?.p===p && previous.kills===totals.kills && previous.deployed===totals.deployed && previous.earned===totals.earned)return;
  previous={p,kills:totals.kills,deployed:totals.deployed,earned:totals.earned};
  const g=gauge(p.xp);
  function set(k,v){const e=q(k);if(e&&e.textContent!==String(v))e.textContent=v}
  set(".name h1",p.name);set(".name .flourish",ranks[g.rank][1]);
  const badge=q(".name .curse-profile-title"),nextBadge=curseBadge(p);
  if(nextBadge&&!badge)q(".name").insertAdjacentHTML("beforeend",nextBadge);
  else if(badge&&!nextBadge)badge.remove();
  else if(badge&&!nextBadge.includes(badge.textContent)){badge.remove();q(".name").insertAdjacentHTML("beforeend",nextBadge)}
  if(page===0){
   set("[data-level]",g.level);set("[data-title]","Уровень "+g.level);
   set("[data-xp]",g.need?fmt(g.have)+" / "+fmt(g.need)+" XP":"Максимум");
   set("[data-next]",g.need?"До следующего уровня "+fmt(g.need-g.have)+" XP":"Достигнут максимальный уровень");
   const bar=q(".track i");bar.style.width=g.percent+"%";bar.classList.toggle("empty",!g.percent);
   for(const el of dialog.querySelectorAll("[data-total]")){
    const text=fmt(totals[el.dataset.total]);if(el.textContent!==text)el.textContent=text;
   }
  }else if(page===1){
   const t=talents[id];set("[data-goal]",fmt(Math.min(profileStats(p)[t.key],t.goal)));
   set("[data-points]",g.points-p.learned);
  }else if(revision!==p){const expanded=section.querySelector(".curse-profile-section")?.open;section.innerHTML=stats(p);if(expanded)section.querySelector(".curse-profile-section").open=true;revision=p}
 }
 function paint(){
  dialog.dataset.tab=page;
  const {p,count}=state();
  revision=p;previous=null;
  q(".body").innerHTML=page===0?overview(count):page===1?skills(p,count,id):stats(p);
  section=q(".body");section.scrollTop=0;
  dialog.querySelectorAll(".tab").forEach((b,i)=>{b.classList.toggle("on",i===page);b.setAttribute("aria-pressed",i===page)});
  update();
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
   section.animate([{opacity:.3,transform:"translateY(7px)"},{opacity:1,transform:"none"}],{duration:220,easing:"ease-out"});
 }
 dialog.addEventListener("click",e=>{
  const btn=e.target.closest("button");
  if(e.target===dialog||btn?.dataset.a==="profileMatchClose")return dialog.close();
  if(!btn)return;
  if(btn.hasAttribute("data-skill")){page=1;id=+btn.dataset.skill}
  else if(btn.hasAttribute("data-page"))page=+btn.dataset.page;
  else return;
  paint();
  if(!e.detail)q(page===1?".tile.on":".tab.on").focus({preventScroll:true});
 });
 return {update,open(tab=0){
   if(dialog.open){page=tab;paint();return}
   page=tab;id=Math.min(state().count,talents.length-1);
   dialog.innerHTML=frame;
   q("#lunar-content").innerHTML=hero()+'<article class="page">'+title("Профиль героя","crown")+
    '<div class="tabs">'+tabs.map(([ic,text],j)=>`<button data-page="${j}" class="tab">${icon(ic)}${text}</button>`).join("")+
    '</div><div class="body"></div></article>';
   paint();dialog.show();q(".close").focus({preventScroll:true});
 }};
}
