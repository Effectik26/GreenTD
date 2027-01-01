import { canAscend, heart, recipe } from "./public/chaos.mjs";
import { waveCap, allowedMap, defaultMap } from "./public/playtest.mjs";
import {initTraining,trainingCommand,trainingAllows,trainingTower,trainingFight,trainingCleared} from "./training.mjs";
import {initCombatJournal,tickCombatJournal,towerDamageType,recordCombatEvent,recordCombatHeal,recordThroneHeal,trackCombatDot,combatDotMeta} from './public/combat-events.mjs';
import { successfulTalentCrit,weakenResistance,tickTalentPulse } from "./public/talent-combat.mjs";
import { CURSE_RULES,cursed,validMode } from "./public/curse-config.mjs";
import { initSpells,openSpellDraft,spellCommand,tickSpells,spellOnDeath,spellDraftPending } from "./curse-spells.mjs";
import { spellThroneProtected } from "./public/curse-spell-defs.mjs";
import { chooseCurse,prepareMutations,decorateEnemy,hardcoreEnemyTick,hardcoreSpeedFactor,hardcoreOnDeath,hardcoreBreachFactor,hardcoreBuildFactor,hardcoreBuildBlocked } from "./public/hardcore-enemies.mjs";
import { initCurseEconomy,curseEconomyCommand,rotateBlackMarket,offerAbyssDeal,tickCurseEconomy,curseDealPending } from "./curse-economy.mjs";
import { curseConstructionFactor } from "./public/curse-economy-config.mjs";
import { initCurseCareer,recordCurse,recordCurseTeam,finishCurse } from "./public/curse-career.mjs";
import {initBoss,tickBossAbilities,bossSpeedFactor,bossHealing} from "./boss-engine.mjs";
import { openMerchant, merchantPurchase, expireMerchantBuffs } from "./merchant.mjs";
import { offerAbyss, abyssCommand, checkAbyssClock, spawnAbyss, endAbyss, startMandatoryAbyss } from "./abyss.mjs";
import { throneHP } from "./public/economy.mjs";
import { position, isOpen, landPrice } from "./public/data.mjs";
import {
  settle,
  init,
  spin,
  inventory,
  damage,
  loot,
  income,
} from "./treasury.mjs";
import {
  combatStats,
  enemyModifiers,
  invalidate,
} from "./public/modifiers.mjs";
import { readFileSync } from "node:fs";
import { refreshSky } from "./weather.mjs";
import {
  GOLD_WAVE,
  invisible,
  MIDAS,
  validateSpecial,
} from "./public/special.mjs";
import { auras, detects } from "./public/auras.mjs";
import { limits as L } from "./public/limits.mjs";
import { waveGold, repairCost } from "./public/economy.mjs";
import {
  count,
  kindAt,
  profile,
  bossAt,
  regen,
  finalTiming,
} from "./public/waves.mjs";

import {
  layouts as fields,
  isSquad,
  levels,
  owner,
  wallPosition,
  durations,
  enemyHealthFactor,
  wallDamage,
  breachDamage,
  reward,
  flight,
  towers,
  point,
  distance as dist,
  stats,
} from "./public/data.mjs";
import { skyConfig, preparingBoss } from "./public/sky.mjs";
const options = JSON.parse(
  readFileSync(new URL("./special.json", import.meta.url), "utf8").replace(
    /^\uFEFF/,
    "",
  ),
);
const special = validateSpecial(options),
  sky = skyConfig(options.sky, durations.between);
import { towerPrice, perks } from "./public/progression.mjs";
import { saleTalentPrice, guardianActive, applyThroneTalentDamage } from "./public/talent-resilience.mjs";
import { recordAchievementLeak } from "./career.mjs";
import { career, commission, participation, finishWave } from "./career.mjs";
export function game(
  n,
  {
    map = defaultMap(n),
    difficulty = "normal",
    mode = "classic",
    training = false, lab = false,
    talents = [],
    gates = Array.from({ length: n }, (_, i) => i),
  } = {},
) {
  if (
    !Number.isInteger(n) ||
    n < 1 ||
    n > 4 ||
    !validMode(mode) ||
    (training && (n!==1 || map!=="heart-solo" || mode!=="classic" || difficulty!=="easy")) ||
    !allowedMap(map) || !Object.hasOwn(fields, map) ||
    !Object.hasOwn(levels, difficulty)
  )
    throw Error("Некорректные параметры матча");
  if (
    !Array.isArray(gates) ||
    n > fields[map].paths.length ||
    gates.length !== n ||
    new Set(gates).size !== n ||
    !gates.every(
      (g) => Number.isInteger(g) && g >= 0 && g < fields[map].paths.length,
    )
  )
    throw Error("Проверьте выбор ворот");
  const s = {
    ...init(n),
    talents: Array.from({ length: n }, (_, i) => talents[i] ?? 0),
    career: career(n),
    offline: 0,
    special,
    sky,
    finale: 0,
    gates: [...gates],
    paused: false,
    elapsed: 0,
    serials: Array(n).fill(0),
    nextTower: 0,
    n,
    map,
    difficulty,
    lanes: n,
    laneSize: fields[map].paths.length,
    countdown: durations.initial,
    receipts: [],
    payments: Array(n).fill(0),
    hp: throneHP(n),
    pauseChange: 0,
    pausedBy: 0,
    maxHp: throneHP(n),
    damageByLane: Array(n).fill(0),
    w: 0,
    gold: Array.from({length:n}, (_, i)=>levels[difficulty].gold+(perks(talents[i]).start||0)),
    guards: Array.from({length:n}, (_, i)=>perks(talents[i]).guard||0),
    phase: "prep",
    units: [],
    shots: [],
    effects: [],
    built: {},
    walls: fields[map].walls.length ? Array(n).fill(120) : [],
    rubble: [],
    event: 0,
    uid: 0,
  };
  if(mode==="curse"){
    s.mode=mode;s.curse={};
    s.hp=s.maxHp=Math.max(1,Math.floor(s.hp*CURSE_RULES.throneHealth));
    initCurseCareer(s);initSpells(s);initCurseEconomy(s);initCombatJournal(s);
    openSpellDraft(s,0);prepareMutations(s,1);
  }
  if(training)initTraining(s);
  refreshSky(s);
  return s;
}
export function command(s, i, m, fromPlayer = false) {
  const { op, id, k, branch, to, amount, order, aura = 0 } = m;
  if (!Number.isInteger(i) || i < 0 || i >= s.n) return false;
  if (!["prep", "fight"].includes(s.phase)) return;
  if (s.sync) return false;
  if (op === "chat" && typeof m.text === "string" && m.text.trim()) {
    if (s.chat.length >= 20) s.chat.shift();
    s.chat.push({ no: ++s.chatId, i, text: m.text.trim().slice(0, 130) });
    return true;
  }
  if (op === "pause") {
    if (m.want !== undefined && m.want === s.paused) return false;
    s.pauseChange++;
    s.pausedBy = i;
    s.paused = !s.paused;
    return true;
  }
  if (s.paused) return false;
  if(s.training){const special=trainingCommand(s,m);if(special!==null)return special;if(!trainingAllows(s,m))return false;}
  if(cursed(s)){
    if(s.offline&(1<<i))return false;
    if(["cursePick","curseReroll","curseCast"].includes(op))return spellCommand(s,i,m);
    if(["curseSpin","abyssArtifact","curseTower","abyssDealVote"].includes(op))return curseEconomyCommand(s,i,m);
    if((op==="build"||op==="ascend")&&hardcoreBuildBlocked(s))return false;
  }
  if(op==="merchantBuy"){
    const hp=s.hp;
    const bought=merchantPurchase(s,i,m);
    if(bought&&cursed(s)&&s.hp>hp)recordThroneHeal(s,i,s.hp-hp,fields[s.map].core);
    if(bought&&s.merchant.offers[m.slot].id==="reveal")refreshSight(s);
    return bought;
  }
  if (["abyssPropose","abyssVote","abyssSkip"].includes(op)) return abyssCommand(s,i,m);
  if (op === "spin") return spin(s, i, order);
  if (["giveItem", "sellItem", "moveItem"].includes(op))
    return inventory(s, i, m);
  if (op === "gift") {
    if (
      !Number.isInteger(to) ||
      to < 0 ||
      to >= s.n ||
      to === i ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      amount > s.gold[i] ||
      order !== s.payments[i] + 1
    )
      return false;
    s.payments[i] = order;
    s.gold[i] -= amount;
    s.gold[to] += amount;
    s.receipts.push({ from: i, to, amount, order });
    if (s.receipts.length > 8) s.receipts.shift();
    return true;
  }
  if (op == "wave" && i === 0 && s.phase == "prep") {
    if (s.abyss?.status === "vote" || (cursed(s)&&(spellDraftPending(s)||s.curse.checkpoint||curseDealPending(s)))) return false;
    if (s.abyss) delete s.abyss;
    // A host may shorten the delay, but all clients get the entire warning.
    if (fromPlayer && !s.lab?.hold && preparingBoss(s)) {
      s.countdown = Math.min(s.countdown, s.sky.warning);
      return true;
    }

    s.phase = "fight";
    s.countdown = 0;
    s.left = count(++s.w, s.laneSize);
    refreshSky(s);
    s.timer = 0;
    trainingFight(s);
    return true;
  }
  if (
    op === "repair" &&
    s.phase === "prep" &&
    s.walls.length > 0 &&
    s.walls[i] < 120 &&
    s.gold[i] >= repairCost
  ) {
    s.walls[i] = 120;
    s.gold[i] -= repairCost;
    s.totals[i].spent += repairCost;
    return true;
  }
  if (owner(s, id) !== i) return false;
  if (!isOpen(s, id)) {
    if (op !== "unlock" || s.built[id]) return false;
    const fee = landPrice(s, i);
    if (m.method === "token") {
      if (!s.permits[i]) return false;
      s.permits[i]--;
    } else if (m.method === "gold" && fee === m.cost && s.gold[i] >= fee) {
      s.gold[i] -= fee;
      s.totals[i].spent += fee;
    } else return false;
    s.expanded[i]++;
    s.unlocked[id] = { at: s.elapsed, method: m.method };
    return true;
  }
  let t = s.built[id],
    cost;
  if (op == "sell" && t) {
    s.gold[i] += saleTalentPrice(s,t);
    if (t.slots) s.bags[i].push(...t.slots.filter(Boolean));
    delete s.built[id];
    s.totals[i].deployed--;
    invalidate(s);
    if (detects(t)) refreshSight(s);
    return true;
  }
  if (op === "ascend") {
    // Bind to the selected instance. Stale packets cannot transmute a replacement.
    if (!canAscend(s,t,i) || m.uid!==t.uid) return false;
    cost=recipe(s).gold;
    t={...t, chaos:true, charge:0, l:5};
    delete t.firedAt;
  } else if (op == "build" && !t && Number.isInteger(k) && towers[k]) {
    if (k === 7 && (!Number.isInteger(aura) || !auras[aura])) return false;
    cost = k === 7 ? auras[aura].cost : towers[k][1];
    t = {
      i,
      k,
      l: 1,
      aura: k === 7 ? aura : undefined,
      ...(k < 7 ? { slots: Array(L.slots).fill(null) } : {}),
      uid: s.nextTower + 1,
      pos: position(s, id),
      spent: 0,
      cd: 0,
    };
    if (detects(t)) t.baseRange = s.special.detectionRadius;
  } else if (
    op == "up" &&
    t &&
    t.l < 5 &&
    (t.l != 2 || [1, 2].includes(branch))
  ) {
    cost = stats(t).cost;
    t = {
      ...t,
      l: t.l + 1,
      branch: t.l == 2 ? (detects(t) ? 2 : branch) : t.branch,
    };
  } else return false;
  if (op!=="ascend") cost = towerPrice(s.talents[i],cost,op==="up"?"upgrade":"build");
  if(cursed(s)&&op==="build")cost=Math.ceil(cost*hardcoreBuildFactor(s)*curseConstructionFactor(s,i));
  if (s.gold[i] < cost) return false;
  if (op==="ascend") s.crystals[i]-=recipe(s).shards;
  s.gold[i] -= cost;
  s.totals[i].spent += cost;
  if (op === "build") {
    s.nextTower++;
    s.totals[i].built++;
    s.totals[i].deployed++;
  } else s.totals[i].up++;
  t.spent += cost;
  commission(s,t,id,op);
  s.built[id] = Object.assign(t, stats(t));
  trainingTower(s,m);
  invalidate(s);
  if (detects(t)) refreshSight(s);
  return true;
}
// Evaluate on the host at spawn, after movement, and on detector changes.
// The same boolean gates projectiles, splash and the client display.
function sight(s, u) {
  const veil=u.bossSkill?.id==="veil"&&u.bossSkill.until>s.elapsed;
  const hidden=(veil||(invisible(s.w)&&!(s.merchantBuffs?.reveal?.until>s.elapsed))) && !enemyModifiers(s,u).eff.detect;
  if (!hidden && u.hidden !== false) effect(s, 16, u.pos);
  u.hidden = hidden;
}
function refreshSight(s) {
  for(const u of s.units)if(!u.abyss&&(invisible(s.w)||u.hidden||u.bossSkill?.id==="veil"))sight(s,u);
}
function effect(s, k, pos, meta = {}) {
  s.effects.push({ pos, k, id: ++s.event, age: 0, ...meta });
}
// Reserve space from the throne outward. Never reorder the combat array
// (target selection depends on it), move a unit backwards or change its lane.
function mergeLimits(s, field, dt) {
  const traffic = [];
  for (const u of s.units) {
    const end = field.lengths[u.originGate], left = end - u.d;
    if (left < 24 && u.hp > 0) traffic.push({u, left});
  }
  if (traffic.length < 2) return;
  traffic.sort((a,b) => a.left - b.left || a.u.id - b.u.id);
  const limits = new Map(), queued = Array(s.n).fill(-Infinity);
  let next = -Infinity;
  for (const {u, left} of traffic) {
    const radius = u.k === 9 ? .79 : .28;
    const step = (u.stun || 0) > dt ? 0 : dt*u.speed*bossSpeedFactor(s,u)*(cursed(s)?hardcoreSpeedFactor(s,u):1)*(1-enemyModifiers(s,u).slow);
    // The approaches stay separate until they funnel into the central paving.
    const bound = Math.max(queued[u.i]+radius, Math.min(u.k === 9 ? 16.7 : 13.5, next+radius));
    const remaining = Math.min(left, Math.max(left-step, bound));
    queued[u.i] = remaining+radius;
    if (remaining > left-step) limits.set(u,Math.max(0,left-remaining));
    next = remaining+radius;
  }
  return limits;
}
function curseCheckpoint(s){
  const c=s.curse.checkpoint;
  if(!c)return false;
  if(spellDraftPending(s)||curseDealPending(s))return true;
  if(c.phase==="draft"){
    chooseCurse(s);prepareMutations(s,s.w+1);
    refreshSky(s);
    if(s.w===15||s.w===25)offerAbyssDeal(s);
    c.phase="deal";c.until=s.elapsed+CURSE_RULES.abyssPrelude;
    return true;
  }
  if(c.phase==="deal"){
    if(s.elapsed<c.until)return true;
    if(CURSE_RULES.mandatoryAbyss[s.w]){
      c.phase="abyss";startMandatoryAbyss(s);return true;
    }
    c.phase="merchant";
  }
  if(c.phase==="abyss"){
    if(s.abyss?.status!=="result"||s.elapsed<s.abyss.deadline+2)return true;
    c.phase="merchant";
  }
  if(c.phase==="merchant"){
    openMerchant(s);rotateBlackMarket(s);
    delete s.curse.checkpoint;
    return false;
  }
  return true;
}
export function spawnUnit(s,i,k,boss){
  const w=s.w,field=fields[s.map];
      const { baseMax, max, speed, armor, res } = profile(s, w, k, boss);
      s.units.push({
        i,
        boss,
        originGate: s.gates[i],
        originOwner: i,
        k,
        id: ++s.uid,
        baseMax,
        max,
        hp: max,
        d: 0,
        pos: field.paths[s.gates[i]][0],
        slow: 0,
        dot: 0,
        speed,
        armor,
        res,
      });
      if (boss === MIDAS) s.aurumAt = s.elapsed;
      if (w === GOLD_WAVE) s.units.at(-1).goldFactor = s.special.goldMultiplier;
      if (invisible(w)) sight(s, s.units.at(-1));
      if (w === 40) s.units.at(-1).spawnAt = s.elapsed;
      if (k === 9) initBoss(s,s.units.at(-1));
      if(cursed(s))decorateEnemy(s,s.units.at(-1));
}
export function tick(s, dt = 0.05) {
  if (s.phase === "lost" || s.phase === "won") {
    s.finale = Math.min(5, s.finale + dt);
    settle(s, s.elapsed + s.finale);
    if(cursed(s)){tickSpells(s,dt);tickCurseEconomy(s,s.elapsed+s.finale);tickCombatJournal(s,s.elapsed+s.finale,true);}
    if (s.finale >= 5) s.crystals.fill(0);
    return;
  }
  if (s.sync || s.paused || !["fight", "prep"].includes(s.phase)) return;
  s.elapsed = +(s.elapsed + dt).toFixed(6);
  if(expireMerchantBuffs(s))refreshSight(s);
  const abyssFight = s.abyss?.status === "active";
  participation(s, dt);
  if(cursed(s)){tickCombatJournal(s);tickSpells(s,dt);tickCurseEconomy(s);}
  refreshSky(s);
  s.effects = s.effects.filter(
    (e) => (e.age += dt) < (e.k === 13 ? 1 : e.k === 14 || e.k ===17 || e.k===18 || e.k===19 ? 1.2 : 0.58),
  );
  for (const t of Object.values(s.built))
    if (t.disabledUntil && t.disabledUntil <= s.elapsed) {
      delete t.disabledUntil;
      effect(s, 15, t.pos);
    }

  for (const b of s.buffs)
    for (const k in b)
      if ((b[k] -= dt) <= 1e-6) {
        delete b[k];
        invalidate(s);
      }
  settle(s);
  if (s.phase === "prep") {
    if(s.training)return;
    tickBossAbilities(s);
    checkAbyssClock(s);
    if(cursed(s)&&(spellDraftPending(s)||curseCheckpoint(s)||curseDealPending(s)))return;
    if (s.abyss?.status === "vote") return;
    if(s.lab?.hold)return;
    s.countdown = Math.max(0, s.countdown - dt);
    // Unclaimed offers never delay the next regular wave. A decided vote or
    // concluded fight gets at least a short result snapshot even if proposed late.
    const showResult = s.abyss?.status === "result" && s.abyss.level !== null &&
      s.elapsed < s.abyss.deadline + 2;
    if (s.countdown < 1e-6 && !showResult) command(s, 0, { op: "wave" });
    return;
  }
  if (s.phase != "fight") return;
  tickTalentPulse(s,dt,combatStats);
  const field = fields[s.map],
    level = levels[s.difficulty];

  let w = s.w;
  const abyssSpawnComplete = abyssFight ? spawnAbyss(s) : false;
  if (!abyssFight && s.left && (s.timer -= dt) <= 0) {
    let k = kindAt(w, s.left, s.laneSize),
      boss = k === 9 ? bossAt(w, s.left, s.laneSize) : undefined;
    s.left--;
    s.timer = w > 36 ? [3.55, 3.2, 2.9, 2.65][w - 37] : 0.77;
    for (let i = 0; i < s.lanes; i++) {
      spawnUnit(s,i,k,boss);
    }
  }
  tickBossAbilities(s);
  if(cursed(s))hardcoreEnemyTick(s,dt);
  if(!abyssFight)for(const u of s.units){
    if(u.boss===5&&(u.bossSkill?.id==="veil"||u.hidden))sight(s,u);
    else if(u.summon&&u.hidden===undefined&&invisible(w))sight(s,u);
  }
  let ts = Object.values(s.built);
  for (let t of ts) {
    if (!t.power || t.disabledUntil > s.elapsed) continue;
    if (t.cd > 0 && (t.cd -= dt) > 1e-8) continue;
    const z = combatStats(s, t);
    let a = s.units
      .filter(
        (u) =>
          !u.hidden && (!t.chaos || u.hp>0) &&
          (u.boss !== 6 || s.elapsed - u.spawnAt >= 1.35) &&
          dist(u.pos, t.pos) <= z.range &&
          (u.k !== 5 || z.air) &&
          (u.res < 1 || z.phys || z.breach),
      )
      .sort((x, y) =>
        isSquad(s.map)
          ? field.lengths[s.gates[x.i]] -
            x.d -
            (field.lengths[s.gates[y.i]] - y.d)
          : y.d - x.d,
      );
    if (!a.length) {
      t.cd = 0;
      continue;
    }
    if (t.chaos) {
      // Boss first, then the unit with most health. Ties retain lane priority.
      a.sort((x,y)=>Number(y.k===9)-Number(x.k===9) || y.hp-x.hp);
      t.charge=(t.charge+1)%heart.cycle;
    }
    const nova=t.chaos && t.charge===0;
    let power = z.phys + z.magic;
    t.firedAt = s.elapsed;
    t.cd = z.delay + Math.min(0, t.cd);
    t.yaw = Math.atan2(t.pos[1] - a[0].pos[1], a[0].pos[0] - t.pos[0]);
    let from = t.pos;
    const volley = { pos: t.pos, total: 0, until: 0 };
    for (let u of a.slice(0, z.jumps)) {
      let duration =
        t.chaos ? (nova ? .32 : .22) : t.k == 3
          ? 0.15
          : Math.max(0.15, dist(from, u.pos) / (t.k == 1 ? 8 : 19));
      let aim =
        t.k === 1
          ? point(
              s.gates[u.i],
              u.d + u.speed * duration * (cursed(s)?hardcoreSpeedFactor(s,u):1) * (1 - enemyModifiers(s, u).slow),
              s.map,
            )
          : null;
      const shot = {
        from,
        ...(t.chaos ? {chaos:nova ? 2 : 1} : {}),
        origin: t.chaos ? heart.height*.91 : from === t.pos
            ? [2.06, 1.46, 2.08, 2.46, 1.95, 2.11, 1.65][t.k] +
              0.102 * (t.l - 1)
            : 0.83,
        end: t.k === 1 ? 0.1 : u.k === 5 ? 1.59 : u.k === 9 ? 1.31 : 0.79,
        to: aim || u.pos,
        lane: u.i,
        source: t.i,
        target: u.id,
        k: t.k,
        power,
        age: 0,
        duration,
        tid: t.uid,
      };
      Object.defineProperty(shot, "volley", { value: volley });
      volley.until = Math.max(volley.until, duration);
      Object.defineProperty(shot, "traits", { value: nova ? {...z,radius:heart.novaRadius} : z });
      s.shots.push(shot);
      from = u.pos;
    }
  }
  const volleys = new Set();
  s.shots = s.shots.filter((p) => {
    if (p.volley) volleys.add(p.volley);
    let u = s.units.find((v) => v.id == p.target);
    if (p.k !== 1) {
      if (!u || u.hidden) return false;
      p.to = u.pos;
    }
    p.age += dt;
    p.altitude = flight(
      p.k,
      p.duration,
      Math.min(p.age / p.duration, 1),
      p.origin,
      p.end,
    );
    if (p.age + 1e-6 < p.duration) return true;
    effect(s, p.k, p.to, {
      source: p.source,
      y: p.end,
      radius: p.chaos || p.k === 2 ? p.traits.radius : undefined,
      ...(p.chaos ? {chaos:p.chaos} : {}),
    });
    if (p.k === 1 || p.k === 3)
      field.props.forEach((pos, id) => {
        if (
          !s.rubble.includes(id) &&
          dist(p.to, pos) < (p.k === 1 ? 2.1 : 1.24)
        ) {
          s.rubble.push(id);
          effect(s, 10, pos, { material: id % 3 });
        }
      });
    const z = p.traits;
    const list = z.radius
      ? s.units.filter(
          (v) =>
            !v.hidden &&
            v.hp > 0 &&
            (!p.chaos || v.boss !== 6 || s.elapsed - v.spawnAt >= 1.35) &&
            (v.k !== 5 || z.air) &&
            dist(v.pos, p.to) < z.radius,
        )
      : [u];
    for (const v of list) {
      if (v.hp <= 0) continue;
      const deb = enemyModifiers(s, v);
      const magic = deb.res === 1 ? z.breach : 1 - deb.res * (1 - z.mpen);
      const critical = chance(s, z.crit),
        lucky = chance(s, z.lucky);
      const factor =
        (p.k === 6 && v.k === 5 ? 4 : 1) *
        (lucky ? 3 : critical ? z.mult : 1) *
        (p.chaos===2 ? 2 : p.chaos ? (v===u ? 1 : .6) :
          p.k !== 1 && v !== u ? (p.k === 2 ? 0.74 : 0.46) : 1);
      const strike =
        (z.phys * (1 - deb.armor * (1 - z.arpen)) + z.magic * magic) * factor;
      if (strike <= 0) {
        if(cursed(s)&&z.magic>0&&magic===0)recordCombatEvent(s,v,"immune",p.source,0,{damageType:towerDamageType(p.k,1),tower:p.tid,sourcePos:p.from});
        continue;
      }
      const magicShare=z.magic*magic/(z.phys*(1-deb.armor*(1-z.arpen))+z.magic*magic);
      // Lucky triple damage supersedes the critical roll; only an actual
      // positive HP critical advances the personal capstone/journal.
      const trueCrit=critical&&!lucky,beforeHP=v.hp;
      const actual = damage(s, v, strike, p.source, z.gold, magicShare,{damageType:towerDamageType(p.k,magicShare),critical:trueCrit,tower:p.tid,sourcePos:p.from});
      if(trueCrit&&v.hp<beforeHP)successfulTalentCrit(s,p.source,v,z,enemyModifiers,damage);
      if ((critical || lucky) && p.volley) p.volley.total += actual;
      if (z.chill && (p.k === 2 ? deb.res !== 1 : z.phys || deb.res !== 1)) {
        v.chill = v.slow > 0 ? Math.max(v.chill, z.chill) : z.chill;
        v.slow = Math.max(v.slow, z.frostTime ?? 1.7);
        if(v.hp<beforeHP)weakenResistance(s,v,p.source,z.frostTime??1.7);
      }
      if (
        z.poison &&
        magic &&
        (!(v.dot > 0) || v.poison <= p.power * z.poison * magic)
      ) {
        v.dotOwner = p.source;
        v.dotTid = p.tid;
        v.dotGold = z.gold;
        if(cursed(s))trackCombatDot(s,v,p);
        v.dot = z.poisonTime??3;
        if(v.hp<beforeHP)weakenResistance(s,v,p.source,v.dot);
        v.poison = p.power * z.poison * magic;
      }
      if (!v.lock && chance(s, z.stun)) {
        v.stun = v.k === 9 ? L.bossStun : z.duration;
        v.lock = v.stun + (v.k === 9 ? L.bossLockout : L.lockout);
        if(v.hp<beforeHP)weakenResistance(s,v,p.source,v.stun);
      }
    }
    return false;
  });
  const flying = new Set(s.shots.map((p) => p.volley));
  for (const v of volleys)
    if (v.total && !flying.has(v))
      effect(s, 13, v.pos, { amount: +v.total.toFixed(3) });
  const traffic = (s.map === "demo" || s.map === "south-study") && s.n > 1 ? mergeLimits(s, field, dt) : null;
  s.units = s.units.filter((u) => {
    if (u.dot > 0) {
      if (!u.hidden)
        damage(
          s,
          u,
          Math.min(dt, u.dot) * u.poison,
          u.dotOwner ?? u.i,
          u.dotGold || 0,
          1,
          combatDotMeta(s,u),
        );
      u.dot -= dt;
    }
    if (u.hp <= 0) {
      effect(s, 9, u.pos, {
        type: u.k,
        source: u.i,
        boss: u.boss,
        coins: u.goldFactor || u.boss === MIDAS ? true : undefined,
        abyss: u.abyss,
      });
      if (u.boss === 6)
        (s.fallenWardens ??= []).push({
          pos: u.pos,
          i: u.i,
          d: u.d,
          id: u.id,
          at: s.elapsed,
        });
      if(cursed(s)){
        spellOnDeath(s,u);hardcoreOnDeath(s,u);
        if(!u.summon&&!u.abyss){
          const killer=u.killer??u.i;
          if(u.k===9){if(Number.isInteger(u.killer))recordCurse(s,killer,"bossKills");recordCurseTeam(s,"teamBosses");}
          if(u.elite)recordCurse(s,killer,"eliteKills");
        }
      }
      loot(s, u, reward(u));
      if(u.abyss && abyssFight)s.abyss.remaining--;

      return false;
    }
    const healthBeforeHeal=u.hp;
    bossHealing(s,u,dt);
    if (regen(u)) u.hp = Math.min(u.max, u.hp + dt * u.max * regen(u));
    if(cursed(s)&&u.hp>healthBeforeHeal)recordCombatHeal(s,u,u.hp-healthBeforeHeal,u.originOwner??u.i,{aggregate:true});
    u.lock = Math.max(0, (u.lock || 0) - dt);
    u.stun = Math.max(0, (u.stun || 0) - dt);
    const stopped =
      u.stun > 0 ||
      (u.boss === 6 &&
        s.elapsed - u.spawnAt < finalTiming.intro + finalTiming.cast - 1e-6);
    let advance = stopped ? 0 : dt * u.speed * bossSpeedFactor(s,u) * (cursed(s)?hardcoreSpeedFactor(s,u):1) * (1 - enemyModifiers(s, u).slow);
    const wall = u.i;
    const stop = !field.walls.length
      ? Infinity
      : field.walls[s.gates[wall]] - (u.k === 9 ? 1 : 0.62);
    if (
      u.k !== 5 &&
      u.k !== 6 &&
      s.walls[wall] > 0 &&
      u.d <= stop &&
      u.d + advance >= stop
    ) {
      u.d = stop;
      u.attack = (u.attack || 0) + (stopped ? 0 : dt);
      if (u.attack >= (u.boss === 6 ? finalTiming.impact - 1e-6 : 0.65)) {
        u.attack = 0;
        s.walls[wall] = Math.max(0, s.walls[wall] - wallDamage(u, s.w));
        effect(s, s.walls[wall] ? 11 : 12, wallPosition(s.map, s.gates[wall]));
      }
    } else {
      if(!s.lab?.freeze)u.d += Math.min(advance, traffic?.get(u) ?? Infinity);
      delete u.attack;
    }
    u.slow = Math.max(0, u.slow - dt);
    u.pos = point(s.gates[u.i], u.d, s.map);
    if (!u.pos) {
      if((cursed(s)&&spellThroneProtected(s))||guardianActive(s)){
        u.d=Math.max(0,field.lengths[s.gates[u.i]]-.01);
        u.pos=point(s.gates[u.i],u.d,s.map);return true;
      }
      if(!u.abyss&&!u.summon)recordAchievementLeak(s);
      if(u.abyss && abyssFight){s.abyss.leaked++;s.abyss.remaining--;}
      // Counters survive frame coalescing and the switch to prep, even on the final leak.
      const lane = u.originOwner ?? u.i;
      if (s.hp > 0 && u.k !== 9 && s.guards[lane]) {
        s.guards[lane]--;
        return false;
      }
      if(cursed(s)&&u.k===9&&!u.abyss&&!u.summon)recordCurseTeam(s,"escapedBosses");
      const leak=s.lab?.immortal?0:applyThroneTalentDamage(s,breachDamage(u)*(cursed(s)?hardcoreBreachFactor(s,u):1),field.core);
      s.damageByLane[u.i] = +(s.damageByLane[u.i]+leak).toFixed(6);
      return false;
    }
    if (!abyssFight&&(invisible(w)||u.bossSkill?.id==="veil"||u.hidden)) sight(s,u);
    return true;
  });
  if (abyssFight) {
    if (!s.hp) {
      endAbyss(s,"leak");
      s.phase="lost";
      finishWave(s); // a real throne defeat remains a normal match loss
      if(cursed(s))finishCurse(s);
      refreshSky(s);
      s.crystals.fill(0);
      s.shots=[];
    } else if (abyssSpawnComplete && !s.units.length) {
      endAbyss(s,s.abyss.leaked?"leak":"cleared");
      s.shots=[];
      s.phase="prep";
      refreshSky(s);
    }
    return; // the checkpoint's regular income and career were already awarded
  }
  if (!s.hp) s.phase = "lost";
  else if (!s.units.length && !s.left) {
    s.shots = [];

    s.phase = w >= (s.lab?40:waveCap(s.mode)) ? "won" : "prep";
    s.countdown = w >= (s.lab?40:waveCap(s.mode)) ? 0 : durations.between;
    trainingCleared(s);
    for (let i = 0; i < s.n; i++)
      income(
        s,
        i,
        waveGold(w) +
          ts.reduce((n, t) => n + (t.i === i && t.k === 8 ? t.income : 0), 0),
      );
  }
  if (s.phase !== "fight") {
    finishWave(s);
    refreshSky(s);
    if(s.phase === "prep" && !s.training) {
      if(cursed(s)){
        if(s.w%5===0){
          s.curse.checkpoint={wave:s.w,phase:"draft"};
          if(!s.lab?.skipDraft)openSpellDraft(s,s.w);
        }else prepareMutations(s,s.w+1);
      }else{
        offerAbyss(s);
        openMerchant(s);
      }
    }
  }
  if (["lost", "won"].includes(s.phase)) {
    if(cursed(s))finishCurse(s);
    s.crystals.fill(0);
    s.shots = [];
  }
}
function chance(s, p) {
  return p > 0 && (s.random || Math.random)() < p;
}
