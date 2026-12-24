import { brand, choice } from "./heraldry.mjs";
import { volume, soundOn, channels } from "./sound.mjs";
import { qualityPicker } from "./scene.mjs";
import { gauge, GEM, talents } from "./progression.mjs";
import { treeSpent } from "./talent-tree.mjs";
import { insignia, engraving, uniqueCrystal } from "./talent-art.mjs";
const items = [
  ["solo", "Одиночная игра"],
  ["coop", "Кооператив"],
  ["profile", "Профиль и таланты"],
  ["book", "Атлас мира"],
  ["options", "Настройки"],
  ["leave", "Выход"],
];
const heading = Object.fromEntries(items);
const switches = (id, label, values, val) =>
  `<label>${label}<select id="${id}">${Object.entries(values)
    .map(
      ([k, v]) =>
        `<option value="${k}" ${val === k ? "selected" : ""}>${v}</option>`,
    )
    .join("")}</select></label>`;
export const motionMode = () =>
  localStorage.valeBackdrop ||
  (matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "on");
export const soundLabel = () => (soundOn() ? "Включён" : "Выключен");
function content(page, n) {
  switch (page) {
    case "coop":
      return `<div class="seats">${["До 2 игроков", "До 3 игроков", "До 4 игроков"].map((v, i) => `<button data-a="size" data-j="${i + 2}" aria-pressed="${n === i + 2}">${v}</button>`).join("")}</div>
 <button class="wide main" data-a="create">Создать комнату</button><button class="wide" data-a="join">Подключиться по IP</button>`;
    case "options":
      return `<div class="config">${qualityPicker()}
 ${switches("menuFX", "Фон меню", { on: "Живой", still: "Статичный" }, motionMode())}
 ${switches("crits", "Критические удары", { all: "Все", few: "Реже", off: "Выкл." }, localStorage.valeCrit || "all")}
 <div>Звук <button data-a="sound" aria-pressed="${soundOn()}">${soundLabel()}</button></div>
 <section class="mixer">${Object.entries(channels)
   .map(
     ([key, label]) =>
       `<label><span>${label}</span><input data-mix="${key}" aria-label="${label}" type="range" min="0" max="100" value="${volume(key)}"><output>${volume(key)}%</output></label>`,
   )
   .join("")}</section>
 <button data-a="full">Полный экран　 F11</button>
 <details><summary>Управление</summary>${switches("panSpeed", "Скорость камеры", { 0.7: "Низкая", 1: "Обычная", 1.5: "Высокая" }, localStorage.valePan || "1")}<p>Стрелки — камера　·　Колесо — масштаб<br>ПКМ — наклон　·　Пробел — к своим воротам<br> P — профиль　·　T — таланты　·　B/I — сумка<br>C — строительство　·　F — шахта<br>Pause — пауза　·　M — звук　·　F9 — интерфейс<br>G — золото　·　R — казино<br>V — разведка　·　Enter — чат</p></details></div>`;
    case "leave":
      return '<p>Выйти из VOIDWARD TD?</p><button class="wide main" data-a="quit">Выйти из игры</button>';
  }
}
export function front(page, nick, n, account) {
  if (page)
    return `<main class="haven sub"><section class="slate"><h2>${heading[page]}</h2>${content(page, n)}
 <button class="returnBtn" data-a="return">${page === "leave" ? "Отмена" : "Назад"}</button></section></main>`;
  const g = gauge(account.xp),
    points = Math.max(0,g.points - treeSpent(account.talentTree?.ranks??{}));
  return `<main class="haven"><div class="west"><header class="rc-brand">${brand}<p>ЗАЩИТИ ПОСЛЕДНИЙ ТРОН</p><span>ТАКТИЧЕСКАЯ ОБОРОНА · 1–4 ИГРОКА</span></header><nav aria-label="Главное меню">${items.map(choice).join("")}</nav></div>
 ${engraving()}<button class="captain" data-a="profile" aria-label="Открыть профиль игрока">${insignia(g.rank,treeSpent(account.talentTree?.ranks??{})===30)}
 <span class="pilot"><b>${nick}</b><small>Ур. ${g.level}</small><span class="xpRail"><i style="width:${g.percent}%"></i></span></span>
 <span class="jewelCount" title="Кристаллы уникальности">${uniqueCrystal()}${Math.floor(account.gems / GEM)}</span>
 ${points ? `<em title="Свободные очки талантов">+${points}</em>` : ""}</button><footer class="rc-menu-footer"><span><i></i> Одиночная игра и кооператив</span><span>Версия 0.24.0 · RC 1</span></footer></main>`;
}
