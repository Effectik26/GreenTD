import { shaft, crest } from "./masonry.mjs";
import { visual } from "./tuning.mjs";
import {
  PI,
  sin,
  cos,
  shine,
  brass,
  gold,
  iron,
  silver,
  ink,
  teal,
  wood,
  ivory,
  bar,
  bevel,
  ring,
  beam,
  rim,
  drum,
  glow,
  gem,
  jewel,
  radial,
  joint,
  lathe,
  repousse,
  inscription,
  smoke,
} from "./forge.mjs";
// Cast iron ribs, chased borders and fluted spires. Local +Z faces out.
const blade = repousse([
  [0, 0.016, 0, 0.08],
  [0.09, 0.38, 0.03, 0.33],
  [0.23, 0.5, 0.08, 0.46],
  [0.48, 0.35, 0.14, 0.42],
  [0.72, 0.21, 0.12, 0.3],
  [0.91, 0.076, 0.04, 0.15],
  [1, 0.002, -0.06, 0.002],
]);
const tusk = repousse([
  [0, 0.02, 0, 0.02],
  [0.12, 0.45, 0.05, 0.44],
  [0.31, 0.5, 0.15, 0.48],
  [0.56, 0.36, 0.22, 0.37],
  [0.74, 0.24, 0.19, 0.27],
  [0.91, 0.114, 0.08, 0.13],
  [1, 0.001, -0.09, 0.001],
]);
const fan = repousse([
  [0, 0.01, 0, 0.01],
  [0.15, 0.36, 0.03, 0.33],
  [0.39, 0.5, 0.08, 0.48],
  [0.61, 0.43, 0.11, 0.41],
  [0.79, 0.29, 0.15, 0.32],
  [1, 0.001, 0.27, 0.001],
]);
const moulding = lathe(
  [
    [0, -0.5],
    [0.47, -0.5],
    [0.5, -0.32],
    [0.47, -0.12],
    [0.44, 0],
    [0.47, 0.14],
    [0.5, 0.24],
    [0.49, 0.45],
    [0.46, 0.5],
    [0, 0.5],
  ],
  16,
);
const metal = [silver, brass, silver, gold, brass, teal, silver, gold, brass];
const enamel = [
  0x195075, 0x672233, 0x156982, 0x452a60, 0x245342, 0x193256, 0x762233,
  0x86502e, 0x653126,
];
function inlay(shape, c, trim, w, h, d) {
  shape(trim, 0, 0, 0, w, h, d);
  shape(c, 0, 0.055 * h, 0.035, w * 0.76, h * 0.8, d * 0.91);
  shape(trim, 0, 0.17 * h, 0.064, w * 0.19, h * 0.63, d * 0.91);
}
export function bastion(o, h, c, detail) {
  const { l, k } = o,
    n = [6, 8, 5, 3, 5, 6, 4, 5, 6][k],
    trim = l > 3 ? gold : metal[k],
    shade = o.branch === 2 ? 0x0c5666 : enamel[k];
  if (detail) shaft(0, 0.212, 0, 1.218, h * 0.976, false);
  moulding(ink, 0, 0.12, 0, 1.79, 0.22, 1.79);
  moulding(trim, 0, h + 0.19, 0, 1.58, 0.116, 1.58);
  radial(
    n,
    0.686,
    0.08,
    (j) => {
      const H = h + 0.3 + (l > 1 ? 0.09 : 0);
      joint(0, 0, 0, 0, -0.092, 0, 1, () => {
        if (detail) inlay(blade, shade, trim, 0.32, H, 0.2);
        else blade(iron, 0, 0, 0, 0.31, H, 0.21);
        if (l > 1) {
          jewel(trim, 0, H * 0.41, 0.282, 0.182, 0.281, 0.107);
          jewel(shine + c, 0, H * 0.41, 0.316, 0.086, 0.167, 0.068);
        }
      });
      if (detail && l > 1)
        for (const d of [-1, 1]) {
          bar(
            ink,
            [d * 0.12, 0.11, 0.113],
            [d * 0.18, H * 0.71, 0.001],
            0.048,
            0.066,
          );
          bar(
            trim,
            [d * 0.175, H * 0.71, 0.028],
            [d * 0.11, H * 0.87, 0.021],
            0.035,
          );
        }
      if (l > 2) {
        // The third rank forks into an outward blade or an inward silver arch.
        joint(0, 0.171, 0.1, 0, o.branch === 2 ? -0.18 : 0.16, 0, 1, () => {
          const m = o.branch === 2 ? silver : gold;
          tusk(m, 0, 0, 0, 0.204, H * 0.82, 0.162);
          tusk(ink, 0, 0.032, 0.037, 0.112, H * 0.69, 0.163);
        });
      }
    },
    PI / n,
  );
  if (detail && l >= 3) crest(0, h * 0.49 + 0.24, 0.617, 0.291, 0.435, c);
  if (l > 3) {
    radial(
      k === 3 ? 3 : 4,
      0.763,
      0.16,
      (j) => {
        const H = h + (k === 8 ? 0.58 : 0.79) + (l === 5 ? 0.32 : 0);
        joint(0, 0, 0, 0, -0.038, 0, 1, () => {
          blade(ink, 0, 0, 0, 0.315, H, 0.33);
          blade(trim, 0, 0.042, 0.063, 0.244, H * 0.962, 0.294);
          blade(shade, 0, 0.073, 0.094, 0.184, H * 0.847, 0.266);
          gem(shine + c, 0, H * 0.52, 0.27, 0.081, H * 0.26, 0.042);
          if (l === 5) {
            gem(trim, 0, H * 0.78, 0.216, 0.182, 0.31, 0.143);
            gem(shine + c, 0, H * 0.79, 0.244, 0.11, 0.208, 0.091);
          }
        });
      },
      PI / 4,
    );
  }
}
function pinions(l, trim, k, kick) {
  for (const d of [-1, 1]) {
    joint(0.41 * d, 0.18, -0.08, 0, -0.24, -d * (0.55 + kick * 0.15), 1, () => {
      for (let j = 0; j < Math.min(l + 1, 5); j++) {
        const H = (1 - j * 0.098) * (k === 6 ? 0.83 : 1);
        joint(0.057 * j * d, 0, -j * 0.051, 0, -0.04, -d * j * 0.179, 1, () => {
          fan(trim, 0, 0, 0, 0.186, H, 0.11);
          fan(
            j % 2 ? iron : enamel[k],
            0,
            0.043,
            0.018,
            0.135,
            H * 0.86,
            0.112,
          );
        });
      }
      jewel(
        shine + (k === 6 ? 0xff7344 : 0x61d3ff),
        0,
        0.21,
        0.204,
        0.106,
        0.232,
        0.079,
      );
    });
  }
}
// Each head has a moving mechanism or school-specific crown.
export function crown(o, t, c, kick, detail) {
  const { k, l } = o,
    trim = l >= 4 ? gold : metal[k],
    elite = l === 5,
    magic = [2, 3, 4, 7].includes(k);
  if (k === 0 || k === 6) {
    joint(0, k === 0 ? 0.74 : 0.27, k === 0 ? 0.34 : -0.18, 0, 0, 0, 1, () =>
      pinions(l, trim, k, kick),
    );
    if (l >= 3)
      for (const d of [-1, 1]) {
        const y = k === 0 ? 1.27 : 0.53;
        beam(
          ink,
          [d * 0.31, y, -0.6],
          [d * 0.31, y + 0.14, 0.54 - kick * 0.16],
          0.136,
        );
        beam(
          trim,
          [d * 0.31, y + 0.095, 0.16],
          [d * 0.31, y + 0.13, 0.43 - kick * 0.16],
          0.149,
        );
        gem(shine + c, d * 0.31, y + 0.15, 0.54 - kick * 0.16, 0.089);
      }
  } else if (k === 1 || k === 5) {
    for (const d of [-1, 1]) {
      joint(d * 0.52, 0.31, 0, (d * PI) / 2, 0, 0, 1, () => {
        ring(trim, 0, 0, 0.072, 0.48);
        gem(shine + c, 0, 0, 0.09, 0.128, 0.201, 0.081);
        if (detail)
          for (let i = 0; i < 8; i++) {
            const a = (i * PI) / 4 + kick * 0.42;
            gem(
              brass,
              0.192 * sin(a),
              0.192 * cos(a),
              0.09,
              0.053,
              0.084,
              0.056,
              0,
              0,
              -a,
            );
          }
      });
      if (l >= 2)
        joint(d * 0.4, 0.08, -0.29, d * 0.58, -0.26, -d * 0.26, 1, () =>
          inlay(tusk, ink, trim, 0.27, 0.59 + l * 0.085, 0.17),
        );
    }
    if (k === 5 && l >= 3)
      for (let j = 0; j < l - 2; j++)
        ring(
          j % 2 ? shine + 0x5ffaff : gold,
          0,
          0.65 + j * 0.078,
          0.77 + j * 0.23 - kick * 0.18,
          0.545 - j * 0.052,
          0.545 - j * 0.052,
          0.545 - j * 0.052,
          0,
          -0.22,
        );
    if (k === 1 && l >= 3)
      for (const d of [-1, 1]) {
        drum(ink, 0.31 * d, 0.42, -0.49, 0.204, 0.78, 0.204);
        moulding(brass, 0.31 * d, 0.805, -0.49, 0.267, 0.106, 0.267);
        drum(shine + 0xff6d30, 0.31 * d, 0.861, -0.49, 0.148, 0.035, 0.148);
        if (detail)
          smoke(0.31 * d, 0.86 + (t % 1) * 0.47, -0.49, 0.26, t % 1, t);
      }
  } else if (magic) {
    const height = [0, 0, 0.96, 1.33, 0.8, 0, 0, 1.18][k];
    radial(
      k === 3 ? 3 : k === 4 ? 4 : 5,
      k === 4 ? 0.62 : 0.49,
      0.018,
      (j) => {
        const H = height * (0.49 + 0.106 * l) + 0.094 * kick;
        joint(0, 0, 0, 0, 0.04 + 0.19 * kick, 0, 1, () => {
          const shape = k === 2 ? blade : tusk;
          shape(trim, 0, 0, 0, 0.23, H, 0.224);
          shape(enamel[k], 0, 0.035, 0.042, 0.16, H * 0.84, 0.21);
          if (l > 1) shape(shine + c, 0, 0.09, 0.089, 0.052, H * 0.64, 0.198);
          if (l >= 3)
            jewel(
              shine + c,
              0,
              H + 0.08 * sin(2 * t + j),
              0,
              0.108,
              0.222,
              0.098,
              t,
            );
        });
      },
      k === 7 ? PI / 5 : t * (k === 2 ? 0.33 : k === 3 ? 0.4 : 0.08),
    );
    if (l >= 3 && k !== 4) {
      const d = 1.19 + 0.13 * sin(2 * t) + kick * 0.25;
      ring(trim, 0, height, 0, d, d, d, t * 0.5, 1.22);
      if (l >= 4)
        ring(
          shine + c,
          0,
          height,
          0,
          d + 0.15,
          d + 0.15,
          d + 0.15,
          -t * 0.5,
          1.17,
        );
    }
    if (k === 4 && l > 1)
      for (const d of [-1, 1]) {
        beam(brass, [0.43 * d, 0.26, -0.26], [0.38 * d, 1.21, -0.41], 0.074);
        jewel(iron, 0.38 * d, 1.16, -0.41, 0.36, 0.52, 0.33);
        jewel(shine + c, 0.38 * d, 1.16, -0.41, 0.302, 0.422, 0.38);
        drum(trim, 0.38 * d, 1.4, -0.41, 0.16, 0.17, 0.16);
      }
  } else {
    for (const d of [-1, 1]) {
      joint(d * 0.66, 0.075, -0.22, 0, 0, 0.09 * d, 1, () => {
        drum(wood, 0, 0.49, 0, 0.15, 0.98, 0.15);
        for (let j = 0; j < 3; j++)
          drum(brass, 0, 0.13 + 0.35 * j, 0, 0.189, 0.084, 0.189);
        if (l >= 2) blade(trim, 0, 0.96, 0, 0.25, 0.48, 0.16);
      });
      if (l >= 3)
        for (let i = 0; i < 3; i++) {
          const a = 0.32 + i * 0.25;
          bar(
            i % 2 ? iron : enamel[8],
            [0, 1.28 - 0.104 * i, a],
            [0.716 * d, 0.88 - 0.082 * i, a],
            0.118,
            0.31,
          );
          bar(
            trim,
            [0, 1.32 - 0.104 * i, a + 0.15],
            [0.74 * d, 0.91 - 0.082 * i, a + 0.15],
            0.042,
          );
        }
    }
    if (elite)
      jewel(
        shine + 0xffb730,
        0,
        1.48 + 0.045 * sin(t * 2),
        0.54,
        0.232,
        0.42,
        0.214,
        t,
      );
  }
  if (elite && detail) inscription(c, 0.048, 1.04, -t * 0.18);
}
export function discharge(k, l, c, age, t) {
  const duration = k === 1 ? visual.mortarBurst : visual.burst;
  if (age < 0 || age >= duration) return;
  const x = age / duration,
    fade = 1 - x,
    energy = shine + c;
  const magic = k === 2 || k === 3 || k === 4;
  if (magic) {
    const y = k === 3 ? 1.39 : 0.96;
    inscription(c, y + 0.34 * x, 0.46 + 0.52 * x, -t);
    const n = k === 3 ? 3 : 6;
    radial(
      n,
      0.23 + 0.7 * x,
      y,
      (j) => {
        const a = j * 2 + t * 14;
        if (k === 3) {
          beam(energy, [0, 0, 0], [0.15 * sin(a), 0.21, -0.21], 0.046 * fade);
          beam(
            shine + ivory,
            [0.15 * sin(a), 0.21, -0.21],
            [0, 0.42, -0.47],
            0.029 * fade,
          );
        } else if (k === 2)
          blade(
            shine + 0xaceaff,
            0,
            0.32 * x,
            0,
            0.13 * fade,
            0.37 * fade,
            0.095 * fade,
            0,
            0.84,
          );
        else gem(energy, 0, 1.32 * x * (1 - x) + 0.16 * sin(a), 0, 0.19 * fade);
      },
      x,
    );
    glow(c, 0, y, 0, fade * 1.68);
  } else {
    const z = k === 5 ? 1.25 : k === 1 ? 0.86 : 1.02;
    const y = k === 5 ? 0.71 : k === 1 ? 0.81 : k === 6 ? 0.83 : 0.77;
    const r = (0.18 + 0.48 * x) * Math.sqrt(fade);
    if (k === 1 || k === 5) {
      ring(energy, 0, y, z + x * 0.38, r, r, r, 0, k === 1 ? -0.45 : -0.22);
      if (k === 1) smoke(0, y + 0.8 * x, z + x * 0.2, 0.82 * fade, x, t);
      else
        beam(
          shine + 0x9cffff,
          [0, y, z],
          [0, y + 0.17, z + 0.83],
          0.072 * fade,
        );
    } else
      for (const d of [-1, 1]) {
        const w = (k === 6 ? 0.95 : 0.61) * d;
        beam(
          energy,
          [w, 0.01 + y, z - 0.61],
          [w * 0.55, 0.07 + y, z - 0.28 + x * 0.38],
          0.045 * fade,
        );
        beam(
          shine + ivory,
          [w * 0.55, 0.07 + y, z - 0.28 + x * 0.38],
          [0, y, z + 0.53 * x],
          0.027 * fade,
        );
      }
  }
}
