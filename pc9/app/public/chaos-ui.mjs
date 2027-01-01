import { heart, recipe, cleared, canAscend, ownsHeart } from "./chaos.mjs";
import { t } from "./i18n.mjs";
import { hardcoreBuildBlocked } from "./hardcore-enemies.mjs";

export const chaosTitle="Башня Хаоса";
export const chaosDescription="Сначала бьёт босса, затем самого живучего врага. После двух «Лучей Бездны» выпускает «Сингулярность» с двойным уроном по области.";
export const chaosRule="Одна на игрока. Кристаллы фарта при продаже не возвращаются.";
export const chaosHint=s=>t("Хаос · Молния {rank} · после волны {wave}",{
  rank:recipe(s).rank===5?"V":"III",wave:recipe(s).cleared
});
export function chaosPanel(s,o,i){
  if(s.training || o.k!==3) return "";
  if(o.chaos){
    return `<div class="eclipseCard"><b>${t("Сингулярность")} · ×2</b>
      <span>${t("Радиус")} ${heart.novaRadius} · ${t("Заряд")} ${o.charge}/2</span>
      <div class="chargeRail">${[1,2].map(j=>`<i class="${o.charge>=j?"lit":""}"></i>`).join("")}</div></div>`;
  }
  if(o.i!==i)return "";
  const r=recipe(s),owned=ownsHeart(s,i);
  const line=(name,n,goal)=>`<div><span>${t(name)}</span><strong class="${n>=goal?"met":""}">${Math.min(n,goal)} / ${goal}</strong></div>`;
  return `<div class="eclipseCard">
    <img src="${heart.portrait}" alt="" width="45" height="45">
    <b>${t(heart.name)}</b><small>${t("Башня Хаоса")} · ${t("Урон")} ${heart.power}</small>
    ${owned?`<small>${t("Уже построена")}</small>`:
      line("Уровень",o.l,r.rank)+line("Пройдено волн",cleared(s),r.cleared)+line("Золото",s.gold[i],r.gold)+line("Кристаллы фарта",s.crystals[i],r.shards)+
      `<button class="wide" data-a="ascend" data-uid="${o.uid}" ${canAscend(s,o,i)&&!hardcoreBuildBlocked(s)&&!s.paused&&!s.sync?"":"disabled"}>${t("Пробудить")} · ${r.gold} + ${r.shards} ◆</button>`}
    <small>${t(chaosRule)}</small>
  </div>`;
}
