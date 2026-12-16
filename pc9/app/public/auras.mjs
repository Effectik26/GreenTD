import { defaults } from "./special.mjs";
// key, name, glyph, color, build cost, strength per rank, radius, target.
export const auras = [
  ["might", "Наследие", "✦", 0xffcd54, 120, 12, 5, 5.1, "Весь урон башен"],
  ["haste", "Порыв", "»", 0x49efce, 100, 14, 6, 5.5, "Скорость атак"],
  ["chill", "Стужа", "❄", 0x71beff, 110, 13, 5, 5.4, "Замедление врагов"],
  ["physical", "Доблесть", "⚒", 0xff8248, 95, 20, 8, 5.7, "Физический урон"],
  ["magic", "Чары", "✧", 0xbd80ff, 95, 20, 8, 5.7, "Магический урон"],
  ["shred", "Излом", "◈", 0xe7d97d, 115, 12, 5, 5.3, "Снятие брони, п. п."],
  [
    "hex",
    "Печать",
    "◉",
    0x68ed86,
    115,
    12,
    5,
    5.3,
    "Снятие сопротивления, п. п.",
  ],
  ["crit", "Азарт", "✷", 0xff567d, 125, 7, 3, 5.15, "Шанс крита, п. п."],
  [
    "detect",
    "Обнаружение",
    "◉",
    0x64f5f4,
    100,
    100,
    0,
    defaults.detectionRadius,
    "Раскрывает невидимых врагов",
  ],
].map(([key, name, icon, color, cost, base, step, radius, text], id) => ({
  key,
  name,
  icon,
  color,
  cost,
  base,
  step,
  radius,
  text,
  id,
  enemy: ["chill", "shred", "hex", "detect"].includes(key),
}));
export const detector = auras.find((a) => a.key === "detect");
export const detects = (t) => t?.k === 7 && t.aura === detector.id;
const radiusMultiplier = 1.4;
export function auraRange(a, level, branch, detectionRadius) {
  const base = a.key === "detect" ? (detectionRadius ?? a.radius) : a.radius;
  const radius = base + 0.38 * (level - 1) + (branch === 2 ? 1.8 : 0);
  return +(radius * radiusMultiplier).toFixed(6);
}
export function auraRank(t) {
  const a = auras[t.aura || 0];
  return {
    boost: a.base + (t.l - 1) * a.step + (t.branch === 1 ? a.step * 2 : 0),
    range: auraRange(a, t.l, t.branch, t.baseRange),
    cost: Math.floor(a.cost * (1 + (t.l - 1) * 0.6)),
  };
}
