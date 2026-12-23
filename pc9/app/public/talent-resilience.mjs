// Resilience modifiers are calculated from the host-validated immutable
// match loadout; the same helpers are used for prices in the browser.
import { perks } from "./progression.mjs";
import { merchantConfig } from "./merchant-config.mjs";
import { CURSE_RULES } from "./curse-config.mjs";
import { TALENT_RESILIENCE as R } from "./talent-tree.mjs";

const read=(s,i)=>perks(s?.talents?.[i],s?.mode??"classic");
const pct=(v,max=100)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;
const active=(s,i)=>!((s.offline??0)&(1<<i));
const precise=n=>+n.toFixed(6);
export const RESILIENCE_RULES=Object.freeze({
  lowHpThreshold:R.lowHpThreshold,lowHpDamage:1+R.lowHpDamage/100,lowHpRate:1+R.lowHpSpeed/100,
  guardianSeconds:R.guardianSeconds,guardianHealth:R.guardianHealth,healFallbackDisable:R.recoveryDisable,
});
export function killGoldTalentFactor(s,i){
  return 1+pct(read(s,i).killGold,100)/100;
}
export function saleTalentPrice(s,t){
  const base=s.mode==="curse"?CURSE_RULES.sellRefund:t.k===8&&t.branch===2 ? .9 : .7;
  const spent=Number.isFinite(t.spent)?Math.max(0,t.spent):0;
  // Percentage points, applied once to precisely what was paid.
  return Math.floor(spent*Math.min(1,+((base+pct(read(s,t.i).sell,100)/100).toFixed(6)))+1e-9);
}
export function merchantTalentPrice(s,i,offer,resale=0){
  const discount=pct(read(s,i).merchantDiscount,100);
  return Math.max(1,Math.ceil(Math.max(0,resale)),Math.ceil(offer.price*(1-discount/100)-1e-9));
}
export function lowHpTalent(s,i){
  return read(s,i).lowHp&&s?.maxHp>0&&s.hp>0&&s.hp/s.maxHp<RESILIENCE_RULES.lowHpThreshold
    ? {damage:RESILIENCE_RULES.lowHpDamage,rate:RESILIENCE_RULES.lowHpRate}
    : {damage:1,rate:1};
}
export function throneHealTalent(s,i,amount){
  if(!(s.hp>0)||!(amount>0))return 0;
  const prev=s.hp;
  s.hp=precise(Math.min(s.maxHp,prev+amount*(1+pct(read(s,i).heal)/100)));
  return precise(s.hp-prev);
}
export function towerDisableTalent(s,i){
  const p=read(s,i);
  const noHealing=s.mode!=="curse"&&!merchantConfig.enabled;
  const fallback=noHealing&&p.heal?RESILIENCE_RULES.healFallbackDisable:0;
  return Math.max(.10,1-pct((p.disable??0)+fallback,90)/100);
}
export function throneReductionTalent(s){
  // Team bonuses use the strongest actively present player, never their sum.
  let strongest=0;
  for(let i=0;i<s.n;i++)if(active(s,i))strongest=Math.max(strongest,pct(read(s,i).throneDamage,90));
  return 1-strongest/100;
}
export const guardianActive=s=>s.hp>0&&Number(s.guardianUntil)>s.elapsed;
// The only throne damage entry point. Health and the spent guardian flag are
// ordinary authoritative snapshot fields, not reconnect-local state.
export function applyThroneTalentDamage(s,amount,pos){
  if(!(s.hp>0)||!(amount>0)||guardianActive(s))return 0;
  const old=s.hp,damage=amount*throneReductionTalent(s);
  if(damage+1e-9>=old&&!s.guardianUsed){
    let owner=-1;
    for(let i=0;i<s.n;i++)if(active(s,i)&&read(s,i).guardian){owner=i;break;}
    if(owner>=0){
      s.guardianUsed=true;
      s.guardianUntil=precise(s.elapsed+RESILIENCE_RULES.guardianSeconds);
      s.hp=RESILIENCE_RULES.guardianHealth;
      if(Array.isArray(s.effects)&&Array.isArray(pos)){
        s.effects.push({id:++s.event,k:19,pos:[...pos],age:0,source:owner});
      }
      return precise(Math.max(0,old-s.hp));
    }
  }
  // No artificial minimum leak size: 6% reduction on a one-HP leak is
  // .94 HP. Display code formats to two decimals, while authority keeps 6.
  s.hp=precise(Math.max(0,old-damage));
  return precise(old-s.hp);
}
export const displayThroneHp=hp=>Number.isFinite(hp)?String(+hp.toFixed(2)):"—";
