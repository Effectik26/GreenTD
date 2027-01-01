import {heartStats} from "./chaos.mjs";
export const attackRangeFactor = 0.8;

export function upgrade(t, towers, auraRank) {
  if (t.chaos) return heartStats();
  if (t.k === 7) return { ...auraRank(t), power: 0, delay: 0, income: 0 };
  let [, cost, p, r, c] = towers[t.k],
    f = t.l - 1;
  return {
    cost: Math.floor(cost * (1 + f * 0.6)),
    power: Math.round(p * 1.77 ** f * (t.branch == 1 ? 1.5 : 1)),
    range: p
      ? +(1.2 * attackRangeFactor * (r + f * 0.35 + (t.branch == 2 ? 1.5 : 0))).toFixed(3)
      : 0,
    delay: c / (1 + 0.1 * f + (t.branch == 2 ? 0.45 : 0)),
    boost: 0,
    income: 22 + 15 * f + (t.branch == 1 ? 35 : t.branch == 2 ? 18 : 0),
  };
}
