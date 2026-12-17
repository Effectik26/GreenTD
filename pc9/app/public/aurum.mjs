// A winged treasury sphinx. Rigid articulated plates use the existing instanced
// batches, with a single shared feather profile and no additional texture loads.
import {
  PI,
  TAU,
  sin,
  cos,
  ink,
  gold,
  brass,
  ivory,
  teal,
  shine,
  forged,
  joint,
  repousse,
  ring,
  gem,
  jewel,
  drum,
  beam,
  fang,
  glow,
  inscription,
} from "./forge.mjs";
import { plate, thorn, cornice } from "./masonry.mjs";
const quill = repousse([
  [0, 0.04, 0, 0.03],
  [0.18, 0.39, 0.05, 0.09],
  [0.49, 0.49, 0.11, 0.145],
  [0.76, 0.33, 0.08, 0.113],
  [0.91, 0.18, 0.026, 0.065],
  [1, 0.003, -0.12, 0.001],
]);
const obsidian = 0x101627,
  lapis = 0x12304a,
  sun = shine + 0xffb72e,
  jade = shine + 0x46ffd1;
const pair = [-1, 1];
function coin(x, y, z, a, d) {
  drum(gold, x, y, z, d, 0.078 * d, d, a, 1.33);
  ring(brass, x, y, z, d * 0.81, d * 0.81, d * 0.81, a, -0.241);
  gem(sun, x, y, z, d * 0.37, d * 0.57, d * 0.21, a, -0.241);
}
function mask(t, roar, detail) {
  plate(ink, 0, -0.35, 0, 0.84, 0.83, 0.79);
  // Radial, lapis-inlaid mane and pointed ears
  for (const d of pair) {
    for (let j = 0; j < 7; j++) {
      const a = (0.46 + j * 0.385) * d;
      joint(0.23 * sin(a), 0.23 * cos(a), 0.026, 0, -0.3, -a, 1, () => {
        const len = 0.43 + 0.087 * cos(j * 2.3);
        quill(brass, 0, 0, 0, 0.397, len, 0.96);
        quill(j % 2 ? gold : lapis, 0, 0.012, 0.057, 0.315, len * 0.945, 0.77);
        if (detail)
          quill(j % 2 ? ivory : gold, 0, 0.051, 0.133, 0.073, len * 0.76, 0.29);
      });
    }
    thorn(gold, 0.247 * d, 0.15, 0.074, 0.23, 0.401, 0.33, 0, -0.24, -d * 0.32);
    plate(brass, 0.183 * d, -0.16, 0.176, 0.348, 0.45, 0.406);
    plate(gold, 0.18 * d, -0.164, 0.225, 0.301, 0.408, 0.362);
    gem(obsidian, 0.157 * d, 0.095, 0.369, 0.277, 0.16, 0.165, 0, 0, d * 0.36);
    gem(jade, 0.152 * d, 0.086, 0.411, 0.16, 0.064, 0.103, 0, 0, d * 0.38);
    gem(gold, 0.188 * d, 0.197, 0.333, 0.399, 0.094, 0.219, 0, 0, 0.31 * d);
    plate(ivory, 0.084 * d, -0.174, 0.35, 0.221, 0.236, 0.264);
    fang(ivory, [0.147 * d, -0.091, 0.436], [0.139 * d, -0.316, 0.47], 0.079);
    for (let j = 0; j < 3; j++)
      quill(
        j === 1 ? gold : brass,
        d * (0.17 + 0.074 * j),
        0.21,
        0.241,
        0.183,
        0.435 - j * 0.099,
        0.646,
        0,
        -0.35,
        -d * (0.26 + 0.17 * j),
      );
  }
  plate(gold, 0, 0.08, 0.278, 0.227, 0.63, 0.27);
  jewel(jade, 0, 0.374, 0.397, 0.117, 0.244, 0.137);
  gem(ink, 0, -0.011, 0.509, 0.209, 0.137, 0.133);
  plate(obsidian, 0, -0.285, 0.311, 0.329, 0.224, 0.263);
  plate(gold, 0, -0.326 - roar * 0.112, 0.3, 0.308, 0.171, 0.315);
  glow(0x19ffbb, 0, 0.17, 0.5, 0.324);
}
// Keep the original in-world gold cue for both the procedural fallback and the updated visual.
export function sphinxAura(t, detail = true) {
  forged(() => {
    inscription(0xffb732, 0.067, 1.13, t * 0.26);
    const count = detail ? 7 : 4;
    for (let j = 0; j < count; j++) {
      const a = t * 1.25 + (TAU * j) / count;
      coin(
        1.04 * sin(a),
        0.39 + 0.205 * sin(3 * a + t),
        1.04 * cos(a),
        a * 2,
        0.166,
      );
    }
  });
}
export function sphinx(
  t,
  walk = 0,
  attack = 0,
  hit = 0,
  death = 0,
  detail = true,
) {
  const step = walk * 4.24,
    slump = Math.min(1, death * 1.6),
    collapse = slump * slump * (3 - 2 * slump);
  const breathe = 0.032 * sin(t * 2.5),
    pounce = sin(attack * PI),
    snap = Math.max(0, sin((attack - 0.38) * PI * 1.67));
  const height =
    0.86 +
    0.039 * Math.cos(2 * step) * Number(!!walk) +
    breathe -
    0.49 * collapse;
  const pulse = 0.5 + 0.5 * sin(2.4 * t);
  forged(() => {
    if (!death) sphinxAura(t, detail);
    // Diagonal gait, planted forepaws, flexing rear hocks and an attack lift.
    for (const d of pair)
      for (const front of pair) {
        const a = step + (d === front ? PI : 0),
          stride = walk ? 0.219 * sin(a) : 0;
        const x = d * (0.298 + 0.125 * collapse),
          z = 0.463 * front + stride + collapse * 0.18 * front;
        const lift = collapse
          ? 0
          : (front > 0 ? pounce * 0.242 : 0) +
            (walk ? 0.156 * Math.max(0, cos(a)) : 0);
        const knee = [x, height * 0.55 + lift * 0.52, z - 0.148 * front];
        const toe = [x, 0.16 + lift, z + 0.01];
        beam(lapis, [x, height, 0.45 * front], knee, 0.272, 0.301);
        beam(brass, knee, toe, 0.213, 0.231);
        plate(gold, x, knee[1] - 0.144, knee[2], 0.275, 0.361, 0.363);
        cornice(gold, x, 0.21 + lift, z, 0.271, 0.161, 0.269);
        plate(ink, x, 0.033 + lift, z + 0.052, 0.321, 0.196, 0.43);
        for (let i = -1; i <= 1; i++)
          gem(
            gold,
            x + i * 0.084,
            0.098 + lift,
            z + 0.169,
            0.111,
            0.128,
            0.179,
          );
      }
    joint(
      0,
      height,
      0.21 * snap,
      0,
      0.09 * hit - 0.19 * pounce + 0.113 * collapse,
      0.08 * hit,
      1,
      () => {
        plate(obsidian, 0, -0.36, -0.051, 0.898, 0.821, 1.84);
        for (let j = -2; j <= 2; j++) {
          const z = j * 0.251;
          plate(j % 2 ? brass : lapis, 0, -0.268, z, 1.024, 0.737, 0.834);
          ring(gold, 0, 0.025, z + 0.114, 0.893, 0.753, 0.893);
        }
        for (const d of pair) {
          // Feather fan folds back on impact and sinks towards the flanks on death.
          joint(
            0.304 * d,
            0.206,
            0.134,
            d * 0.22,
            -0.55 - 0.41 * collapse,
            -d * (0.34 + 0.082 * sin(t * 2.9) + 0.22 * hit + 0.55 * collapse),
            1,
            () => {
              for (let j = 0; j < (detail ? 8 : 5); j++) {
                const u = j / (detail ? 7 : 4),
                  len = 1.53 - 0.662 * u;
                joint(
                  0.08 * d,
                  0,
                  -u * 0.053,
                  0,
                  -u * 0.42,
                  -d * u * 1.07,
                  1,
                  () => {
                    quill(gold, 0, 0, 0, 0.332, len, 0.817);
                    quill(lapis, 0, 0.022, 0.035, 0.27, 0.91 * len, 0.814);
                    quill(
                      j % 2 ? brass : gold,
                      0,
                      0.044,
                      0.077,
                      0.114,
                      0.822 * len,
                      0.51,
                    );
                    if (detail)
                      gem(jade, 0, 0.644 * len, 0.201, 0.042, 0.119, 0.045);
                  },
                );
              }
              for (let j = 0; j < 4; j++)
                plate(
                  j % 2 ? gold : brass,
                  0.08 * d * j,
                  -0.05,
                  0.077,
                  0.274,
                  0.849 - 0.097 * j,
                  0.402,
                  0,
                  -0.2,
                  -d * j * 0.256,
                );
            },
          );
          plate(brass, d * 0.372, -0.227, 0.406, 0.426, 0.692, 0.655);
          plate(gold, d * 0.387, -0.137, 0.473, 0.418, 0.558, 0.62);
          jewel(teal, d * 0.426, 0.119, 0.728, 0.194, 0.246, 0.108);
        }
        // Articulated tail with a luminous tip
        let b = [0, 0.036, -0.642];
        for (let j = 0; j < 7; j++) {
          const end = [
            sin(t * 2 - j * 0.38) * j * 0.057,
            0.044 + 0.015 * j * j,
            -0.73 - 0.134 * j + 0.006 * j * j,
          ];
          beam(j % 2 ? gold : ink, b, end, 0.093);
          b = end;
        }
        jewel(jade, ...b, 0.113, 0.226, 0.141, t);
        const bob = 0.034 * sin(step) - 0.124 * hit;
        joint(
          0,
          0.538 + bob - 0.377 * collapse,
          0.676 + 0.134 * snap,
          0.068 * sin(t * 1.6),
          -0.19 + 0.31 * collapse + 0.34 * snap - 0.27 * hit,
          0,
          1,
          () => mask(t, pounce, detail),
        );
        joint(0, 0.731 - 0.38 * collapse, 0.14, 0, -0.24, 0, 1, () => {
          ring(gold, 0, 0, 0, 1.82, 1.82, 1.82);
          ring(sun, 0, 0, 0, 1.715, 1.715, 1.715);
          for (let j = -4; j <= 4; j++) {
            const a = j * 0.314;
            gem(
              j % 2 ? gold : jade,
              0.912 * sin(a),
              0.912 * cos(a),
              0,
              0.097,
              j === 0 ? 0.39 : 0.209,
              0.092,
              0,
              0,
              -a,
            );
          }
          glow(0xffb62b, 0, 0.734, 0.013, 0.7 + 0.14 * pulse);
        });
      },
    );
  });
  if (death > 0) {
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        f = Math.max(0, Math.min(1, death * 1.46 - (i % 4) * 0.113)),
        r = f * (0.86 + 0.31 * (i % 4));
      if (f > 0 && f < 1)
        coin(
          r * sin(a),
          0.14 + 0.65 * (1 - f) + f * (1 - f) * (3 + (i % 5)),
          r * cos(a),
          a + f * 13,
          0.215 * (1 - f * f),
        );
    }
    glow(0xffc131, 0, 0.88, 0, 3.2 * sin(PI * death));
  }
}
