import { braziers, outposts } from "./citadel.mjs";
import { guardian, standard } from "./masonry.mjs";
import {
  PI,
  TAU,
  shine,
  gold,
  iron,
  ink,
  brass,
  ivory,
  taper,
  gem,
  drum,
  ring,
  joint,
  radial,
  jewel,
  box,
  bar,
  fang,
  bevel,
  glow,
  smoke,
  rock,
  casting,
} from "./forge.mjs";
import { lamps } from "./dusk.mjs";
import { fields, layouts } from "./data.mjs";
const { sin, cos } = Math;
let fires = [],
  chimneys = [],
  sources = [],
  runes = [];
const amber = 0xff9425,
  flame = shine + 0xff8b16;
const warm = (x, z, r = 2.7) => sources.push([x, z, r, "#ff943b"]);
function cresset(x, z, h = 1.32) {
  fires.push([x, z, h]);
  warm(x, z);
  joint(x, 0, z, 0, 0, 0, 1, () => {
    bevel(ink, 0, 0.17, 0, 0.53, 0.33, 0.53);
    taper(0x61594d, 0, h * 0.48, 0, 0.36, h * 0.82, 0.36);
    for (const y of [0.26, h * 0.68, h - 0.09])
      drum(brass, 0, y, 0, 0.39, 0.068, 0.39);
    bevel(iron, 0, h - 0.16, 0, 0.516, 0.24, 0.516);
    radial(5, 0.21, h - 0.11, () =>
      fang(brass, [0, 0, 0], [0, 0.26, 0.065], 0.072),
    );
  });
}
function sentinel(x, z, d) {
  joint(x, 2.54, z, d * -0.14, 0, 0, 0.92, () => {
    const steel = 0x536277;
    taper(ink, 0, 0.56, 0, 1.09, 1.17, 0.879);
    for (let j = -2; j <= 2; j++)
      bar(
        steel,
        [j * 0.153, 0.05, 0.383 - 0.029 * j * j],
        [j * 0.108, 1.14, 0.215],
        0.12,
        0.119,
      );
    bevel(brass, 0, 0.81, 0, 0.866, 0.111, 0.754);
    bevel(steel, 0, 1.18, 0, 0.991, 0.692, 0.647);
    for (const q of [-1, 1]) {
      jewel(iron, q * 0.45, 1.485, 0.024, 0.602, 0.679, 0.719);
      bar(brass, [q * 0.664, 1.44, 0.346], [q * 0.208, 1.261, 0.346], 0.067);
      bar(steel, [q * 0.469, 1.29, 0.086], [q * 0.443, 0.96, 0.372], 0.29);
      bar(steel, [q * 0.443, 0.96, 0.372], [q * 0.084, 1.16, 0.576], 0.235);
      gem(gold, q * 0.126, 1.15, 0.57, 0.235, 0.177, 0.195);
    }
    jewel(0x394655, 0, 1.779, 0, 0.68, 0.804, 0.722);
    gem(ink, 0, 1.698, 0.304, 0.423, 0.466, 0.226);
    gem(shine + 0xffbf60, 0, 1.77, 0.424, 0.241, 0.064, 0.066);
    bar(gold, [0, 1.64, 0.413], [0, 2.156, 0.089], 0.043);
    bar(brass, [-0.359, 1, 0.561], [0.359, 1, 0.561], 0.082);
    fang(ivory, [0, 1, 0.561], [0, 0.043, 0.55], 0.19);
    gem(gold, 0, 1.328, 0.544, 0.147, 0.242, 0.133);
  });
}
function medallion(x, z, r) {
  joint(x, 0.058, z, 0, 0, 0, r, () => {
    box(0x504037, 0, 0, 0, 1.21, 0.028, 1.21, PI / 4);
    radial(
      4,
      0.565,
      0.031,
      () => {
        box(0xd19b53, 0, 0, 0, 1.18, 0.024, 0.044);
        bar(brass, [-0.23, 0, 0], [0, 0, 0.29], 0.039);
        bar(brass, [0.23, 0, 0], [0, 0, 0.29], 0.039);
        gem(gold, 0, 0.015, 0, 0.117, 0.058, 0.253);
      },
      PI / 4,
    );
    ring(brass, 0, 0.043, 0, 0.743, 0.743, 0.743, 0, PI / 2);
    gem(gold, 0, 0.054, 0, 0.291, 0.046, 0.532);
  });
}
export function ward(site, homes, edge, river, fine, crag = rock) {
  const pass = site.map === "pass",
    field = site.remix ? layouts["south-study"] : fields[site.map];
  const [cx, cz] = field.core,
    [ox, oz] = field.ogre;
  sources = [
    [cx, cz, 4.1, "#24e7ff"],
    [ox, oz, 4.34, site.demo ? "#d5994c" : "#bf52ff"],
  ];
  fires = [];
  chimneys = [];
  runes = [];
  for (let j = 0; j < field.paths.length; j++) {
    const [x, z] = field.paths[j][0];
    if (site.gates.includes(j)) sources.push([x, z, 2.98, "#47caff"]);
  }
  for (const [x, z] of homes) {
    const a = (x < 0 ? 1 : -1) * (z > 10 ? 0.36 : 0.64);
    chimneys.push([
      x + 0.616 * cos(a) - 0.41 * sin(a),
      z - 0.616 * sin(a) - 0.41 * cos(a),
    ]);
    warm(x, z + 0.91, 2.51);
  }
  if (pass) {
    for (const d of [-1, 1]) {
      if (fine && casting.source) guardian(d * 2.86, 4.6, d);
      else sentinel(d * 2.86, 4.6, d);
      for (const [x, z] of braziers) warm(d * x, z, 2.79);
      for (const z of [5.57, 7.92]) warm(d * 1.78, z, 2);
      for (const [x, z, h] of [
        [1.43, -6.5, 1.24],
        [1.48, 0.52, 1.34],
        [10.42, -11.53, 1.61],
        [7.54, -17.68, 1.61],
        [19.9, 2.63, 1.19],
        [11.67, 6.12, 1.7],
        [5.23, 4.98, 1.67],
        [2.26, 13.58, 1.9],
      ])
        if (!site.demo || z > 2) cresset(x * d, z, h);

      for (let i = 0; i < 4; i++) {
        const x = d * (5 + i * 1.028);
        box(ink, x, 0.822, 4.968, 0.19, 0.606, 0.053);
        box(flame, x, 0.88, 5.01, 0.067, 0.446, 0.041);
      }
      for (const x of [2.87, 4.04]) {
        const px = d * x;
        box(iron, px, 1.51, -17.94, 0.091, 3.01, 0.088);
        fang(gold, [px, 2.97, -17.94], [px, 3.531, -17.94], 0.168);
        standard(px, 2.89, -17.811, 0.793, 1.547);
      }
      for (let j = 0; j < 14; j++)
        box(0x938061, d * 1.43, 0.087, 4.93 + j * 0.214, 0.107, 0.052, 0.195);
    }
    medallion(0, site.remix ? 2.65 : -1.5, 1.37);
    if (!site.demo && !site.remix) {
      medallion(0, -10, 1.077);
      medallion(0, -6.41, 0.947);
      for (const d of [-1, 1]) {
        for (const x of [1, -1])
          bar(
            0x987655,
            [d * 1.46, 0.058, x === 1 ? -9.22 : -0.72],
            [d * 1.46, 0.058, x === 1 ? -2.52 : 4.13],
            0.044,
          );
        for (const z of [-2.31, -0.69])
          bar(0x927253, [d * 1.89, 0.064, z], [d * 23.55, 0.064, z], 0.044);
      }
    }
  } else {
    for (const [x, z] of field.lamps) cresset(x, z, 1.38);
    for (const p of field.paths)
      for (const [x, z] of p.slice(1, -1)) medallion(x, z, 0.91);
  }
  for (let d of [-1, 1]) {
    const x = ox + 2.07 * d;
    for (let z of [oz - 1.51, oz + 0.98]) {
      bevel(ink, x, 0.16, z, 0.725, 0.391, 0.725);
      taper(iron, x, 0.77, z, 0.465, 1.177, 0.465);
      for (let y of [0.352, 1.29]) drum(brass, x, y, z, 0.527, 0.092, 0.527);
      gem(shine + 0xaf37ff, x, 1.647, z, 0.321, 0.682, 0.32);
      sources.push([x, z, 1.49, "#b965ff"]);
    }
  }
  // Fractured sea stacks follow the existing shoreline without changing navigation.
  for (let j = 0; j < 168; j++) {
    const a = (TAU * j) / 168,
      v = (sin(j * 45.87) + 1) * 0.5,
      r = edge(a);
    const x = 30 * r * cos(a),
      z = 24.6 * r * sin(a);
    if (
      Math.abs(z - river(x)) < 1.26 ||
      field.paths.some((q) => Math.hypot(q[0][0] - x, q[0][1] - z) < 2.4)
    )
      continue;
    const h = (0.62 + v * v * 1.97) * (z > 10 ? 0.53 : 1);
    for (let side of [-1, 1]) {
      const xx = x + side * 0.43 * sin(a),
        zz = z - side * 0.43 * cos(a);
      crag(
        j % 3 === 1 ? 0x445269 : 0x3c4856,
        xx,
        h * 0.18 - 0.21,
        zz,
        1.79,
        h * 1.8,
        1.78,
        a * 0.99,
        0.146 * cos(j),
        0.146 * sin(j),
      );
      crag(
        0x39414f,
        xx + cos(a) * 0.81,
        -0.21,
        zz + sin(a) * 0.88,
        1.05,
        h * 0.91,
        0.857,
        j,
        0.27,
        0.169,
      );
    }
    if (j % 9 === 3) {
      runes.push([x, z, h * 0.57]);
      for (let d = -1; d < 2; d++)
        jewel(
          shine + 0x0089ac,
          x + d * 0.274,
          h * 0.57,
          z + 0.55,
          0.237,
          1.16 - 0.31 * Math.abs(d),
          0.23,
          a,
          0.24,
          d * -0.37,
        );
      sources.push([x, z, 2.21, "#00badf"]);
    }
  }
  for (const [x, z] of outposts[site.map])
    cresset(x - 0.62 * Math.sign(x), z + 1.82, 1.86);
  lamps(sources);
}
export function living(t, field, detail) {
  for (const [x, z, y] of fires) {
    const p = 0.51 + 0.26 * sin(t * 11 + x) + 0.19 * sin(t * 6 + z);
    jewel(
      flame,
      x,
      y + 0.128,
      z,
      0.235,
      0.412 + 0.31 * p,
      0.193,
      t,
      0.112,
      p * 0.34,
    );
    jewel(shine + 0xffe3a5, x, y + 0.072, z + 0.055, 0.14, 0.414, 0.126);
    glow(0xff6e17, x, y + 0.19, z, 1.88 + p);
    if (detail)
      for (let j = 0; j < 3; j++) {
        const a = (j / 3 + t * 0.73 + x + 40) % 1;
        gem(
          shine + amber,
          x + 0.12 * sin(a * 7),
          y + 0.27 + a * 0.85,
          z + 0.12 * cos(a * 7),
          0.044 * (1 - a),
          0.106 * (1 - a),
          0.044,
        );
      }
  }
  for (const [x, z, h] of runes)
    glow(0x009fc7, x, h, z + 0.56, 1.85 + 0.33 * sin(t + x));
  if (detail)
    for (const [x, z] of chimneys)
      for (let j = 0; j < 7; j++) {
        const u = (j / 7 + t * 0.24 + x + 60) % 1;
        smoke(
          x + 0.62 * u + 0.177 * sin(u * 4 + x),
          2.25 + 1.86 * u,
          z + 0.28 * sin(u * 6 + z),
          0.38 + u * 0.94,
          u,
          t + x,
        );
      }
  const [x, z] = field.ogre;
  const demo = field === layouts.demo;
  for (let j = 0; j < 2; j++)
    ring(
      shine + (j ? (demo ? 0x60ba9a : 0xc064ff) : 0xf8be65),
      x,
      demo ? 4.44 : 3.99,
      z - 0.67,
      1.72 - j * 0.29,
      1.72 - j * 0.29,
      1.72 - j * 0.29,
      t * (j ? 1 : -1),
      1.02 + 0.14 * sin(t * 2),
    );
  if (!demo) glow(0x9a31ff, x, 2.96, z - 0.99, 4.16);
}
