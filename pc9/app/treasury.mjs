import {combatShieldTotal,recordDamageChange} from './public/combat-events.mjs';
import { cursed,CURSE_RULES } from "./public/curse-config.mjs";
import { spellIncoming,spellLootFactor } from "./public/curse-spell-defs.mjs";
import { hardcoreIncoming,hardcoreKillFactor } from "./public/hardcore-enemies.mjs";
import { curseKillGoldFactor } from "./public/curse-economy-config.mjs";
import {bossIncoming} from "./boss-engine.mjs";
import { abyssConfig } from "./public/abyss-config.mjs";
import { MIDAS } from "./public/special.mjs";
import { randomInt } from "node:crypto";
import { items } from "./public/items.mjs";
import { limits as L } from "./public/limits.mjs";
import {
  boosts,
  drops,
  stake,
  prizes,
  draw,
  cooldown,
  duration,
} from "./public/luck.mjs";
import { invalidate } from "./public/modifiers.mjs";
import { factor, perks, personal, executeThreshold } from "./public/progression.mjs";
import { killGoldTalentFactor } from "./public/talent-resilience.mjs";
import { recordKill, track, recordAchievementEvent } from "./career.mjs";
function rng() {
  return randomInt(600000) / 600000;
}
export function init(n) {
  const list = (fn) => Array.from({ length: n }, fn);
  return {
    transfers: [],
    incomeRemainder: list(() => 50),
    aurumLoot: [],
    spinId: 0,
    freeSpin: list(()=>false),
    permits: list(() => 0),
    pending: list(() => null),
    unlocked: {},
    expanded: list(() => 0),
    chat: [],
    chatId: 0,
    transferNo: 0,
    items: {},
    nextItem: 0,
    bags: list(() => []),
    crystals: list(() => 0),
    buffs: list(() => ({})),
    history: list(() => []),
    pickups: list(() => null),
    totals: list(() => ({
      damage: 0,
      kills: 0,
      bosses: 0,
      built: 0,
      deployed: 0,
      up: 0,
      earned: 0,
      spent: 0,
      crystals: 0,
      items: 0,
      extra: 0,
    })),
  };
}
export function damage(s, v, power, i, gold, magicShare=0, combat=null) {
  if (v.hp <= 0 || power <= 0) return 0;
  const observe=cursed(s)&&!v.hidden, healthBefore=observe?v.hp:0, shieldBefore=observe?combatShieldTotal(v):0;
  const b=perks(s.talents?.[i],s.mode);
  const conditional=typeof s.talents?.[i]==="object"&&combat?.spell?0:(v.k===9 ? b.giant||0 : 0) + (v.hp < executeThreshold*v.max ? b.execute||0 : 0);
  // The general damage bonus is already in the shot, including poison ticks.
  if(conditional) power *= 1+conditional/(100+(b.damage||0));
  power=bossIncoming(s,v,power);
  if(cursed(s))power=hardcoreIncoming(s,v,spellIncoming(s,v,power),magicShare);
  const absorbed=Math.min(v.bossShield??0,power);
  if(absorbed){
    v.bossShield-=absorbed;
    power-=absorbed;
    if(!v.bossShield){delete v.bossShield;if(v.bossSkill?.id==="greed")delete v.bossSkill;}
  }
  const dealt=Math.min(v.hp,power);
  s.totals[i].damage += dealt;
  v.hp = Math.max(0, v.hp - power);
  if (!v.hp) {
    v.killer = i;
    v.bounty = gold;
  }
  if(dealt>0&&!v.abyss&&!v.summon&&!v.training&&!v.test&&!v.dummy){
    recordAchievementEvent(s,i,"damageDealt",dealt);
    if(combat?.critical&&combat.tower!==undefined)recordAchievementEvent(s,i,"critHits");
  }
  if(observe)recordDamageChange(s,v,i,healthBefore,shieldBefore,combat??{damageType:magicShare>.5?"magic":"physical"});
  return dealt+absorbed;
}
export function credit(s, i, amount) {
  s.gold[i] += amount;
  s.totals[i].earned += amount;
  track(s,i,"earned",amount);
}
// Accumulate hundredths of a coin, so small modifiers also affect five-gold kills.
export function income(s, i, amount, sky = true) {
  const total =
    s.incomeRemainder[i] +
    Math.round(
      amount *
        (sky ? personal(s.talents?.[i],s.weather,"gold") : 1) *
        10000 *
        factor(s.talents?.[i], "gold"),
    ) /
      100;
  const paid = Math.floor((total + 1e-7) / 100);
  s.incomeRemainder[i] = Math.round((total - paid * 100) * 100) / 100;
  credit(s, i, paid);
  return paid;
}
export function loot(s, u, reward) {
  if(u.summon)return; // Boss-created helpers must not be farmable or count as a main wave spawn.
  reward*=killGoldTalentFactor(s,u.originOwner??u.i);
  if(cursed(s))reward*=hardcoreKillFactor(s,u)*(u.abyss?1:curseKillGoldFactor(s,u.originOwner??u.i)*spellLootFactor(s,u));
  if (u.abyss) {
    const a=s.abyss,tier=abyssConfig.levels.find(t=>t.id===u.abyss);
    if(a?.status==="active"&&a.level===u.abyss&&tier){
      const i=u.originOwner??u.i;
      a.gold[i]+=income(s,i,reward*tier.gold);
    }
    return; // no ordinary drops, kill-career credit or secondary bounty multiplier
  }
  const lane = u.originOwner ?? u.i,
    killer = u.killer ?? lane,
    laneTotals = s.totals[lane],
    killerTotals = s.totals[killer],
    boss = u.k === 9;
  const paid = income(s, lane, reward);
  killerTotals.kills++;
  recordKill(s, u);
  if (boss) killerTotals.bosses++;
  // The last-hit tower still contributes its bounty modifier, but even
  // fractional bonus gold is kept on the creep's original lane.
  laneTotals.extra +=
    reward *
    Math.min(L.gold, (u.bounty || 0) + (s.buffs[lane].gold ? boosts.gold : 0));
  const bonus = Math.floor(laneTotals.extra + 1e-7);
  income(s, lane, bonus);
  laneTotals.extra -= bonus;
  const { chance, amount: base } = drops[+boss],
    special = u.boss === MIDAS;
  const amount = base * (special ? 3 : 1) * (cursed(s)?CURSE_RULES.luckCrystals:1);
  if (
    special ||
    (s.random || rng)() <
      Math.min(1, chance * factor(s.talents?.[lane], "drop"))
  ) {
    if (special)
      s.aurumLoot.push({
        id: u.id,
        lane,
        gold: paid,
        crystals: amount,
        at: s.elapsed,
      });
    s.crystals[lane] += amount;
    s.totals[lane].crystals += amount;
    recordAchievementEvent(s,lane,"luckEarned",amount);
    s.pickups[lane] = { id: u.id, amount, pos: u.pos, at: s.elapsed };
  }
}
export function spin(s, i, order) {
  const h = s.history[i],
    n = s.talents?.[i],
    free = s.freeSpin[i],
    price = free ? 0 : stake(n);
  if (
    s.pending[i] ||
    order !== h.length + 1 ||
    s.crystals[i] < price ||
    (h.length && s.elapsed - h.at(-1).at < cooldown - 1e-6)
  )
    return false;
  const result = draw(s.random || rng, n),
    p = prizes[result.pid];
  s.crystals[i] -= price;
  const fortune=perks(n).fortune;
  s.freeSpin[i]=Boolean(!free && fortune && (s.random||rng)()<fortune/100);
  if (s.career) {
    s.career[i].spins++;
    s.career[i].seq++;
  }
  const roll = {
    ...result,
    free,
    paid:price,
    bonus:s.freeSpin[i],
    talents: n,
    order,
    player: i,
    rollId: ++s.spinId,
    at: s.elapsed,
    duration: 2.8,
    w: s.w || 1,
    rank:
      items[result.k]?.rank ??
      (p.type === "jackpot" ? 5 : p.type === "permit" ? 2 : 0),
  };
  h.push(roll);
  s.pending[i] = roll;
  return true;
}
export function settle(s, clock = s.elapsed) {
  for (let i = 0; i < s.n; i++) {
    const result = s.pending[i];
    if (!result || clock + 1e-6 < result.at + result.duration) continue;
    const p = prizes[result.pid];
    s.pending[i] = null;
    result.done = true;
    if (p.type === "permit") s.permits[i]++;
    if (p.type === "refund") {
      s.crystals[i] += p.id === 2 ? (result.paid ?? stake(result.talents)) : p.value;
      // The six-crystal prize may contain a true gain; ordinary refunds
      // simply restore a paid stake and never advance the achievement.
      if(p.id===3)recordAchievementEvent(s,i,"luckEarned",Math.max(0,p.value-(result.paid??stake(result.talents))));
    }
    if (["gold", "jackpot"].includes(p.type)) income(s, i, p.value, false);
    if (p.type === "buff") {
      s.buffs[i][p.value] = duration(result.talents);
      track(s,i,"effects");
      invalidate(s);
    }
    if (p.type === "item") {
      const id = ++s.nextItem;
      s.items[id] = { id, k: result.k, owner: i };
      s.bags[i].push(id);
      s.totals[i].items++;
      result.id = id;
    }
  }
}
export function inventory(s, i, { op, uid, to, dest, slot, expect }) {
  const row = s.items[uid];
  if (!Number.isSafeInteger(uid) || !row || row.owner !== i) return false;
  const bag = s.bags[i];
  const src = bag.includes(uid)
    ? bag
    : Object.values(s.built).find((t) => t.i === i && t.slots?.includes(uid))
        ?.slots;
  if (!src) return false;
  const at = src.indexOf(uid);
  function take() {
    if (src === bag) src.splice(at, 1);
    else src[at] = null;
  }
  if (op === "giveItem") {
    if (!Number.isInteger(to) || to < 0 || to >= s.n || i === to) return false;
    take();
    row.owner = to;
    s.bags[to].push(uid);
    s.transfers.push({ from: i, to, w: s.w, k: row.k, no: ++s.transferNo });
    if (s.transfers.length > 64) s.transfers.shift();
  } else if (op === "sellItem") {
    take();
    credit(s, i, items[row.k].sale);
    delete s.items[uid];
  } else if (op === "moveItem") {
    if (dest === -1) {
      if (src === bag || expect !== null) return false;
      take();
      bag.push(uid);
    } else {
      if (!Number.isInteger(dest) || dest < 0 || dest >= 80) return false;
      const target = s.built[dest];
      if (
        !Number.isInteger(dest) ||
        target?.i !== i ||
        !target.slots ||
        !Number.isInteger(slot) ||
        slot < 0 ||
        slot >= L.slots ||
        target.slots[slot] !== expect ||
        expect === uid
      )
        return false;
      if (expect) src[at] = expect;
      else take();
      target.slots[slot] = uid;
    }
  } else return false;
  invalidate(s);
  return true;
}
