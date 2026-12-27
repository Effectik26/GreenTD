import { fields } from "./public/data.mjs";
import { game, command, tick } from "./game.mjs";

import { initRng } from "./random-test.mjs";
export function play({
  map = "pass",
  n = 1,
  difficulty = "normal",
  seed = 73,
  casino = false,
  mono = null,
  gate = 0,
  feed = false,
  forced = [],
  planStr,
  siegePlan = false,
  quiet = true,
} = {}) {
  const s = game(n, {
    map,
    difficulty,
    gates: Array.from(
      { length: n },
      (_, i) => (gate + i) % fields[map].paths.length,
    ),
  });
  s.random = initRng(seed);
  const plans = s.gates.map((g) => {
    const pads =
      map === "pass"
        ? g >= 2
          ? [4, 1, 0, 8, 5, 7, 9, 3, 2, 6, 10]
          : [0, 1, 5, 7, 8, 2, 3, 4, 9, 6, 10]
        : {
            solo: [7, 0, 6, 2, 9, 8, 1, 5, 4, 3, 10],
            duo: [5, 1, 3, 9, 6, 4, 2, 7, 8, 0, 10],
            trio: [5, 9, 4, 0, 8, 7, 1, 6, 3, 2, 10],
          }[map];
    const types =
      siegePlan || map === "solo"
        ? [3, 8, 0, 8, 5, 7, 3, 5, 5, 7, 5]
        : [3, 8, 0, 8, 5, 7, 3, 6, 5, 2, 7];
    const plan = [];
    const scout = {
      id:
        g * 20 +
        (map === "pass"
          ? g >= 2
            ? 7
            : 3
          : map === "solo"
            ? 8
            : map === "trio"
              ? 7
              : 4),
      k: 7,
      aura: 8,
      branch: 2,
    };
    // Solo siege: bootstrap five mines, overlap the inner bends, then convert the economy to towers.
    if (siegePlan && map === "solo") {
      function rank(j, k, l = 5, branch = 1, aura = 0) {
        for (let step = 0; step < l; step++)
          plan.push({ id: j, k, branch, aura });
      }
      rank(7, 3, 1);
      rank(0, 8, 1);
      rank(6, 0, 1);
      rank(7, 3, 2);
      // Range and attack speed keep the archer firing at magic-immune enemies.
      rank(6, 0, 4, 2);
      // Finish chain lightning before investing in additional mines.
      rank(7, 3, 2);
      rank(0, 8, 2);
      rank(2, 8, 3);
      rank(4, 8, 3);
      rank(15, 5);
      rank(5, 8, 3);
      rank(3, 8, 3);
      rank(17, 7, 5, 1, 1);
      rank(14, 5);
      rank(11, 7, 5, 1, 3);
      rank(9, 3);
      rank(1, 5);
      rank(13, 5);
      rank(12, 5);
      rank(16, 5);
      rank(10, 5);
      plan.scout = scout;
      return plan;
    }
    function add(j, l = 1) {
      for (let rank = 1; rank <= l; rank++)
        plan.push({
          id: pads[j] + g * 20,
          k: mono !== null && types[j] !== 8 ? mono : types[j],
          aura: j === 5 ? 1 : 3,
          branch: j === 8 ? 2 : 1,
        });
    }
    add(0);
    add(1);
    add(2);
    add(0, 2);
    add(2, 2);
    add(1, 2);
    add(0);
    add(2);
    add(2);
    add(0);
    add(1, 2);
    add(4, 2);
    add(3, 5);
    add(4);
    add(5, 3);
    add(4, 2);
    add(6, 5);
    add(7, 5);
    add(5, 2);
    add(8, 5);
    add(9, 5);
    add(10, 5);
    {
      for (const [j, k] of [
        [11, 5],
        [12, 5],
        [13, 5],
        [14, 5],
        [15, 2],
        [16, 3],
        [17, 5],
        [18, 6],
        [19, 0],
      ]) {
        for (let l = 0; l < 5; l++)
          plan.push({ id: g * 20 + j, k, aura: 0, branch: 1 });
      }
    }
    if (planStr) {
      const candidates = [...plan];
      plan.length = 0;
      const ranks = Array(11).fill(0);
      for (const j of [...planStr].map(Number)) {
        add(j);
        ranks[j]++;
      }
      for (const p of candidates) {
        let j = pads.indexOf(p.id % 20);
        if (ranks[j] > 0) ranks[j]--;
        else plan.push(p);
      }
    }
    for (let j = plan.length - 1; j >= 0; j--)
      if (plan[j].id === scout.id) plan.splice(j, 1);
    plan.scout = scout;
    return plan;
  });
  const milestones = [];
  let reinvest;
  while (s.phase === "prep") {
    for (let i = 0; i < n; i++) {
      const plan = plans[i];
      // Buy detection one wave early in solo Siege. After wave 6 the
      // archer upgrade can leave less than the 100 gold needed for wave 7.
      const firstScout = siegePlan && map === "solo" ? 5 : 6;
      if ([firstScout, 14, 19, 23, 29].includes(s.w)) plan.unshift(plan.scout);
      if (siegePlan && map === "solo" && s.w === 34) {
        plan.length = 0;
        for (const id of [0, 2, 3, 4, 5]) command(s, i, { op: "sell", id });
        for (const id of [3, 5, 2, 4, 0])
          plan.push(
            ...Array(5).fill({ id, k: id === 2 ? 7 : 5, aura: 8, branch: 2 }),
          );
      }
      if (siegePlan && map === "solo" && s.w === 39) {
        for (const id of [2, 8, 9, 6, 7]) command(s, i, { op: "sell", id });
        plan.length = 0;
        for (const id of [6, 7, 8, 9])
          plan.push(...Array(5).fill({ id, k: 5, branch: 2 }));
      }
      function build() {
        while (plan.length) {
          const p = plan[0],
            t = s.built[p.id];
          if (t?.l === 5) {
            plan.shift();
            continue;
          }
          if (p.id % 20 >= 10 && !s.unlocked[p.id]) {
            const j = s.expanded[i];
            if (
              !command(s, i, {
                op: "unlock",
                id: p.id,
                method: "gold",
                cost: Math.round((80 + 35 * j + 4 * j * j) / 5) * 5,
              })
            )
              break;
          }
          if (!command(s, i, { op: t ? "up" : "build", ...p })) break;
          plan.shift();
        }
      }
      build();
      if (siegePlan && map === "solo") reinvest = build;
      if (casino)
        while (
          s.crystals[i] >= 5 &&
          command(s, i, { op: "spin", order: s.history[i].length + 1 })
        ) {}
      if (feed && i)
        for (const uid of [...s.bags[i]])
          command(s, i, { op: "giveItem", uid, to: 0 });
    }
    if (forced.length && s.w === 0) {
      for (const k of forced) {
        const id = ++s.nextItem;
        s.items[id] = { k, id, owner: 0 };
        s.bags[0].push(id);
      }
    }
    for (let i = 0; i < n; i++)
      for (const uid of [...s.bags[i]]) {
        const choice = Object.entries(s.built)
          .filter(
            ([id, t]) =>
              t.i === i &&
              t.slots?.includes(null) &&
              !t.slots.some((x) => x && s.items[x].k === s.items[uid].k),
          )
          .sort(([, a], [, b]) => b.l - a.l)[0];
        if (choice)
          command(s, i, {
            op: "moveItem",
            uid,
            dest: +choice[0],
            slot: choice[1].slots.indexOf(null),
            expect: null,
          });
      }
    while (s.phase === "prep") tick(s);
    while (s.phase === "fight") {
      const cash = s.gold[0];
      tick(s);
      if (reinvest && s.phase === "fight" && s.gold[0] > cash) reinvest();
    }
    if (!quiet)
      console.log(
        s.w,
        s.hp,
        s.gold.join(),
        Object.values(s.built)
          .filter((t) => !t.i)
          .map((t) => t.k + "-" + t.l)
          .join(" "),
      );
    if ([6, 18, 36, 40].includes(s.w))
      milestones.push([s.w, s.hp, Math.round(s.elapsed), s.totals[0].crystals]);
  }
  return {
    phase: s.phase,
    w: s.w,
    hp: s.hp,
    seconds: Math.round(s.elapsed),
    items: s.totals.map((x) => x.items),
    milestones,
  };
}
if (process.argv[1]?.endsWith("run-match.mjs"))
  for (const args of process.argv[2]
    ? JSON.parse(process.argv[2])
    : [
        { quiet: false },
        { n: 3 },
        { map: "solo" },
        { map: "duo", n: 2 },
        { map: "trio", n: 3 },
        { difficulty: "hard" },
        { difficulty: "siege" },
      ])
    console.log(JSON.stringify([args, play(args)]));
