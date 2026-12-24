import { cursed, CURSE_RULES } from "./curse-config.mjs";
import { hardcoreProfile } from "./hardcore-enemies.mjs";
import {bossAbilities} from "./boss-abilities.mjs";
import {
  defaults,
  GOLD_WAVE,
  invisible,
  MIDAS_WAVE,
  MIDAS,
} from "./special.mjs";
import { chiefs, troops } from "./enemies.mjs";
import { levels, enemyHealthFactor, monsters } from "./data.mjs";
// Each string repeats over a single stream. Every sixth wave ends with a boss.
export const pattern = [
  "0",
  "2",
  "3",
  "4",
  "03",
  "02",
  "5",
  "1",
  "6",
  "7",
  "8",
  "035",
  "34",
  "0",
  "1",
  "6",
  "27",
  "148",
  "8",
  "3",
  "45",
  "7",
  "16",
  "257",
  "1",
  "6",
  "38",
  "5",
  "47",
  "168",
  "348",
  "15",
  "67",
  "158",
  "438",
  "15784",
  "9",
  "9",
  "9",
  "9",
];

// The order deliberately places a runner after an armoured target.
export const sieges = [[0, 1, 2], [1, 3, 2, 4], [4, 1, 2, 3, 5], [6]];
export const finalTiming = {
  intro: 3.6,
  cast: 3.4,
  seal: 5.65,
  impact: 1.15,
  death: 3.75,
};
const banners = ["Пепельный дозор", "Клин бури", "Гвардия затмения", "Вейрон"];
export const count = (w, n = 1) =>
  w > 36
    ? sieges[w - 37]?.length || 0
    : Math.min(54, 9 + Math.floor(w * 1.35)) + (n >= 3 ? 1 : 0);
export const kindAt = (w, left, n = 1) =>
  w > 36 || (left === 1 && (w % 6 === 0 || w === MIDAS_WAVE))
    ? 9
    : Number(pattern[w - 1][(count(w, n) - left) % pattern[w - 1].length]);
export const bossAt = (w, left, n = 1) =>
  w === MIDAS_WAVE
    ? MIDAS
    : w > 36
      ? sieges[w - 37][count(w, n) - left]
      : w / 6 - 1;
export const regen = (u) => (u.boss === 4 ? 0.006 : u.k === 7 ? 0.012 : 0);
export function profile(s, w, k, boss = bossAt(w, count(w))) {
  const [label, mh, ms, armor, res, skill, help] =
    k === 9 ? chiefs[boss] : troops[k];
  const late = w > 36;
  const golden = w === GOLD_WAVE,
    shadow = invisible(w);
  const factor = s.special?.goldMultiplier ?? defaults.goldMultiplier;
  const modeHealth=cursed(s)?(k===9?CURSE_RULES.bossHealth:CURSE_RULES.enemyHealth):1;
  const baseMax = Math.round(modeHealth *
    enemyHealthFactor(s) *
      (44 + w * 9) *
      1.067 ** (w - 1) *
      mh *
      (late ? [0.78, 0.82, 0.86, 0.92][w - 37] : 1),
  );
  const p = {
    k,
    label: golden ? "Золотая волна" : label,
    baseMax,
    max: Math.round(baseMax * (s.weather?.health ?? 1)),
    speed:
      (cursed(s)?CURSE_RULES.enemySpeed:1) * levels[s.difficulty].speed *
      (1.65 + w * 0.028) *
      ms *
      (late ? 0.85 + 0.025 * (w - 37) : 1),
    armor,
    res,
    skill: golden
      ? "Золото за убийство ×" + factor
      : (shadow ? "Невидимость · " : "") +
        skill +
        (k === 9 && bossAbilities[boss]?.length ? " · " + bossAbilities[boss][0].name : ""),
    help: golden
      ? "Награда достаётся владельцу линии"
      : shadow
        ? "Аура «Обнаружение» · " + help
        : help,
    name: golden ? "Золотой гоблин" : k === 9 ? label : monsters[k],
  };
  if(s.training){p.baseMax=Math.max(1,Math.round(p.baseMax*.65));p.max=Math.max(1,Math.round(p.max*.65));p.speed*=1.15;}
  return cursed(s)?hardcoreProfile(s,p,w,k):p;
}
export function preview(s, w) {
  if (w < 1 || w > 40) return null;
  const entries =
    w > 36
      ? sieges[w - 37].map((b) => profile(s, w, 9, b))
      : [
          ...new Set(
            [...pattern[w - 1]]
              .map(Number)
              .concat(w % 6 && w !== MIDAS_WAVE ? [] : [9]),
          ),
        ].map((k) => profile(s, w, k));
  const label = invisible(w)
    ? w === 38
      ? "Инвиз · боссы"
      : "Невидимые"
    : w === MIDAS_WAVE
      ? "Аурекс · ×3"
      : w > 36
        ? banners[w - 37]
        : w % 6 === 0
          ? "Босс · " + entries.at(-1).label
          : entries.length > 1
            ? "Смешанная"
            : entries[0].label;
  return {
    w,
    label,
    entries,
    total: count(w, s.laneSize ?? s.n) * s.n,
    danger: w === GOLD_WAVE || entries.some((x) => ![0, 2].includes(x.k)),
  };
}
