import { items, colors, rarities } from "./items.mjs";
import { prizes, prizeName } from "./luck.mjs";
import { icon } from "./sigils.mjs";
import { clean } from "./lobby.mjs";
const glyphs = {
  gold: [
    "#ffcb4a",
    "M20 4a16 16 0 1 0 .01 0M20 9a11 11 0 1 0 .01 0M20 11l6 9-6 9-6-9Z",
  ],
  refund: [
    "#d88fff",
    "M20 2 33 15 28 30 20 38 9 27 7 14Z M20 2 15 14 20 38 25 14Z M7 14 15 16 25 14 33 15",
  ],
  buff: ["#70ffc3", "M23 2 6 23 17 22 14 38 34 15 22 16Z"],
  loss: [
    "#9bafc2",
    "M12 6 27 7 34 15 31 25 26 27 25 34 15 34 14 27 8 24 6 14Z M10 15 17 19 13 23Z M30 15 23 19 27 23Z M18 28v6M22 28v6",
  ],
  jackpot: [
    "#ffdf51",
    "M4 12 14 20 20 6 26 20 36 12 30 29 10 29Z M10 33H30 M16 23 20 18 24 23 20 27Z",
  ],
  permit: [
    "#ffd781",
    "M20 2 34 9 37 25 26 37 14 37 3 25 6 9Z M12 11v7l3 3-2 8h14l-2-8 3-3v-7h-4v4h-2v-4h-4v4h-2v-4Z M19 29v-5h2v5",
  ],
};
function crest(type) {
  const [c, d] = glyphs[type];
  return `<svg viewBox="0 0 40 40" class="sealglyph" style="color:${c}" aria-hidden="true"><path d="${d}" stroke-width="1.8" stroke="currentColor" fill="currentColor" fill-rule="evenodd" fill-opacity=".36" stroke-linejoin="round"/><path d="M3 5h6M6 2v6M31 33h5M33.5 30v6" stroke="#fff6cb"/></svg>`;
}
export const permit = `<span class="permit" title="Открывает одну вашу площадку без оплаты золотом. Можно получить только у Грума.">${crest("permit")}</span>`;
export function shade(r) {
  return r.rank === 5 ? "#ffe276" : colors[r.rank];
}
export function announceText(r, players) {
  const p = prizes[r.pid],
    name = clean(players[r.player]?.name) || "P" + (r.player + 1);
  return (
    name +
    (p.type === "loss"
      ? " потерял ставку"
      : p.type === "jackpot"
        ? " · " + prizeName(p, r.talents)
        : p.type === "item"
          ? " получил " +
            rarities[r.rank].toLowerCase() +
            " предмет «" +
            items[r.k].name +
            "»"
          : " · " + prizeName(p, r.talents))
  );
}
const face = (p, k) =>
  p.type === "item" ? icon(items[k ?? p.pool[0]]) : crest(p.type);
// Public display only. Each symbol except the actual stop comes from the same
// repeating catalogue, independent of the amount or rarity of a win.
export function reel(r, small = false) {
  const id = r?.rollId || 0,
    n = 24,
    strip = [];
  for (let j = -2; j <= n + 2; j++) {
    const stop = r && j === n,
      p = prizes[stop ? r.pid : (id + 23 + (j + 2) * 7) % prizes.length];
    strip.push(
      `<span>${face(p, stop ? r.k : p.pool[(j + id + 3) % p.pool.length])}</span>`,
    );
  }
  return `<div class="reel ${small ? "mini" : ""}" data-roll="${id}" style="--cell:${small ? 30 : 53}px"><div style="transform:translateX(${r?.done ? -24 * (small ? 30 : 53) : 0}px)">${strip.join("")}</div></div>`;
}
export function turn(el, r, clock) {
  const p = r.done
    ? 1
    : Math.max(0, Math.min(0.976, (clock - r.at) / r.duration));
  const k =
    24 * (1 - (1 - p) ** 2.15) +
    (p > 0.8 ? 0.15 * Math.sin((p - 0.8) * 10 * Math.PI) * (1 - p) * 5 : 0);
  el.firstChild.style.transform =
    "translate3d(" + -k * (el.classList.contains("mini") ? 30 : 53) + "px,0,0)";
  if (r.done && !el.classList.contains("landed")) {
    el.classList.add("landed");
    el.style.setProperty("--rare", shade(r));
    if (r.rank >= 2) el.classList.add("rare");
    if (r.rank >= 4) el.classList.add("glory");
    if (prizes[r.pid].type === "permit") el.classList.add("sealed");
  }
  return Math.floor(k);
}
