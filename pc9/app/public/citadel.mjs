import {
  PI,
  sin,
  cos,
  ink,
  iron,
  wood,
  rock,
  shine,
  gold,
  brass,
  joint,
  radial,
  box,
  bar,
  drum,
  taper,
  gem,
  ring,
  jewel,
  glow,
  shadow,
  forged,
  inscription,
} from "./forge.mjs";
import {
  lancet,
  steeple,
  crest,
  shaft,
  cornice,
  thorn,
  plate,
  vault,
  standard,
} from "./masonry.mjs";
const azure = 0x4fe7fe,
  ember = 0xff9a32,
  slate = 0x35475d,
  sides = [-1, 1];
import { solo, duo, trio } from "./realms.mjs";
const orders = {
  duo: { tile: 0x263852, silk: 0xa9401a, h: 1.62, light: 0xffbf66 },
  pass: { tile: 0x204260, silk: 0x981a32, h: 1.96, light: azure },
  trio: { tile: 0x39284d, silk: 0x5d327c, h: 1.38, light: 0xc297ff },
  solo: { tile: 0x1a4c51, silk: 0x11625d, h: 1.19, light: 0x65f9ce },
};
function bastion(x, z, d, h, c, cap, rich = true) {
  joint(x, 0, z, 0, 0, 0, 1, () => {
    shadow(0, 0.035, 0, d * 1.64);
    shaft(0, 0.035, 0, d, h);
    cornice(ink, 0, 0.142, 0, d * 1.19, 0.35, d * 1.19);
    cornice(iron, 0, h * 0.36, 0, d * 1.015, 0.156, d * 1.015);
    cornice(iron, 0, h - 0.06, 0, d * 1.08, 0.25, d * 1.08);
    drum(brass, 0, h - 0.196, 0, d * 1.046, 0.046, d * 1.046);
    radial(rich ? 8 : 6, 0.445 * d, h * 0.48, () =>
      lancet(0, 0, 0, d * 0.176, h * 0.39, ember, rich),
    );
    radial(
      4,
      d * 0.442,
      0.14,
      () => {
        bar(ink, [0, 0, 0.119], [0, h - 0.24, -0.024], d * 0.18, d * 0.216);
        bar(iron, [0, 0, 0.185], [0, h - 0.21, 0.039], d * 0.094, d * 0.146);
        if (rich) thorn(brass, 0, h * 0.22, 0.124, 0.115, h * 0.46, 0.12);
      },
      PI / 8,
    );
    if (cap > 0) steeple(0, h, 0, d * 1.26, cap, c, rich);
    else {
      drum(slate, 0, h + 0.035, 0, d, 0.151, d);
      radial(8, d * 0.466, h + 0.225, () => {
        box(0x7c7780, 0, 0, 0, d * 0.252, 0.315, d * 0.173);
        box(iron, 0, 0.165, 0, d * 0.26, 0.057, d * 0.186);
      });
    }
  });
}
export function southWorks(fine) {
  forged(() => {
    for (const d of sides) {
      // A set-back bell tower, projecting piers and the armoured breakwater.
      bastion(9.53 * d, 4.33, 1.65, 2.35, slate, 1.87, fine);
      bastion(4.37 * d, 4.16, 1.19, 2.06, 0x2c3d53, 1.11, false);
      for (const x of [5.92, 7.99]) {
        joint(x * d, 0, 5.036, 0, 0, 0, 1, () => {
          taper(iron, 0, 0.64, 0, 0.59, 1.37, 0.57);
          cornice(ink, 0, 0.149, 0, 0.766, 0.265, 0.72);
          cornice(brass, 0, 0.461, 0, 0.589, 0.08, 0.529);
          thorn(iron, 0, 0.313, 0.153, 0.324, 1.649, 0.256);
          thorn(brass, 0, 0.423, 0.201, 0.112, 1.26, 0.21);
        });
      }
      for (let i = 0; i < 6; i++)
        box(0x333949, d * (4.9 + i * 0.686), 1.183, 5.074, 0.663, 0.118, 0.128);
      standard(6.955 * d, 1.81, 5.166, 0.875, 1.32);
      joint(2.86 * d, 0, 4.6, 0, 0, 0, 1, () => {
        shaft(0, 0.348, 0, 2.01, 1.82);
        radial(
          6,
          1.007,
          0.123,
          () => {
            thorn(ink, 0, 0, 0, 0.424, 2.41, 0.36);
            thorn(brass, 0, 0.18, 0.066, 0.283, 2.1, 0.337);
            thorn(iron, 0, 0.242, 0.104, 0.206, 1.91, 0.284);
          },
          PI / 6,
        );
        standard(0, 2.29, 1.092, 0.859, 1.754, d > 0 ? 0x971a2b : 0x193d73);
      });
      for (const j of [-1, 0, 1]) {
        const z = 6.657 + j * 1.21;
        const x = 1.789 * d;
        cornice(ink, x, 0.075, z, 0.56, 0.28, 0.552);
        if (j !== 1)
          for (const side of [-1, 1])
            bar(
              side === 1 ? brass : iron,
              [x, side * 0.127 + 0.344, z],
              [x, side * 0.127 + 0.344, z + 1.21],
              0.094,
              0.108,
            );
      }
      // Masonry end caps keep the entrance open at every camera tilt.
      for (let j = 0; j < 11; j++)
        box(
          j % 2 ? 0x726758 : 0x504946,
          d * 0.846,
          0.067,
          5.41 + j * 0.25,
          1.62,
          0.035,
          0.231,
        );
      for (let j = 0; j < 3; j++)
        box(brass, d * 1.31, 0.093, 5.86 + j * 0.796, 0.046, 0.023, 0.777);
      crest(d * 2.86, 2.18, 5.748, 0.54, 0.72);
    }
  });
}
export function quarter(x, z, fine) {
  const forge = z < 10,
    rich = Math.abs(x) > 10 || z > 12;
  forged(() => {
    for (const d of sides) {
      // Copper bargeboards, dormer windows and hammered brackets.
      const a = [d * 1.384, 1.272, 1.192];
      bar(ink, a, [0, 2.412, 1.192], 0.159, 0.095);
      bar(brass, [a[0], a[1] + 0.037, 1.25], [0, 2.469, 1.25], 0.042, 0.055);
      box(iron, d * 1.032, 0.835, 0.869, 0.179, 1.143, 0.135);
      box(brass, d * 1.033, 0.334, 0.914, 0.255, 0.077, 0.193);
      if (fine)
        for (let j = 0; j < 2; j++) {
          const w = j * 0.776 - 0.361;
          joint(d * 0.833, 1.751, w, (d * PI) / 2, 0, 0, 0.71, () => {
            box(wood, 0, 0.143, 0, 0.544, 0.529, 0.42);
            lancet(0, -0.08, 0.249, 0.292, 0.451);
            for (const k of sides)
              bar(
                iron,
                [k * 0.39, 0.331, 0.249],
                [0, 0.695, 0.249],
                0.099,
                0.611,
              );
          });
        }
      bar(brass, [0.331 * d, 0.312, 1.021], [0.331 * d, 1.131, 1.021], 0.045);
    }
    box(iron, 0, 0.292, 0.986, 1.117, 0.117, 0.49);
    box(iron, 0, 0.13, 1.283, 1.315, 0.203, 0.33);
    crest(0, 1.523, 1.01, 0.64, 0.866, forge ? ember : azure);
    if (rich) {
      bastion(-0.93, -0.65, 0.956, 2.13, 0x29334a, 1.16, false);
      standard(-1.013, 1.43, 1.051, 0.326, 1, forge ? 0x681b25 : 0x225680);
    }
    for (let j = 0; j < 3; j++)
      box(j % 2 ? brass : ink, 0, 2.425, j * 0.919 - 0.88, 0.297, 0.173, 0.12);
    box(0x2b2633, 0.7, 2.528, -0.46, 0.329, 0.061, 0.367);
  });
}
export function reliquary(map, fine) {
  const { tile, silk, light } = orders[map],
    wide = map === "pass";
  for (const d of sides) {
    const q = 2.62;
    if (wide) {
      bastion(d * q, 0.19, 1.36, 2.53, tile, 1.77, fine);
      standard(d * q, 2.295, 0.925, 0.56, 1.347, silk);
      joint(1.66 * d, 0, 1.476, 0, 0, 0, 1, () => {
        for (let i = 0; i < 3; i++) {
          box(
            i === 2 ? 0x727687 : 0x484955,
            0,
            0.323 + i * 0.432,
            0,
            1.09,
            0.414,
            0.739,
          );
          box(iron, 0, 0.563 + i * 0.432, 0, 1.124, 0.082, 0.788);
        }
        standard(0, 1.568, 0.48, 0.656, 1.18, silk);
      });
      bar(ink, [d * 1.76, 1.224, 1.57], [d * 2.529, 1.82, 0.197], 0.485, 0.476);
      bar(brass, [d * 1.76, 1.469, 1.57], [d * 2.529, 2.046, 0.197], 0.112);
    }
    // Two flying buttresses on the collar. This whole group tilts with the throne on defeat.
    for (const side of sides) {
      joint(
        d * 1.12,
        0.18,
        0.82 * side,
        d * 0.934 + (side < 0 ? d * 1.19 : 0),
        0,
        0,
        1,
        () => {
          thorn(ink, 0, 0, 0, 0.594, 2.691, 0.553);
          thorn(brass, 0, 0.11, 0.058, 0.497, 2.52, 0.503);
          thorn(iron, 0, 0.19, 0.12, 0.354, 2.214, 0.409);
          thorn(shine + light, 0, 0.66, 0.245, 0.051, 1.32, 0.28);
          crest(0, 1.028, 0.452, 0.524, 0.782, light);
        },
      );
    }
    if (map === "trio") standard(1.52 * d, 1.46, 0.347, 0.45, 1.058, silk);
  }
  cornice(ink, 0, 0.788, 0, 3.164, 0.349, 3.164);
  cornice(brass, 0, 1.338, 0, 3.216, 0.119, 3.216);
  radial(12, 1.486, 0.857, () => lancet(0, 0, 0, 0.256, 0.383, light));
  crest(0, 0.934, 1.62, 1.027, 1.152, light);
}
export function coreTurret(map, fine) {
  const { tile, h } = orders[map];
  bastion(0, 0, 1.348, 2.839, tile, h, fine);
}
export function sanctum(t, rad, impact) {
  const wave = 0.5 + 0.5 * sin(t * 1.81);
  inscription(rad, 1.54, 1.25 + wave * 0.049, t * 0.114);
  ring(brass, 0, 2.81, 0, 2.56, 2.56, 2.56, t * 0.55, 1.12);
  for (const d of sides) {
    const a = t * 0.55 + (PI * (d + 1)) / 2;
    const u = 1.245 * cos(a),
      v = -1.245 * sin(a);
    jewel(gold, u, 2.81, v, 0.166, 0.339, 0.161, a);
    glow(rad, u, 2.81, v, 0.61 + impact);
  }
}
export function houseOfFortune(x, z, fine, map) {
  const c = 0xbe73ff;
  joint(x, 0, z, 0, 0, 0, 1, () =>
    forged(() => {
      if (map !== "pass") {
        for (const d of sides) {
          const u = d * (map === "solo" ? 1.34 : 1.1);
          bastion(u, -0.75, 0.932, 1.64, 0x432744, 0.957, fine);
          standard(u, 1.572, -0.212, 0.386, 0.91, 0x7b2181);
          crest(u, 1.731, -0.1, 0.524, 0.594, c);
        }
        return;
      }
      shadow(0, 0.024, -1.27, 6.16, 3.25);
      // A high reredos behind the merchant leaves his front and the wheels unobstructed.
      for (const d of sides) {
        bastion(1.786 * d, -1.564, 1.065, 2.156, 0x432744, 1.328, fine);
        standard(1.87 * d, 2.016, -1.032, 0.442, 1.132, 0x7b2181);
        thorn(brass, 2.042 * d, 0.148, 0.95, 0.39, 1.337, 0.329);
        bar(
          gold,
          [1.91 * d, 2.16, -1.786],
          [0.117 * d, 3.49, -1.726],
          0.122,
          0.126,
        );
        bar(
          ink,
          [1.82 * d, 1.68, -1.74],
          [0.154 * d, 3.11, -1.794],
          0.34,
          0.215,
        );
        for (let i = 0; i < 3; i++) {
          const a = (0.416 + i * 0.399) * d;
          box(ink, a, 1.236, -1.903, 0.41, 2.462, 0.211);
          lancet(a, 0.752, -1.762, 0.256, 1.758 - 0.27 * i, c, true);
        }
      }
      vault(0xa899bb, 0, 1.05, -1.8, 1.29, 1.318, 1.39);
      crest(0, 3.394, -1.492, 1.066, 1.105, c);
    }),
  );
}
export function breach(c, active, fine) {
  forged(() => {
    shadow(0, 0.025, 0, 4.075, 2.15);
    vault(0x99a1b5, 0, 0.323, -0.136, 1.251, 1.346, 1.6);
    for (const d of sides) {
      shaft(1.293 * d, 0, 0, 0.813, 1.994, false);
      cornice(ink, 1.293 * d, 0.157, 0, 0.99, 0.342, 0.986);
      cornice(brass, 1.293 * d, 1.719, 0, 0.868, 0.149, 0.846);
      thorn(ink, 1.298 * d, 0.22, 0.119, 0.453, 2.985, 0.427, 0, 0, -0.097 * d);
      thorn(
        brass,
        1.298 * d,
        0.346,
        0.202,
        0.365,
        2.749,
        0.351,
        0,
        0,
        -0.097 * d,
      );
      thorn(
        iron,
        1.298 * d,
        0.398,
        0.266,
        0.26,
        2.535,
        0.275,
        0,
        0,
        -0.097 * d,
      );
      crest(1.366 * d, 1.51, 0.557, 0.602, 0.961, c);
      if (fine)
        for (let j = 0; j < 4; j++) {
          const a = 0.24 + j * 0.276;
          plate(
            j === 0 ? gold : ink,
            d * sin(a) * 1.32,
            1.05 + cos(a) * 1.373,
            0.258,
            0.231,
            0.526 - j * 0.043,
            0.186,
            0,
            0,
            -a * d,
          );
          gem(
            (active ? shine : 0) + c,
            d * sin(a) * 1.342,
            1.254 + cos(a) * 1.4,
            0.355,
            0.056,
            0.113,
            0.068,
            0,
            0,
            -a * d,
          );
        }
    }
    crest(0, 2.596, 0.293, 0.893, 1.187, c);
  });
}
export function barricade(hp, c) {
  const ratio = hp / 120,
    H = 0.32 + 0.63 * ratio;
  for (const d of sides) {
    box(iron, 0.795 * d, H * 0.5, 0, 0.171, H, 0.449);
    box(brass, 0.795 * d, H, 0, 0.193, 0.065, 0.474);
    for (const a of sides) {
      bar(
        iron,
        [0, 0.217, a * 0.186],
        [0.761 * d, H * 0.78, a * 0.186],
        0.123,
        0.071,
      );
      bar(
        brass,
        [0, 0.243, a * 0.231],
        [0.761 * d, H * 0.78 + 0.029, a * 0.231],
        0.025,
        0.026,
      );
    }
  }
  crest(0, H * 0.55, 0.227, 0.443, 0.595, ratio > 0.33 ? c : 0xff4119);
}

export const braziers = [
  [1.79, 4.6],
  [8.714, 5.37],
];
// Decorative keeps beyond the buildable shoulders. Only vegetation reads their footprints.
export const outposts = {
  pass: [
    [-21.12, -10.05],
    [21.12, -10.05],
  ],
  solo: solo.castles,
  duo: duo.castles,
  trio: trio.castles,
};
export function watch(map, fine) {
  const { tile, silk, light } = orders[map];
  for (const [x, z] of outposts[map]) {
    const d = Math.sign(x);
    joint(x, 0, z, -0.43 * d, 0, 0, 1, () =>
      forged(() => {
        shadow(0, 0.037, 0, 6.12, 4.6);
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4;
          rock(
            i % 2 ? 0x414356 : 0x505660,
            1.625 * sin(a),
            0.35,
            1.1 * cos(a),
            1.55,
            0.99 + 0.39 * sin(a * 3),
            1.29,
            a,
          );
        }
        cornice(ink, 0, 0.45, 0, 4.07, 0.83, 3.26);
        joint(0, 0.82, 0, 0, 0, 0, 1, () => {
          const spire = map === "pass" || d === 1;
          bastion(0.453 * d, -0.28, 2.1, 3.43, tile, spire ? 2.577 : 0, fine);
          bastion(
            -1.116 * d,
            0.19,
            1.216,
            2.44,
            tile,
            spire ? 0 : 1.598,
            false,
          );
          bastion(1.41 * d, 0.732, 0.985, 1.67, tile, 1.175, false);
          standard(d * 0.455, 3.06, 0.919, 0.706, 1.86, silk);
          crest(0.455 * d, 3.16, 0.977, 0.618, 0.712, light);
          for (const dx of [-1.165, 0.178]) {
            const a = dx * d;
            box(iron, a, 0.673, 1.127, 0.492, 1.41, 0.518);
            box(brass, a, 1.319, 1.127, 0.571, 0.103, 0.596);
          }
          vault(0x969199, -0.494 * d, 1.023, 1.127, 0.662, 0.633, 1.297);
          lancet(-0.494 * d, 0.23, 1.036, 0.569, 1.38, ember, fine);
        });
      }),
    );
  }
}
