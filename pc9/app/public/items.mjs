import { attackRangeFactor } from "./upgrades.mjs";
import { uniques } from "./uniques.mjs";
import { sales } from "./rarity.mjs";
export { colors, rarities, sales } from "./rarity.mjs";
const labels = {
  physFlat: "физ. урона",
  magicFlat: "маг. урона",
  damage: "урона",
  haste: "к скорости атак",
  physical: "физ. урона",
  magic: "маг. урона",
  range: "к радиусу",
  crit: "шанса крита",
  mult: "к множителю крита",
  stun: "шанса оглушения",
  duration: "с оглушения",
  arpen: "пробития брони",
  mpen: "пробития чар",
  chill: "замедления",
  gold: "золота за убийство",
  chain: "цель цепи",
  radius: "радиус взрыва",
  fire: "силы удара огнём/с на 3 с",
  lucky: "шанса тройного удара",
  breach: "магии сквозь иммунитет",
};
const regular = [
  ["Клык рыси", { physFlat: 9 }],
  ["Уголь шамана", { magicFlat: 10 }],
  ["Стремя гонца", { haste: 0.08 }],
  ["Перо сокола", { range: 0.45 }],
  ["Малая печать", { damage: 0.075 }],
  ["Счастливый медяк", { gold: 0.08 }],
  ["Руна рубежа", { physical: 0.16 }],
  ["Аметист истока", { magic: 0.17 }],
  ["Шип терновника", { arpen: 0.2 }],
  ["Жезл тумана", { mpen: 0.22 }],
  ["Цепь дозорного", { chill: 0.19 }],
  ["Волчий оберег", { crit: 0.11 }],
  ["Грифонья линза", { air: 1, range: 0.6 }],
  ["Печать раскола", { stun: 0.1, duration: 0.14 }],
  ["Сапоги ветра", { haste: 0.19 }],
  ["Осколок бури", { chain: 1 }],
  ["Звезда кочевника", { crit: 0.12, mult: 0.27 }],
  ["Ядро кузни", { radius: 1.26 }],
  ["Серебряный вихрь", { haste: 0.22, range: 0.7 }],
  ["Щит рассвета", { physical: 0.24, arpen: 0.27 }],
  ["Книга отлива", { magic: 0.24, mpen: 0.3 }],
  ["Фонарь предков", { fire: 0.24, magicFlat: 20 }],
  ["Северная игла", { chill: 0.32, crit: 0.15 }],
  ["Ключ хранилища", { gold: 0.24, damage: 0.09 }],
  ["Солнце империи", { damage: 0.32, air: 1 }],
  ["Рог полководца", { haste: 0.28, chain: 1 }],
  ["Зеркало зари", { crit: 0.21, mult: 0.45 }],
  ["Скипетр грома", { stun: 0.18, duration: 0.39, damage: 0.12 }],
  ["Клинок вечности", { arpen: 0.48, mpen: 0.48, range: 1 }],
  ["Око зимы", { chill: 0.42, radius: 1.76, magic: 0.18 }],
];
export const items = [...regular, ...uniques].map(([name, mods, rank], k) => {
  const unique = k >= regular.length;
  if (rank === undefined) rank = Math.floor(k / 6);
  const desc = Object.entries(mods)
    .map(([key, v]) =>
      key === "air"
        ? "Наземные и воздушные цели"
        : (v < 0 ? "" : "+") +
          ([
            "range",
            "mult",
            "duration",
            "radius",
            "chain",
            "physFlat",
            "magicFlat",
          ].includes(key)
            ? key === "range"
              ? +(v * attackRangeFactor).toFixed(3)
              : v
            : Math.round(v * 1000) / 10 + "%") +
          " " +
          labels[key],
    )
    .join(" · ");
  return { name, mods, k, rank, unique, desc, sale: sales[rank] };
});
export function itemBonuses(s, t) {
  const o = {},
    seen = new Set();
  for (const id of t.slots || []) {
    if (!id) continue;
    const row = s.items[id];
    if (!row || row.owner !== t.i || seen.has(row.k)) continue;
    seen.add(row.k);
    for (const [k, v] of Object.entries(items[row.k].mods))
      o[k] = (o[k] || 0) + v;
  }
  return o;
}
