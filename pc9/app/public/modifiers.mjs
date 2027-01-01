import {heart} from "./chaos.mjs";
import { isCurseMode, hardcoreEnemyModifiers, hardcoreCombatStats, ELITES } from "./hardcore-enemies.mjs";
import { spellTowerStats, spellEnemyStats } from "./curse-spell-defs.mjs";
import { curseEconomyModifiers } from "./curse-economy-config.mjs";
import {bossPhases,bossAbilityScales} from "./boss-abilities.mjs";
import { attackRangeFactor } from "./upgrades.mjs";
import { boosts } from "./luck.mjs";
import { itemBonuses } from "./items.mjs";
import { auras } from "./auras.mjs";
import { distance } from "./data.mjs";
import { airTowers, magicTowers } from "./defense.mjs";
import { limits as L } from "./limits.mjs";
import { factor, perks, personal } from "./progression.mjs";
import { talentTimeSlow } from "./talent-combat.mjs";
import { lowHpTalent } from "./talent-resilience.mjs";
const cache = new WeakMap();
export function invalidate(s) {
  cache.delete(s);
}
function collect(s) {
  if (cache.has(s)) return cache.get(s);
  const c = {
    attack: new Map(),
    enemy: [],
    ally: [],
    all: Object.values(s.built),
  };
  for (const t of c.all)
    if (t.k === 7) {
      const a = auras[t.aura || 0];
      c[a.enemy ? "enemy" : "ally"].push({ a, t });
    }
  cache.set(s, c);
  return c;
}
function bonuses(s,list, pos) {
  const out = {};
  for (const { a, t } of list){
    const b=perks(s.talents?.[t.i],s.mode),range=t.range*(1+(b.auraRange||0)/100);
    if(distance(t.pos,pos)>range)continue;
    const boost=t.boost/100*(a.key==="detect"?1:1+(b.aura||0)/100)*(a.key==="chill"?1+(b.slow||0)/100:1);
    out[a.key]=Math.max(out[a.key]||0,boost);
    if(["chill","hex","shred"].includes(a.key))out.talentShred=Math.max(out.talentShred||0,(b.shred||0)/100);
  }
  return out;
}
function traderBonus(s,kind,i){
  const b=s.merchantBuffs?.[kind]?.[i];
  return b?.until>s.elapsed?b.value:0;
}
export function enemyModifiers(s, u) {
  const eff = bonuses(s,collect(s).enemy, u.pos),
    immune = u.res === 1;
  const shred=Math.max(eff.talentShred||0,u.talentShredUntil>s.elapsed?u.talentShred||0:0);
  const armor = Math.max(0, u.armor - Math.min(L.shred, (eff.shred || 0)+(u.armor===1?0:shred)));
  const res = immune ? 1 : Math.max(0, u.res - Math.min(L.hex, (eff.hex || 0)+shred));
  const slow = Math.min(
    u.k === 9 ? L.bossSlow : L.slow,
    Math.max(immune ? 0 : eff.chill || 0, u.slow > 0 ? u.chill || 0.48 : 0,talentTimeSlow(s,u)) +
      (immune ? 0 : traderBonus(s,"slow",u.originOwner??u.i)),
  );
  const resist=u.boss===6&&!u.abyss&&u.bossPhase===3?
    bossPhases[2].slowResistance*(bossAbilityScales[s.difficulty]??1):0;
  const z={ armor, res, slow:slow*(1-resist), eff };
  if(!isCurseMode(s))return z;
  const e=hardcoreEnemyModifiers(s,u,z),q=spellEnemyStats(s,u,e);
  // Spell slows still respect existing final-boss resistance and the ghostly
  // elite's slow resistance; a stronger spell cannot bypass those caps.
  const f=(1-resist)*(u.elite==="ghostly"&&!(u.spellSealUntil>s.elapsed)?ELITES.ghostly.slow:1);
  return f<1&&q.slow>e.slow?{...q,slow:Math.max(e.slow,q.slow*f)}:q;
}
// All transient hardcore modifiers are recomputed outside the classic WeakMap.
function applyHardcore(s,t,z) {
  if(!isCurseMode(s))return z;
  const e=curseEconomyModifiers(s,t);
  const c=hardcoreCombatStats(s,t,z);
  const f=spellTowerStats(s,t,{...c,phys:c.phys*e.damage,magic:c.magic*e.damage*e.magic,
    delay:c.delay/e.rate,range:c.range*e.range,mult:Math.min(L.critDamage*1.25,c.mult*e.critMult)});
  return {...f,phys:Math.min(f.phys,z.phys*3),magic:Math.min(f.magic,z.magic*3),
    delay:Math.max(.12,z.delay/2.5,Math.min(z.delay*2.5,f.delay)),range:Math.min(f.range,z.range*1.5)};
}
export function combatStats(s, t) {
  const c = collect(s);
  const sky = s.weather,
    key = sky?.key;
  const low=s.hp>0&&s.hp<s.maxHp*.25;
  if (c.phase !== key || c.sky !== sky || c.low!==low) {
    c.low=low;
    c.attack.clear();
    c.phase = key;
    c.sky = sky;
  }
  const n = s.talents?.[t.i], bTalent=perks(n,s.mode),hope=lowHpTalent(s,t.i),
    powerFactor = personal(n, sky, "damage") * (1+(bTalent.damage||0)/100)*hope.damage,
    rate = personal(n, sky, "speed") * (1+(bTalent.speed||0)/100)*hope.rate;
  if (c.attack.has(t)) return applyHardcore(s,t,c.attack.get(t));
  const aura = bonuses(s,c.ally, t.pos),
    mods = itemBonuses(s, t),
    b = s.buffs?.[t.i] || {};
  const magic = t.chaos ? heart.magic : Number(magicTowers.includes(t.k));
  const base =
    1 +
    (aura.might || 0) +
    (mods.damage || 0) +
    (b.power > 0 ? boosts.power : 0) + traderBonus(s,"power",t.i);
  const phy = Math.max(
    0,
    Math.min(L.damage, base + (aura.physical || 0) + (mods.physical || 0)),
  );
  const arc = Math.max(
    0,
    Math.min(L.damage, base + (aura.magic || 0) + (mods.magic || 0)),
  );
  const speed = Math.max(
    0.45,
    Math.min(
      L.speed,
      1 +
        (aura.haste || 0) +
        (mods.haste || 0) +
        (b.speed > 0 ? boosts.speed : 0) + traderBonus(s,"speed",t.i),
    ),
  );
  const bossPower=t.bossPowerUntil>s.elapsed?1-t.bossPower:1;
  const bossRate=t.bossSlowUntil>s.elapsed?1-t.bossSlow:1;
  const stats = {
    phys: ((1-magic)*t.power + (mods.physFlat || 0)) * phy * powerFactor * bossPower,
    magic: (magic*t.power + (mods.magicFlat || 0)) * arc * powerFactor * bossPower * (1+(bTalent.magic||0)/100),
    delay: Math.max(L.delay, t.delay / speed) / rate / bossRate,
    range:
      t.range * (t.k===7&&n&&typeof n==="object"&&Object.hasOwn(n,"ranks")?1+(bTalent.auraRange||0)/100:1+(bTalent.range||0)/100) +
      (t.k === 7 ? 1 : attackRangeFactor) * Math.min(L.range, mods.range || 0),
    crit: Math.min(L.crit, (mods.crit || 0) + (aura.crit || 0) + (bTalent.crit||0)/100),
    mult: Math.min(L.critDamage, (1.65 + (mods.mult || 0))*(1+(bTalent.critDamage||0)/100)),
    stun: Math.min(L.stun, mods.stun || 0),
    duration: Math.min(L.stunTime, (0.57 + (mods.duration || 0))*(1+((bTalent.stunDuration||0)+(bTalent.debuffDuration||0))/100)),
    air: airTowers.includes(t.k) || !!mods.air,
    ground: true,
    arpen: t.k === 5 ? 1 : Math.min(L.pierce, (mods.arpen||0)+(1-(mods.arpen||0))*(bTalent.penetration||0)/100),
    mpen: Math.min(L.pierce, (mods.mpen||0)+(1-(mods.mpen||0))*(bTalent.penetration||0)/100),
    chill: Math.min(
      L.slow,
      Math.max(t.k === 2 ? 0.36 + 0.04 * (t.l - 1) : 0, mods.chill || 0)*(1+(bTalent.slow||0)/100),
    ),
    frostTime: (t.k === 2 ? 1.15 + 0.16 * (t.l - 1) : 1.7)*(1+(bTalent.debuffDuration||0)/100),
    poisonTime:3*(1+(bTalent.debuffDuration||0)/100),
    radius: Math.min(
      L.radius,
      (t.chaos ? heart.radius : t.k === 1 ? 2.1 : t.k === 2 ? 1.52 + 0.18 * (t.l - 1) : 0) +
        (mods.radius || 0),
    ),
    jumps: t.chaos ? 1 : Math.min(L.chain, (t.k === 3 ? 4 : 1) + (mods.chain || 0)),
    gold: Math.min(L.gold, mods.gold || 0),
    breach: Math.min(0.18, mods.breach || 0),
    lucky: Math.min(L.lucky, mods.lucky || 0),
    poison: Math.min(L.poison, (t.k === 4 ? 0.5 : 0) + (mods.fire || 0)),
    aura,
  };
  if(t.chaos) {
    for(const key of ["arpen","mpen"])
      stats[key]=Math.min(L.pierce,heart.pierce+(1-heart.pierce)*stats[key]);
  }
  c.attack.set(t, stats);
  return applyHardcore(s,t,stats);
}
