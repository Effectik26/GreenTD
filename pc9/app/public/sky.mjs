export const weatherRules=Object.freeze({normal:Object.freeze({stats:Object.freeze(["damage","speed","gold","health"]),min:2,max:7}),
  blood:Object.freeze({stats:Object.freeze(["damage","speed","gold"]),min:10,max:20})});
// Seconds of simulation time. The host sends the settings and elapsed time in each snapshot.
import { MIDAS_WAVE } from "./special.mjs";
export const defaults = Object.freeze({
  day: 240,
  night: 60,
  blend: 12,
  warning: 10,
});
export function skyConfig(values = {}, between = 15) {
  const c = { ...defaults };
  for (const name of Object.keys(c)) {
    const v = values[name] ?? c[name];
    if (!Number.isFinite(v) || v <= 0 || v > 3600)
      throw Error("special.json · sky." + name);
    c[name] = v;
  }
  if (c.blend > Math.min(c.day, c.night) || c.warning > between)
    throw Error(
      "special.json · Проверьте длительность переходов, предупреждения",
    );
  return Object.freeze(c);
}
export const bossWave = (w) =>
  w > 0 && w <= 40 && (w % 6 === 0 || w === MIDAS_WAVE || w >= 37);
export const preparingBoss = (s) => s.phase === "prep" && bossWave(s.w + 1);
export function phase(s) {
  if(s.lab?.sky)return s.lab.sky;
  if (s.phase === "fight" && s.abyss?.status !== "active" && bossWave(s.w)) return "blood";
  if(s.mode==="curse"&&s.weather?.forcedNight)return "night";
  const c = s.sky || defaults;
  return (s.elapsed || 0) % (c.day + c.night) < c.day ? "day" : "night";
}
export function skyTime(s) {
  const c = s.sky || defaults,
    pos = (s.elapsed || 0) % (c.day + c.night);
  const day = s.lab?.sky ? s.lab.sky==="day" : pos < c.day,
    duration = day ? c.day : c.night,
    left = s.lab?.sky ? duration : day ? c.day - pos : c.day + c.night - pos;
  const name = phase(s);
  return {
    c,
    name,
    day,
    duration,
    left,
    pos,
    number: 1 + Math.floor((s.elapsed || 0) / (c.day + c.night)),
    damage: s.weather?.damage ?? 1,
    speed: s.weather?.speed ?? 1,
    health: s.weather?.health ?? 1,
    gold: s.weather?.gold ?? 1,
  };
}
export const percent = (x) => {
  const p = Math.round((x - 1) * 1000) / 10;
  return (p < 0 ? "−" : "+") + Math.abs(p) + "%";
};
const labels = {
  damage: "Урон башен",
  speed: "Скорость атаки башен",
  gold: "Доход золота",
  health: "Здоровье врагов",
};
import { personal } from "./progression.mjs";
export function modifierText(weather,n) {
  const stat = Object.keys(labels).find((k) => (weather?.[k] ?? 1) !== 1);
  return stat ? labels[stat] + " " + percent(personal(n,weather,stat)) : "";
}
export function moonNotice(s,i) {
  if (
    !s.paused &&
    !s.sync &&
    preparingBoss(s) &&
    s.countdown <= (s.sky || defaults).warning + 1e-6
  ) {
    return [
      "blood" + (s.w + 1),
      "БАГРОВАЯ НОЧЬ. Босс приближается! Один случайный штраф 10–20%.",
      "#ff8874",
    ];
  }
  if (s.phase === "fight" && phase(s) === "blood" && s.weather) {
    return [
      "penalty" + s.w,
      "БАГРОВАЯ НОЧЬ · " + modifierText(s.weather,s.talents?.[i]),
      "#ff8874",
    ];
  }
}
