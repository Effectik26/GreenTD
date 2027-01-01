import {heart} from "./chaos.mjs";
import { hardcoreBuildFactor } from "./hardcore-enemies.mjs";
import { curseConstructionFactor } from "./curse-economy-config.mjs";
import { title } from "./lunar-art.mjs";
import { ornaments } from "./lunar-shell.mjs";
import { amethystTowerPortrait, keepTowerPortraitNodes, restoreTowerPortraitNodes } from "./amethyst-variants.mjs";
import { names as towerNames } from "./tower-names.mjs";
import { items, colors, rarities } from "./items.mjs";
import { luckCrystal } from "./talent-art.mjs";
import { towerPrice, factor } from "./progression.mjs";
import {
  odds,
  stake,
  duration,
  prizeName,
  weight,
  drops,
  prizes,
  cooldown,
} from "./luck.mjs";

import { limits } from "./limits.mjs";
import { towers, slotOf, layouts } from "./data.mjs";
import { clean } from "./lobby.mjs";
import { cue } from "./sound.mjs";
import { auras, auraRange } from "./auras.mjs";
import { greetDealer } from "./dealer-motion.mjs";
const dialog = document.createElement("dialog");
dialog.id = "vault";
document.body.append(dialog);
import { icon } from "./sigils.mjs";
import { reel, permit, announceText, shade } from "./reels.mjs";
const info = (it) =>
  `${it.name} · ${rarities[it.rank]}${it.unique ? " · Уникальный" : ""}\n${it.desc}\nПродажа · ${it.sale} зол. · Шанс за розыгрыш ${odds(it.k, current?.s?.talents?.[mine])}%`;
const tile = (it) =>
  `<article>${icon(it)}<div><b style="color:${colors[it.rank]}">${it.name}</b><br>${info(
    it,
  )
    .slice(it.name.length + 3)
    .replaceAll("\n", "<br>")}</div></article>`;
function slot(s, id, j, attrs = "") {
  const it = items[s.items[id]?.k];
  return `<button class="slot ${id && selected === id ? "picked" : ""}" ${attrs} data-uid="${id || ""}" draggable="${!!it}" title="${it ? info(it) : "Свободно"}">${it ? icon(it) : j + 1}</button>`;
}
export const pockets = (s, t, own) =>
  `<div class="pockets">${t.slots.map((id, j) => slot(s, id, j, own ? 'data-a="bag"' : "disabled")).join("")}</div>`;
const quotes = [
  "Огр честный! Почти!",
  "Кристаллы твои — теперь кристаллы огра!",
  "Огр не виноват, что ты бедный!",
  "Большой выигрыш! Огр расстроен!",
  "Огр снова победил!",
  "Твоя башня теперь сильная!",
  "Огр тоже хочет легендарку!",
  "У огра всё по-честному. Наверное",
];
const reward = (r) =>
  r.k != null ? items[r.k].name : prizeName(prizes[r.pid], r.talents);
let selected = 0,
  focus = -1,
  tab = "",
  last = "",
  current,
  send,
  mine,
  seen = 0,
  animation = false;
export function openGear(mode, room, i, sendAction, id, uid = 0) {
  selected = uid;
  focus = id;
  mine = i;
  send = sendAction;
  dialog.classList.toggle("isCasino", mode === "casino");
  tab = mode;
  if (mode === "casino") { greetDealer();cue("dealer",layouts[room.s.map]?.ogre); }
  last = "";
  seen = room.s.history[i].length;
  if (!dialog.open) dialog.show();
  refreshGear(room);
}
const options = {
  casino: "Огр",
  bag: "Сумка",
  catalog: "Артефакты",
  log: "Журнал",
  team: "Союзники",
};
const btn = (a, text, other = "") =>
  `<button data-op="${a}" ${other}>${text}</button>`;
function bag(s, i) {
  const inv = s.bags[i],
    obj = s.items[selected],
    it = obj?.owner === i && items[obj.k];
  const ts = Object.entries(s.built)
    .filter(([, t]) => t.slots && t.i === i)
    .sort(([a], [b]) => +(+b === focus) - +(+a === focus));
  const stash = inv.concat(
    Array(Math.max(0, limits.pack - inv.length)).fill(null),
  );
  return `<div class="cols"><section><div class="tokenInventory">${permit} Токены строительства · ${s.permits[i]}</div><h3>Сумка · ${inv.length} / ${limits.pack}</h3><div class="stash" data-dest="-1">${stash.map((uid, j) => (j === limits.pack ? "<small>Резерв</small>" : "") + slot(s, uid, j)).join("")}</div>${it ? tile(it) + `<div class="flex">${!inv.includes(selected) ? btn("bag", "Снять") : ""}${btn("sell", "Продать · " + it.sale)}${current.players.map((p, j) => (j !== i ? btn("give", "Передать P" + (j + 1), 'data-to="' + j + '" ' + (p.online ? "" : "disabled")) : "")).join("")}</div>` : "<p>Выберите предмет в сумке или на башне. Предметы выдаёт огр.</p>"}
 <p>Перетащите предмет в ячейку башни либо выберите предмет и щёлкните по ячейке. Занятые ячейки меняются местами. Повторный щелчок отменяет выбор. Две копии одного предмета дают один бонус.</p></section>
 <section><h3>Атакующие башни</h3>${ts.map(([d, t]) => `<div class="rack"><img loading="eager" decoding="async" width="62" height="65" alt="" src="${amethystTowerPortrait(t)}"><b>№ ${slotOf(+d, s.map) + 1} · ${t.chaos?releaseTr(heart.name):releaseTr(towerNames[t.k])+" · "+releaseTr("Ур.")+" "+t.l}</b><div class="pockets">${t.slots.map((uid, j) => slot(s, uid, j, `data-dest="${d}" data-j="${j}"`)).join("")}</div></div>`).join("") || "<p>Постройте атакующую башню.</p>"}</section></div>`;
}
function casino(s, i) {
  const n = s.talents?.[i],
    price = stake(n),
    percent = (j) =>
      +(100 * Math.min(1, drops[j].chance * factor(n, "drop"))).toFixed(3);
  const r = s.history[i].at(-1),
    p = r?.done ? prizes[r.pid] : null;
  const quote = !r
    ? 0
    : !p
      ? 7
      : p.type === "item"
        ? r.rank > 2
          ? 6
          : 5
        : p.type === "jackpot"
          ? 3
          : p.type === "loss"
            ? 1
            : 4;
  return `<div class="cols"><section class="ogre"><img alt="Огр Грум" src="/ogre-heart.webp"><h3>Грум · хранитель удачи</h3><p>«${p?.type === "permit" ? "Печать твоя! Выбирай участок." : p && quote === 4 && p.type !== "loss" ? "Удача сегодня на твоей стороне." : quotes[quote]}»</p>
 ${reel(r)}
 <div class="payout" style="color:${p ? shade(r) : "#c7dad7"}">${p ? (r.k != null ? tile(items[r.k]) : reward(r)) : r ? "Барабан вращается…" : "Выберите момент для розыгрыша"}</div>
 ${btn("spin", s.freeSpin[i] ? "Фортуна · бесплатно" : "Разыграть · " + price + " "+luckCrystal(), 'class="main wide"')}
 <p>Кристаллы фарта получает владелец линии. Шанс за врага — ${percent(0)}%, за босса — ${percent(1)}%. За Аурекса — ${s.mode==="curse"?6:3} кристалла фарта гарантированно.${s.mode==="curse"?" Каждое обычное выпадение даёт вдвое больше кристаллов.":""}</p>
 <p class="tokenInventory">${permit} Токены строительства · ${s.permits[i]}</p>
 <p>Токен открывает одну площадку. Строительство оплачивается отдельно. Предметы остаются до конца матча. Усиления длятся ${duration(n)} с.</p></section>
 <section><details class="odds"><summary>Шансы за один розыгрыш</summary>${prizes.map((p) => `<div class="stat"><span>${prizeName(p, n)}</span><b>${+(weight(p, n) / 100).toFixed(4)}%</b></div>`).join("")}<p>Сумма 100%. Уникальные предметы идут отдельной строкой. Внутри каждой группы шансы равны.</p></details></section></div>`;
}
export function refreshGear(room) {
  if (!dialog.open) return;
  dialog.classList.toggle("isCasino", tab === "casino");
  dialog.dataset.tab=tab;
  current = room;
  const s = room.s,
    i = mine;
  if (!s || s.sync || !["prep", "fight"].includes(s.phase))
    return dialog.close();
  if (s.items[selected]?.owner !== i) selected = 0;
  const h = s.history[i],
    key = JSON.stringify([
      tab,
      s.paused,
      selected,
      h.length,
      h.at(-1)?.done,
      s.permits[i],
      tab === "log" ? s.history.map((a) => [a.length, a.at(-1)?.done]) : 0,
      s.transferNo,
      tab === "bag"
        ? [
            s.items,
            s.bags[i],
            Object.entries(s.built).map(([d, t]) => [d, t.uid, t.l, t.chaos, t.slots]),
            room.players.map((p) => p.online),
          ]
        : tab === "team"
          ? [room.players, s.gold, s.walls, s.crystals]
          : null,
    ]);
  if (last !== key) {
    const opened = dialog.querySelector("details.odds")?.open;
    animation = seen < h.length;
    seen = h.length;
    const scroll = dialog.querySelector(".vaultBody")?.scrollTop||0;
    const portraitNodes=keepTowerPortraitNodes(dialog);
    dialog.innerHTML =
      `${ornaments}<button class="lunarClose" data-op="close" aria-label="Закрыть"><svg><use href="#lunar-close"/></svg></button>
      <div class="vaultBody">${title(tab==="bag"?"Сумка героя":options[tab],"bag")}<small class="purple" id="crys"></small><div class="flex tabs">${Object.entries(
        options,
      )
        .filter(([k]) => k !== "team" || s.n > 1)
        .map(([k, v]) => btn(k, v, k === tab ? 'class="main"' : ""))
        .join("")}</div>` +
      (tab === "casino"
        ? casino(s, i)
        : tab === "bag"
          ? bag(s, i)
          : tab === "catalog"
            ? '<div class="catalog">' + items.map(tile).join("") + "</div>"
            : tab === "team"
              ? room.players
                  .map(
                    (p, j) =>
                      `<article><b>P${j + 1}　${clean(p.name)} · Ур. ${p.level} · ${p.online ? "В сети" : "Нет связи"}</b>　${s.gold[j]} зол.　${luckCrystal()} ${s.crystals[j]}${s.walls.length ? `　Заслон ${s.walls[j]}` : ""}　Убийства ${s.totals[j].kills}</article>`,
                  )
                  .join("")
              : `<h3>${s.n === 1 ? "Журнал" : "Журнал отряда"}</h3>${
                  s.history
                    .flat()
                    .filter((r) => r.done)
                    .sort((a, b) => b.rollId - a.rollId)
                    .map(
                      (r) =>
                        `<div class="stat"><span>№ ${r.rollId} · Волна ${r.w}</span><b style="color:${shade(r)}">${announceText(r, current.players)}</b></div>`,
                    )
                    .join("") || "Розыгрышей пока нет."
                }${(s.transfers || [])
                  .filter((r) => r.to === i || r.from === i)
                  .map(
                    (r) =>
                      `<p>Волна ${r.w} · P${r.from + 1} → P${r.to + 1} · ${items[r.k].name}</p>`,
                  )
                  .join("")}`) + "</div>";
    if (opened && dialog.querySelector("details.odds"))
      dialog.querySelector("details.odds").open = true;
    dialog.querySelector(".vaultBody").scrollTop = last ? scroll : 0;
    restoreTowerPortraitNodes(dialog,portraitNodes);
    last = key;
  }
  dialog.querySelector("#crys").textContent =
    "Кристаллы фарта · " + s.crystals[i] + (s.freeSpin[i] ? " · Фортуна" : "");
  const b = dialog.querySelector("[data-op=spin]");
  if (s.paused) {
    dialog
      .querySelectorAll("[data-op=give],[data-op=sell],.cols [data-op=bag]")
      .forEach((el) => (el.disabled = true));
    dialog.querySelector("#crys").textContent += " · Пауза";
  }
  if (b)
    b.disabled =
      s.paused ||
      (!s.freeSpin[i] && s.crystals[i] < stake(s.talents?.[i])) ||
      (h.length && s.elapsed - h.at(-1).at < cooldown - 1e-6);
}
function move(uid, el) {
  const d = el.closest("[data-dest]");
  if (current.s.paused || !d || !uid || uid === +d.dataset.uid) return;
  send("moveItem", {
    uid,
    dest: +d.dataset.dest,
    slot: +d.dataset.j,
    expect: +d.dataset.uid || null,
  });
  selected = 0;
}
dialog.onclose = () => {
  selected = 0;
};
dialog.ondragstart = (e) => {
  const uid = e.target.closest("[data-uid]")?.dataset.uid;
  if (uid) e.dataTransfer.setData("text/plain", uid);
};
dialog.ondragover = (e) => {
  if (e.target.closest("[data-dest]")) e.preventDefault();
};
dialog.ondrop = (e) => {
  e.preventDefault();
  move(+e.dataTransfer.getData("text/plain"), e.target);
};
dialog.onclick = (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const { op, uid, to, dest } = el.dataset;
  if (op === "close") return dialog.close();
  if (op === "spin") {
    if (current.s.paused) return;
    el.disabled = true;
    send("spin", { order: current.s.history[mine].length + 1 });
    return;
  }
  if (op === "give" || op === "sell" || (op === "bag" && el.closest(".cols"))) {
    send(op === "give" ? "giveItem" : op === "sell" ? "sellItem" : "moveItem", {
      uid: selected,
      to: +to,
      dest: -1,
      expect: null,
    });
    selected = 0;
  } else if (op in options) {
    tab = op;
    if (op === "casino") { greetDealer();cue("dealer",layouts[current.s.map]?.ogre); }
    last = "";
  } else if (uid !== undefined) {
    if (selected && dest !== undefined && selected !== +uid) move(selected, el);
    else selected = +uid === selected ? 0 : +uid;
  }
  refreshGear(current);
};
export function chooseAura(s, i, id, send) {
  const d = document.createElement("dialog");
  d.id = "choose";
  document.body.append(d);
  const cost=a=>{const b=towerPrice(s.talents[i],a.cost);return s.mode==="curse"?Math.ceil(b*hardcoreBuildFactor(s)*curseConstructionFactor(s,i)):b};
  d.innerHTML = `<button class="close">×</button><h2>Башня поддержки</h2><p>Все союзные башни или враги внутри круга. Из одинаковых аур действует сильнейшая.</p><div class="catalog">${auras.map((a) => `<button class="${a.key === "detect" ? "revealAura" : ""}" data-aura="${a.id}" ${s.gold[i] < cost(a) ? "disabled" : ""}><img class="auraPortrait" src="${amethystTowerPortrait({k:7,aura:a.id})}" width="64" height="64" alt=""><strong>${a.name} · ${cost(a)}</strong><br>${a.text}${a.key === "detect" ? " на волнах 7, 21, 34, 38" : " · " + a.base + "%"}<br>Радиус ${auraRange(a, 1, 0, s.special.detectionRadius)}</button>`).join("")}</div>`;
  d.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.aura) send("build", { id, k: 7, aura: +b.dataset.aura });
    d.close();
  };
  d.onclose = () => d.remove();
  d.showModal();
}
export function changes(a, b, i, note) {
  if (!a || !b) return;
  const count = b.totals[i].crystals - a.totals[i].crystals;
  if (count > 0) {
    cue("crystal");
    note("♦ +" + count + " · Кристаллы фарта");
  }
  for (const r of b.transfers.filter((r) => r.no > a.transferNo))
    if (r.to === i)
      note("P" + (r.from + 1) + " передал вам «" + items[r.k].name + "»");
}
import { summaryBlock } from "./profile-ui.mjs";
import {t as releaseTr,formatNumber as releaseNumber} from "./i18n.mjs";
export function results(room, i, account) {
  const s = room.s;
  if (s.finale < 5) return "";
  return `<section class="panel center summary">${summaryBlock(room, account, i)}<details><summary>${releaseTr("Статистика отряда")}</summary>${s.totals
    .map((t, j) => {
      const h = s.history[j],
        best = h
          .map((r) => items[r.k])
          .filter(Boolean)
          .sort((a, b) => b.rank - a.rank)[0];
      return `<article><b>P${j + 1} · ${clean(room.players[j].name)} · ${releaseTr("Ур.")} ${room.players[j].level}</b>　${releaseTr("Урон")} ${releaseNumber(Math.floor(t.damage))} · ${releaseTr("Убито")} ${t.kills} · ${releaseTr("Боссов")} ${t.bosses}<br>${releaseTr("Башни")} ${t.built} · ${releaseTr("Улучшения")} ${t.up} · ${releaseTr("Заработано")} ${t.earned} · ${releaseTr("Потрачено")} ${t.spent}<br>${releaseTr("Кристаллы фарта")} ${t.crystals} · ${releaseTr("Розыгрыши")} ${h.length} · ${releaseTr("Площадок открыто")} ${s.expanded[j]} · ${releaseTr("Предметы")} ${t.items} · ${releaseTr("Лучший")} ${best ? releaseTr(best.name) + " (" + releaseTr(rarities[best.rank]) + ")" : "—"}<br>${releaseTr("Награды")} · ${h.map(reward).join(", ") || "—"}</article>`;
    })
    .join(
      "",
    )}</details><div class="flex">${i ? "" : `<button class="main" data-a="again" ${room.players.every((p) => p.online) ? "" : "disabled"}>${releaseTr("Ещё матч")}</button><button data-a="lobby">${releaseTr("В лобби")}</button>`}<button data-a="toProfile">${releaseTr("Профиль")}</button><button data-a="toMenu">${releaseTr("В меню")}</button></div></section>`;
}
