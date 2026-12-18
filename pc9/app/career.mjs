import { merchantMaxXp } from "./public/merchant-config.mjs";
import { abyssMaxXp } from "./public/abyss-config.mjs";
import { elite, tally, commissioningSeconds } from "./public/progression.mjs";
export const career = (n) => Array.from({ length: n }, tally);
function online(s, i) {
  return !(s.offline & (1 << i));
}
export function track(s,i,key,value=1) {
  const c=s.career?.[i];
  if (!c || !value || !online(s,i)) return;
  c[key]+=value;
  c.seq++;
}
// Authoritative cumulative award, replicated in the existing match receipt.
export function awardAbyssXp(s, i, xp) {
  const c=s.career?.[i];
  if (c && online(s,i) && Number.isSafeInteger(xp) && xp>0 && c.abyssXp+xp<=abyssMaxXp)
    track(s,i,"abyssXp",xp);
}
export function awardMerchantXp(s, i, xp) {
  const c=s.career?.[i];
  if (!c || !online(s,i) || !Number.isSafeInteger(xp) || xp<=0 || (c.merchantXp ?? 0)+xp>merchantMaxXp)
    return false;
  c.merchantXp ??= 0;
  track(s,i,"merchantXp",xp);
  return true;
}
// Only host-side purchases that stayed deployed in combat qualify.
const pending = new WeakMap();
export function commission(s,t,id,op) {
  if (!pending.has(s)) pending.set(s,[]);
  pending.get(s).push({id,uid:t.uid, key:op==="build"?"built":"upgrades", left:commissioningSeconds});
}
export function recordKill(s, u) {
  const i = u.killer,
    c = s.career?.[i];
  if (!c || !online(s, i) || u.test || u.dummy || u.training || u.abyss) return;
  c[u.k === 9 ? "boss" : elite(u) ? "elite" : "normal"]++;
  c.seq++;
}
export function participation(s, dt) {
  const jobs=pending.get(s);
  if (jobs?.length) {
    for(let j=jobs.length-1;j>=0;j--){
      const job=jobs[j], t=s.built[job.id];
      if (t?.uid===job.uid) {
        if(s.phase!=="fight" || (job.left-=dt)>1e-6) continue;
        track(s,t.i,job.key);
      }
      jobs.splice(j,1);
    }
  }
  for (let i = 0; i < s.n; i++) {
    if (!online(s, i)) continue;
    const c = s.career[i],
      t = s.totals[i];

    const sec = Math.floor(s.elapsed) - Math.floor(s.elapsed - dt + 1e-7);
    if (sec > 0) {
      c.seconds += sec;
      c.seq++;
    }
    if (s.phase === "fight" && t.deployed > 0 && c.reach < s.w) {
      c.reach = s.w;
      c.seq++;
    }
  }
}
export function finishWave(s) {
  for (let i = 0; i < s.n; i++) {
    const c = s.career[i];
    if (!online(s, i) || (c.reach !== s.w && s.phase !== "lost")) continue;
    if (s.phase !== "lost") c.waves++;
    if (s.phase === "won") { c.wins++; if (s.hp===s.maxHp && !s.damageByLane.some(Boolean)) c.perfect++; }
    if (s.phase === "lost") c.losses++;
    c.seq++;
  }
}
