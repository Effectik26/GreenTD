import { MIDAS_WAVE, MIDAS } from "./special.mjs";
export const bosses = [
  "Король пепла",
  "Сердце вулкана",
  "Ночной клык",
  "Хозяйка бурь",
  "Страж чащи",
  "Князь затмения",
  "Вейрон",
  "Аурекс",
];
export const bossId = (w) =>
  w === MIDAS_WAVE
    ? MIDAS
    : w === 40
      ? 6
      : Math.max(0, Math.min(5, Math.floor(w / 6) - 1));
const aqua = 0x27eacc,
  flame = 0xff5d16;
export const auraColors = [
  0xffc133,
  0xff741e,
  0x71e6ff,
  0xff3039,
  0x69d4ff,
  0xffb030,
  aqua,
  0xdef336,
  flame,
  0x72ffff,
  flame,
  0xdb50ff,
  0x6de6ff,
  0x94ff2a,
  0xff3619,
  0x35f7ff,
  0xffca47,
];
export const size = [
  0.69, 0.91, 0.84, 0.84, 1.02, 0.78, 0.82, 1, 0.93, 1.41, 1.48, 1.38, 1.36,
  1.51, 1.48, 2.04, 1.52,
];
export const kind = (u, w) => (u.k == 9 ? 9 + (u.boss ?? bossId(w)) : u.k);
export const flyHeight = (k) =>
  [5, 12].includes(k) ? 0.68 : [6, 9].includes(k) ? 0.29 : 0;
