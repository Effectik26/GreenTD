import {fields} from "./public/data.mjs";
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
    gates: Array.from({ length: n }, (_, i) => (gate + i) % fields[map].paths.length),
  });
  s.random = initRng(seed);
  const plans = s.gates.map((g) => {
    const pads = siegePlan && map==="duo"?[5,0,3,9,6,12,1,8,2,14,7]:
      map === "pass"
        ? g >= 2
          ? [4,1,0,8,5,7,9,3,2,6,10]
          : [0,1,5,7,8,2,3,4,9,6,10]
        : {solo:[7,0,6,2,9,8,1,5,4,3,10],duo:[5,1,3,9,6,4,2,7,8,0,10],trio:[5,9,4,0,8,7,1,6,3,2,10]}[map];
    const types = siegePlan || map==="solo"
      ? siegePlan?[3,8,0,8,5,7,3,8,5,7,7]:[3, 8, 0, 8, 5, 7, 3, 5, 5, 7, 5]
      : [3, 8, 0, 8, 5, 7, 3, 6, 5, 2, 7];
    const plan = [];
    const scout={id:g*20+(map==="pass"?(g>=2?7:3):map==="solo"?8:map==="trio"?7:4),k:7,aura:8,branch:2};
    function add(j, l = 1) {
      for (let rank = 1; rank <= l; rank++)
        plan.push({
          id: pads[j] + g * 20,
          k: mono !== null && types[j] !== 8 ? mono : types[j],
          aura: j === 5 ? 1 : j===10&&siegePlan?8:3,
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
        
        [11, 5],[10,5],
        [12,5],
        [13,5],
        [14, 5],
        [15, 2],
        [16, 3],
        [17, 5],
        [18, 6],
        [19, 0],
      ]) {
        if(pads.includes(j))continue;for (let l = 0; l < 5; l++)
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
    for(let j=plan.length-1;j>=0;j--)if(plan[j].id===scout.id)plan.splice(j,1);
    plan.scout=scout;
    return plan;
  });
  const milestones = [];
  while (s.phase === "prep") {
    for (let i = 0; i < n; i++) {
      const plan = plans[i];
      if(s.w===6)plan.unshift(plan.scout);
      if(s.w===14||s.w===19||s.w===23||s.w===29)plan.unshift(plan.scout);
      if(siegePlan&&s.w===36){
        for(const [id,t] of Object.entries(s.built))if(t.i===i&&t.k===8){
          command(s,i,{op:"sell",id:+id});
          plan.unshift(...Array(5).fill({id:+id,k:5,branch:2}))
        }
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
    while (s.phase === "fight") tick(s);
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
        {map:"solo"}, {map:"duo",n:2},{map:"trio",n:3},
        { difficulty: "hard" },
        { difficulty: "siege" },
      ])
    console.log(JSON.stringify([args, play(args)]));
