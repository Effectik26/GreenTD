import { brand, menuFrame, choice } from "./heraldry.mjs";
import { t, languagePicker } from "./i18n.mjs";
import { volume, soundOn, channels } from "./sound.mjs";
import { qualityPicker } from "./scene.mjs";
import { gauge, GEM } from "./progression.mjs";
import { treeSpent } from "./talent-tree.mjs";
import { insignia, engraving, uniqueCrystal } from "./talent-art.mjs";
const items = [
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
function content(page, n) {
  switch (page) {
    case "coop":
      return `<div class="seats">${["До 2 игроков", "До 3 игроков", "До 4 игроков"].map((v, i) => `<button data-a="size" data-j="${i + 2}" aria-pressed="${n === i + 2}">${t(v)}</button>`).join("")}</div>
 <button class="wide main" data-a="create">${t("Создать комнату")}</button><button class="wide" data-a="join">${t("Подключиться по IP")}</button>`;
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
  return `<main class="haven voidward-haven"><div class="voidward-atmosphere" aria-hidden="true"></div>
 <header class="rc-brand">${brand}</header>
 <div class="west">${menuFrame}<nav aria-label="${t("Главное меню")}">${items.map(([key,label])=>choice([key,t(label)])).join("")}</nav></div>
 ${engraving()}<button class="captain" data-a="profile" aria-label="${t("Открыть профиль игрока")}"><img class="voidward-avatar" src="/voidward-avatar.webp" alt="" aria-hidden="true" draggable="false"/>${insignia(g.rank,treeSpent(account.talentTree?.ranks??{})===30)}
 <span class="pilot"><b dir="auto" data-no-i18n>${nick}</b><small>${t("Ур.")} ${g.level}</small><span class="xpRail"><i style="width:${g.percent}%"></i></span></span>
 <span class="jewelCount" title="${t("Кристаллы уникальности")}">${uniqueCrystal()}${Math.floor(account.gems / GEM)}</span>
 ${points ? `<em title="${t("Свободные очки талантов")}">+${points}</em>` : ""}</button>
 ${locale()}<footer class="rc-menu-footer"><span class="voidward-version"><i></i> ${t("Версия")} 0.24.0 · RC 2</span></footer></main>`;
}
