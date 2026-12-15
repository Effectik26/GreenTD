import { brand, choice } from "./heraldry.mjs";
import { volume, soundOn, channels } from "./sound.mjs";
import { qualityPicker } from "./scene.mjs";
import { gauge, GEM } from "./progression.mjs";
import { insignia, engraving } from "./talent-art.mjs";
const items = [
  ["solo", "Одиночная игра"],
  ["coop", "Кооператив"],
  ["profile", "Профиль и таланты"],
  ["options", "Настройки"],
  ["leave", "Выход из игры"],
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
      return `<div class="seats">${["До двух", "До трёх", "До четырёх"].map((v, i) => `<button data-a="size" data-j="${i + 2}" aria-pressed="${n === i + 2}">${v}</button>`).join("")}</div>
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
 <details><summary>Управление</summary>${switches("panSpeed", "Скорость камеры", { 0.7: "Низкая", 1: "Обычная", 1.5: "Высокая" }, localStorage.valePan || "1")}<p>Стрелки — камера　·　Колесо — масштаб<br>ПКМ — наклон　·　Пробел — к своим воротам<br> P — пауза　·　M — звук　·　F9 — интерфейс<br>G — золото　·　I — сумка　·　R — казино<br>V — разведка　·　Enter — чат</p></details></div>`;
    case "leave":
      return '<p>Покинуть Южные врата?</p><button class="wide main" data-a="quit">Выйти из игры</button>';
  }
}
export function front(page, nick, n, account) {
  if (page)
    return `<main class="haven sub"><section class="slate"><h2>${heading[page]}</h2>${content(page, n)}
 <button class="returnBtn" data-a="return">${page === "leave" ? "Отмена" : "Назад"}</button></section></main>`;
  const g = gauge(account.xp),
    points = g.points - account.learned;
  return `<main class="haven"><div class="west">${brand}<nav aria-label="Главное меню">${items.map(choice).join("")}</nav></div>
 ${engraving()}<button class="captain" data-a="profile" aria-label="Открыть профиль игрока">${insignia(g.rank)}
 <span class="pilot"><b>${nick}</b><small>Ур. ${g.level}</small><span class="xpRail"><i style="width:${g.percent}%"></i></span></span>
 <span class="jewelCount" title="Кристаллы фарта"><svg viewBox="0 0 24 32"><path fill="#766295" d="M12 1L22 11L18 24L12 31L4 23L2 11Z"/><path fill="#e5ceff" d="M2 11L12 1L8 12L12 31Z"/><path fill="#bfa3e5" d="M12 1L22 11L16 12L12 31Z"/><path fill="#745295" d="M8 12H16L12 31Z"/></svg>${Math.floor(account.gems / GEM)}</span>
 ${points ? `<em title="Свободные очки талантов">+${points}</em>` : ""}</button></main>`;
}
