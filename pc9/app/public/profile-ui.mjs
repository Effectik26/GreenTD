import { t as tr } from "./i18n.mjs";
import { mapName, orderedMapEntries } from "./map-catalog.mjs";
import {achievementRows} from "./achievements.mjs";
import {renderTreeProfile,createTreeView,handleTreeAction,refreshAchievementSelection} from "./talent-tree-ui.mjs";
import {
  XP,
  GEM,
  MAX, TREE_MAX_POINTS,
  talents, chapters,
  ranks,
  lock,
  refund,
  perks,
  gauge,
  tally,
  award, profileStats,
} from "./progression.mjs";
import { engraving, insignia, glyph, uniqueCrystal, luckCrystal } from "./talent-art.mjs";
import { levels, layouts } from "./data.mjs";
import { price, life } from "./luck.mjs";
import { curseProfileDetails, curseEarnedText, curseBadge } from "./curse-profile-ui.mjs";
const fmt = (n) => +n.toFixed(3);
const bar = (percent) =>
  `<div class="vein"><i style="width:${percent}%"></i></div>`;
export const time = (seconds) =>
  [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    Math.floor(seconds) % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const pair = (k, v) =>
  `<div class="lineage"><span>${tr(k)}</span><b>${v}</b></div>`;
const labels = {
  damage: "Урон башен",
  speed: "Скорость атаки",
  gold: "Доход золота",
  drop: "Шанс кристаллов фарта",
  xp: "Опыт профиля",
  range: "Дальность атаки",
  items: "Шанс предмета у огра",
  discount: "Цена прокрутки",
  duration: "Длительность усилений",
  build:"Строительство", upgrade:"Улучшения башен", crit:"Шанс критического удара",
  giant:"Урон по боссам", start:"Стартовое золото", execute:"Урон при HP цели ниже 20%",
  fortune:"Бесплатный розыгрыш", guard:"Защита трона", ward:"Личные штрафы ночи", legacy:"Опыт и кристаллы уникальности",
};
function valueText(k,v) {
  if (k==="discount") return (price-v)+" "+tr("вместо")+" "+price;
  if (k==="duration") return "+"+v+"% · "+Math.round(life*(1+v/100))+" "+tr("с");
  if (k==="guard") return tr("1 HP за матч");
  if (k==="crit") return "+"+v+" "+tr("п. п.");
  if (k==="start") return "+"+v;
  if (k==="fortune") return v+"%";
  return (["build","upgrade","ward"].includes(k) ? "−" : "+")+v+"%";
}
export const bonuses = mods => Object.entries(mods).map(([k,v]) =>
  pair(labels[k],valueText(k,v)+(k==="discount" ? " "+luckCrystal() : ""))).join("");
const details={
  drop:"Относительно базового шанса выпадения за врагов и боссов.",
  items:"Относительно базового шанса предмета в казино.",
  fortune:"Только после оплаченной прокрутки. Бесплатные розыгрыши не образуют цепочку.",
  guard:"Первый обычный враг с вашего маршрута не нанесёт урона трону. Боссы не учитываются.",
  ward:"Снижает личные штрафы урона, темпа атаки и дохода обеих ночей. Здоровье врагов не меняется.",
  legacy:"Легендарная эмблема, бонус к опыту и кристаллам уникальности.",
};
export const description=t=>Object.entries(t.mods).map(([k,v])=>tr(labels[k])+" "+valueText(k,v)+" "+tr(details[k]||"")).join(" · ");
const names = (ids) => ids.map((i) => tr(talents[i].name)).join(", ") || "—";
export function records(p) {
  return `<table><thead><tr><th>${tr("Карта")}</th>${Object.values(levels)
    .map((d) => "<th>" + tr(d.name) + "</th>")
    .join("")}</tr></thead><tbody>${orderedMapEntries()
    .map(
      ([k, f]) =>
        `<tr><td title="${mapName(k)}">${mapName(k)} · ${f.paths.length}P</td>${Object.keys(
          levels,
        )
          .map((d) => {
            const r = p.records[k + "." + d];
            return "<td>" + (r ? r.wins + " / " + r.best : "—") + "</td>";
          })
          .join("")}</tr>`,
    )
    .join("")}</tbody></table>`;
}
const newProfileView=createTreeView("talents");
export function profileBody(p,readOnly=false) {
 return renderTreeProfile(p,newProfileView,{readOnly});
}
export function profileScreen(p,index,confirm,flash,readOnly=false) {
 return "<div class=\"sanctum nt-sanctum\">"+profileBody(p,readOnly)+"</div>";
}
export function profileAction(target,p){
 return handleTreeAction(target,p,newProfileView,false);
}
export function profileSelection(root,p){return refreshAchievementSelection(root,p,newProfileView);}
export function profileTab(tab="talents"){newProfileView.tab=tab;}
export function summaryBlock(room, p, i) {
  if(room.lab||room.s?.lab)return `<div class="report19"><h3>Тестовый матч · ${mapName(room.s.map)}</h3><p>Прогресс и награды за тест не записаны. Для нового теста нажми F8. Чтобы вернуться к обычным правилам, выйди из комнаты.</p></div>`;
  const s = room.s,
    receipt = p.last?.id === room.matchId ? p.last : null,
    c = receipt?.c || tally(),
    a = receipt?.a || award(c, s.difficulty, s.talents[i],s.mode);
  const b = gauge(receipt?.before ?? p.xp),
    g = gauge(p.xp);
  return `<div class="report19">${engraving()}<div class="honour">${insignia(g.rank,p.talentTree ? Object.values(p.talentTree.ranks).reduce((sum,v)=>sum+v,0)===TREE_MAX_POINTS : p.learned===talents.length)}<div><small>${mapName(s.map)}　·　${tr(levels[s.difficulty].name)}</small><h2>${tr(s.phase === "won" ? "Победа" : "Цитадель пала")}</h2><span>${time(s.elapsed)}　·　${tr("Пройдено волн")} ${c.waves}　·　NPC ${c.normal + c.elite}　·　${tr("Боссов")} ${c.boss}</span></div></div>
 <div class="payout19"><div>${pair("Базовый опыт", a.base + " XP")}${pair("Сложность", "×" + a.rate)}${pair("Таланты", "+" + a.extra + "%")}${a.modeRate ? pair("Проклятие Бездны","×"+a.modeRate) : ""}${a.abyssXp ? pair("Врата бездны", "+" + fmt(a.abyssXp) + " XP") : ""}${a.merchantXp ? pair("Записки скитальца", "+" + fmt(a.merchantXp) + " XP") : ""}</div>
 <div>${pair("Заработано опыта", "+" + fmt((receipt ? p.xp-receipt.before : 0) / XP) + " XP")}${pair("Кристаллы уникальности", "+" + fmt(a.gems / GEM) + " " + uniqueCrystal())}${pair("Очки талантов", "+" + (g.points - b.points))}</div></div>
 ${pair(tr("Уровень") + " " + b.level + " → " + g.level, '<span id="ascending"></span>')}${bar(b.percent)}
 ${pair("Получены достижения", (receipt?.newAchievements||[]).map(id=>achievementRows(p).find(r=>r.id===id)?.name).filter(Boolean).map(tr).join(", ")||names(receipt?.newQuests||[]))}${pair("Свободные очки талантов", Math.max(0,g.points-Object.values(p.talentTree?.ranks??{}).reduce((n,v)=>n+v,0)))}
 ${s.mode==="curse" ? pair("Достижения Бездны",curseEarnedText(receipt?.newCurse ?? [])) : ""}
 ${!receipt ? "<p>"+tr("Нет подтверждённого участия в матче.")+"</p>" : ""}</div>`;
}
export function ascend(ui, p, id) {
  const label = ui.querySelector("#ascending"),
    bar = ui.querySelector(".report19 .vein i");
  if (!label) return;
  const b = gauge(p.last?.id === id ? p.last.before : p.xp),
    g = gauge(p.xp);
  function step(l) {
    if (!label.isConnected) return;
    label.textContent =
      tr("Ур.") + " " +
      l +
      (l === g.level && g.need
        ? "　" + fmt(g.have) + " / " + g.need + " XP"
        : "");
    const start = l === b.level ? b.percent : 0,
      end = l === g.level ? g.percent : 100;
    bar.style.width = end + "%";
    if (l > b.level)
      label.animate(
        [{ color: "#fff", textShadow: "0 0 16px gold" }, { color: "#ffd48b" }],
        530,
      );
    bar.animate([{ width: start + "%" }, { width: end + "%" }], {
      duration: 580,
      easing: "ease-out",
    }).onfinish = () => {
      if (l < g.level) step(l + 1);
    };
  }
  step(b.level);
}

export function matchRank(root, account, previous = account.xp) {
  const {xp,gems,learned}=account;
  const el = root.querySelector(".matchRank");
  if (!el || el.dataset.xp === xp+":"+gems) return;
  const g = gauge(xp), old = gauge(previous);
  if (el.dataset.level !== String(g.level)) {
    el.innerHTML = engraving() + insignia(g.rank,learned===talents.length) +
      `<b>${tr("Уровень")} ${g.level}</b><span class="wallet" title="Кристаллы уникальности">${uniqueCrystal()}<output></output></span>
       <div class="vein"><i></i><span class="rankXP"></span></div>`;
    el.dataset.level = g.level;
  }
  el.dataset.xp = xp+":"+gems;
  el.querySelector(".wallet output").textContent=Math.floor(gems/GEM);
  const progress = g.need ? Math.floor(g.have) + " / " + g.need + " XP" : tr("МАКС.");
  el.querySelector(".rankXP").textContent = progress;
  el.title = tr(ranks[g.rank][1]) + " · " +
    (g.need ? fmt(g.have) + " / " + g.need + " XP" : tr("Максимальный уровень"));
  el.querySelector(".vein i").style.width = g.percent + "%";
  if (g.level <= old.level) return;
  el.animate([{filter:"brightness(1.9)"}, {filter:"brightness(1)"}], {duration:1100,easing:"ease-out"});
  const points = g.points - old.points;
  const panel = document.createElement("div");
  panel.className = "rankNotice";
  panel.innerHTML = `${insignia(g.rank, learned === talents.length)}
    <div><strong>${tr("Новый уровень")} <em>${g.level}</em></strong>
    <span>${tr(ranks[g.rank][1])}</span>
    ${points ? `<b>${tr("Очки талантов")} +${points}</b>` : ""}</div>`;
  return panel;
}
