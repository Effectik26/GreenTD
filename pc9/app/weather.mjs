import { hardcoreForcedNight } from "./public/hardcore-enemies.mjs";
// Only the authority rolls. Keep the ordinary clock running beneath the boss override.
import { personal } from "./public/progression.mjs";
import { bossWave, weatherRules } from "./public/sky.mjs";
import { randomInt } from "node:crypto";
// Only the selected stat differs from its base multiplier. Health benefits enemies.
function roll(key, day, blood, pick) {
  const r=blood?weatherRules.blood:weatherRules.normal;
  const stat=r.stats[pick(r.stats.length)];
  const amount=pick(r.min,r.max+1);
  const delta = day !== (stat === "health") ? amount : -amount;
  return {
    key,
    damage: 1,
    speed: 1,
    gold: 1,
    health: 1,
    [stat]: (100 + delta) / 100,
  };
}

export function refreshSky(s, pick = randomInt) {
  const blood = s.lab?.sky ? s.lab.sky==="blood" : s.phase === "fight" && s.abyss?.status !== "active" && bossWave(s.w);
  const span = s.sky.day + s.sky.night;
  const forced=!s.lab?.sky&&hardcoreForcedNight(s)&&!blood;
  const day = s.lab?.sky ? s.lab.sky==="day" : !forced&&s.elapsed % span < s.sky.day;
  const key = s.lab?.sky ? ({blood:-400,day:8001,night:8002})[s.lab.sky] : blood ? -s.w : forced ? 1000000+s.curse.curse.start : 2 * Math.floor(s.elapsed / span) + (day ? 0 : 1);
  const prev = s.weather ?? { speed: 1, health: 1 };
  if (prev.key === key) return;

  // Reuse the interrupted effect only if its original phase is still running.
  if (!blood && s.ordinary?.key !== key)
    s.ordinary = roll(key, day, false, pick);
  const next = blood ? roll(key, false, true, pick) : forced ? {...s.ordinary,forcedNight:true} : s.ordinary;
  s.weather = next;
  if (prev.speed !== next.speed)
    for (const t of Object.values(s.built))
      if (t.cd > 0) t.cd = (t.cd * personal(s.talents?.[t.i],prev,"speed")) / personal(s.talents?.[t.i],next,"speed");
  if (prev.health === next.health) return;
  for (const u of s.units) {
    if (!u.baseMax) continue;
    const max = Math.round(u.baseMax * next.health);
    u.hp = Math.min(max, (u.hp / u.max) * max);
    u.max = max;
  }
}
