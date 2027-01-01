import {isHeartFamily} from "./heart-family-maps.mjs";
import { THRONE_BREAK,fallPose,fragment,seed as chipSeed,smooth,clamp01 } from "./throne-motion.mjs";
import { merchantClearing } from "./merchant-scene.mjs";
import { paintThroneRoad, buildSouthThrone, southThroneClear, southThroneRoad } from "./south-throne.mjs";
import { installDemo, nearRoad } from "./demo-landscape.mjs";
import { quarry, shaft, cornice } from "./masonry.mjs";
import { forged, inscription } from "./forge.mjs";
import {
  outposts,
  watch,
  braziers,
  southWorks,
  quarter,
  reliquary,
  coreTurret,
  houseOfFortune,
  sanctum,
  breach,
  barricade,
} from "./citadel.mjs";
import { ground, woodlands } from "./biome.mjs";
import { ward, living } from "./ward.mjs";
import { garden, moonLight } from "./lunar-garden.mjs";
let trees = [],
  fine = true;
import * as T from "./three.js";
import { waterSurface, flowTime } from "./surfaces.mjs";
import {
  layouts as fields,
  strideOf,
  owner,
  coast,
  channel,
  heading,
  point,
  segmentDistance,
  distance,
  wallPosition,
} from "./data.mjs";
import {
  PI,
  TAU,
  sin,
  cos,
  shine,
  brass,
  gold,
  ink,
  iron,
  silver,
  ivory,
  wood,
  bark,
  teal,
  lanes,
  joint,
  radial,
  box,
  rock,
  orb,
  gem,
  drum,
  spike,
  ring,
  rim,
  beam,
  fang,
  bar,
  bevel,
  taper,
  jewel,
  heart,
  leaf,
  glow,
  smoke,
  lathe,
  shadow,
} from "./forge.mjs";
import { windows, pennant } from "./towers.mjs";
import { isOpen } from "./data.mjs";
let seed = 7321;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  pick = (a) => a[Math.floor(rand() * a.length)];
export let plots = [];
let roads, corePos, isPass, field, decoPlots, blocks, paths, debrisSites, match, homes;
export function selectField(s, variant) {
  match = {
    id: s.map,
    demo: s.map === "demo",
    remix: s.map === "south-study",
    map: s.map === "demo" || s.map === "south-study" ? "pass" : s.map,
    n: s.n,
    gates: s.gates,
  };
  field = fields[s.map];
  paths = field.paths;
  roads = field.roads || paths;
  corePos = field.core;
  isPass = match.map === "pass";

  decoPlots = field.pads.flat();
  plots = (match.remix||isHeartFamily(s.map)) ? field.pads.flatMap(row=>Array.from({length:strideOf(s.map)},(_,i)=>row[i]??null)) : decoPlots;
  blocks = !field.walls.length ? [] : s.gates.map((g) => wallPosition(s.map, g));
  debrisSites = field.props;
  homes = isPass
    ? [
        [-8.31, 10.09],
        [8.31, 10.09],
        [-11.74, 9.34],
        [11.74, 9.34],
        [-6.93, 13.12],
        [6.93, 13.12],
      ]
    : field.homes;
}
function cottage(x, z) {
  const roof = z > 10 ? 0x293747 : 0x393345;
  joint(x, 0, z, (x < 0 ? 1 : -1) * (z > 10 ? 0.36 : 0.64), 0, 0, 0.88, () => {
    quarter(x, z, fine);
    shadow(0, 0.04, 0, 3.21);
    bevel(iron, 0, 0.15, 0, 2.47, 0.35, 1.95);
    box(0x796455, 0, 0.8, 0, 2.17, 1.18, 1.67);
    for (const d of [-1, 1]) {
      for (const b of [-1, 1])
        box(bark, 1.03 * d, 0.9, b * 0.81, 0.145, 1.35, 0.147);
      box(wood, 0.69 * d, 0.86, 0.86, 0.49, 0.63, 0.08);
      box(shine + 0xff9b33, 0.69 * d, 0.86, 0.917, 0.35, 0.48, 0.05);
      box(bark, 0.69 * d, 0.86, 0.95, 0.06, 0.53, 0.04);
      for (let j = 0; j < 5; j++) {
        box(
          j % 2 === 1 ? roof : roof + 0x080608,
          d * (1.17 - j * 0.28),
          1.37 + j * 0.218,
          0,
          0.46,
          0.15,
          2.18,
          0,
          0,
          -d * 0.67,
        );
      }
      for (const b of [-1, 1])
        bar(wood, [d * 1.43, 1.21, b * 1.08], [0, 2.34, b * 1.08], 0.135);
      for (let j = 0; j < 3; j++)
        box(wood, 1.62 * d, 0.32, j * 0.79 - 0.72, 0.119, 0.64, 0.119);
      for (let h of [0.21, 0.5]) box(wood, 1.62 * d, h, 0.07, 0.08, 0.09, 1.75);
    }
    for (let side of [-1, 1]) {
      for (let row = 0; row < 5; row++)
        for (let slot = 0; slot < 7; slot++) {
          const a = slot * 0.304 - 0.923 + (row % 2) * 0.065;
          box(
            (slot + row) % 3 ? roof : roof + 0x100c08,
            side * (1.205 - row * 0.28),
            1.456 + row * 0.218,
            a,
            0.411,
            0.063,
            0.29,
            0,
            0,
            -side * 0.67,
          );
        }
      bar(brass, [side * 1.443, 1.22, 1.162], [0, 2.405, 1.162], 0.043);
      bar(
        bark,
        [side * 1.026, 1.316, 0.902],
        [side * 0.26, 0.273, 0.902],
        0.05,
      );
      box(wood, side * 0.716, 0.839, 0.952, 0.413, 0.044, 0.039);
    }
    gem(shine + 0xff9625, 0, 1.71, 0.931, 0.294, 0.406, 0.131);
    box(bark, 0, 0.79, 0.88, 0.58, 1.12, 0.14);
    box(brass, 0.15, 0.81, 0.982, 0.074, 0.11, 0.11);
    box(wood, 0, 2.35, 0, 0.25, 0.19, 2.36);
    box(iron, 0.7, 1.98, -0.46, 0.33, 0.9, 0.36);
    box(stone, 0.7, 2.45, -0.46, 0.43, 0.14, 0.49);
    for (let i = 0; i < 4; i++)
      box(bark, 0, 1.43 + 0.19 * i, 0, 2.14 - i * 0.49, 0.216, 1.67);
  });
}
const stone = 0x666472,
  green = 0x007a87;
function river(x) {
  return channel(match.map, x);
}
function clear(x, z) {
  if (
    outposts[match.map].some(
      ([u, v]) => Math.abs(x - u) < 2.28 && Math.abs(z - v) < 2.04,
    ) ||
    Math.abs(z - river(x)) < 1.09 ||
    distance([x, z], field.ogre) < 3.12 ||
    distance([x, z], corePos) < (isPass ? 3.85 : 2.84) ||
    (isPass &&
      ((Math.abs(x) < 2.05 && z >= (match.remix ? 2.65 : -2) && z <= 12) ||
        (Math.abs(x) < 10.18 && Math.abs(z - 4.6) < 1.29) ||
        (Math.abs(x) < 1.95 && z < -12) ||
        (Math.abs(x) > 16 && Math.abs(z + 1.5) < 1.9))) ||
    homes.some((p) => distance(p, [x, z]) < 2.04) ||
    decoPlots.some((p) => distance(p, [x, z]) < 1.12)
  )
    return false;
  if (!isPass) {
    const f = fields[match.map];
    if (
      paths.some((p) => distance([x, z], p[0]) < 2.12) ||
      f.lamps.some((p) => distance([x, z], p) < 0.86) ||
      f.ridges.some((p) => distance([x, z], p) < 1.45) ||
      f.bridges.some(
        (u) => Math.abs(x - u) < 1.55 && Math.abs(z - river(u)) < 1.6,
      )
    )
      return false;
  }
  if (match.demo) return !nearRoad(x,z,.22);
  for (let path of roads)
    for (let j = 1; j < path.length; j++) {
      if (!isPass || match.remix) {
        if (segmentDistance(x, z, path[j - 1], path[j]) < (match.remix && path === roads.at(-1) ? 2.12 : 1.25)) return false;
        continue;
      }
      let [a, b] = path[j - 1],
        [c, d] = path[j];
      if (
        x > Math.min(a, c) - 1.06 &&
        x < Math.max(a, c) + 1.06 &&
        z > Math.min(b, d) - 1.06 &&
        z < Math.max(b, d) + 1.06
      )
        return false;
    }
  return true;
}
function edge(a) {
  return coast(match.map, a);
}
function land(x, z) {
  return (
    Math.hypot(x / 30, z / 24.6) < edge(Math.atan2(z / 24.6, x / 30)) - 0.034
  );
}
function turf(group, stone) {
  // Consume the same seeded draws on both variants so the trees don't move.
  const omit = () => {};
  const inCourt = (x,z) => (match.remix && southThroneClear(x,z)) || merchantClearing(match.id,x,z);
  const sprig = match.demo ? omit : (c,x,y,z,...rest) => {if(!inCourt(x,z))leaf(c,x,y,z,...rest)};
  const flower = match.demo ? omit : (c,x,y,z,...rest) => {if(!inCourt(x,z))rock(c,x,y,z,...rest)};
  const can = document.createElement("canvas");
  can.width = can.height = 3072;
  let g = can.getContext("2d");
  g.translate(1536, 1536);
  g.scale(48, 48);
  g.fillStyle = "#60823a";
  g.fillRect(-32, -32, 64, 64);
  function spot(x, z, w, c) {
    let grad = g.createRadialGradient(x, z, 0, x, z, w);
    grad.addColorStop(0, c);
    grad.addColorStop(1, "transparent");
    g.fillStyle = grad;
    g.fillRect(x - w, z - w, w * 2, w * 2);
  }
  for (let j = 0; j < 2800; j++) {
    let x = rand() * 62 - 31,
      z = rand() * 51 - 25.5;
    spot(
      x,
      z,
      0.3 + rand() * 1.91,
      pick(["#19463480", "#a7c13f97", "#b6bd5467", "#3b883c85", "#76a72af0"]),
    );
  }
  for (let j = 0; j < 76000; j++) {
    let x = rand() * 62 - 31,
      z = rand() * 51 - 25.5;
    g.fillStyle = pick(["#cff0744c", "#08482a35", "#ffef8630", "#1b611d34"]);
    g.fillRect(x, z, 0.02 + rand() * 0.107, 0.018 + rand() * 0.046);
  }
  for (let path of roads) {
    g.lineJoin = g.lineCap = "round";
    g.beginPath();
    for (let [x, z] of path) g.lineTo(x, z);
    for (let [w, c] of [
      [2.32, "#59612240"],
      [2.11, "#8f702867"],
      [1.92, "#987042"],
      [1.75, "#ab8155"],
      [1.56, "#bf9967"],
    ]) {
      g.lineWidth = isPass && path === roads.at(-1) ? w * 1.85 : w;
      g.strokeStyle = c;
      g.stroke();
    }
  }
  for (let path of match.demo ? [] : roads)
    for (let j = 1; j < path.length; j++) {
      let a = path[j - 1],
        b = path[j],
        d = distance(a, b);
      g.save();
      g.translate(...a);
      g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
      const side = isPass && path === roads.at(-1) ? 6 : 3;
      for (let n = -side; n <= side; n++) {
        let curb = Math.abs(n) === side;
        for (let i = rand() * 0.09; i < d;) {
          let w = 0.24 + rand() * 0.29,
            h = curb ? 0.174 : 0.244 + rand() * 0.058;
          if (!curb && rand() < 0.11) {
            i += w;
            continue;
          }
          g.save();
          g.translate(i, n * 0.293 + rand() * 0.062 - 0.031);
          g.rotate(rand() * 0.17 - 0.085);
          g.beginPath();
          g.moveTo(0.04, -h * 0.5);
          g.lineTo(w - 0.05, -h * 0.5);
          g.lineTo(w - 0.01, -h * 0.24);
          g.lineTo(w - 0.02, h * 0.34);
          g.lineTo(w - 0.071, h * 0.5);
          g.lineTo(0.062, h * 0.5);
          g.lineTo(0, h * 0.21);
          g.lineTo(0.013, -h * 0.29);
          g.closePath();
          g.fillStyle = curb
            ? pick(["#a09873", "#857359", "#b29b76"])
            : pick(["#c59c69", "#b88e60", "#d6af78", "#cfaa75", "#dfb97f"]);
          g.fill();
          g.lineWidth = 0.014;
          g.strokeStyle = curb ? "#655340" : "#ad81524d";
          g.stroke();
          g.fillStyle = "#ffe4ab79";
          g.fillRect(0.04, -h * 0.47, w - 0.108, 0.021);
          g.restore();
          i += w;
        }
      }
      for (let i = 0; i < d * 35; i++) {
        let x = rand() * d,
          z = (rand() > 0.5 ? -1 : 1) * (side * 0.293 + rand() * 0.26);
        g.fillStyle = pick(["#948157", "#596e2d", "#c2a361", "#8ea233"]);
        g.fillRect(x, z, 0.037 + rand() * 0.15, 0.065);
      }
      g.restore();
    }
  if (match.remix) paintThroneRoad(g);
  for (let [x, z] of decoPlots) spot(x, z, 1.36, "#18211eea");
  for (let j = 0; j < 5300; j++) {
    let x = rand() * 62 - 31,
      z = rand() * 51 - 25.5;
    if (!land(x, z) || !clear(x, z)) continue;
    let h = 0.54 + rand() ** 2 * 1.65;
    if (
      j < 45 &&
      Math.hypot(x, z) > 14 &&
      clear(x, z - h) &&
      clear(x + 0.7, z)
    ) {
      joint(x, 0, z, rand() * TAU, 0, 0.09 * rand(), 0.94, () => {
        if(inCourt(x,z))return;
        bevel(iron, 0, 0.146, 0, 0.931, 0.294, 0.931);
        for (let i = 0; i < 3; i++)
          drum(
            [0x686d61, 0x878474, 0x556348][i],
            0,
            0.31 + i * h * 0.217,
            0,
            0.72 - i * 0.077,
            0.24 * h,
            0.71 - i * 0.076,
            0.21 * i,
          );
        rock(0x748252, 0, 0.43 + h * 0.52, 0, 0.64, 0.23, 0.623);
        bar(brass, [-0.287, 0.45, 0.225], [0.239, 0.421, 0.228], 0.037);
      });
    } else if (
      j < 1520 &&
      clear(x - 0.44, z - 0.59 * h) &&
      clear(x + 0.44, z - 0.87 * h) &&
      clear(x, z - 0.98 * h) &&
      clear(x, z + 0.5)
    ) {
      if(!inCourt(x,z) && !merchantClearing(match.id,x,z,h))spot(x, z, h * 0.92, "#092a24c7");
      tree(x, z, h);
    } else if (j < 2650) {
      let c = pick([0x6c7166, 0x848378, 0x465852]);
      const a=rand()*3;
      if(!inCourt(x,z))stone(c, x, 0.057, z, 0.42 * h, 0.26 * h, 0.39 * h, a);
    } else {
      for (let q = 0; q < 3; q++)
        sprig(
          q ? 0x98b633 : 0x59892b,
          x + 0.076 * q,
          0.097,
          z,
          0.094,
          0.187 + rand() * 0.197,
          0.076,
          rand(),
          0,
          0.56 - q * 0.45,
        );
      if (rand() < 0.46)
        flower(
          pick([0xffbf26, 0xffdc91, 0xcd89e8, 0xf98023]),
          x,
          0.286,
          z,
          0.12,
          0.112,
          0.12,
        );
    }
  }
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = "white";
  g.beginPath();
  for (let a = 0; a < TAU; a += 0.014)
    g.lineTo(cos(a) * 30 * edge(a), sin(a) * 24.6 * edge(a));
  g.closePath();
  g.fill();
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  for (let x = -32; x < 32; x += 0.12)
    g.lineTo(x, river(x) - 0.71 - 0.091 * cos(x * 6));
  for (let x = 32; x > -32; x -= 0.12)
    g.lineTo(x, river(x) + 0.71 + 0.061 * sin(7 * x));
  g.closePath();
  g.fill();
  const tex = new T.CanvasTexture(can);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const visualRoads = match.remix ? [...roads.slice(0,-1),southThroneRoad,roads.at(-1)] : roads;
  let m = ground(tex, visualRoads, decoPlots, isPass, clear);
  m.rotation.x = -PI / 2;
  m.receiveShadow = true;
  group.add(m);
  return m;
}
function tree(x, z, h) {
  // Limit projecting crowns without perturbing the seeded scatter.
  if (match.demo && plots.some(([px,pz]) => Math.hypot(x-px,z-.62*h-pz)<1.2+.52*h))
    h = Math.min(h, .52);
  const pine = rand() < 0.66,
    autumn =
      ((x > 2 && z < 0) || rand() < 0.115) && sin(x * 0.93 + z * 0.84) < 0.29;
  const c = autumn
    ? pick([0xb85025, 0xa0211e, 0xc07c35])
    : pine
      ? pick([0x254141, 0x445034, 0x273d38, 0x37523d, 0x31494c])
      : pick([0x778237, 0x576832, 0x8d7234, 0x525d31]);
  const yaw=rand()*6.28;
  if((match.remix && southThroneClear(x,z)) || merchantClearing(match.id,x,z,h))return;
  trees.push({ x, z, h: h * 1.073, pine, yaw, c });
  taper(bark, x, h * 0.59, z, h * 0.147, h * 1.2, h * 0.152);
}
function bridge(x, z) {
  for (const d of [-1, 1]) {
    for (const s of [-1, 1]) {
      shaft(x + d * 1.025, 0.012, z + s * 1.09, 0.438, 0.616, false);
      cornice(brass, x + d * 1.025, 0.6, z + s * 1.09, 0.492, 0.118, 0.514);
      gem(
        shine + 0xffab42,
        x + d * 1.025,
        0.768,
        z + s * 1.09,
        0.145,
        0.374,
        0.125,
      );
    }
    box(ink, x + d * 1.027, 0.032, z, 0.236, 0.32, 2.45);
    box(brass, x + d * 1.025, 0.386, z, 0.074, 0.066, 2.257);
  }
  for (let j = -5; j <= 5; j++) {
    box(
      j % 2 ? 0x986033 : 0xb1733c,
      x,
      0.026,
      z + j * 0.24,
      1.94,
      0.095,
      0.219,
      0.015 * sin(j * 5),
    );
    for (let d of [-1, 1])
      drum(ink, x + d * 0.721, 0.088, z + j * 0.24, 0.058, 0.029, 0.058);
  }
  for (let d of [-1, 1]) {
    box(wood, x + d * 0.938, 0.28, z, 0.102, 0.126, 2.59);
    for (let j = -1; j <= 1; j++) {
      box(bark, x + d * 0.928, 0.19, z + j * 1.16, 0.212, 0.724, 0.222);
      box(brass, x + d * 0.928, 0.45, z + j * 1.16, 0.242, 0.129, 0.252);
    }
  }
}
// The only entrance to the citadel is the opening between the two keeps.
function southGate(crag) {
  southWorks(fine);
  const z = 4.6;
  for (const d of [-1, 1]) {
    const tint = d < 0 ? 0x1e394f : 0x681c2e;
    joint(d * 2.86, 0, z, 0, 0, 0, 1, () => {
      shadow(0, 0.022, 0, 3.16);
      bevel(ink, 0, 0.19, 0, 2.17, 0.4, 2.17);
      for (let j = 0; j < 5; j++) {
        const width = 1.91 - j * 0.062;
        bevel(
          j % 2 ? 0x44454a : 0x777476,
          0,
          0.47 + j * 0.311,
          0,
          width,
          0.295,
          width,
        );
      }
      windows(8, 0.8, 1.42, 0.5);
      for (let h of [0.58, 1.99, 2.29])
        bevel(h === 1.99 ? brass : iron, 0, h, 0, 2, 0.13, 2);
      bevel(stone, 0, 2.14, 0, 2.04, 0.22, 2.04);
      radial(8, 0.9, 2.47, () => box(stone, 0, 0, 0, 0.41, 0.36, 0.28));
      bevel(iron, 0, 2.46, 0, 1.32, 0.24, 1.32);
      box(tint, 0, 1.51, 0.93, 0.67, 1.1, 0.071);
      gem(shine + 0xffd88d, 0, 1.6, 0.986, 0.33, 0.45, 0.065);
      for (let q of [-1, 1])
        box(brass, 0.32 * q, 1.5, 0.986, 0.04, 1.09, 0.052);
    });
    for (let j = 0; j < 8; j++) {
      const x = d * (4.22 + j * 0.68);
      box(iron, x, 0.19, z, 0.71, 0.4, 0.95);
      for (let row = 0; row < 3; row++)
        box(
          (j + row) % 2 ? 0x474951 : 0x676266,
          x,
          0.52 + row * 0.27,
          z,
          0.66,
          0.257,
          0.7,
        );
      box(stone, x, 1.29, z, 0.69, 0.17, 0.9);
      box(0x656571, x, 1.52, z, 0.405, 0.31, 0.73);
    }
    for (const [x, z] of braziers) {
      bevel(iron, d * x, 0.63, z, 0.61, 1.23, 0.69);
      bevel(brass, d * x, 1.26, z, 0.71, 0.125, 0.77);
      drum(ink, d * x, 1.4, z, 0.584, 0.22, 0.59);
    }
    for (let n = 0; n < 2; n++) {
      const x = d * (1.54 + n * 0.16);
      box(iron, x, 0.102, 6.67, 0.125, 0.14, 2.87);
    }
    for (let j = -1; j <= 1; j++) {
      box(stone, d * 1.78, 0.22, 6.67 + 1.21 * j, 0.37, 0.54, 0.39);
      box(brass, d * 1.78, 0.52, 6.67 + 1.21 * j, 0.398, 0.098, 0.41);
      gem(
        shine + 0xffc778,
        d * 1.78,
        0.72,
        6.67 + 1.21 * j,
        0.204,
        0.401,
        0.204,
      );
    }
    // A pair of carved stone ridges frames the northern pass.
    for (let j = 0; j < 15; j++) {
      const a = rand(),
        x = d * (16.55 + a * 0.65 + j * 0.11),
        z = -13.32 + j * 0.45;
      crag(
        j % 2 ? 0x42515a : 0x506264,
        x,
        0.53,
        z,
        1.54 + a,
        1.86 + a * 2,
        1.66,
        a * 4,
      );
      crag(0x667366, x - d * 0.44, 0.35, z + 0.45, 1.36, 1.45, 1.18, j);
    }
  }
  for (let j = 0; j < 11; j++)
    box(
      j % 2 ? 0x655544 : 0x74675a,
      0,
      0.014,
      5.41 + j * 0.25,
      3.64,
      0.119,
      0.232,
    );
  // Set the golden entrance line into the stone of the gateway.
  for (let offset of [-0.27, 0.27])
    box(brass, 0, 0.055, z + offset, 3.41, 0.065, 0.065);
  for (let j = -3; j <= 3; j++)
    box(0xe1bc66, j * 0.41, 0.063, z, 0.18, 0.071, 0.18, PI / 4);
}
function torches(t) {
  for (const d of [-1, 1]) {
    pennant(0x6c1928, d * 9.53, 4.28, 4.33, 0.99, t);
    for (const [x, z] of braziers) {
      const fl = sin(7.9 * t + x) + sin(t * 13 + d);
      gem(shine + 0xff8029, x * d, 1.78, z, 0.33, 0.64 + 0.08 * fl, 0.34);
      gem(
        shine + 0xffec93,
        x * d + 0.041 * fl,
        1.72,
        z + 0.13,
        0.16,
        0.445 + 0.059 * fl,
        0.175,
      );
      glow(0xff7727, x * d, 1.78, z + 0.06, 1.76 + fl * 0.128);
    }
  }
}

export function fortress() {if(isHeartFamily(match.id))return;
  joint(corePos[0], 0, corePos[1], 0, 0, 0, 1, () => forged(() => altar(0)));
}
function altar(f) {
  const {fall,drop,charge,crush,time}=fallPose(f);
  for (let j = 0; j < 4; j++)
    bevel(
      [ink, stone, brass, iron][j],
      0,
      0.117 + 0.164 * j,
      0,
      4.36 - 0.37 * j,
      0.212,
      4.36 - 0.37 * j,
    );
  joint(0, -drop, 0, fall*.18, 0.27 * fall, -0.19 * fall, 1, () => {
    reliquary(match.id === "moonfall" ? "solo" : match.map, fine);
    drum(stone, 0, 0.882, 0, 2.83, 0.769, 2.83);
    windows(14, 1.38, 0.96, 0.386);
    bevel(gold, 0, 1.266, 0, 3.17, 0.168, 3.17);
    drum(ink, 0, 1.394, 0, 2.956, 0.154, 2.956);
    if(time<0)drum(shine + 0x00b1cc, 0, 1.485, 0, 2.157, 0.07, 2.157);
    radial(
      6,
      1.264,
      1.38,
      () => {
        bar(brass, [0, 0, 0], [0, 0.551, 0.14], 0.225);
        fang(gold, [0, 0.51, 0.15], [0, 1.313, -0.21], 0.298);
        gem(green, 0, 0.38, 0.249, 0.159, 0.416, 0.156);
      },
      PI / 6,
    );
  });
  for (let d of [-1, 1]) {
    const q = clamp01((time+.31-d*.14)/1.05)**2;
    joint(d * (1.61+.31*q), 0.46 * q, -.89-.49*q, d*.14*q, -.34*q, -d*1.52*q, .83, () => {
      coreTurret(match.id === "moonfall" ? "solo" : match.map, fine);
    });
  }
  if (f < .34) return;
  if(time < 0){
    const y=2.84+.55*charge-.62*crush;
    for(let i=0;i<8;i++){
      const a=i*PI/4+.12;
      const point=j=>{
        const r=.21+.52*Math.sin(j*PI/9), angle=a+.29*(chipSeed(i*12+j)-.5);
        return [r*sin(angle),y+1.13-.251*j,r*cos(angle)];
      };
      for(let j=0;j<9*charge-i*.17;j++)
        bar(shine+(i%3?0xc896ff:0x8beaff),point(j),point(j+1),.034+.025*charge);
    }
    glow(0x9647ff,0,y,0,charge*4.1);
    return;
  }
  const blast=1-smooth(time/.59);
  if(blast>0){
    glow(0xbacfff,0,2.51,0,7.6*blast);
    const r=.12+6.18*(1-(1-time/.59)**3);
    ring(shine+0x9656fd,0,.26,0,r,r,r,0,PI/2);
  }
  for(let i=0;i<(fine?78:38);i++){
    const piece=fragment(i,time);
    if(!piece)continue;
    const {x,y,z,floor,size:b,spin,angle:a}=piece;
    const rx=a+spin*5.1, ry=i+spin*6.25;
    if(i%4===0){
      gem((time<.94+chipSeed(i)?shine:0)+(i%8?0x7e39da:0x4bbbc9),x,y,z,b*.74,b*1.56,b*.69,rx,ry);
    }else if(i%3===1){
      bevel(i%2?brass:ink,x,y,z,b*1.59,b*.83,b*1.18,rx,ry);
    }else{
      rock([stone,iron,ink][i%3],x,y,z,b*1.58,b,b*1.23,rx,ry);
    }
    if(i%2===0&&floor<.34)shadow(x,.079,z,b*2.7,b*1.96);
  }
  // The collar breaks into a heap. Pieces settle onto the dais instead
  // of disappearing inside its top disc when the tilted shell sinks.
  const heap=smooth((time-.35)/.6);
  if(heap>0){
    for(let j=0;j<36;j++){
      const a=j*2.4,d=1.62*Math.sqrt((j+.5)/36),b=(.33+chipSeed(j+17)*.47)*heap;
      const y=.707+b*.27+.39*(1-d/1.62)*heap;
      const X=d*cos(a),Z=d*sin(a);
      shadow(X,.724,Z,b*1.68,b*1.28);
      rock([ink,stone,iron,0x373148][j%4],X,y,Z,b*1.34,b*.83,b,a,a*.4);
      if(j%4===0)gem((time<1.45+.75*chipSeed(j)?shine:0)+0x8348d7,X,y+b*.31,Z,b*.35,b*.86,b*.36,a,a*.24);
    }
  }
  // Dust uses the existing translucent material on all hardware.
  for(let j=0;j<(fine?19:9);j++){
    const life=(time-.28*chipSeed(j))/(1.52+chipSeed(j+12));
    if(life<=0||life>=1)continue;
    const a=j*2.4, r=1.28+Math.sqrt(life)*(1.92+chipSeed(j)*2.3);
    smoke(r*sin(a),.36+life*(.88+chipSeed(j)*1.94),r*cos(a),Math.sin(life*PI)*(1.8+chipSeed(j)*1.7),life,f);
  }
}
function gateAngle(j) {
  const [a, b] = paths[j];
  return Math.atan2(b[0] - a[0], b[1] - a[1]) * (isPass ? 0.84 : 1);
}
function gate(j) {
  const [x, z] = paths[j][0],
    i = match.gates.indexOf(j),
    c = lanes[i] ?? 0x59482f;
  joint(x, 0, z, gateAngle(j), 0, 0, 1, () => {
    breach(c, i >= 0, fine);
    for (let d of [-1, 1]) {
      bar(iron, [d * 1.71, 0, 0.291], [d * 1.19, 1.717, 0.16], 0.297, 0.413);
      fang(brass, [d * 1.21, 1.29, 0.19], [d * 1.68, 2.836, 0.111], 0.194);
      for (let i = 0; i < 4; i++)
        box(brass, d * 1.21, 0.286 + i * 0.351, 0.369, 0.461, 0.052, 0.082);
    }
    for (let j = 0; j < 13; j++) {
      const a = (j - 6) * 0.242;
      gem(
        gold,
        1.38 * sin(a),
        1 + 1.39 * cos(a),
        0.12,
        0.13,
        0.236,
        0.134,
        0,
        0,
        -a,
      );
    }
    rim(ink, 0, 1.007, 0, 2.742, 2.942, 2.742);
    ring(brass, 0, 1.007, 0, 2.508, 2.736, 2.508);
    ring(c + shine, 0, 0.97, 0, 2.244, 2.379, 2.244);
    for (let d of [-1, 1]) {
      box(iron, d * 1.21, 0.907, 0, 0.517, 1.828, 0.667);
      for (let y of [0.177, 1.51, 1.839])
        box(y === 1.51 ? gold : ink, d * 1.21, y, 0, 0.69, 0.171, 0.79);
      gem(c + shine, d * 1.21, 2.233, 0, 0.44, 0.736, 0.44);
    }
    gem(brass, 0, 2.37, 0.021, 0.826, 1.06, 0.593);
    gem(c + shine, 0, 2.38, 0.193, 0.456, 0.774, 0.428);
  });
}
export function landscape(group, quality, refresh) {if(isHeartFamily(match.id)){fine=quality>0;return;}
  quarry();
  seed = fields[match.map].seed ?? 7321;
  trees = [];
  if (match.id === "moonfall") {
    fine = quality > 0;
    garden(group, field, quality, refresh);
    gate(0);
    
    return;
  }
  const stones = [];
  const stone = match.demo
    ? (_, x, y, z, w, h, d, a = 0) => stones.push([x, y, z, w, h, d, a])
    : rock;
  const terrain = turf(group, stone);
  if (match.remix) buildSouthThrone(group,refresh);
  const groundMap = terrain.material.map;
  fine = quality > 0;
  woodlands(group, trees, quality);
  for (let i = 0; i < 560; i++) {
    let a = (i * TAU) / 560,
      r = edge(a),
      x = cos(a) * 30 * r,
      z = sin(a) * 24.6 * r;
    stone(
      pick([0x385353, 0x657064, 0x686461]),
      x,
      -0.35,
      z,
      0.617 + rand() * 0.76,
      0.766 + rand() * 0.62,
      1.137,
      a,
    );
    if (i % 3 === 1 && !match.demo)
      rock(0x618636, x, 0.047, z, 0.816, 0.312, 0.752);
  }
  for (let x = -30; x < 30; x += 0.228)
    for (let d of [-1, 1])
      stone(
        pick([0x626e62, 0x475c56, 0x576946]),
        x,
        (
          isPass
            ? Math.abs(x) < 1.9
            : fields[match.map].bridges.some((u) => Math.abs(x - u) < 1.2)
        )
          ? -0.39
          : -0.179,
        river(x) + d * (0.756 + rand() * 0.151),
        0.56,
        0.438 + rand() * 0.28,
        0.43,
        rand(),
      );
  if (isPass) southGate(stone);
  else {
    const field = fields[match.map];
    for (const x of field.bridges) bridge(x, river(x));
    for (const [x, z, h] of field.ridges) {
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4,
          r = j === 0 ? 0 : 0.85 + rand() * 0.43,
          y = h * (j === 0 ? 1.3 : 0.46 + rand() * 0.41);
        rock(
          pick([0x384353, 0x445269, 0x576264]),
          x + r * cos(a),
          y * 0.24 - 0.1,
          z + r * sin(a),
          1.54,
          y * 1.44,
          1.44,
          a,
          0.19 * cos(a),
        );
      }
      for (const d of [-1, 1])
        gem(
          shine + 0x2597af,
          x + 0.28 * d,
          0.57,
          z + 1.46,
          0.29,
          d === 1 ? 1.06 : 0.7,
          0.3,
          0,
          0.31 * d,
        );
    }
  }
  for (let h of homes) cottage(...h);
  for (let j = 0; j < paths.length; j++) gate(j);

  forged(() => ward(match, homes, edge, river, fine, stone));
  
  watch(match.map, fine);
  group.add(waterSurface(isPass, groundMap, fields[match.map]));
  if (match.demo)
    installDemo(group, terrain, stones, clear, land, quality, refresh);
}
export function ambience(t, integrity, impact, s) {
  if(isHeartFamily(s.map))return;
  
  const f = s.phase === "lost" ? s.finale : 0;
  const crystal =
    integrity === 0
      ? 0x414554
      : impact > 0.42
        ? 0xff8856
        : integrity <= 0.25
          ? 0xf04934
          : integrity <= 0.5
            ? 0xeab045
            : 0x18cee7;
  const radiance =
    impact > 0.25 || integrity <= 0.25
      ? 0xff4b18
      : integrity <= 0.5
        ? 0xffa21d
        : 0x00ddff;
  flowTime.value = t;
  if (match.id === "moonfall") moonLight(t);
  else living(t, fields[s.map], fine);
  if (isPass) torches(t);
  if (s.phase === "won") {
    const [x, z] = corePos,
      f = s.finale;
    glow(0xffd054, x, 3.12, z, 5.5 + sin(t * 5));
    for (let j = 0; j < 3; j++) {
      let a = (f * 0.6 + j / 3) % 1,
        sz = 2 + a * 7;
      ring(shine + gold, x, 0.35 + a * 3, z, sz, sz, sz, t, PI / 2);
    }
    for (let j = 0; j < 120; j++) {
      const a = j * 1.618 + t * 0.74,
        r = 1.2 + (3.6 * (j % 13)) / 13,
        b = (j * 0.122 + t * 0.58) % 1;
      gem(
        shine + (j % 2 ? 0xffc34a : 0xfffadc),
        x + r * cos(a),
        b * 7.2,
        z + r * sin(a),
        0.084,
        0.33,
        0.084,
        t,
        j,
      );
    }
    for (let j = 0; j < 6; j++) {
      let a = (j * PI) / 3 + t * 1.5;
      beam(
        shine + 0xffd882,
        [x + cos(a), 0.3, z + sin(a)],
        [x + sin(a) * 0.3, 6 + sin(a), z + cos(a) * 0.3],
        0.028,
      );
    }
  }
  joint(corePos[0], 0, corePos[1], 0, 0, 0, 1, () => {
    if (s.phase === "lost") forged(() => altar(f));
    if (f < 1.86) sanctum(t, radiance, impact);
    if (f < THRONE_BREAK) {
      const fade = Math.min(1, (THRONE_BREAK - f) * 1.69);
      radial(
        10,
        1.68,
        0.481,
        (j) => {
          bevel(ink, 0, 0.242, 0, 0.334, 0.527, 0.381);
          bar(brass, [0, 0.014, 0.027], [0, 0.863, -0.23], 0.171, 0.192);
          gem(gold, 0, 0.473, 0.097, 0.177, 0.31, 0.097);
          gem(shine + radiance, 0, 0.483, 0.134, 0.08, 0.195, 0.082);
        },
        PI / 10,
      );
      radial(
        6,
        1.23,
        2.25,
        (j) => {
          const y = 0.46 * sin(t * 1.9 + j * 2.09);
          jewel(brass, 0, y, 0, 0.229, 0.67 * fade, 0.231);
          gem(shine + radiance, 0, y, 0.09, 0.153, 0.42 * fade, 0.1);
          fang(gold, [0, y - 0.31, 0], [0, y - 0.48, 0.012], 0.09);
        },
        t * 0.404,
      );
      for (const d of [-1, 1]) {
        joint(d * 1.135, 1.31, -1.33, 0, 0, 0, fade, () => {
          bar(brass, [0, 0, 0], [0, 1.95, 0], 0.118);
          for (let n = 0; n < 5; n++) {
            box(
              n === 2 ? gold : teal,
              0,
              1.82 - n * 0.239,
              0.059 + 0.074 * sin(t * 2 + n * 0.75),
              0.528,
              0.257,
              0.042,
            );
          }
          fang(gold, [0, 1.95, 0], [0, 2.48, 0], 0.25);
        });
      }
    }
    if (f >= THRONE_BREAK) return;
    const {charge,crush}=fallPose(f);
    const y=2.844+sin(t*1.9)*.124*(1-charge)-.275*impact+.55*charge-.62*crush;
    const k=1+.14*charge-.48*crush;
    heart(
      shine + (f > 1.96 ? 0xe3c4ff : f > .73 ? 0x9148ff : crystal),
      0.13 * impact * sin(71 * t),
      y, 0, 1.385*k, 2.74*k, 1.385*k, t*.61+charge*1.87,
    );
    ring(shine + 0xffdd67, 0, 2.89+(y-2.89)*charge, 0, 2.19*k, 2.19*k, 2.19*k, t*.66+charge*2.1, .7);
    if (integrity > 0 || impact > 0)
      glow(radiance, 0, 2.58, 0.4, 3.65 + integrity + impact);
    for (let j = 0; j < 22; j++)
      gem(
        shine + (integrity > 0.5 ? 0xaff4ff : 0xff9553),
        1.14 * sin(j * 17 + t),
        1.46 + ((j * 0.404 + t * 0.73) % 2.39),
        1.14 * cos(j * 17 + t),
        0.065,
        0.134,
        0.065,
      );
    if (f < 1.41)
      for (let d of [-1, 1])
        pennant(teal, d * 1.61, isPass ? 4.19 : 3.56, -0.89, 0.961, t);
  });
  for (let i = 0; i < paths.length; i++) {
    const who = match.gates.indexOf(i);
    if (who < 0) continue;
    // Abyss set dressing replaces this lane's normal glow, not its portal.
    if(s.abyss?.status==="active"&&s.abyss.eligible?.includes(who))continue;
    let [x, z] = paths[i][0];
    glow(lanes[who], x, 1, z, 2.78);
    const yaw = gateAngle(i);
    joint(x, 1, z, yaw, 0, 0, 1, () => {
      if (fine) inscription(lanes[who], 0, 1.205, -t * 0.217, 0);
      for (let j = 0; j < 3; j++) {
        const p = (t * 0.57 + j / 3) % 1,
          sz = 1.97 * (1 - p * 0.91);
        ring(shine + lanes[who], 0, 0, 0.036 + p * 0.21, sz, sz, sz, 0, 0, t);
        glow(lanes[who], 0, 0, 0.025, sz * 1.24);
      }
    });
    for (let j = 0; j < 11; j++)
      gem(
        shine + lanes[who],
        x + sin(t + j * 1.1) * 0.581,
        0.163 + ((j * 0.16 + t) % 1.877),
        z + cos(t + j) * 0.535,
        0.077,
        0.244,
        0.077,
      );
  }
  if (match.id === "moonfall") return;
  for (let j = 0; j < 61; j++) {
    let x = ((j * 33.92 + t * 0.77) % 44) - 22;
    box(
      shine + 0x4eaaa9,
      x,
      -0.227,
      river(x) + 0.57 * sin(j * 5),
      0.264 + 0.199 * sin(t * 2 + j),
      0.02,
      0.024,
    );
  }
}
function direction(x, z, angle, color) {
  joint(x, 0.097, z, angle, 0, 0, 1, () => {
    for (const d of [-1, 1])
      for (const offset of [-0.24, 0.21])
        bar(
          shine + color,
          [d * 0.29, 0, offset - 0.18],
          [0, 0, offset + 0.085],
          0.075,
        );
  });
}
export function objects(s) {
  // Bronze seals sit on top of the static stone, the rune underneath
  // remains ready for immediate reveal when the host grants the deed.
  for (const [id, p] of plots.entries()) {
    if (!p) continue;
    const [x,z]=p;

    const i = owner(s, id);
    if (i < 0 || isOpen(s, id)) continue;
    // Heart already has a sculpted platform in its authored terrain.
    // Lift the seal above its surface and give closed pads a warm rim
    // so paid and free pads are distinguishable at overview scale.
    if (isHeartFamily(s.map)) {
      drum(0x28252b, x, .348, z, 1.34, .075, 1.34);
      ring(shine + 0xdba260, x, .394, z, 1.34, 1.34, 1.34, 0, PI / 2);
      ring(shine + 0xffc17a, x, .435, z-.12, .47, .47, .47, 0, PI / 2);
      box(0xc79452, x, .46, z+.12, .65, .105, .43);
      box(ink, x, .52, z+.10, .090, .030, .19);
      continue;
    }
    drum(0x283030, x, 0.303, z, 1.55, 0.09, 1.55);
    ring(0x986532, x, 0.36, z, 1.24, 1.24, 1.24, 0, PI / 2);
    ring(shine + 0xffc17a, x, 0.395, z - 0.098, 0.365, 0.37, 0.365, 0, PI / 2);
    box(0xc79452, x, 0.41, z + 0.1, 0.52, 0.084, 0.353);
    box(ink, x, 0.46, z + 0.094, 0.074, 0.03, 0.167);
  }
  if (isPass && !match.demo && !match.remix && s.phase === "prep") {
    if (s.gates.includes(0))
      direction(-10, -1.5, PI / 2, lanes[s.gates.indexOf(0)]);
    if (s.gates.includes(1))
      direction(10, -1.5, -PI / 2, lanes[s.gates.indexOf(1)]);
    for (const g of [2, 3])
      if (s.gates.includes(g))
        direction(g === 2 ? -9 : 9, -15, 0, lanes[s.gates.indexOf(g)]);
    direction(0, 1.67, 0, 0xffda7f);
  } else if (s.phase === "prep")
    s.gates.forEach((g, i) =>
      direction(...point(g, 4, s.map), heading(s.map, g, 4), lanes[i]),
    );
  for (let i = 0; i < blocks.length; i++) {
    let [x, z] = blocks[i],
      hp = s.walls[i];
    joint(
      x,
      0,
      z,
      isPass && !match.remix
        ? s.gates[i] < 2
          ? PI / 2
          : 0
        : heading(s.map, s.gates[i], fields[s.map].walls[s.gates[i]]),
      0,
      0,
      1,
      () => {
        if (hp > 0) {
          forged(() => barricade(hp, lanes[i]));
          for (let j = -3; j <= 3; j++) {
            let h = 0.23 + hp / 136 + (j % 2 === 0 ? 0.127 : 0);
            beam(wood, [j * 0.241, 0.01, 0], [j * 0.241, h, 0], 0.223);
            spike(ivory, j * 0.241, h + 0.058, 0, 0.217, 0.227, 0.217);
          }
          for (let side of [-1, 1])
            bar(
              bark,
              [-0.88, 0.29, 0.113 * side],
              [0.88, hp / 195 + 0.122, 0.113 * side],
              0.161,
            );
        } else
          for (let j = -3; j <= 3; j++)
            rock(
              wood,
              j * 0.243,
              0.064,
              sin(j * 16) * 0.186,
              0.18,
              0.138,
              0.514,
              j * 3,
            );
      },
    );
  }
  debrisSites.forEach(([x, z], i) => {
    if (s.rubble.includes(i)) {
      for (let j = -1; j <= 1; j++)
        rock(iron, x + j * 0.15, 0.048, z, 0.174, 0.116, 0.219, j);
      return;
    }
    joint(x, 0, z, i * 2.3, 0, 0, 1, () => {
      shadow(0, 0.021, 0, 1.04);
      if (i % 3 === 0) {
        box(wood, 0, 0.29, 0, 0.565, 0.57, 0.566);
        radial(4, 0.288, 0.29, () => {
          for (let d of [-1, 1])
            box(bark, 0, d * 0.241, 0, 0.566, 0.071, 0.066);
          bar(brass, [-0.227, -0.237, 0], [0.226, 0.23, 0], 0.074);
        });
      } else if (i % 3 === 1) {
        bevel(wood, 0, 0.34, 0, 0.621, 0.691, 0.621);
        for (let h of [0.162, 0.508]) drum(iron, 0, h, 0, 0.64, 0.09, 0.64);
      } else {
        bevel(iron, 0, 0.089, 0, 0.674, 0.176, 0.674);
        taper(silver, 0, 0.453, 0, 0.435, 0.735, 0.435);
        gem(brass, 0, 0.838, 0, 0.391, 0.403, 0.391);
      }
    });
  });
}
