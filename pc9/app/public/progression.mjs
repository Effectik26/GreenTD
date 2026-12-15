// Profile balance. XP in thousandths, permanent crystals in ten-thousandths.
export const MAX = 30,
  STEP = 3,
  XP = 1000,
  GEM = 10000,
  milestone = 10;
export const cost = (L) => 300 + 80 * (L - 1) + 3 * (L - 1) ** 2;
export const difficultyRate = { easy: 0.5, normal: 1, hard: 1.5, siege: 2.5 };
export const elite = (u) => u.k === 8;
export const rewards = {
  normal: [1, 0.02],
  elite: [5, 0.1],
  boss: [25, 1],
  waves: [15, 0.25],
  milestones: [100, 2],
  wins: [500, 10],
};
export const ranks = [
  [1, "Новобранец"],
  [7, "Защитник"],
  [13, "Ветеран"],
  [19, "Полководец"],
  [25, "Герой"],
  [30, "Легенда Южных врат"],
];
export const talents = [
  ["Оружейник", 10, "npc", 300, "Убить NPC", { damage: 3 }],
  [
    "Быстрые руки",
    15,
    "normalRun",
    25,
    "Волны за матч · обычная или выше",
    { speed: 3 },
  ],
  ["Торговец", 20, "normalWins", 1, "Победы · обычная или выше", { gold: 5 }],
  ["Искатель удачи", 30, "boss", 20, "Убить боссов", { drop: 10 }],
  [
    "Быстрое обучение",
    40,
    "waves",
    200,
    "Пройти волн за всё время",
    { xp: 15 },
  ],
  [
    "Дальнозоркость",
    50,
    "hardReach",
    30,
    "Достичь волны · сложная или выше",
    { range: 5 },
  ],
  ["Любимчик огра", 65, "spins", 50, "Прокрутки казино огра", { items: 15 }],
  ["Барыга", 80, "hardWins", 2, "Победы · сложная или выше", { discount: 1 }],
  [
    "Полководец",
    100,
    "siegeReach",
    35,
    "Достичь волны · Осада",
    { damage: 5, speed: 5 },
  ],
  [
    "Легенда Южных врат",
    125,
    "siegeWins",
    1,
    "Победы · Осада",
    { gold: 10, duration: 20 },
  ],
].map(([name, price, key, goal, quest, mods], i) => ({
  name,
  price,
  key,
  goal,
  quest,
  mods,
  level: STEP * (i + 1),
}));

const bonuses = [{}],
  thresholds = [0];
for (const t of talents) {
  const row = { ...bonuses.at(-1) };
  for (const [k, v] of Object.entries(t.mods)) row[k] = (row[k] || 0) + v;
  bonuses.push(Object.freeze(row));
}
for (let l = 1; l < MAX; l++) thresholds.push(thresholds.at(-1) + cost(l) * XP);
export const cap = thresholds.at(-1);
export const perks = (n) => bonuses[n] || bonuses[0];
export const factor = (n, k) => (100 + (perks(n)[k] || 0)) / 100;
export function gauge(xp) {
  const level = thresholds.findLastIndex((x) => x <= xp) + 1,
    need = level === MAX ? 0 : cost(level);
  const have = (xp - thresholds[level - 1]) / XP;
  return {
    level,
    need,
    have,
    percent: need ? (100 * have) / need : 100,
    points: Math.floor(level / STEP),
    rank: ranks.findLastIndex(([l]) => level >= l),
  };
}
export function loadout(input) {
  const xp =
    Number.isSafeInteger(input?.xp) && input.xp >= 0
      ? Math.min(cap, input.xp)
      : 0;
  const n = input?.learned;
  return {
    xp,
    learned: Number.isInteger(n) && n >= 0 && n <= gauge(xp).points ? n : 0,
  };
}
export function award(c, d, n) {
  let base = 0,
    gems = 0;
  for (const [key, [x, g]] of Object.entries(rewards)) {
    const v = key === "milestones" ? Math.floor(c.waves / milestone) : c[key];
    base += x * v;
    gems += Math.round(g * GEM) * v;
  }
  const rate = difficultyRate[d],
    extra = perks(n).xp || 0;
  return {
    base,
    rate,
    extra,
    xp: Math.round(base * rate * factor(n, "xp") * XP),
    gems: Math.round(gems * rate),
  };
}
export const tally = () => ({
  seq: 0,
  normal: 0,
  elite: 0,
  boss: 0,
  waves: 0,
  reach: 0,
  spins: 0,
  wins: 0,
  losses: 0,
  seconds: 0,
});
export function createProfile(id, name) {
  return {
    version: 1,
    id,
    name,
    xp: 0,
    gems: 0,
    learned: 0,
    stats: {
      matches: 0,
      npc: 0,
      boss: 0,
      waves: 0,
      spins: 0,
      seconds: 0,
      wins: 0,
      losses: 0,
      normalRun: 0,
      normalWins: 0,
      hardReach: 0,
      hardWins: 0,
      siegeReach: 0,
      siegeWins: 0,
    },
    records: {},
    done: talents.map(() => false),
    receipts: {},
    last: null,
  };
}
export const refund = (p) =>
  talents.slice(0, p.learned).reduce((v, t) => v + t.price, 0);
export function lock(p, i) {
  const t = talents[i],
    g = gauge(p.xp);
  if (i < p.learned) return "Изучен";
  if (i !== p.learned || !t) return "Сначала изучите предыдущий талант";
  if (g.level < t.level) return "Требуется уровень " + t.level;
  if (!p.done[i]) return "Завершите испытание";
  if (g.points <= p.learned) return "Нет свободных очков";
  if (p.gems < t.price * GEM) return "Не хватает кристаллов";
  return "";
}
export function edit(p, op, i) {
  if (op === "learn" && Number.isInteger(i) && !lock(p, i)) {
    p.gems -= talents[i].price * GEM;
    p.learned++;
  } else if (op === "reset" && i === true && p.learned) {
    p.gems += refund(p) * GEM;
    p.learned = 0;
  } else if (
    op === "name" &&
    typeof i === "string" &&
    /^[а-яёa-z0-9 _-]{1,16}$/i.test(i) &&
    i.trim()
  )
    p.name = i.trim();
  else return false;
  return true;
}
// A match UUID + monotonically increasing event counter identifies the cumulative
// receipt. Missing snapshots are harmless, and closed matches cannot be replayed.
export function applyReceipt(p, { id, map, d, n, c }) {
  if (
    typeof id !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(id) ||
    !Object.hasOwn(difficultyRate, d) ||
    !c ||
    !Number.isInteger(n) ||
    n < 0 ||
    n > talents.length ||
    !Number.isInteger(c.seq) ||
    (p.receipts[id] || 0) >= c.seq
  )
    return;
  const first = !p.receipts[id];
  if (
    !first &&
    (p.last?.id !== id ||
      p.last.end ||
      p.last.d !== d ||
      p.last.map !== map ||
      p.last.n !== n)
  )
    return;
  const prev = first ? tally() : p.last.c;
  if (
    Object.keys(prev).some(
      (k) => !Number.isSafeInteger(c[k]) || c[k] < prev[k] || c[k] > 1e7,
    ) ||
    c.waves > c.reach ||
    c.reach > 40 ||
    c.wins + c.losses > 1 ||
    (c.wins && (c.reach !== 40 || !c.waves))
  )
    return;
  const delta = (k) => c[k] - prev[k],
    st = p.stats,
    was = lock(p, p.learned);
  const a = award(c, d, n),
    old = award(prev, d, n),
    fresh = [];
  if (first) {
    p.last = { id, map, d, n, before: p.xp, newQuests: [], unlocked: [] };
    st.matches++;
  }
  p.xp = Math.min(cap, p.xp + a.xp - old.xp);
  p.gems += a.gems - old.gems;
  st.npc += delta("normal") + delta("elite");
  for (const k of ["waves", "spins", "boss", "seconds", "wins", "losses"])
    st[k] += delta(k);
  if (d !== "easy") {
    st.normalRun = Math.max(st.normalRun, c.waves);
    st.normalWins += delta("wins");
  }
  if (d === "hard" || d === "siege") {
    st.hardReach = Math.max(st.hardReach, c.reach);
    st.hardWins += delta("wins");
  }
  if (d === "siege") {
    st.siegeReach = Math.max(st.siegeReach, c.reach);
    st.siegeWins += delta("wins");
  }
  const rec = (p.records[map + "." + d] ??= { wins: 0, best: 0 });
  rec.wins += delta("wins");
  rec.best = Math.max(rec.best, c.waves);
  talents.forEach(({ key, goal }, i) => {
    if (!p.done[i] && st[key] >= goal) {
      p.done[i] = true;
      fresh.push(i);
      p.last.newQuests.push(i);
    }
  });
  if (was && !lock(p, p.learned)) p.last.unlocked.push(p.learned);
  p.receipts[id] = c.seq;
  Object.assign(p.last, { c: { ...c }, a, end: !!(c.wins || c.losses) });
  return fresh;
}
