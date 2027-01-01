import {heart} from "./chaos.mjs";
import {chaosPanel,chaosTitle,chaosDescription} from "./chaos-ui.mjs";
import { t as tr, formatNumber } from "./i18n.mjs";
import { CURSE_RULES } from "./curse-config.mjs";
import { saleTalentPrice } from "./talent-resilience.mjs";
import { CURSED_TOWER_BOOSTS } from "./curse-economy-config.mjs";
import { ELITES,MUTATIONS } from "./hardcore-enemies.mjs";
import { bossAbilities, bossPhases, bossAbilityScales } from "./boss-abilities.mjs";
import { abyssAppearance } from "./abyss-roster.mjs";
import { abyssLevel } from "./abyss-config.mjs";
import { amethystTowerPortrait } from "./amethyst-variants.mjs";
import { catalog, available, mapLabel, playerLabel, mapDescription, orderedMapEntries } from "./map-catalog.mjs";
import { combatStats, enemyModifiers } from "./modifiers.mjs";
import { auras } from "./auras.mjs";
import { pockets } from "./gear-ui.mjs";
import { boostNames } from "./luck.mjs";
import { regen } from "./waves.mjs";
import { throneHP } from "./economy.mjs";
import { items } from "./items.mjs";
import {
  layouts as fields,
  levels,
  towers,
  monsters,
  stats,
  enemyHealthFactor,
  wallDamage,
  breachDamage,
  reward,
} from "./data.mjs";
import { finalTiming } from "./waves.mjs";
import { bosses, bossId } from "./creatures.mjs";
import { names } from "./towers.mjs";

const num = (x) => formatNumber(Number(x.toFixed(2)));
const row = (a, b) => `<div class="stat"><span>${tr(a)}</span><b>${b}</b></div>`;
const close =
  '<button class="close" aria-label="Закрыть" data-a="close">×</button>';
import { difficultyRate, elite, towerPrice } from "./progression.mjs";
export function settings(room, i) {
  const { map, difficulty } = room;
  const n = room.players?.filter(p => p.online !== false).length || 1;
  const choice = (id, label, items, current) =>
    `<label>${tr(label)}<select id="${id}" ${i ? "disabled" : ""}>${(id === "field" ? orderedMapEntries(room.lab) : Object.entries(room.lab?{...items,siege:levels.siege}:items))
      .map(
        ([k, v]) =>
          `<option value="${k}" ${id === "field" && (!available(k,room.n||n,room.lab)||(room.lan&&!available(k,2,room.lab))) ? "disabled" : ""} ${k === current ? "selected" : ""}>${id === "field" ? mapLabel(k) : tr(v.name)}</option>`,
      )
      .join("")}</select></label>`;
  const d = levels[difficulty], hc=room.mode==="curse";
  const desc = mapDescription(map);
  return `<div class="scenario"><div>${choice("field", "Карта", catalog, map)}${choice("difficulty", "Сложность", levels, difficulty)}</div><p>${desc}</p><p class="map-capacity-note">${playerLabel(map)} · ${catalog[map].paths.length} ${catalog[map].paths.length === 1 ? tr("маршрут") : tr("маршрута")} · ${tr("свободные линии не активируются")}</p><div class="balance">${tr("Здоровье")} ×${num(enemyHealthFactor({...room, laneSize: catalog[map].paths.length})*(hc?CURSE_RULES.enemyHealth:1))}　${tr("Скорость")} ×${num(d.speed*(hc?CURSE_RULES.enemySpeed:1))}　${tr("Золото")} ${d.gold}　${tr("Трон")} ${Math.max(1,Math.floor(throneHP(n)*(hc?CURSE_RULES.throneHealth:1)))} HP<br>${tr("Опыт")} ×${num((room.lab?0:difficultyRate[difficulty])*(hc?CURSE_RULES.profileXp:1))} · ${tr("Кристаллы уникальности")} ×${num((room.lab?0:difficultyRate[difficulty]))}${hc?" · "+tr("Кристаллы фарта")+" ×"+CURSE_RULES.luckCrystals:""}</div></div>`;
}
export function towerCard(s, t, i) {
  const z = t.power && combatStats(s, t),
    a = auras[t.aura || 0];
  const delta = (v, w) =>
    num(v) +
    (Math.abs(v - w) < 0.00001
      ? ""
      : ` <i style="color:${w > v ? "#78edb8" : "#fb9383"}">${w > v ? "+" : "−"} ${num(Math.abs(w - v))}</i>`);
  const pct = (x) => num(100 * x) + "%";
  const category =
    t.k === 8
      ? row("Базовый доход", "+" + t.income)
      : t.k === 7
        ? (a.key === "detect"
            ? row("Цели", "Земля и воздух")
            : row(a.text, t.boost + "%")) + row("Радиус ауры", num(t.range))
        : `${row("Урон", delta(t.power, z.phys + z.magic) + (Math.abs(t.power - z.phys - z.magic) > 0.005 ? " = " + num(z.phys + z.magic) : ""))}
 ${row("Физический / магия", num(z.phys) + " / " + num(z.magic))}
 ${row("Атак/с · интервал", delta(1 / t.delay, 1 / z.delay) + " · " + num(z.delay) + " с")}
 ${row("Дальность", delta(t.range, z.range))}
 ${t.chaos ? row("Радиус",num(z.radius)) : ""}
 ${t.k === 2 ? row("Радиус льда", num(z.radius)) + row("Замедление", pct(z.chill) + " · " + num(z.frostTime) + " с") : ""}
 ${t.disabledUntil > s.elapsed ? "<b>Цепная молния · атака отключена</b>" : ""}
 ${row("Крит · множитель", pct(z.crit) + " · ×" + num(z.mult))}
 ${row("Оглушение", pct(z.stun) + (z.stun ? " · " + num(z.duration) + " с" : ""))}
 ${row("Цели", z.air ? "Земля и воздух" : "Земля")}
 ${row("Урон/с до защиты", num((z.phys + z.magic) * (t.chaos?4/3:1) / z.delay))}
 <details><summary>Свойства атаки</summary>
 ${row("Пробитие брони / магии", pct(z.arpen) + " / " + pct(z.mpen))}
 ${row("Замедление", pct(z.chill))}${row("Цепь · целей", z.jumps)}
 ${row("Радиус взрыва", num(z.radius))}${row("Урон эффекта за 1 с", pct(z.poison))}
 ${row("Тройной удар", pct(z.lucky))}${row("Сквозь иммунитет", pct(z.breach))}
 ${row("Бонус золота", pct(z.gold))}</details>
 <div class="perks">${
   auras
     .filter((a) => z.aura[a.key])
     .map(
       (a) =>
         `<span style="color:#${a.color.toString(16)}">${a.icon} ${tr(a.name)} +${pct(z.aura[a.key])}</span>`,
     )
     .join(" · ") || "Нет активных аур"
 } <span class="boosts" data-i="${t.i}"></span></div>
 ${pockets(s, t, t.i === i)}
 ${t.i === i ? '<button data-a="bag" class="wide">Снаряжение · I</button>' : ""}
 ${t.slots.some(Boolean) ? "<details><summary>Эффекты снаряжения</summary>" + [...new Set(t.slots.filter(Boolean).map((x) => s.items[x].k))].map((k) => "<p>" + tr(items[k].name) + " · " + tr(items[k].desc) + "</p>").join("") + "</details>" : ""}`;
  let upgrades =
    t.l === 5
      ? ""
      : (t.l === 2
          ? t.k === 8
            ? ["Доход", s.mode==="curse"?"Выкуп 50%":"Выкуп 90%"]
            : t.k === 7
              ? a.key === "detect"
                ? ["Расширить круг"]
                : ["Усиление", "Радиус"]
              : ["Сила", "Радиус и темп"]
          : ["Улучшить"]
        )
          .map(
            (v, j) =>
              `<button class="main wide" data-a="up" data-j="${t.k === 7 && a.key === "detect" ? 2 : j + 1}" ${s.gold[i] < towerPrice(s.talents?.[t.i],stats(t).cost,"upgrade") ? "disabled" : ""}>${v} · ${towerPrice(s.talents?.[t.i],stats(t).cost,"upgrade")}</button>`,
          )
          .join("");
  const owner = t.i === i;
  const curseBoost=s.mode==="curse"?CURSED_TOWER_BOOSTS.find(b=>b.id===t.curseBoost):null;
  return `<section class="commands details" id="towerCard">${close}<small>${owner ? "Ваша башня" : "Союзник"} · P${t.i + 1}</small>
 <img src="${amethystTowerPortrait(t)}" width="57" height="57" alt="" class="tPortrait"><h3>${t.chaos ? tr(heart.name) : t.k === 7 ? a.icon + " " + tr(a.name) : tr(names[t.k])}</h3><small>${t.chaos ? tr(chaosTitle) : tr(towers[t.k][0])+" · "+tr("Уровень")+" "+t.l+" / 5"}</small>
 ${chaosPanel(s,t,i)}
 <p>${t.chaos ? tr(chaosDescription) : t.k === 7 ? (a.key === "detect" ? "Раскрывает невидимых врагов для всего отряда" : a.enemy ? "Ослабляет врагов" : "Усиливает союзников") : tr(towers[t.k][5])}</p>${curseBoost?`<div class="curse-tower-note"><strong>${tr(curseBoost.name)}</strong><br>${tr(curseBoost.description)}</div>`:""}${category}
 ${owner ? upgrades + `<button class="wide" data-a="sell">Продать · ${saleTalentPrice(s,t)}</button>` : "<p>Управляет игрок P" + (t.i + 1) + "</p>"}</section>`;
}
export function unitCard(s, u) {
  const skin = abyssAppearance(u), tier = skin && abyssLevel(u.abyss);
  const name = skin?.name ?? (u.goldFactor ? "Золотой гоблин" : u.k === 9 ? bosses[u.boss ?? bossId(s.w)] : monsters[u.k]);
  return `<section class="commands details" id="unitCard">${close}<small>${skin?.type ?? (u.k === 9 ? "Босс" : elite(u) ? "Элита" : "Противник")} · P${u.i + 1} · ${tr(fields[s.map].sectors[s.gates[u.i]])}</small><h3>${tr(name)}</h3><div class="unit-hp"><i></i><strong></strong></div>
 ${row("Броня", '<span id="armor"></span>')}${row("Сопротивление магии", '<span id="res"></span>')}
 ${row("Скорость", '<span id="pace"></span>')}${row("Урон ядру", breachDamage(u) + " HP")}
 ${s.walls.length ? row("Урон заслону", wallDamage(u, s.w) || "Обходит") : ""}
 ${row("Базовая награда", num(reward(u) * (tier?.gold ?? 1)) + " зол." + (!tier && u.boss === 7 ? " · 3 кристалла фарта" : ""))}

 <p id="effects"></p></section>`;
}
export function refreshUnit(s, u) {
  const hp = document.querySelector("#unitCard .unit-hp");
  if (!hp) return;
  hp.querySelector("strong").textContent =
    Math.ceil(u.hp) + " / " + u.max + " HP";
  hp.querySelector("i").style.width = (100 * u.hp) / u.max + "%";
  const deb = enemyModifiers(s, u);
  document.getElementById("armor").textContent =
    Math.round(deb.armor * 100) + "%";
  document.getElementById("res").textContent =
    deb.res === 1 ? "Иммунитет" : Math.round(deb.res * 100) + "%";
  const ritual =
    u.boss === 6 &&
    s.elapsed - u.spawnAt < finalTiming.intro + finalTiming.cast;
  const attacking = u.attack != null;
  document.getElementById("pace").textContent =
    num(ritual || attacking || u.stun > 0 ? 0 : u.speed * (1 - deb.slow) *
      (u.boss===6&&u.bossPhase===3?1+bossPhases[2].value*(bossAbilityScales[s.difficulty]??1):
       u.bossSkill?.id==="predator"&&u.bossSkill.until>s.elapsed?1+u.bossSkill.value:1)) +
    " ед/с";
  const effects = [
    ritual
      ? s.elapsed - u.spawnAt < finalTiming.intro
        ? "Явление"
        : "Заклинание"
      : attacking
        ? "Атакует заслон"
        : u.k === 5
          ? "В полёте"
          : u.k === 6 && s.walls.length
            ? "Проходит сквозь заслон"
            : "В пути",
  ];
  if (u.hidden === false) effects.push("Раскрыт аурой обнаружения");
  if (u.goldFactor) effects.push("Золото ×" + u.goldFactor);
  if (u.k === 9 && !abyssAppearance(u)) {
    const phase=bossPhases[(u.bossPhase??1)-1];
    if(u.boss===6&&phase)effects.push("Фаза "+phase.id+" · "+phase.name);
    const skill=bossAbilities[u.boss]?.[0];
    const next=s.bossEvents?.find(e=>e.uid===u.id&&e.stage==="warning"&&e.until>s.elapsed);
    if(next&&skill)effects.push(skill.name+" через "+Math.ceil(next.until-s.elapsed)+" с");
    if(u.bossSkill?.until>s.elapsed&&skill)effects.push(skill.name+" · ещё "+Math.ceil(u.bossSkill.until-s.elapsed)+" с");
    if(u.bossShield>0)effects.push("Щит · "+num(u.bossShield)+" HP");
  }
  if(s.mode==="curse"){if(u.elite&&ELITES[u.elite])effects.push("Элита · "+ELITES[u.elite].name+": "+ELITES[u.elite].description);for(const m of u.mutations??[])if(MUTATIONS[m])effects.push("Мутация · "+MUTATIONS[m].name);}
  if (deb.slow) effects.push("Замедление −" + num(deb.slow * 100) + "%");
  if (u.stun > 0) effects.push("Оглушение · " + num(u.stun) + " с");
  if (u.dot > 0) effects.push("Горение / яд · " + num(u.dot) + " с");
  if (regen(u)) effects.push("Регенерация " + num(regen(u) * 100) + "% / с");
  document.getElementById("effects").textContent = effects.join("  ·  ");
}

const bank = document.getElementById("bank"),
  network = document.getElementById("network");
let dest = bank.querySelector("select"),
  amount = bank.querySelector("input");
export function refreshBank(room, i, connected) {
  if (!bank.open) return;
  const s = room.s;
  if (!["prep", "fight"].includes(s.phase)) return bank.close();
  bank.querySelector("output").textContent = s.gold[i];
  for (const opt of dest.options) {
    const j = +opt.value;
    opt.disabled = !room.players[j].online;
    const line =
      "P" +
      (j + 1) +
      " · " +
      room.players[j].name +
      " · " +
      fields[s.map].sectors[s.gates[j]] +
      " · " +
      (opt.disabled ? "Вне сети" : s.gold[j] + " зол.");
    if (opt.textContent !== line) opt.textContent = line;
  }
  amount.max = s.gold[i];
  const ok =
    Number.isSafeInteger(+amount.value) &&
    +amount.value > 0 &&
    +amount.value <= s.gold[i];
  bank.querySelector("button.main").disabled =
    !connected || !ok || !room.players[+dest.value]?.online;
}
export function openBank(getRoom, i, send, isOnline) {
  const room = getRoom();
  if (
    !room?.s ||
    room.n < 2 ||
    bank.open ||
    network.open ||
    !["prep", "fight"].includes(room.s.phase)
  )
    return;
  dest.replaceChildren();
  for (let j = 0; j < room.n; j++) if (i !== j) dest.add(new Option("", j));
  const first = room.players.findIndex((p, j) => j !== i && p.online);
  if (first >= 0) dest.value = first;
  amount.value = 50;
  const refresh = () => refreshBank(getRoom(), i, isOnline());
  bank.oninput = refresh;
  bank.onchange = refresh;
  bank.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if (bank.querySelector("button.main").disabled) return;
    send("gift", {
      to: +dest.value,
      amount: +amount.value,
      order: room.s.payments[i] + 1,
    });
    bank.close();
  };
  bank.querySelectorAll("[data-qty]").forEach(
    (el) =>
      (el.onclick = () => {
        amount.value = el.dataset.qty;
        refresh();
      }),
  );
  bank.showModal();
  refresh();
}
for (const dialog of [network, bank])
  dialog.querySelector(".close").onclick = () => dialog.close();
let statsReport, quality;
export function report(event) {
  if (event?.type === "stats")
    statsReport = { ...event, at: performance.now() };
  else if (event) quality = event.type === "quality" ? event : null;
  if (!network.open) return;
  const m = statsReport;
  const latency = (v) => (v == null ? "—" : Math.round(v) + " мс");
  network.querySelector(".netstats").innerHTML =
    row("Пинг", latency(quality?.rtt)) +
    row("Медиана за 5 замеров", latency(quality?.median)) +
    row(
      "Последний пакет",
      m ? latency(m.rx + performance.now() - m.at) + " назад" : "—",
    ) +
    row("Снимок матча", m?.seq || "—") +
    row("Повторные запросы", m?.resyncs ?? 0) +
    row("Переподключения", m?.reconnects ?? 0);
}
setInterval(() => {
  if (network.open) report();
}, 1000);
export function showNetwork(worker) {
  network.showModal();
  report();
  network.querySelector(".main").onclick = () => {
    network.close();
    worker.postMessage({ type: "recover" });
  };
}

export function buffs(s) {
  for (const el of document.querySelectorAll(".boosts"))
    el.textContent = Object.entries(s.buffs[+el.dataset.i])
      .map(([k, v]) => " " + boostNames[k] + " · " + Math.ceil(v) + " с")
      .join(" ");
}
