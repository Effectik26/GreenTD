import {MAP_IDS} from "./playtest.mjs";
import { towers, stats } from "./defense.mjs";
import { items, rarities, colors, sales } from "./items.mjs";
import { drops, prizes, price, cooldown, life, boosts } from "./luck.mjs";
import { troops, chiefs } from "./enemies.mjs";
import { pattern, preview, count, kindAt } from "./waves.mjs";
import { layouts, levels } from "./data.mjs";
import { auras } from "./auras.mjs";
import { limits as L } from "./limits.mjs";
export function validate() {
  function check(condition, object) {
    if (!condition) throw Error("Ошибка баланса · " + object);
  }
  const positive = (n) => Number.isFinite(n) && n > 0;
  check(
    drops.length === 2 &&
      drops[0].chance === 0.03 &&
      drops[1].chance === 0.9 &&
      drops.every((d) => Number.isSafeInteger(d.amount) && d.amount > 0),
    "кристаллы",
  );
  check(
    positive(price) &&
      Number.isInteger(price) &&
      positive(cooldown) &&
      positive(life) &&
      Object.values(boosts).every(positive),
    "правила розыгрыша",
  );
  let raw = 0,
    back = 0;
  for (const p of prizes) {
    check(
      p.weight > 0 &&
        Number.isInteger(p.weight) &&
        [
          "loss",
          "refund",
          "gold",
          "item",
          "buff",
          "jackpot",
          "permit",
        ].includes(p.type),
      "награда " + p.name,
    );
    if (p.type === "buff") check(Object.hasOwn(boosts, p.value), p.name);
    else check(Number.isSafeInteger(p.value) && p.value >= 0, p.name);
    if (p.type === "refund") back += p.weight * p.value;
    raw += p.weight;
  }
  check(raw === 10000 && back < price * raw, "вероятности и возврат");
  check(
    items.length >= 40 &&
      items.filter((it) => it.unique).length >= 10 &&
      items.filter((it) => !it.unique).length >= 30 &&
      new Set(items.map((it) => it.name)).size === items.length,
    "предметы",
  );
  check(
    [rarities, colors, sales].every((a) => a.length === 5),
    "редкость",
  );
  for (const it of items)
    check(
      it.name &&
        rarities[it.rank] &&
        positive(it.sale) &&
        !it.desc.includes("undefined") &&
        Object.values(it.mods).every(Number.isFinite) &&
        prizes.filter((p) => p.pool.includes(it.k)).length === 1,
      it.name,
    );
  check(
    L.slots === 6 &&
      Object.values(L).every(positive) &&
      L.stun < 1 &&
      L.slow < 1 &&
      L.bossSlow < 1 &&
      L.crit <= 1,
    "пределы",
  );
  check(
    new Set(auras.map((a) => a.key)).size === auras.length && auras.length >= 7,
    "ауры",
  );
  for (const a of auras)
    check(
      [a.cost, a.radius, a.base].every(positive) &&
        (a.key === "detect" ? a.step === 0 : positive(a.step)),
      a.name,
    );
  for (let k = 0; k < towers.length; k++)
    for (let l = 1; l <= 5; l++)
      for (const branch of [1, 2]) {
        const u = stats({ l, k, branch });
        check(
          Object.values(u).every(Number.isFinite) &&
            positive(u.cost) &&
            (!u.power || (positive(u.range) && positive(u.delay))),
          towers[k][0],
        );
      }
  for (const [label, h, s, a, r] of [...troops, ...chiefs])
    check(
      positive(h) && positive(s) && a >= 0 && a <= 1 && r >= 0 && r <= 1,
      label,
    );
  for (const [map, f] of MAP_IDS.map(id=>[id,layouts[id]])) {
    check(
      f.paths.length >= 1 &&
        f.paths.length <= 4 &&
        f.pads.length === f.paths.length &&
        f.sectors.length === f.paths.length &&
        f.paths.every((path) => path.at(-1).every((x, i) => x === f.core[i])) &&
        f.pads.every((b) => b.length === (map === "heart" ? 16 : 24)),
      map,
    );
    for (const difficulty of Object.keys(levels))
      for (let w = 1; w <= pattern.length; w++) {
        const info = preview({ map, n: f.paths.length, difficulty }, w);
        check(
          info.total === count(w, f.paths.length) * f.paths.length &&
            info.entries.every((v) => positive(v.max) && positive(v.speed)),
          w,
        );
        for (let j = 1; j <= count(w, f.paths.length); j++)
          check(
            info.entries.some((v) => v.k === kindAt(w, j, f.paths.length)),
            w,
          );
      }
  }
}
