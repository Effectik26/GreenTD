import {steamMenuHTML} from "./steam-ui.mjs";
import { brand, menuFrame, choice } from "./heraldry.mjs";
import { t, languagePicker, getLanguage } from "./i18n.mjs";
import { volume, soundOn, channels } from "./sound.mjs";
import { qualityPicker } from "./scene.mjs";
import { gauge, GEM } from "./progression.mjs";
import { treeSpent } from "./talent-tree.mjs";
import { insignia, engraving, uniqueCrystal } from "./talent-art.mjs";
const items = [
  ["training", "Обучение"],
  ["solo", "Одиночная игра"],
  ["coop", "Кооператив"],
  ["profile", "Таланты"],
  ["book", "Атлас мира"],
  ["options", "Настройки"],
  ["leave", "Выход"],
];
const heading = Object.fromEntries(items);
const switches = (id, label, values, val) =>
  `<label>${t(label)}<select id="${id}">${Object.entries(values)
    .map(
      ([k, v]) =>
        `<option value="${k}" ${val === k ? "selected" : ""}>${t(v)}</option>`,
    )
    .join("")}</select></label>`;
export const motionMode = () =>
  localStorage.valeBackdrop ||
  (matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "on");
export const soundLabel = () => t(soundOn() ? "Включён" : "Выключен");
const locale = () => `<aside class="voidward-locale">${languagePicker()}</aside>`;
// A small, deterministic set of transparent, compositor-only atmosphere layers.
// Coordinates are relative to the original 1672×941 artwork, not the window.
const emberOrigins = [
  [29.4,63.4,12],[29.1,62.1,21],[30.8,60.8,13],[28.1,60.1,20],
  [65.6,80.7,9],[66.8,79.8,16],[67.1,77.7,15],[64.7,78.6,12],
  [60.5,61.0,10],[61.8,60.3,14],[63.2,60.8,16],
  [83.5,15.0,7],[88.5,14.0,12],[92.3,19.2,14],[94.8,28.0,13],
  [92.5,39.7,11],[85.6,45.5,16],[80.2,40.8,14],[76.6,31.4,11],
  [80.7,22.6,15],[91.0,47.6,18],[75.6,25.1,19]
];
const menuAtmosphere = `<div class="voidward-atmosphere" aria-hidden="true" inert>
 <div class="void-scene-fx">
  <div class="void-portal"><div class="void-portal-glow"></div><div class="void-portal-arcs"></div><div class="void-portal-inner"></div></div>
  <svg class="void-lightning void-lightning-a" viewBox="1250 140 400 300" preserveAspectRatio="none"><path d="M1352 188l-31 10 25 15-39 19 16 17-34 16m154-116 19 24-10 23 23 5 11 19m126 106-27 4 11 19-23 18 11 17" stroke-linejoin="round"/></svg>
  <svg class="void-lightning void-lightning-b" viewBox="1250 140 400 300" preserveAspectRatio="none"><path d="M1278 315l30-5-14 17 32 8-18 16 25 10m166 52-16-19 27-6-7-23 25-4m34-178-18 7 17 16-22 10 14 12" stroke-linejoin="round"/></svg>
  <div class="void-brazier void-brazier-one"></div><div class="void-brazier void-brazier-two"></div><div class="void-brazier void-brazier-three"></div>
  <div class="void-fog void-fog-one"></div><div class="void-fog void-fog-two"></div>
  ${[[81.8,12.9,-22,18],[91.1,11.4,33,22],[95.8,21.4,48,16],[94.0,42.0,-32,19],[77.8,35.5,17,13],[83.2,46.2,-44,16]].map(([x,y,angle,size],i)=>`<span class="void-shard" style="--x:${x}%;--y:${y}%;--angle:${angle}deg;--size:${size}px;--delay:-${i*.83}s;--duration:${4.8+i*.55}s"></span>`).join("")}

  ${emberOrigins.map(([x,y,travel],i)=>`<span class="void-ember" style="--x:${x}%;--y:${y}%;--travel:${travel}px;--drift:${(i%2?1:-1)*(8+i%5*4)}px;--delay:-${(i*.71)%7}s;--duration:${3.3+(i%7)*.54}s;--size:${2+i%3}px"></span>`).join("")}
 </div></div>`;

function content(page, n) {
  switch (page) {
    case "coop":
      return `<div class="steam-coop-content"><div class="seats">${["До 2 игроков", "До 3 игроков", "До 4 игроков"].map((v, i) => `<button data-a="size" data-j="${i + 2}" aria-pressed="${n === i + 2}">${t(v)}</button>`).join("")}</div>
 ${steamMenuHTML(n)}</div><section class="steam-lan-controls"><div class="steam-lan-title">LAN / VPN</div><div class="steam-lan-buttons"><button class="wide main" data-a="create">${t("Создать комнату")}</button><button class="wide" data-a="join">${t("Подключиться по IP")}</button></div></section>`;
    case "options":
      return `<div class="config">${qualityPicker()}
 ${switches("menuFX", "Фон меню", { on: "Живой", still: "Статичный" }, motionMode())}
 ${switches("crits", "Критические удары", { all: "Все", few: "Реже", off: "Выкл." }, localStorage.valeCrit || "all")}
 <div>${t("Звук")} <button data-a="sound" aria-pressed="${soundOn()}">${soundLabel()}</button></div>
 <section class="mixer">${Object.entries(channels)
   .map(
     ([key, label]) =>
       `<label><span>${t(label)}</span><input data-mix="${key}" aria-label="${t(label)}" type="range" min="0" max="100" value="${volume(key)}"><output>${volume(key)}%</output></label>`,
   )
   .join("")}</section>
 <button data-a="full">${t("Полный экран")}　 F11</button>
 <details><summary>${t("Управление")}</summary>${switches("panSpeed", "Скорость камеры", { 0.7: "Низкая", 1: "Обычная", 1.5: "Высокая" }, localStorage.valePan || "1")}<p>${["Стрелки — камера","Колесо — масштаб","ПКМ — наклон","Пробел — к своим воротам","P — профиль","T — таланты","B/I — сумка","C — строительство","F — шахта","Pause — пауза","M — звук","F9 — интерфейс","G — золото","R — казино","V — разведка","Enter — чат"].map((k,i)=>t(k)+(i%2===1?"<br>":"　·　")).join("")}</p></details></div>`;
    case "leave":
      return `<p>${t("Выйти из VOIDWARD TD?")}</p><button class="wide main" data-a="quit">${t("Выйти из игры")}</button>`;
  }
}
export function front(page, nick, n, account) {
  if (page)
    return `<main class="haven sub voidward-sub">${locale()}<section class="slate"><h2>${t(heading[page])}</h2>${content(page, n)}
 <button class="returnBtn" data-a="return">${t(page === "leave" ? "Отмена" : "Назад")}</button></section></main>`;
  const g = gauge(account.xp),
    points = Math.max(0,g.points - treeSpent(account.talentTree?.ranks??{}));
  return `<main class="haven voidward-haven" data-motion="${motionMode()==="on"?"on":"still"}">${menuAtmosphere}
 <header class="rc-brand">${brand}</header>
 <div class="west">${menuFrame}<nav aria-label="${t("Главное меню")}">${items.map(([key,label])=>choice([key,t(label)])).join("")}</nav></div>
 ${engraving()}<button class="captain" data-a="profile" aria-label="${t("Открыть профиль игрока")}"><img class="voidward-avatar" src="/voidward-avatar.webp" alt="" aria-hidden="true" draggable="false"/>${insignia(g.rank,treeSpent(account.talentTree?.ranks??{})===30)}
 <span class="pilot"><b dir="auto" data-no-i18n>${nick}</b><small>${t("Ур.")} ${g.level}</small><span class="xpRail"><i style="width:${g.percent}%"></i></span></span>
 <span class="jewelCount" title="${t("Кристаллы уникальности")}">${uniqueCrystal()}${Math.floor(account.gems / GEM)}</span>
 ${points ? `<em title="${t("Свободные очки талантов")}">+${points}</em>` : ""}</button>
 ${locale()}<footer class="rc-menu-footer"><span class="voidward-version"><i></i> DEMO 0.24.3 · SINGULARITY　·　${getLanguage()==="ru"?"18 / 10 ВОЛН":"18 / 10 WAVES"}　·　1–4</span></footer></main>`;
}
