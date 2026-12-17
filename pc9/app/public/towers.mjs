import { visual } from "./tuning.mjs";
import { forged } from "./forge.mjs";
import { bastion, crown, discharge } from "./foundry.mjs";
import { auras } from "./auras.mjs";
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
  leaf,
  glow,
  lathe,
} from "./forge.mjs";
import { towers } from "./data.mjs";
const tile = lathe(
  [
    [0, 0],
    [0.5, 0],
    [0.49, 0.08],
    [0.38, 0.25],
    [0.24, 0.58],
    [0.16, 1],
    [0, 1],
  ],
  10,
);
const dark = 0x12304a,
  stone = 0xc0b193,
  roof = 0x126583,
  light = 0x2894ad,
  red = 0xaf2924,
  fire = shine + 0xffdb52;
export const names = [
  "Соколиный дозор",
  "Пламенная мортира",
  "Сердце зимы",
  "Громовой шпиль",
  "Котёл алхимика",
  "Звёздный глаз",
  "Крылорез",
  "Светоч солнца",
  "Золотая жила",
];
export const heights = [2.92, 2.0, 2.57, 2.86, 2.2, 3.06, 2.3, 2.87, 2.25];
export function pennant(c, x, y, z, h, t) {
  beam(brass, [x, y, z], [x, y + h, z], 0.043);
  gem(gold, x, y + h, z, 0.12, 0.27, 0.12);
  for (let j = 0; j < 7; j++) {
    let a = j / 7;
    box(
      j == 0 ? gold : c,
      x + 0.049 + j * 0.09,
      y + h - 0.25 + 0.04 * sin(t * 3 - a * 4) + a * 0.06,
      z + 0.07 * sin(t * 3 - a * 5),
      0.106,
      0.35 - a * 0.16,
      0.045,
      0,
      0,
      0.06,
    );
  }
}
export function spire(c, x, y, z, s, t, flag = true) {
  joint(x, y, z, 0, 0, 0, s, () => {
    for (let j = 0; j < 3; j++) {
      let r = 1.68 - j * 0.39,
        h = 0.31 + j * 0.073;
      radial(10, r * 0.35, j * 0.212 + 0.12, () =>
        bar(dark, [0, 0, 0], [0, 0.131, -0.127], 0.017),
      );
      bevel(j == 0 ? brass : dark, 0, j * 0.212, 0, r + 0.03, 0.076, r + 0.03);
      radial(
        15,
        r * 0.434,
        j * 0.212 + 0.101,
        (i) => {
          box(i % 2 ? c : roof, 0, 0, 0, r * 0.171, 0.127, 0.06, 0, -0.74);
          bar(
            i % 3 ? dark : brass,
            [0, -0.08, 0.049],
            [0, 0.146, -0.166],
            0.016,
          );
        },
        j * 0.197,
      );
      tile(
        j === 0 ? c : j === 1 ? roof : light,
        0,
        j * 0.212 + 0.023,
        0,
        r,
        h,
        r,
      );
    }
    radial(5, 0.82, 0, () => {
      bar(brass, [0, 0.04, 0], [0, 0.28, -0.21], 0.043);
      bar(gold, [0, 0.28, -0.21], [0, 0.83, -0.68], 0.032);
      fang(gold, [0, 0, 0], [0, 0.19, 0.09], 0.087);
    });
    spike(brass, 0, 0.928, 0, 0.32, 0.53, 0.32);
    if (flag) pennant(c, 0, 1.02, 0, 0.6, t);
    else gem(gold, 0, 1.12, 0, 0.19, 0.44, 0.19);
  });
}
export function windows(n, r, y, h, lit = fire) {
  radial(n, r, y, () => {
    box(dark, 0, 0, 0, 0.21, h, 0.062);
    gem(dark, 0, h * 0.5, 0, 0.3, 0.33, 0.089);
    box(lit, 0, 0.01, 0.037, 0.088, h * 0.78, 0.023);
    gem(lit, 0, h * 0.4, 0.037, 0.12, 0.19, 0.04);
    box(brass, 0, -h * 0.52, 0.01, 0.29, 0.057, 0.15);
  });
}
function plinth(l, c, h, k, b) {
  const arc = k === 2 || k === 3 || k === 4 || k === 7;
  const wall = [
    0x654032, 0x483a3c, 0x466584, 0x413352, 0x2b4848, 0x72523e, 0x5c3941,
    0x7b5543, 0x543735,
  ][k];
  const trim = l > 2 ? gold : brass,
    pane = arc ? c : 0xffb152;
  const accent = [
    0x225477, 0x7b2333, 0x165b7c, 0x562858, 0x275049, 0x233a56, 0x812435,
    0xc87524, 0x91522c,
  ][k];
  bevel(ink, 0, 0.07, 0, 1.65, 0.14, 1.65);
  drum(iron, 0, 0.17, 0, 1.53, 0.137, 1.53);
  drum(brass, 0, 0.216, 0, 1.59, 0.047, 1.59);
  taper(wall, 0, 0.226 + h / 2, 0, 1.228, h + 0.05, 1.228);
  const n = arc ? 5 : 6;
  if (l >= 3)
    radial(
      n,
      0.702,
      0.21,
      () => {
        bevel(iron, 0, 0.054, 0, 0.213, 0.175, 0.214);
        bar(trim, [0, 0.132, 0.041], [0, 0.374, -0.097], 0.054);
        gem(shine + pane, 0, 0.126, 0.088, 0.095, 0.125, 0.061);
      },
      PI / n,
    );
  radial(n, 0.477, 0.22, () => {
    const tall = 0.65 * h,
      cap = tall * 0.68;
    // Recessed lancet with a split bronze surround
    box(ink, 0, tall * 0.51, 0.032, 0.212, tall, 0.107, 0, -0.19);
    box(
      shine + pane,
      0,
      tall * 0.497,
      0.103,
      0.085,
      tall * 0.72,
      0.033,
      0,
      -0.195,
    );
    for (const d of [-1, 1]) {
      bar(
        iron,
        [d * 0.119, 0.018, 0.149],
        [d * 0.119, cap, 0.057],
        0.051,
        0.071,
      );
      bar(trim, [d * 0.119, cap, 0.059], [0, tall, 0.019], 0.042, 0.067);
    }
    bar(
      brass,
      [-0.123, tall * 0.37, 0.133],
      [0.123, tall * 0.37, 0.133],
      0.032,
    );
  });
  radial(
    n,
    0.58,
    0.197,
    (j) => {
      bar(iron, [0, 0, 0.02], [0, h, -0.121], 0.21, 0.168);
      bar(
        l < 3 ? bronzeTone : trim,
        [0, 0.033, 0.12],
        [0, h + 0.04, -0.039],
        0.078,
        0.07,
      );
      bevel(iron, 0, 0.094, 0.051, 0.258, 0.177, 0.255);
      bevel(brass, 0, 0.18, 0.043, 0.248, 0.052, 0.24);
      if (l >= 2) {
        fang(
          arc ? silver : brass,
          [0, 0.177, 0.128],
          [0, 0.13 + h * 0.53, 0.15],
          0.101,
        );
        gem(shine + pane, 0, 0.225, 0.183, 0.077, 0.12, 0.064);
      }
      if (l >= 3) {
        box(
          b === 2 ? teal : accent,
          0,
          h * 0.829,
          0.006,
          0.231,
          h * 0.44,
          0.093,
        );
        gem(trim, 0, h * 0.79, 0.059, 0.139, h * 0.289, 0.053);
      }
      if (l === 5) {
        bar(iron, [0, 0.132, 0.148], [0, h + 0.199, 0.229], 0.126, 0.143);
        fang(trim, [0, h, 0.239], [0, h + 0.55, 0.31], 0.171);
        gem(shine + pane, 0, h + 0.084, 0.301, 0.077, 0.212, 0.062);
      }
    },
    PI / n,
  );
  bevel(ink, 0, h + 0.192, 0, 1.41, 0.168, 1.41);
  drum(accent, 0, h + 0.271, 0, 1.466, 0.077, 1.466);
  drum(trim, 0, h + 0.328, 0, 1.52, 0.051, 1.52);
  radial(n * 2, 0.694, h + 0.295, (j) => {
    box(j % 2 ? iron : wall, 0, 0.01, 0, 0.295, 0.149, 0.105);
    gem(j % 2 ? trim : shine + pane, 0, 0.016, 0.07, 0.065, 0.091, 0.037);
    if (l >= 4 && j % 2) {
      bevel(brass, 0, 0.139, 0, 0.183, 0.193, 0.18);
      spike(trim, 0, 0.302, 0, 0.169, 0.194, 0.17);
    }
  });
}
const bronzeTone = 0x986333;
function archer(l, t, kick) {
  drum(wood, 0, 0.26, 0, 1.06, 0.57, 1.06);
  radial(8, 0.51, 0.25, () => {
    box(bark, 0, 0, 0, 0.24, 0.34, 0.05);
    bar(brass, [-0.11, -0.15, 0.035], [0.11, 0.15, 0.035], 0.033);
    box(brass, 0, 0, 0.025, 0.033, 0.33, 0.05);
  });
  bevel(brass, 0, 0.57, 0, 1.26, 0.12, 1.26);
  radial(6, 0.5, 0.82, () => box(wood, 0, 0, 0, 0.076, 0.5, 0.086));
  drum(dark, 0, 0.82, 0, 0.93, 0.54, 0.93);
  windows(6, 0.466, 0.83, 0.23);
  spire(l < 3 ? teal : 0x2258ad, 0, 1.12, 0, 0.86, t);
  joint(0, 0.74, 0.7, 0, -0.1, 0, 1, () => {
    for (let j of [-1, 1]) {
      bar(gold, [0, 0, 0], [j * 0.38, 0.04, -0.04], 0.072);
      bar(wood, [j * 0.38, 0.04, -0.04], [j * 0.56, 0, -0.23], 0.055);
      beam(ivory, [j * 0.56, 0, -0.23], [0, 0, -0.27 - 0.12 * kick], 0.019);
    }
    beam(ink, [0, 0, -0.34], [0, 0, 0.22], 0.06);
    fang(silver, [0, 0, 0.17], [0, 0, 0.42], 0.15);
  });
}
function barrel(k, l, kick) {
  let scope = k == 5;
  for (let d of [-1, 1]) {
    box(scope ? teal : wood, 0.39 * d, 0.23, 0, 0.18, 0.45, 0.68);
    joint(0.48 * d, 0.29, 0, 0, 0, PI / 2, 1, () => {
      drum(iron, 0, 0, 0, 0.51, 0.14, 0.51);
      drum(brass, 0, 0, 0, 0.37, 0.18, 0.37);
      drum(ink, 0, 0, 0, 0.22, 0.22, 0.22);
    });
  }
  joint(0, 0.4, -0.2 * kick, 0, 0, 0, 1, () => {
    let n = !scope && l >= 4 ? 2 : 1;
    for (let i = 0; i < n; i++)
      joint(
        n == 2 ? i * 0.5 - 0.25 : 0,
        0,
        0,
        0,
        scope ? 1.35 : 1.1,
        0,
        n == 2 ? 0.73 : 1,
        () => {
          let r = scope ? 0.32 : 0.64,
            d = scope ? 1.41 : 1.02;
          taper(scope ? 0x32738b : iron, 0, d * 0.21, 0, r, d, r);
          bevel(ink, 0, -d * 0.28, 0, r * 1.06, 0.24, r * 1.06);
          for (let a of [-0.16, 0.14, 0.59, 0.73])
            drum(
              a === 0.73 ? gold : brass,
              0,
              a * d,
              0,
              r * (a < 0 ? 1.1 : 0.92),
              0.091,
              r * (a < 0 ? 1.1 : 0.92),
            );
          bevel(ink, 0, 0.82 * d, 0, r * 0.76, 0.21, r * 0.76);
          drum(
            scope ? shine + 0x85f9ff : 0x190f16,
            0,
            0.82 * d + 0.11,
            0,
            r * 0.56,
            0.04,
            r * 0.56,
          );
          if (kick > 0.1)
            glow(scope ? 0xc9ffff : 0xff8c29, 0, d + 0.1, 0, kick * 1.7);
        },
      );
    if (scope) {
      beam(ink, [0, 0.17, -0.1], [0, 0.31, 0.46], 0.16);
      orb(shine + 0x75eaff, 0, 0.31, 0.47, 0.14);
    }
  });
}
function ice(t, l) {
  bevel(0x1c4d77, 0, 0.17, 0, 1.08, 0.32, 1.08);
  radial(
    5,
    0.45,
    0.22,
    () => {
      fang(0x327cc0, [0, 0, 0], [0, 0.53, 0.24], 0.36);
      jewel(0xa6faff, 0, 0.55, 0.19, 0.24, 0.72, 0.28, 0, 0.47);
    },
    t * 0.33,
  );
  jewel(0x69dfff, 0, 0.91 + 0.09 * sin(t * 2), 0, 0.71, 1.52, 0.71, t);
  ring(shine + 0xbefaff, 0, 0.69, 0, 1.01, 1.01, 1.01, t, 1.23);
  glow(0x18caff, 0, 0.93, 0, 1.73);
  radial(
    4 + l,
    0.69,
    1,
    (j) =>
      gem(
        shine + 0xd5ffff,
        0,
        0.45 * sin(j * 3 + t * 2),
        0,
        0.079,
        0.24,
        0.079,
      ),
    -t,
  );
}
function thunder(t, l) {
  taper(iron, 0, 0.52, 0, 0.79, 1, 0.79);
  for (let j = 0; j < 5; j++) {
    drum(
      j % 2 ? brass : 0x763fbd,
      0,
      0.24 + j * 0.17,
      0,
      0.85 - j * 0.06,
      0.083,
      0.85 - j * 0.06,
    );
    drum(
      shine + 0x9f73ff,
      0,
      0.29 + j * 0.17,
      0,
      0.78 - j * 0.06,
      0.039,
      0.78 - j * 0.06,
    );
  }
  radial(
    3,
    0.34,
    0.1,
    () => {
      beam(brass, [0, 0, 0], [0, 0.68, 0.25], 0.102);
      fang(gold, [0, 0.66, 0.25], [0, 1.28, 0.16], 0.19);
      orb(shine + 0xeebaff, 0, 1.26, 0.16, 0.15);
      let mid = [sin(t * 22) * 0.083, 1.29 + cos(t * 17) * 0.1, -0.1];
      beam(shine + 0xd2b5ff, [0, 1.26, 0.16], mid, 0.034);
      beam(shine + 0xffffff, mid, [0, 1.24, -0.34], 0.025);
    },
    t * 0.4,
  );
  jewel(shine + 0xba73ff, 0, 1.37, 0, 0.57, 0.78, 0.57, t * 0.45);
  glow(0x9966ff, 0, 1.37, 0, 1.71);
  for (let j = 0; j < 2; j++)
    ring(gold, 0, 1.36, 0, 0.86, 0.86, 0.86, t + j * 1.57, 0.55);
}
function cauldron(t) {
  bevel(0x443356, 0, 0.39, 0, 1.21, 0.76, 1.21);
  bevel(brass, 0, 0.74, 0, 1.16, 0.16, 1.16);
  drum(shine + 0x96ff1f, 0, 0.84, 0, 0.96, 0.03, 0.96);
  radial(
    3,
    0.56,
    0.42,
    () => {
      orb(ivory, 0, 0, 0, 0.28, 0.33, 0.17);
      for (let j of [-1, 1]) orb(ink, 0.06 * j, 0.015, 0.08, 0.088);
      box(ivory, 0, -0.16, 0, 0.12, 0.09, 0.09);
    },
    0,
  );
  for (let i = 0; i < 8; i++) {
    let p = (t * 0.64 + i * 0.37) % 1;
    orb(
      i % 2 ? 0x65b616 : shine + 0xcbff2e,
      0.37 * sin(i * 4 + t),
      0.81 + p * 0.92,
      0.28 * cos(i * 4 + t),
      0.26 * (1 - p) + 0.02,
    );
  }
  for (let d of [-1, 1]) {
    beam(bark, [0.46 * d, 0.27, 0], [0.7 * d, 1.06, -0.1], 0.14);
    fang(ivory, [0.7 * d, 1.05, -0.1], [0.59 * d, 1.44, -0.14], 0.2);
  }
  glow(0x82e600, 0, 0.96, 0, 1.2);
}
function ballista(t, l, kick) {
  drum(wood, 0, 0.19, 0, 0.79, 0.33, 0.79);
  drum(gold, 0, 0.34, 0, 0.69, 0.09, 0.69);
  joint(0, 0.48, -0.15 * kick, 0, -0.24, 0, 1, () => {
    box(wood, 0, 0, 0, 0.31, 0.2, 1.37);
    for (let j of [-1, 1]) {
      bar(iron, [j * 0.08, 0, 0.5], [0.72 * j, 0, 0.37], 0.195, 0.156);
      bar(brass, [0.72 * j, 0, 0.37], [1.05 * j, 0.05, 0.04], 0.14);
      fang(ivory, [j, 0, 0.1], [1.14 * j, 0, -0.24], 0.16);
      beam(ivory, [j * 1.1, 0.02, -0.13], [0, 0.09, -0.58 + kick * 0.6], 0.025);
      box(gold, j * 0.147, 0.09, 0, 0.034, 0.04, 1.36);
      for (let m = 0; m < 3; m++)
        fang(
          0xbc3b39,
          [0.17 * j, 0, 0.42 - 0.13 * m],
          [j * (0.81 - 0.14 * m), 0, 0.06 - 0.16 * m],
          0.18,
        );
    }
    beam(bark, [0, 0.145, -0.68], [0, 0.145, 0.93], 0.082);
    fang(silver, [0, 0.145, 0.69], [0, 0.145, 1.21], 0.231);
  });
}
function aura(t, id = 0) {
  const c = auras[id].color,
    n = [12, 5, 6, 4, 8, 3, 7, 9, 10][id];
  taper(ivory, 0, 0.41, 0, 0.62, 0.74, 0.62);
  bevel(gold, 0, 0.69, 0, 0.65, 0.16, 0.65);
  joint(0, 1.22 + sin(t * 2) * 0.055, 0, 0, 0, t * 0.29, 1, () => {
    rim(brass, 0, 0, 0, 1.12);
    ring(shine + c, 0, 0, 0, 0.82);
    for (let j = 0; j < n; j++)
      joint(0, 0, 0, 0, 0, (j * PI * 2) / n, 1, () =>
        gem(
          j % 2 ? gold : shine + c,
          0,
          0.61,
          0,
          0.153,
          j % 2 ? 0.29 : 0.61,
          0.14,
        ),
      );
    if (auras[id].key === "detect") {
      orb(shine + c, 0, 0, 0, 0.84, 0.55, 0.55);
      gem(ink, 0, 0, 0.256, 0.166, 0.425, 0.098);
      gem(shine + ivory, -0.101, 0.092, 0.26, 0.081, 0.101, 0.09);
    } else gem(shine + c, 0, 0, 0, 0.52, 0.73, 0.49, t);
    glow(c, 0, 0, 0.12, 1.83);
  });
}
function mine(t) {
  rock(0x565369, 0, 0.39, -0.12, 1.61, 1.31, 1.34);
  rock(iron, -0.42, 0.62, -0.17, 0.84, 1.35, 0.92);
  box(0x110f21, 0, 0.38, 0.48, 0.73, 0.81, 0.19);
  for (let d of [-1, 1]) {
    bar(wood, [d * 0.41, 0.04, 0.56], [d * 0.35, 0.79, 0.56], 0.17);
    bar(bark, [d * 0.36, 0.87, 0.53], [d * 0.56, 0.43, 0.52], 0.12);
    box(brass, d * 0.4, 0.19, 0.56, 0.19, 0.1, 0.19);
    bar(iron, [d * 0.16, 0.07, 0.39], [d * 0.16, 0.043, 0.96], 0.05);
  }
  box(wood, 0, 0.79, 0.58, 1.13, 0.17, 0.19);
  for (let j = 0; j < 9; j++)
    jewel(
      j % 2 ? brass : gold,
      0.43 * cos(j * 3),
      1 + 0.23 * sin(j * 2),
      -0.22 + 0.36 * sin(j * 3),
      0.21,
      0.57,
      0.23,
      0,
      0,
      sin(j) * 0.6,
    );
  joint(0.56, 0.8, 0.27, 0, 0, t, 1, () => {
    rim(wood, 0, 0, 0, 0.83);
    for (let j = 0; j < 4; j++)
      box(brass, 0, 0, 0, 0.053, 0.78, 0.051, 0, 0, (j * PI) / 4);
    drum(ink, 0, 0, 0, 0.14, 0.18, 0.14, 0, PI / 2);
  });
  orb(fire, 0, 0.63, 0.65, 0.13);
  glow(0xffb428, 0, 0.63, 0.71, 0.62);
}
export function foot(o, detail = true) {
  forged(() => {
    const { k, l } = o,
      c = k === 7 ? auras[o.aura || 0].color : towers[k][6],
      h = towerBase(k, l);
    plinth(l, c, h, k, o.branch);
    if (k === 5) windows(6, 0.487, 0.82, 0.55);
    bastion(o, h, c, detail);
  });
}
const towerBase = (k, l) =>
  [0.49, 0.45, 0.47, 0.57, 0.45, 1.01, 0.56, 0.55, 0.25][k] + 0.102 * (l - 1);
export function tower(o, t, show = false, now = 0, detail = true, effectsOnly = false) {
  forged(() => {
    let { k, l } = o,
      c = k === 7 ? auras[o.aura || 0].color : towers[k][6],
      h = towerBase(k, l);
    if (show && !effectsOnly) foot(o);
    if (!effectsOnly && l >= 3 && k !== 0)
      pennant(o.branch === 2 ? teal : red, -0.46, h + 0.3, -0.37, 1.14, t);
    let aim = show ? 0.28 * sin(t * 1.15) : o.yaw == null ? 0 : o.yaw + PI / 2;
    const age = show ? t % 2 : now - (o.firedAt ?? -10);
    const kick =
      k < 7
        ? Math.max(
            0,
            1 - age / (k === 1 ? visual.mortarRecoil : visual.recoil),
          ) ** 2
        : 0;
    if (k < 7 && kick > 0.02 && (o.yaw != null || show)) {
      const height = h + (k === 0 ? 1.136 : k === 5 || k === 1 ? 0.786 : 1.18);
      const m = k === 1 ? 0xff9242 : k === 5 ? 0xffd890 : c;
      const dx = sin(aim),
        dz = cos(aim);
      glow(m, dx * 0.69, height, dz * 0.69, kick * 1.29);
      for (let j = 0; j < 6; j++) {
        const r = (1 - kick) * 0.41,
          a = j * 1.047 + t;
        gem(
          shine + m,
          0.61 * dx + r * sin(a),
          height + r * 1.69,
          0.61 * dz + r * cos(a),
          0.035,
          0.14 * kick,
          0.045,
          a,
          j,
        );
      }
    }
    joint(0, h + 0.365, 0, [0, 1, 5, 6].includes(k) ? aim : 0, 0, 0, 1, () => {
      if (effectsOnly) { if(k<7 && detail) discharge(k,l,c,age,t); return; }
      if (k === 0) archer(l, t, kick);
      if (k === 1 || k === 5) barrel(k, l, kick);
      if (k === 2)
        joint(0, 0.17 * kick, 0, 0.41 * kick, 0, 0, 1, () => ice(t, l));
      if (k === 3)
        joint(0, 0.12 * kick, 0, 0.53 * kick, 0, 0, 1, () => thunder(t, l));
      if (k === 4) joint(0, 0, 0, aim, -0.18 * kick, 0, 1, () => cauldron(t));
      if (k === 6) ballista(t, l, kick);
      if (k === 7) aura(t, o.aura);
      if (k === 8) mine(t);
      crown(o, t, c, kick, detail);
      if (k < 7 && detail) discharge(k, l, c, age, t);
    });
  });
}
