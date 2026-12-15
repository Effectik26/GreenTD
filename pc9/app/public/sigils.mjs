import { colors } from "./items.mjs";
const forms = [
  "M8 37 32 5 30 19 12 39 M7 23 22 36",
  "M20 3 31 17 20 37 9 17 Z M9 17H31M20 4V36",
  "M5 28 Q24 26 34 5 L30 22 23 23 26 27 9 34Z",
  "M5 33Q8 6 35 5Q35 29 5 33ZM5 33 28 12",
  "M20 4 26 13 36 15 29 24 30 34 20 30 10 34 11 24 4 15 14 13Z",
  "M20 4a16 16 0 1 1-.1 0 M20 11 27 20 20 29 13 20Z",
  "M6 9 18 5 34 19 25 27Z M18 17 6 34 10 37 22 21Z",
  "M6 26 15 10 25 10 34 26 20 35ZM15 10 10 3H30L25 10M10 25H30",
  "M10 5 30 6Q32 33 5 36Q18 26 10 5Z",
  "M4 18Q20 0 36 18Q20 38 4 18Z M20 10L24 18 20 26 16 18Z",
  "M6 30 3 10 13 19 20 6 27 19 37 10 34 30ZM7 26H33",
  "M5 9Q6 3 12 7L30 25Q39 25 35 32Q33 39 27 32L10 15Q1 16 5 9Z",
  "M4 12 19 6 19 33 4 28ZM36 12 21 6 21 33 36 28Z",
  "M7 32 28 6 34 11 12 35ZM4 11 13 4 35 25 28 32Z",
];
const indices = [
  8, 1, 2, 3, 4, 5, 0, 1, 6, 0, 11, 5, 9, 6, 2, 4, 4, 5, 2, 6, 12, 7, 0, 0, 4,
  8, 9, 6, 0, 9, 8, 5, 1, 9, 7, 12, 6, 7, 11, 10,
];
export function icon(it) {
  const n = it.k,
    h = (n * 137) % 360;
  return `<svg class="sigil" style="--h:${h};--c:${colors[it.rank]}" viewBox="0 0 40 40"><g fill="hsl(${h} 53% 32%)" stroke="currentColor" stroke-linejoin="round" stroke-width="1.8"><path transform="rotate(${(n % 5) * 7 - 14} 20 20)" d="${forms[indices[n] ?? n % forms.length]}"/><path d="M16 19 20 14 24 19 20 24Z" fill="hsl(${h} 95% 72%)" stroke="#fff6cd" stroke-width="1"/><path d="M5 7h5M7.5 4v6M31 32h4M33 30v4" stroke-width=".85"/></g></svg>`;
}
