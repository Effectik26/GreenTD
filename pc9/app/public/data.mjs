import { newHeartMaps, isNewHeart, isHeartFamily } from "./heart-family-maps.mjs";
export { towers, stats } from "./defense.mjs";
export const monsters = [
  "Гоблин",
  "Орк",
  "Скелет",
  "Волк",
  "Голем",
  "Гарпия",
  "Призрак",
  "Тролль",
  "Демон",
  "Владыка бездны",
];
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Cumulative arc lengths keep lookups logarithmic on the dense demo curves.
function arcLengths(path) {
  const ends = [0];
  for (let j = 1; j < path.length; j++)
    ends.push(ends[j - 1] + distance(path[j - 1], path[j]));
  return ends;
}
export function point(i, d, map = "heart") {
  const p = layouts[map].paths[i];
  if (isHeartFamily(map)) {
    const ends = (isNewHeart(map)?variantArcs[map]:heartArcs)[i];
    if (d >= ends.at(-1)) return null;
    let lo = 0,
      hi = p.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (d < ends[mid]) hi = mid;
      else lo = mid;
    }
    const t = (d - ends[lo]) / (ends[hi] - ends[lo]),
      a = p[lo],
      b = p[hi];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  for (let j = 1; j < p.length; j++) {
    let a = p[j - 1],
      b = p[j],
      n = distance(a, b);
    if (d < n) {
      const v = a.map((x, k) => x + ((b[k] - x) * d) / n);
      return v;
    }
    d -= n;
  }
  return null;
}
export const flight = (k, duration, f, start = 2, end = 0.72) =>
  start * (1 - f) + end * f + (k === 1 ? 12 : 2) * duration ** 2 * f * (1 - f);

export const capacity = 20,
  starter = 10,
  // Keep the established stride for multi-lane maps, including 15-pad sectors.
  strideOf = (map) => Math.max(capacity, layouts[map]?.pads[0].length ?? 0),
  slotOf = (id, map) => id % strideOf(map),
  initialPlots = (map) => layouts[map]?.starter ?? starter;
export const position = (s, id) =>
  layouts[s.map].pads[Math.floor(id / strideOf(s.map))][slotOf(id, s.map)];
export const isOpen = (s, id) => slotOf(id, s.map) < initialPlots(s.map) || !!s.unlocked[id];
export const landPrice = (s, i) =>
  Math.round((80 + 35 * s.expanded[i] + 4 * s.expanded[i] ** 2) / 5) * 5;
import {heart} from "./heart-map.mjs";const heartArcs=heart.paths.map(arcLengths);
const variantArcs=Object.fromEntries(Object.entries(newHeartMaps).map(([id,f])=>[id,f.paths.map(arcLengths)]));
export const layouts = { heart, ...newHeartMaps };
export const isSquad = isHeartFamily;
for (const f of Object.values(layouts)) {
  f.core ??= [0, 0];
  f.lengths = f.paths.map((path) =>
    path.slice(1).reduce((d, b, j) => d + distance(path[j], b), 0),
  );
}
heart.joinAt=heart.lengths.map(d=>d-5);
for(const f of Object.values(newHeartMaps))f.joinAt=f.lengths.map(d=>d-4.17);
export const onCauseway = (s, u) =>
  isSquad(s.map) && u.d >= layouts[s.map].joinAt[s.gates[u.i]];
export {
  levels,
  enemyHealthFactor,
  durations,
  reward,
  breachDamage,
  wallDamage,
} from "./economy.mjs";
export function owner(s, id) {
  if (
    !Number.isInteger(id) ||
    id < 0 ||
    id >= layouts[s.map].paths.length * strideOf(s.map)
  )
    return -1;
  const j = Math.floor(id / strideOf(s.map));
  if (!layouts[s.map].pads[j]?.[slotOf(id, s.map)]) return -1;
  return s.gates.indexOf(j);
}
export function wallPosition(map, i) {
  return point(i, layouts[map].walls[i], map);
}
export function channel(map, x) {
  if (isSquad(map))
    return (
      6.66 +
      0.4 * Math.sin(x * 0.63) * Math.min(1, Math.abs(x) / 5) +
      0.67 * Math.sin(x * 0.25) ** 2
    );
  const [z, k, f] = layouts[map].river;
  return z + k * Math.cos(f * x);
}
export function coast(map, a) {
  const { sin, cos } = Math;
  if (isSquad(map))
    return (
      1 +
      0.043 * sin(a * 11) +
      0.024 * sin(7 * a) +
      0.018 * cos(19 * a) +
      0.011 * cos(41 * a)
    );
  const p = layouts[map].coast;
  return (
    1.005 +
    0.032 * sin(a * 3 + p) +
    0.018 * sin(a * 13 + p) +
    0.013 * cos(a * 29) +
    0.035 * sin(a) ** 4
  );
}
export function segmentDistance(x, z, [a, b], [c, d]) {
  const u = c - a,
    v = d - b,
    t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
  return Math.hypot(x - a - u * t, z - b - v * t);
}
export function heading(map, g, d) {
  const [x, z] = point(g, d, map),
    [a, b] = point(g, d + 0.01, map);
  return Math.atan2(a - x, b - z);
}
