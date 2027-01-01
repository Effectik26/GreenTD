import { visual } from "./tuning.mjs";
import { forged } from "./forge.mjs";
import { discharge } from "./foundry.mjs";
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
export { names } from "./tower-names.mjs";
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
const towerBase = (k, l) =>
  [0.49, 0.45, 0.47, 0.57, 0.45, 1.01, 0.56, 0.55, 0.25][k] + 0.102 * (l - 1);
export function tower(o, t, show = false, now = 0, detail = true, effectsOnly = false) {
  forged(() => {
    let { k, l } = o,
      c = k === 7 ? auras[o.aura || 0].color : towers[k][6],
      h = towerBase(k, l);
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
      if (k < 7 && detail) discharge(k, l, c, age, t);
    });
  });
}
