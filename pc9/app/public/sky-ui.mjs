import {t as tr,getLanguage} from "./i18n.mjs";
import { count } from "./waves.mjs";
import { skyTime, preparingBoss, modifierText } from "./sky.mjs";
const title = { day: "День", night: "Ночь", blood: "Багровая ночь" };
const disc = {
  day:
    '<circle cx="20" cy="20" r="9" fill="currentColor"/>' +
    Array.from(
      { length: 12 },
      (_, j) =>
        '<path fill="currentColor" transform="rotate(' +
        j * 30 +
        ' 20 20)" d="M20 1L22 9H18Z"/>',
    ).join(""),
  night:
    '<path fill="currentColor" d="M25 4a16 16 0 1 0 10 24A17 17 0 0 1 25 4M31 8l1.6 4.7L37 14l-4.4 1.3L31 20l-1.6-4.7L25 14l4.4-1.3Z"/>',
  blood:
    '<defs><radialGradient id="sanguine" cx=".36" cy=".31" r=".71"><stop stop-color="#ffc38c"/><stop offset=".52" stop-color="#ed4d36"/><stop offset="1" stop-color="#730b23"/></radialGradient></defs><circle cx="20" cy="20" r="16" fill="url(#sanguine)" stroke="#ffab74"/><g fill="#790e23" opacity=".43"><path d="M5 16l6-9 4-2-2 6 6 1-3 5-6-1-2 6zM14 31l4-6 5-1 3-5 5-1 3 7-4 5-6 4-3-4Z"/><circle cx="26" cy="12" r="3"/><circle cx="18" cy="21" r="2"/></g>',
};
function clock(n) {
  const h = Math.floor(n / 3600),
    m = Math.floor(n / 60) % 60;
  return (
    (h ? h + ":" : "") +
    String(m).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
// Initialize each newly rendered bar at its authoritative value. A new CSS
// transform transition must never start at the identity (a full bar).
function progress(s, state) {
  const { name, left, duration } = state;
  const fraction = name === "blood"
    ? 1 - ((s.left || 0) * s.n +
      s.units.reduce((n, u) => n + Math.min(1, u.hp / u.max), 0)) /
      (s.n * count(s.w, s.laneSize ?? s.n))
    : 1 - left / duration;
  return Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : 0;
}
export function dial(s,i) {
  const state = skyTime(s), { name, c } = state,
    blood = name === "blood", effect = tr(modifierText(s.weather,s.talents?.[i])),
    key = encodeURIComponent(JSON.stringify([name, c.day, c.night, effect, getLanguage()]));
  return `<div class="solar ${name}" data-solar-key="${key}" tabindex="0" aria-label="${tr(title[name])}"><svg viewBox="0 0 40 40">${disc[name]}</svg><b>${tr(title[name])}</b><time></time><span><strong class="${name === "day" ? "boon" : "curse"}">${effect}</strong></span><i style="transform:scaleX(${progress(s,state)})"></i><small>${tr("День")} · ${c.day} с　 ${tr("Ночь")} · ${c.night} с<br>${blood ? "Один штраф 10–20% до зачистки.<br>Полоса показывает прогресс волны.<br><output></output>" : "На каждую фазу один эффект 2–7%.<br>Днём он помогает, ночью мешает."}</small></div>`;
}
export function updateDial(ui, s) {
  const el = ui.querySelector(".solar");
  if (!el) return;
  const state = skyTime(s), { name, left, c } = state;
  let seconds = Math.ceil(left - 1e-6);
  const blood = name === "blood";
  const value =
    s.lab?.sky ? "F8" : blood ? tr("До зачистки") : s.mode==="curse"&&s.weather?.forcedNight?tr("До конца проклятия"):clock(seconds);
  const time = el.querySelector("time");
  if (time.textContent !== value) time.textContent = value;
  const hint = tr("Цикл")+" "+state.number+" · "+tr("Матч")+" "+clock(Math.floor(s.elapsed));
  if(time.title!==hint)time.title=hint;
  if (blood) {
    const out = el.querySelector("output"),
      msg =
        tr(state.day ? "День" : "Ночь") +
        " №" +
        state.number +
        " · "+tr("смена через")+" " +
        clock(seconds);
    if (out.textContent !== msg) out.textContent = msg;
  }
  const bar=el.querySelector("i"), transform="scaleX("+progress(s,state)+")";
  if(bar.style.transform!==transform)bar.style.transform=transform;
  if (preparingBoss(s)) {
    const btn = ui.querySelector("[data-a=wave]");
    if (btn) {
      const wait = s.countdown <= c.warning + 1e-6;
      if (btn.disabled !== wait || !btn.dataset.rush) {
        btn.dataset.rush = "1";
        btn.disabled = wait;
        btn.textContent = wait ? "Босс приближается" : "До " + c.warning + " с";
      }
    }
  }
}
