import { profile } from "./waves.mjs";
// Both Atlas and host use the actual group, not the arena's empty seats.
export function abyssEnemyProfile(s,w,k,boss,tier,n=s.n) {
  const p=profile(s.laneSize===n?s:{...s,laneSize:n},w,k,boss);
  const baseMax=Math.max(1,Math.round(p.baseMax*tier.health));
  return {...p,baseMax,max:Math.max(1,Math.round(baseMax*(s.weather?.health??1))),speed:p.speed*tier.speed};
}
