import { items, rarities } from "./items.mjs";
export { drops, price, cooldown } from "./crystals.mjs";
export const life = 60,
  boosts = { power: 0.15, speed: 0.15, gold: 0.2 };
export const boostNames = {
  power: "Урон +" + 100 * boosts.power + "%",
  speed: "Скорость атак +" + 100 * boosts.speed + "%",
  gold: "Золото за убийство +" + 100 * boosts.gold + "%",
};
export const prizes = [
  ["loss", 0, 500, "Пусто"],
  ["refund", 1, 900, "Возврат 1 кристалла"],
  ["refund", 3, 800, "Возврат ставки"],
  ["refund", 6, 200, "6 кристаллов"],
  ...[40, 120, 300].map((v, j) => [
    "gold",
    v,
    [1200, 600, 100][j],
    v + " золота",
  ]),
  // Move 0.10 percentage points from common to legendary; total items stay fixed.
  ...[1610, 1160, 700, 260, 60, 70].map((w, j) => [
    "item",
    j,
    w,
    (rarities[j] || "Уникальный") + " предмет",
  ]),
  ...["power", "speed", "gold"].map((v, j) => [
    "buff",
    v,
    [400, 300, 330][j],
    boostNames[v] + " · " + life + " с",
  ]),
  ["jackpot", 600, 10, "Джекпот · 600 золота"],
  ["permit", 1, 800, "Токен строительства"],
].map(([type, value, weight, name], id) => ({
  type,
  value,
  weight,
  name,
  id,
  pool:
    type === "item"
      ? items
          .filter((it) => (it.unique ? value === 5 : it.rank === value))
          .map((it) => it.k)
      : [],
}));
if (
  prizes.reduce((n, p) => n + p.weight, 0) !== 10000 ||
  prizes.some((p) => p.type === "item" && !p.pool.length) ||
  new Set(prizes.flatMap((p) => p.pool)).size !== items.length
)
  throw Error("Ошибка таблицы огра");
import { price } from "./crystals.mjs";
import { factor, perks } from "./progression.mjs";
export const stake = (n) => price - (perks(n).discount || 0);
export const duration = (n) => Math.round(life * factor(n, "duration"));
export const prizeName = (p, n) => {
  if (p.type === "buff")
    return boostNames[p.value] + " · " + duration(n) + " с";
  if (p.type === "gold" || p.type === "jackpot")
    return (
      (p.type === "jackpot" ? "Джекпот · " : "") +
      Math.round(p.value * factor(n, "gold")) +
      " золота"
    );
  return p.name;
};
const totalItems = prizes.reduce(
  (v, p) => v + (p.type === "item" ? p.weight : 0),
  0,
);
export function weight(p, n) {
  const mul = factor(n, "items");
  return (
    p.weight *
    (p.type === "item"
      ? mul
      : (10000 - totalItems * mul) / (10000 - totalItems))
  );
}
export function odds(k, n) {
  const p = prizes.find((p) => p.pool.includes(k));
  return +(weight(p, n) / 100 / p.pool.length).toFixed(5);
}
export function draw(random, n) {
  let r = random() * 10000;
  if (!perks(n).items) r = Math.floor(r);
  for (const p of prizes)
    if ((r -= weight(p, n)) < 0)
      return {
        pid: p.id,
        ...(p.pool.length
          ? { k: p.pool[Math.floor(random() * p.pool.length)] }
          : {}),
      };
  throw Error("Недопустимый результат");
}
