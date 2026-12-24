import { t as tr } from "./i18n.mjs";
import { bossWave } from "./sky.mjs";
import { invisible } from "./special.mjs";
import { preview } from "./waves.mjs";
import { cue } from "./sound.mjs";
const dialog = document.createElement("dialog");
dialog.id = "scout";
document.body.append(dialog);
const pct = (x) => Math.round(100 * x) + "%";
function entry(d) {
  return `<article><strong>${d.k === 9 ? "♛ " : d.k === 5 ? "✧ " : ""}${tr(d.name)}</strong> · ${d.label}<div class="metrics"><span title="Здоровье">♥ ${d.max}</span><span title="Скорость в единицах в секунду">➜ ${d.speed.toFixed(2)}</span><span title="Поглощение физического урона">⛨ ${pct(d.armor)}</span><span title="Поглощение магии">✦ ${d.res === 1 ? "Иммунитет" : pct(d.res)}</span></div><p>${tr(d.skill)} · ${tr(d.help)}</p></article>`;
}
let viewed = 0,
  last = 0,
  lastWeather = null,
  lastAlert = 0;
export function scout(s, open = false) {
  const w = Math.min(s.training?.total??40, s.w + Number(s.phase === "prep"));
  const next = preview(s, w),
    after = s.training&&w>=s.training.total?null:preview(s,w+1);
  if (s.w === 0 && s.elapsed === 0) lastAlert = 0;
  const danger = s.phase === "prep" && next.danger && s.countdown <= 9;
  document.querySelector(".waveTag")?.classList.toggle("warning", danger);
  if (!s.paused && !s.sync && danger && lastAlert !== w) {
    lastAlert = w;
    if (!bossWave(w)) cue("bell");
  }
  if (open) {
    viewed = w;
    last = 0;
    dialog.showModal();
  }
  if (!dialog.open) return;
  if (viewed < w) viewed = w;
  if (viewed !== last || s.weather.key !== lastWeather) {
    lastWeather = s.weather.key;
    last = viewed;
    const live = s.phase === "fight" && s.abyss?.status !== "active" && viewed === s.w;
    const info = preview(live ? s : { ...s, weather: null }, viewed);
    dialog.innerHTML = `<button class="close">×</button><small>Разведка · ${s.n} напр. · ${live ? "HP с учётом фазы" : "базовые HP"}</small><h2>${tr("Волна")} ${viewed} / ${s.training?.total??40}</h2><div class="row"><button id="prevW" ${viewed <= w ? "disabled" : ""}>←</button><button id="nowW">К текущей</button><button id="nextW" ${viewed === (s.training?.total??40) ? "disabled" : ""}>→</button></div><p class="liveWave"></p><b>${info.label} · ${viewed === 40 ? "по одному на линию · всего " + info.total : info.total + " врагов"}</b>${info.entries.map(entry).join("")}<p>Воздух ${info.entries.some((d) => d.k === 5) ? "✓" : "—"}　Босс ${bossWave(viewed) ? "✓" : "—"}　Иммунитет ${info.entries.some((d) => d.res === 1) ? "✓" : "—"}</p>`;
    dialog.querySelector(".close").onclick = () => dialog.close();
    for (const [key, step] of [
      ["prevW", -1],
      ["nextW", 1],
      ["nowW", 0],
    ])
      dialog.querySelector("#" + key).onclick = () => {
        viewed = step ? viewed + step : w;
        scout(current());
      };
  }
  dialog.querySelector(".liveWave").textContent = s.abyss?.status === "active"
    ? "Врата бездны · осталось " + s.abyss.remaining + " врагов · далее основная волна " + (s.w+1)
    : "№ " +
    w +
    " · " +
    (s.phase === "prep"
      ? s.training ? "Подготовка · без таймера · "+next.total+" врагов" : "Старт через " +
        Math.ceil(s.countdown - 1e-6) +
        " с · " +
        (w === 40 ? "Вейрон ×" + s.n : next.total + " врагов")
      : "Осталось " +
        (s.units.length + s.n * (s.left || 0)) +
        " из " +
        next.total +
        (after ? " · Через 15 с после зачистки" : "")) +
    " · " +
    (after ? "Далее № " + after.w + " · " + after.label : "Финал");
}
let current;
export function waveUI(get) {
  current = get;
}
export function ribbon(s, w) {
  const a = preview(s, w),
    b = s.training&&w>=s.training.total?null:preview(s,w+1);
  if (s.abyss?.status === "active")
    return `<button data-a="scout" class="waveTag special" title="${tr("Разведка и будущие волны · V")}"><b>${tr("Врата бездны")}</b><span>${tr("Основные волны:")} ${s.w}/40　⌄</span></button>`;
  return `<button data-a="scout" class="waveTag ${a.danger ? "special" : ""}" title="${tr("Разведка и будущие волны · V")}"><b>${w}/${s.training?.total??40}　${tr(a.label)}</b><span>${w === 40 ? tr("По одному на линию") : w === 39 ? tr("Вейрон · по одному на линию") : invisible(b?.w) ? b.w + " · "+tr("Нужна аура обнаружения") : b ? tr("Далее")+" " + b.w + " · " + tr(b.label) : tr("Последний рубеж")}　⌄</span></button>`;
}
