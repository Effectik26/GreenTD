// Authoritative capstone timers; no UI event is used to grant damage or stats.
import { perks } from "./progression.mjs";
import { distance } from "./data.mjs";
import { limits as L } from "./limits.mjs";

import { TALENT_COMBAT } from "./talent-tree.mjs";
export { TALENT_COMBAT };
const states=new WeakMap();
function timers(s){let state=states.get(s);if(!state){state=Array.from({length:s.n},()=>({crit:0,readyAt:0,time:0}));states.set(s,state);}return state;}
export const talentPerks=(s,i)=>perks(s.talents?.[i],s.mode);
export const modePercent=(s,i,k)=>(talentPerks(s,i)[k]||0)/100;
export const activeTalent=(s,i,k)=>!!talentPerks(s,i)[k]&&!(s.offline&(1<<i));
export function weakenResistance(s,u,i,duration){
  if(!u||u.hp<=0||duration<=0)return;
  const value=modePercent(s,i,"shred");
  if(!value)return;
  // Keep the strongest active applied tower weakness, with its own expiry.
  // A weaker application cannot stretch the lifetime of a stronger effect.
  if(u.talentShredUntil>s.elapsed&&u.talentShred>value)return;
  const end=s.elapsed+duration;
  u.talentShredUntil=u.talentShred===value?Math.max(end,u.talentShredUntil||0):end;
  u.talentShred=value;
}
export function talentTimeSlow(s,u){
  return u.talentTimeUntil>s.elapsed&&u.res!==1 ?
    Math.min(u.k===9?L.bossSlow:L.slow,u.k===9?TALENT_COMBAT.timeBossSlow:TALENT_COMBAT.timeSlow):0;
}
function feedback(s,k,pos,i,radius){
  if(!Array.isArray(pos))return;
  s.effects.push({id:++s.event,k,pos:[...pos],source:i,age:0,radius});
}
export function successfulTalentCrit(s,i,target,stats,modifier,deal){
  if(!activeTalent(s,i,"destroyer"))return false;
  const q=timers(s)[i];
  if(++q.crit<TALENT_COMBAT.destroyerEvery)return false;
  q.crit=0;
  if(s.elapsed+1e-6<q.readyAt)return false;
  q.readyAt=s.elapsed+TALENT_COMBAT.destroyerCooldown;
  feedback(s,17,target.pos,i,TALENT_COMBAT.destroyerRadius);
  for(const u of s.units){
    if(u.hidden||u.hp<=0||u.k===5&&!stats.air||distance(target.pos,u.pos)>TALENT_COMBAT.destroyerRadius)continue;
    const deb=modifier(s,u),phys=stats.phys*(1-deb.armor*(1-stats.arpen)),
      magic=stats.magic*(deb.res===1?0:1-deb.res*(1-stats.mpen)),total=phys+magic;
    if(total>0)deal(s,u,total*TALENT_COMBAT.destroyerDamage,i,0,magic/total,
      {damageType:magic>phys?"magic":"fire",sourcePos:target.pos});
  }
  return true;
}
export function tickTalentPulse(s,dt,combatStats){
  if(s.phase!=="fight"||dt<=0||s.paused||s.sync)return;
  for(let i=0;i<s.n;i++){
    if(!activeTalent(s,i,"timeLord"))continue;
    const q=timers(s)[i];
    q.time+=dt;
    if(q.time+1e-6<TALENT_COMBAT.timeInterval)continue;
    q.time=Math.max(0,q.time-TALENT_COMBAT.timeInterval);
    const towers=Object.values(s.built).filter(t=>t.i===i&&t.range>0&&!(t.disabledUntil>s.elapsed));
    if(!towers.length)continue;
    const ranges=towers.map(t=>({pos:t.pos,range:combatStats(s,t).range}));
    for(const u of s.units){
      if(u.hp<=0||u.res===1||!ranges.some(t=>distance(t.pos,u.pos)<=t.range))continue;
      // All owners refresh one shared timed status; overlapping zones never stack.
      u.talentTimeUntil=Math.max(u.talentTimeUntil||0,s.elapsed+TALENT_COMBAT.timeDuration);
    }
    // One lightweight cue per owner rather than one effect per tower.
    feedback(s,18,ranges[0].pos,i,Math.min(5,ranges[0].range));
  }
}
