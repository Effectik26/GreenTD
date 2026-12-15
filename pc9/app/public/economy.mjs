import { MIDAS } from "./special.mjs";
export const levels = {
  easy: { name: "Лёгкая", hp: 0.75, speed: 0.9, gold: 300 },
  normal: { name: "Обычная", hp: 1, speed: 1, gold: 240 },
  hard: { name: "Сложная", hp: 1.35, speed: 1.08, gold: 220 },
  siege: { name: "Осада", hp: 1.75, speed: 1.16, gold: 200 },
};
export const throneHP = (n) => [0, 32, 47, 62, 78][n];
export const durations = { initial: 30, between: 15 };

// Display and combat must use the same modifiers.
export const enemyHealthFactor = ({ difficulty, n, laneSize = n }) =>
  levels[difficulty].hp * (1 + (laneSize - 1) * 0.045);
export const wallDamage = (u, w) =>
  u.k === 5 || u.k === 6 ? 0 : u.k === 9 ? 120 : 12 + w + u.k;
export const breachDamage = (u) => (u.k === 9 ? 8 : 1);
export const reward = (u) =>
  u.k === 9 ? 70 * (u.boss === MIDAS ? 3 : 1) : 5 * (u.goldFactor ?? 1);
export const waveGold = (w) => 38 + w;
export const repairCost = 25;
