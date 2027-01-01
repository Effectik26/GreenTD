import { newHeartMaps, isNewHeart, isHeartFamily } from "./heart-family-maps.mjs";
import { study } from "./south-study.mjs";
import { solo, duo, trio } from "./realms.mjs";
import { west, summit, bankPads, ridgePads } from "./demo-curves.mjs";
let mirror = (l) => l.map(([x, z]) => [-x, z]);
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
export function point(i, d, map = "pass") {
  const p = layouts[map].paths[i];
  if (map === "demo" || map === "south-study" || map === "moonfall" || isHeartFamily(map)) {
    const ends = (isNewHeart(map)?variantArcs[map]:map==="heart"?heartArcs:map === "demo" ? demoArcs : map === 'moonfall' ? moonArcs : studyArcs)[i];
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
// Four files converge on one bridge. Marching offsets keep the origin visible.
const fort = [0, 12.3],
  side = [[-24, -1.5], [-1.27, -1.5], [-1.27, 9.5], fort],
  upper = [
    [-9, -19],
    [-9, -10],
    [-0.43, -10],
    [-0.43, -1.5],
    [-0.43, 9.5],
    fort,
  ];
const gatePads = [
  [-5, 0.7],
  [-20, 0.7],
  [-12.5, -3.8],
  [-7.5, -3.8],
  [-15, 0.7],
  [-10, 0.7],
  [-17.5, -3.8],
  [-22.5, -3.8],
  [-2.99, 9],
  [-12.5, 0.7],
  [-2.94, 0.7],
  [-7.5, 0.7],
  [-10, -3.8],
  [-15, -3.8],
  [-20, -3.8],
  [-17.5, 0.7],
  [-22.5, 0.7],
  [-5, -3.8],
  [-4.42, 11.45],
  [-12.5, 3.12],
];
const summitPads = [
  [-6.77, -12.4],
  [-11.3, -17.5],
  [-6.75, -15.4],
  [-11.3, -12.5],
  [-6.75, -7.5],
  [-2.64, -6.28],
  [-9, -7.5],
  [-4.19, -12.35],
  [-11.3, -15],
  [-2.64, -3.8],
  [-2.6, -8.45],
  [-4.83, -6.1],
  [-11.3, -7.5],
  [-6.75, -17.9],
  [-11.3, -9.98],
  [-1.7, -12.35],
  [-13.65, -13.8],
  [-13.65, -11.3],
  [-13.65, -16.3],
  [-4.3, -15.1],
];

const flankProps = [
  [-18, -2.45],
  [-13, -0.58],
  [-8.5, -2.5],
  [-3.6, -0.55],
  [-1.93, 2.48],
  [-9.95, -15.6],
  [-4.4, -9.05],
  [-1.34, -5.57],
];
export const fields = {
  solo,
  duo,
  trio,
  pass: {
    name: "Южные врата — 4 игрока (Squad)",
    ogre: [0, -16.1],
    core: fort,
    paths: [side, mirror(side), upper, mirror(upper)],
    roads: [
      [side[0], [24, -1.5]],
      [
        [-9, -19],
        [-9, -10],
        [9, -10],
        [9, -19],
      ],
      [[0, -10], [0, -1.5], fort],
    ],
    pads: [gatePads, mirror(gatePads), summitPads, mirror(summitPads)],
    sectors: [
      "Западный бастион",
      "Восточный бастион",
      "Ледяной перевал",
      "Янтарный перевал",
    ],
    views: [
      [-12, -1.4],
      [12, -1.4],
      [-6.5, -10.6],
      [6.5, -10.6],
    ],
    walls: [13, 13, 13, 13],
    props: [...flankProps, ...mirror(flankProps)],
  },
};
// Keep the campaign catalogue separate from the experimental layout.
// All four approaches meet tangentially on the north apron of the bridge.
const junction = [0, 2.6];
function approach(line) {
  const [x,z] = line.at(-1);
  return [...line, ...Array.from({length: 16}, (_, j) => {
    const t = (j+1)/16;
    return t === 1 ? junction : [x*(1-t)*(1-t)*(1+2*t), z+(junction[1]-z)*t];
  })];
}
const roads = [west, mirror(west), summit, mirror(summit)].map(approach);
const causeway = [junction, [0,9.5], [...fort]];
const demo = {
  ...structuredClone(fields.pass),
  name: "Демо — 4 игрока",
  paths: roads.map((line) => [...line, ...causeway.slice(1)]),
  roads: [...roads, causeway],
  widths: [1, 1, 0.97, 0.97, 1.78],
  pads: [bankPads, mirror(bankPads), ridgePads, mirror(ridgePads)],
  walls: [],
  props: [],
};
const demoArcs = demo.paths.map(arcLengths);
const southStudy = {
  ...structuredClone(fields.pass),
  name: "Южные врата · новый маршрут",
  walls: [], // Open approaches on this study only; classic South Gates keeps its barricades.
  description: "Четыре извилистых тракта, центральное казино и старый мост. 15 площадок в каждом секторе.",
  paths: study.roads.slice(0,4).map(p=>[...p,...study.roads[4].slice(1)]),
  roads: study.roads, pads: study.pads, ogre: study.ogre,
  views: [[-17,-1.5],[17,-1.5],[-10,-11.2],[10,-11.2]],
  camera: [0,-1.5,.96,.91,27,23],
  props: study.props,
};
const studyArcs = southStudy.paths.map(arcLengths);
import { moonfall } from "./moonfall.mjs";
const moonArcs = moonfall.paths.map(arcLengths);
import {heart} from "./heart-map.mjs";const heartArcs=heart.paths.map(arcLengths);
const variantArcs=Object.fromEntries(Object.entries(newHeartMaps).map(([id,f])=>[id,f.paths.map(arcLengths)]));
export const layouts = { ...fields, heart, ...newHeartMaps, demo, "south-study":southStudy, moonfall };
export const isSquad = (map) => isHeartFamily(map) || map === "pass" || map === "demo" || map === "south-study";
for (const f of Object.values(layouts)) {
  f.core ??= [0, 0];
  f.lengths = f.paths.map((path) =>
    path.slice(1).reduce((d, b, j) => d + distance(path[j], b), 0),
  );
}
for (const f of [fields.pass, demo, southStudy])
  f.joinAt = f.paths.map((path) =>
    path.slice(1, -2).reduce((a, b, j) => a + distance(path[j], b), 0),
  );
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
