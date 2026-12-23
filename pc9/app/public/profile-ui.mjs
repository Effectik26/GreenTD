import {
  XP,
  GEM,
  MAX,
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
  `<div class="lineage"><span>${k}</span><b>${v}</b></div>`;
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
  if (k==="discount") return (price-v)+" вместо "+price;
  if (k==="duration") return "+"+v+"% · "+Math.round(life*(1+v/100))+" с";
  if (k==="guard") return "1 HP за матч";
  if (k==="crit") return "+"+v+" п. п.";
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
export const description=t=>Object.entries(t.mods).map(([k,v])=>labels[k]+" "+valueText(k,v)+" "+(details[k]||"")).join(" · ");
const names = (ids) => ids.map((i) => talents[i].name).join(", ") || "—";
export function records(p) {
  return `<table><thead><tr><th>Карта</th>${Object.values(levels)
    .map((d) => "<th>" + d.name + "</th>")
    .join("")}</tr></thead><tbody>${Object.entries(layouts)
    .map(
      ([k, f]) =>
        `<tr><td title="${f.name}">${f.name.split(" —")[0]} · ${f.paths.length}P</td>${Object.keys(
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
export function profileScreen(p, index, confirm, flash, readOnly = false) {
  const chapter=Math.floor(index/5), first=5*chapter;
  const st = profileStats(p),
    g = gauge(p.xp),
    t = talents[index],
    reason = lock(p, index),
    value = Math.min(t.goal, st[t.key]);
  return `<div class="sanctum"><main class="folio">${engraving()}
 <div class="crestline"><div class="vita">${insignia(g.rank,p.learned===talents.length)}<div>
 <small title="ID · ${p.id}">Профиль　 /　${ranks[g.rank][1]}</small>
 ${readOnly ? `<strong class="matchHeroName">${p.name}</strong>` : `<div class="rename"><input aria-label="Имя игрока" id="heroName" maxlength="16" value="${p.name}" spellcheck="false"><button data-a="saveName" title="Сохранить имя">Сохранить</button></div>`}
 ${curseBadge(p)}</div></div>
 <div class="account">${pair("Уровень " + g.level + " / " + MAX, g.need ? fmt(g.need - g.have) + " XP до уровня" : "Высшее звание")}${bar(g.percent)}<span>${g.need ? fmt(g.have) + " / " + g.need + " XP" : "Опыт получен полностью"}</span></div>
 <div class="purse" title="Постоянная валюта профиля · отдельно от кристаллов фарта">${uniqueCrystal()}<div><small>Кристаллы уникальности</small><strong>${Math.floor(p.gems / GEM)}</strong></div></div>
 ${readOnly ? `<button data-a="profileMatchClose">В матч　Esc</button>` : `<button data-a="book">Атлас</button><button data-a="return">Назад　Esc</button>`}</div>
 <section class="forgeBox"><div class="profileTitle"><h2>Путь защитника</h2><span>Изучено　${p.learned} / ${talents.length}</span><b>Очки талантов　${g.points - p.learned}</b>
 ${readOnly ? `<span class="profileMatchLock">Таланты меняются между матчами</span>` : confirm ? `<span>Вернуть ${refund(p)} ${uniqueCrystal()} и ${p.learned} очк.?</span><button data-a="resetYes">Сбросить</button><button data-a="cancelReset">Отмена</button>` : `<button data-a="reset" ${p.learned ? "" : "disabled"}>Сбросить таланты</button>`}</div>
 <nav class="chapters">${chapters.map((name,j)=>`<button data-a="talent" data-j="${Math.min(j*5+4,Math.max(j*5,p.learned))}" aria-pressed="${chapter===j}" class="chapter${j}"><b>${["I","II","III","IV"][j]}</b> ${name}</button>`).join("")}</nav>
 <div class="branch chapter${chapter}">${talents.slice(first,first+5)
   .map((x, j) => {
     const i=first+j;
     const why = lock(p, i),
       state =
         i < p.learned
           ? "known"
           : !why
             ? "available"
             : why === "Нужны кристаллы уникальности"
               ? "poor"
               : "sealed";
     return `<button aria-label="${x.name}" title="${x.name} · Ур. ${x.level} · ${x.price} кр. уникальности&#10;${description(x)}&#10;${x.quest} · ${Math.min(st[x.key],x.goal)} / ${x.goal}&#10;${why || "Можно изучить"}" data-a="talent" data-j="${i}" class="${state} ${i===19?"legend":""} ${i === index ? "inspected" : ""} ${flash === i ? "kindle" : ""}"><i>${glyph(i)}</i><strong>${x.name}</strong><span>${i < p.learned ? "Изучен" : state === "poor" ? x.price + uniqueCrystal() : "Ур. " + x.level}</span></button>`;
   })
   .join("")}</div>
 <div class="inscription"><div><small>Талант　${String(index + 1).padStart(2, "0")}</small><h3>${t.name}</h3>${bonuses(t.mods)}<small>${Object.keys(t.mods).map(k=>details[k]).filter(Boolean).join(" ")}</small></div>
 <div><small>${p.done[index] ? "Испытание выполнено" : "Испытание"}</small>${pair(t.quest, value + " / " + t.goal)}${bar((value / t.goal) * 100)}<span>${index ? "Предыдущий талант " + (p.learned >= index ? "изучен" : "не изучен") : "Начало ветки"}</span></div>
 <div><span>Ур. ${t.level}　·　1 очко　·　${t.price} ${uniqueCrystal()}</span>${readOnly ? `<span class="profileMatchLock">${index<p.learned ? "Изучен" : (reason || "Доступен после матча")}</span>` : `<button class="main" data-a="learn" ${reason ? "disabled" : ""}>${reason || "Изучить талант"}</button>`}</div></div>
 </section>
 <div class="ledger"><section><h3>Военная летопись</h3>
 ${pair("Матчей", st.matches)}${pair("Победы / поражения", st.wins + " / " + st.losses)}${pair("Доля побед", st.matches ? +((100 * st.wins) / st.matches).toFixed(1) + "%" : "—")}
 ${pair("Убито NPC / боссов", st.npc + " / " + st.boss)}${pair("Волны", st.waves)}${pair("Прокрутки", st.spins)}${pair("Башни / улучшения",st.built+" / "+st.upgrades)}${pair("Золото",st.earned)}${pair("Усиления огра",st.effects)}${pair("Победы без потери HP",st.perfect)}${pair("Время в игре", time(st.seconds))}</section>
 <section><h3>Рекорды классических карт</h3><small>Победы / лучшая пройденная волна</small>${records(p)}${Object.entries(levels).map(([k,d])=>pair("Победы · "+d.name, p.stats[k+"Victories"])).join("")}</section>
 <section class="sumTalents"><h3>Активные бонусы</h3>${bonuses(perks(p.learned)) || '<div class="novice">За каждые три уровня вы получаете очко таланта. Испытания учитываются в обоих режимах с первого матча.</div>'}</section></div>
 ${curseProfileDetails(p)}
 </main></div>`;
}
export function summaryBlock(room, p, i) {
  const s = room.s,
    receipt = p.last?.id === room.matchId ? p.last : null,
    c = receipt?.c || tally(),
    a = receipt?.a || award(c, s.difficulty, s.talents[i],s.mode);
  const b = gauge(receipt?.before ?? p.xp),
    g = gauge(p.xp);
  return `<div class="report19">${engraving()}<div class="honour">${insignia(g.rank,p.learned===talents.length)}<div><small>${layouts[s.map].name}　·　${levels[s.difficulty].name}</small><h2>${s.phase === "won" ? "Победа" : "Цитадель пала"}</h2><span>${time(s.elapsed)}　·　Пройдено волн ${c.waves}　·　NPC ${c.normal + c.elite}　·　Боссов ${c.boss}</span></div></div>
 <div class="payout19"><div>${pair("Базовый опыт", a.base + " XP")}${pair("Сложность", "×" + a.rate)}${pair("Таланты", "+" + a.extra + "%")}${a.modeRate ? pair("Проклятие Бездны","×"+a.modeRate) : ""}${a.abyssXp ? pair("Врата бездны", "+" + fmt(a.abyssXp) + " XP") : ""}${a.merchantXp ? pair("Записки скитальца", "+" + fmt(a.merchantXp) + " XP") : ""}</div>
 <div>${pair("Заработано опыта", "+" + fmt(a.xp / XP) + " XP")}${pair("Кристаллы уникальности", "+" + fmt(a.gems / GEM) + " " + uniqueCrystal())}${pair("Очки талантов", "+" + (g.points - b.points))}</div></div>
 ${pair("Уровень " + b.level + " → " + g.level, '<span id="ascending"></span>')}${bar(b.percent)}
 ${pair("Испытания", names(receipt?.newQuests || []))}${pair("Доступны таланты", names(receipt?.unlocked || []))}
 ${s.mode==="curse" ? pair("Достижения Бездны",curseEarnedText(receipt?.newCurse ?? [])) : ""}
 ${!receipt ? "<p>Нет подтверждённого участия в матче.</p>" : ""}</div>`;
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
      "Ур. " +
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
      `<b>Уровень ${g.level}</b><span class="wallet" title="Кристаллы уникальности">${uniqueCrystal()}<output></output></span>
       <div class="vein"><i></i><span class="rankXP"></span></div>`;
    el.dataset.level = g.level;
  }
  el.dataset.xp = xp+":"+gems;
  el.querySelector(".wallet output").textContent=Math.floor(gems/GEM);
  const progress = g.need ? Math.floor(g.have) + " / " + g.need + " XP" : "МАКС.";
  el.querySelector(".rankXP").textContent = progress;
  el.title = ranks[g.rank][1] + " · " +
    (g.need ? fmt(g.have) + " / " + g.need + " XP" : "Максимальный уровень");
  el.querySelector(".vein i").style.width = g.percent + "%";
  if (g.level <= old.level) return;
  el.animate([{filter:"brightness(1.9)"}, {filter:"brightness(1)"}], {duration:1100,easing:"ease-out"});
  const points = g.points - old.points;
  const panel = document.createElement("div");
  panel.className = "rankNotice";
  panel.innerHTML = `${insignia(g.rank, learned === talents.length)}
    <div><strong>Новый уровень <em>${g.level}</em></strong>
    <span>${ranks[g.rank][1]}</span>
    ${points ? `<b>Очки талантов +${points}</b>` : ""}</div>`;
  return panel;
}
