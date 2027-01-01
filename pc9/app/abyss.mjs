import { cursed, CURSE_RULES } from "./public/curse-config.mjs";
import { abyssConfig } from "./public/abyss-config.mjs";
import { layouts } from "./public/data.mjs";
import { abyssEnemyProfile } from "./public/abyss-stats.mjs";
import { awardAbyssXp,recordAchievementEvent } from "./career.mjs";

const online=(s,i)=>!(s.offline & (1<<i));
const seats=s=>Array.from({length:s.n},(_,i)=>i).filter(i=>online(s,i));
const tierAt=id=>abyssConfig.levels.find(l=>l.id===id);
export const abyssPending=s=>s.abyss?.status==="offer"||s.abyss?.status==="vote";
export function offerAbyss(s) {
  if(!abyssConfig.enabled||!abyssConfig.checkpoints.includes(s.w)||s.phase!=="prep"||s.abyss?.wave===s.w)return;
  const eligible=seats(s);
  if(!eligible.length)return;
  s.abyss={wave:s.w,status:"offer",deadline:s.elapsed+abyssConfig.offerSeconds,
    level:null,proposer:null,votes:Array(s.n).fill(null),eligible,remaining:0};
}
export function endAbyss(s, reason) {
  const a=s.abyss;
  if(!a||a.status==="result"||(reason==="cleared"&&a.status!=="active"))return;
  const success=reason==="cleared", tier=tierAt(a.level);
  const crystals=success?tier.crystals*(cursed(s)?CURSE_RULES.luckCrystals:1):0, xp=success?tier.xp:0;
  if(success)for(const i of a.eligible){
    if(!online(s,i))continue;
    s.crystals[i]+=crystals;
    s.totals[i].crystals+=crystals;
    awardAbyssXp(s,i,xp);
    recordAchievementEvent(s,i,"abyssClears");
    recordAchievementEvent(s,i,"luckEarned",crystals);
  }
  const {wave,level,proposer,eligible,votes}=a;
  s.abyss={wave,level,proposer,eligible,votes,status:"result",deadline:s.elapsed,remaining:0,
    result:{success,reason,leaked:a.leaked??0,gold:a.gold??Array(s.n).fill(0),crystals,xp:xp*(cursed(s)?CURSE_RULES.profileXp:1)}};
}
export function activate(s) {
  const a=s.abyss, tier=tierAt(a.level);
  a.status="active";a.deadline=null;
  a.remaining=tier.count*a.eligible.length;
  a.spawned=0;a.nextSpawn=s.elapsed;
  a.leaked=0;a.gold=Array(s.n).fill(0);
  s.phase="fight";
}
// No votes and no skip in Curse mode; all original routes remain active.
export function startMandatoryAbyss(s) {
  const level=CURSE_RULES.mandatoryAbyss[s.w];
  if(!cursed(s)||!level||s.phase!=="prep"||s.abyss?.wave===s.w)return false;
  const eligible=Array.from({length:s.n},(_,i)=>i);
  s.abyss={wave:s.w,status:"offer",level,proposer:null,votes:Array(s.n).fill(true),eligible,remaining:0,mandatory:true};
  activate(s);
  return true;
}
export function checkAbyssClock(s) {
  const a=s.abyss;
  if(!abyssPending(s))return;
  if(a.status==="vote"&&a.eligible.some(i=>!online(s,i)))endAbyss(s,"offline");
  else if(!seats(s).length)endAbyss(s,"offline");
  else if(s.elapsed>=a.deadline-1e-6)endAbyss(s,"timeout");
}
export function abyssCommand(s,i,m) {
  if(cursed(s)||!abyssConfig.enabled||s.phase!=="prep"||!online(s,i)||m.wave!==s.w||m.wave!==s.abyss?.wave)return false;
  checkAbyssClock(s);
  const a=s.abyss;
  if(m.op==="abyssSkip"){
    if(i!==0||a.status!=="offer")return false;
    endAbyss(s,"skipped");return true;
  }
  if(m.op==="abyssPropose"){
    if(a.status!=="offer"||!Number.isInteger(m.level)||!tierAt(m.level))return false;
    a.eligible=seats(s);
    a.level=m.level;a.proposer=i;
    a.votes[i]=true;a.status="vote";
    a.deadline=s.elapsed+abyssConfig.voteSeconds;
    if(a.eligible.length===1)activate(s);
    return true;
  }
  if(m.op!=="abyssVote"||typeof m.yes!=="boolean"||a.status!=="vote"||
     !a.eligible.includes(i)||a.votes[i]!==null)return false;
  a.votes[i]=m.yes;
  if(!m.yes)endAbyss(s,"declined");
  else if(a.eligible.every(j=>a.votes[j]===true))activate(s);
  return true;
}
export function spawnAbyss(s) {
  const a=s.abyss,tier=tierAt(a.level),n=a.eligible.length;
  const gap=abyssConfig.staggerGap??.08;
  const total=tier.count*n,field=layouts[s.map];
  if(a.spawned>=total)return true;
  if(s.elapsed<a.nextSpawn-1e-6)return false;
  // Use the actual group that accepted, not the arena's capacity. Keep the
  // normal wave profile and its map scaling unchanged everywhere else.
  while(a.spawned<total&&s.elapsed>=a.nextSpawn-1e-6){
    const row=Math.floor(a.spawned/n), c=a.spawned%n, i=a.eligible[c];
    const boss=tier.special==="boss"&&row===tier.count-1?abyssConfig.bossId:undefined;
    const k=boss!==undefined?9:tier.special==="elite"&&row===tier.count-1?abyssConfig.eliteKind:
      abyssConfig.ordinary[row%abyssConfig.ordinary.length];
    const p=abyssEnemyProfile(s,s.w,k,boss,tier,n), {baseMax,max}=p;
    const g=s.gates[i];
    s.units.push({i,originOwner:i,originGate:g,abyss:tier.id,k,boss,id:++s.uid,baseMax,max,hp:max,
      d:0,pos:field.paths[g][0],slow:0,dot:0,speed:p.speed,armor:p.armor,res:p.res});
    a.spawned++;
    a.nextSpawn+=c===n-1?Math.max(gap,tier.spawnGap-(n-1)*gap):gap;
  }
  return a.spawned===total;
}
