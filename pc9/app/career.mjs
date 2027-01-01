import { merchantMaxXp } from "./public/merchant-config.mjs";
import { abyssMaxXp } from "./public/abyss-config.mjs";
import { elite, tally, commissioningSeconds } from "./public/progression.mjs";
import { achievementCounterKeys } from "./public/achievements.mjs";
export const career = (n) => Array.from({ length: n }, tally);
function online(s, i) {
  return Number.isInteger(i)&&i>=0&&!(s.offline & (1 << i));
}
const achievementKeys=new Set(achievementCounterKeys);
const exactDamage=new WeakMap();
// Only game authority calls this. The values travel through the existing
// per-player cumulative career snapshot and its sequence/replay validator.
export function recordAchievementEvent(s,i,key,value=1){
 const c=s.career?.[i];
 if(!c || !online(s,i) || !achievementKeys.has(key) || !Number.isFinite(value) || value<=0)return false;
 const previous=Number.isSafeInteger(c[key])?c[key]:0;
 let next;
 if(key==="damageDealt"){
   let rows=exactDamage.get(s);if(!rows){rows=new Map();exactDamage.set(s,rows);}
   const accumulated=Math.min(1e10,(rows.get(i)??previous)+value);
   rows.set(i,accumulated);next=Math.floor(accumulated+1e-7);
 }else if(key==="cleanWaveStreak")next=Math.min(40,Math.max(previous,Math.floor(value)));
 else next=Math.min(key==="coopWins"||key==="coopMatches"?1:key==="abyssClears"?3:1e7,previous+Math.floor(value));
 if(next===previous)return false;
 c[key]=next;c.seq++;return true;
}
const cleanState=new WeakMap();
function waveState(s){
 let a=cleanState.get(s);if(!a){a={wave:s.w,leaked:false,rows:new Map()};cleanState.set(s,a);}
 if(a.wave!==s.w){a.wave=s.w;a.leaked=false;}
 return a;
}
// Call at a regular enemy breach even if a guard absorbed its HP damage;
// spell-protected enemies held before the throne have not actually leaked.
export function recordAchievementLeak(s){waveState(s).leaked=true;}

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
  if (!c || !online(s, i) || u.test || u.dummy || u.training || u.abyss || u.summon) return;
  c[u.k === 9 ? "boss" : elite(u) ? "elite" : "normal"]++;
  c.seq++;
  if(u.k!==9&&u.elite&&!elite(u))recordAchievementEvent(s,i,"curseEliteBonusKills");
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
    if (s.phase === "fight" && (t.deployed > 0 || (s.mode==="curse"&&c.spellCasts>0)) && c.reach < s.w) {
      c.reach = s.w;
      c.seq++;
      if(s.n>1&&!c.coopMatches)recordAchievementEvent(s,i,"coopMatches");
    }
  }
}
export function finishWave(s) {
  const wave=waveState(s);
  for (let i = 0; i < s.n; i++) {
    const c = s.career[i];
    if (!online(s, i) || (c.reach !== s.w && s.phase !== "lost")) continue;
    if (s.phase !== "lost") {
      c.waves++;
      const last=wave.rows.get(i);
      const streak=wave.leaked?0:(last?.wave===s.w-1?last.streak:0)+1;
      wave.rows.set(i,{wave:s.w,streak});
      if(streak)recordAchievementEvent(s,i,"cleanWaveStreak",streak);
    }
    if (s.phase === "won") { c.wins++; if (s.hp===s.maxHp && !s.damageByLane.some(Boolean)) c.perfect++; if(s.n>1){if(!c.coopMatches)recordAchievementEvent(s,i,"coopMatches");recordAchievementEvent(s,i,"coopWins");} }
    if (s.phase === "lost") c.losses++;
    c.seq++;
  }
}
