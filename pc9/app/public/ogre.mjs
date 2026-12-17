import { drawCasino } from "./amethyst-props.mjs";
import { dealerPose } from "./dealer-motion.mjs";
import { actor } from "./cast.mjs";
import {
  PI,
  TAU,
  sin,
  cos,
  shine,
  brass,
  gold,
  wood,
  ivory,
  bark,
  ink,
  iron,
  orb,
  rock,
  gem,
  box,
  bar,
  drum,
  fang,
  ring,
  bevel,
  glow,
  radial,
  joint,
  shadow,
  jewel,
  beam,
} from "./forge.mjs";
const skin = 0xbf814c,
  light = 0xe0a15a,
  dark = 0x874131,
  violet = 0x642a70,
  silk = 0x9f2952,
  crystal = 0xd796ff;
export function ogre(s, t, x, z) {
  if(drawCasino(s,x,z)) return;
  const demo = s.map === "demo",
    jewelColor = demo ? 0x36bb9b : crystal;
  const pose = dealerPose(s);
  const since =
    s.elapsed - Math.max(...s.history.map((h) => h.at(-1)?.at ?? -9));
  const f = Math.max(0, 1 - since / 2.8);
  joint(x, 0.049, z, 0, 0, 0, 1, () => {
    shadow(0, 0.052, 0, 5.3, 3.95);
    bevel(bark, 0, 0.061, 0, 4.64, 0.1, 3.6);
    bevel(demo ? 0x4e1923 : violet, 0, 0.12, 0, 4.3, 0.016, 3.32);
    actor(
      "dealer",
      "fortune",
      x,
      0.185,
      z - (demo ? 0.74 : 0.63),
      0.049 * sin(t),
      demo ? 1.73 : 1.62,
      pose.clip,
      pose.phase === null ? 1 : 0,
      pose.phase,
    );
    for (let j = 0; j < 10; j++) {
      const v = (t * 0.44 + j * 0.618) % 1,
        a = 2 * t + j * 2.4;
      gem(
        shine + 0xffbe59,
        (demo ? 1.62 : 1.27) * sin(a),
        0.52 + v * 2.68,
        1.27 * cos(a) - 0.63,
        0.053,
        0.092,
        0.043,
        a,
      );
    }
    radial(14, 1.61, 0.157, (j) => {
      gem(j % 2 ? gold : shine + jewelColor, 0, 0, 0, 0.116, 0.045, 0.25);
      box(brass, 0, 0, 0.138, 0.183, 0.029, 0.028);
    });
    for (const d of [-1, 1]) {
      drum(wood, d * 1.73, 0.56, 0.45, 0.77, 0.85, 0.77);
      for (const y of [0.25, 0.59, 0.88])
        bevel(iron, d * 1.73, y, 0.45, 0.84, 0.089, 0.84);
      for (let j = 0; j < 3; j++) {
        const a = j * 2.1 + t * 0.62;
        jewel(
          shine + jewelColor,
          d * 1.73 + cos(a) * 0.169,
          1.23 + 0.12 * sin(j + t * 2),
          0.45 + sin(a) * 0.169,
          0.24,
          0.68,
          0.24,
          t,
          0.4 * cos(a),
          0.4 * sin(a),
        );
      }
      glow(demo ? 0x179579 : 0xb04aff, d * 1.73, 1.3, 0.45, demo ? 1 : 1.66);
      box(wood, d * 1.32, 0.45, -0.71, 1.02, 0.59, 0.64);
      bevel(wood, d * 1.32, 0.78, -0.71, 0.71, 1.04, 0.66, 0, 0, PI / 2);
      for (const n of [-1, 1])
        box(brass, d * 1.32 + n * 0.33, 0.63, -0.71, 0.09, 0.92, 0.71);
      box(gold, d * 1.32, 0.63, -0.363, 0.2, 0.25, 0.08);
      bar(bark, [d * 1.92, 0.08, -0.7], [d * 1.92, 1.93, -0.7], 0.17);
      bevel(brass, d * 1.92, 1.86, -0.7, 0.36, 0.24, 0.36);
      jewel(
        shine + 0xff8a0b,
        d * 1.92,
        2.15,
        -0.7,
        0.33,
        0.69 + 0.15 * sin(t * 8 + d),
        0.33,
      );
      glow(0xff7105, d * 1.92, 2.14, -0.7, 2.05);
      box(wood, d * 0.91, 0.5, 0.97, 0.22, 0.92, 0.22);
    }
    box(wood, 0, 0.9, 0.97, 2.79, 0.22, 1.25);
    if (demo) {
      box(0x134135, 0, 1.016, 0.97, 2.7, 0.032, 1.16);
      for (const d of [-1, 1]) {
        box(gold, 0, 1.036, 0.97 + d * 0.55, 2.68, 0.018, 0.026);
        box(gold, d * 1.32, 1.036, 0.97, 0.026, 0.018, 1.11);
        joint(d * 0.88, 1.185, 1.35, 0.37 * d, 0, 0, 1, () => {
          box(ivory, 0, 0, 0, 0.286, 0.283, 0.286);
          for (const a of [-1, 1]) {
            for (const b of [-1, 1])
              drum(ink, a * 0.073, 0.144, b * 0.073, 0.046, 0.009, 0.046);
            orb(ink, a * 0.061, a * 0.067, 0.142, 0.052);
          }
          if (d > 0) drum(ink, 0, 0.144, 0, 0.046, 0.009, 0.046);
        });
      }
    }
    box(brass, 0, 0.84, 1.574, 2.82, 0.1, 0.06);
    box(bark, 0, 0.53, 1.54, 1.31, 0.56, 0.12);
    for (const j of [-1, 0, 1])
      gem(
        j ? gold : shine + jewelColor,
        j * 0.38,
        0.53,
        1.635,
        0.25,
        j ? 0.28 : 0.49,
        0.1,
      );
    joint(0, 1.06, 1, 0, 0, 0, 1, () => {
      bevel(gold, 0, 0, 0, 1.17, 0.16, 1.17);
      joint(0, 0.1, 0, t * 0.22 + f * f * 18, 0, 0, 1, () => {
        radial(16, 0.424, 0, (j) =>
          box(j % 2 ? ink : silk, 0, 0, 0, 0.153, 0.065, 0.249),
        );
        bevel(brass, 0, 0.03, 0, 0.56, 0.08, 0.56);
      });
      orb(ivory, sin(f * 32) * 0.425, 0.09, cos(f * 32) * 0.425, 0.121);
      for (let j = 0; j < 9; j++)
        drum(
          gold,
          (j % 2 ? -1 : 1) * (0.72 + j * 0.061),
          0.05 + 0.04 * (j % 3),
          0.23 * sin(j),
          0.21,
          0.09 + 0.08 * (j % 3),
          0.21,
        );
    });
    for (const h of s.history) {
      const r = h.at(-1),
        age = r ? s.elapsed + s.finale - r.at - r.duration : 99;
      if (!r?.done || age > 2.6 || age < 0) continue;
      const seal = r.pid === 17,
        rich = r.rank >= 4;
      if (!rich && !seal && r.rank < 2) continue;
      const color = rich
        ? gold
        : seal
          ? 0x50ffdb
          : r.rank === 2
            ? 0x77beff
            : 0xd98dff;
      glow(color, 0, 3.8, 0, Math.max(0, 1 - age) * 5.9);
      if (seal) ring(shine + gold, 0, 4, 0, 2.4, 2.4, 2.4, t, 0);
      for (let j = 0; j < (rich ? 50 : 16); j++) {
        let a = j * 2.4 + t,
          r = (age + 0.25) * ((j % 4) + 1) * 0.43;
        gem(
          shine + color,
          sin(a) * r,
          3.5 + Math.sin(age * 1.25) * (j % 6) * 0.61 - age * 0.6,
          cos(a) * r,
          0.132,
          0.29,
          0.115,
          t,
          j,
        );
      }
    }
    const y = (demo ? 4.45 : 4.2) + 0.1 * sin(t * 2);
    jewel(shine + jewelColor, 0, y, -0.67, 0.46, 0.74, 0.46, t);
    glow(demo ? 0x1da378 : 0xb867ff, 0, y, -0.67, demo ? 1.18 : 1.62);
  });
}
