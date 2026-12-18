// Only the authority rolls. Keep the ordinary clock running beneath the boss override.
import { personal } from "./public/progression.mjs";
import { bossWave } from "./public/sky.mjs";
import { randomInt } from "node:crypto";
// Only the selected stat differs from its base multiplier. Health benefits enemies.
function roll(key, day, blood, pick) {
  const stat = ["damage", "speed", "gold", "health"][pick(blood ? 3 : 4)];
  const amount = blood ? pick(10, 21) : pick(2, 8);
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
  const blood = s.phase === "fight" && s.abyss?.status !== "active" && bossWave(s.w);
  const span = s.sky.day + s.sky.night;
  const day = s.elapsed % span < s.sky.day;
  const key = blood ? -s.w : 2 * Math.floor(s.elapsed / span) + (day ? 0 : 1);
  const prev = s.weather ?? { speed: 1, health: 1 };
  if (prev.key === key) return;

  // Reuse the interrupted effect only if its original phase is still running.
  if (!blood && s.ordinary?.key !== key)
    s.ordinary = roll(key, day, false, pick);
  const next = blood ? roll(key, false, true, pick) : s.ordinary;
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
