import { randomInt } from "node:crypto";
import { items } from "./public/items.mjs";
import { merchantConfig, merchantPricePercent, merchantPrice } from "./public/merchant-config.mjs";
import { invalidate } from "./public/modifiers.mjs";
import { awardMerchantXp } from "./career.mjs";
import { merchantTalentPrice, throneHealTalent } from "./public/talent-resilience.mjs";

const rng=()=>randomInt(1_000_000)/1_000_000;
const EPS=1e-6;
const kinds=["power","speed","slow"];
const supported=new Set([...kinds,"xp","heal","reveal"]);
const ordinary=items.filter(x=>!x.unique&&x.rank>=0&&x.rank<4);
const legendary=items.filter(x=>!x.unique&&x.rank===4);
const priceOK=x=>Number.isSafeInteger(x)&&x>0;
function take(list, random){
  return list.splice(Math.min(list.length-1,Math.max(0,Math.floor(random()*list.length))),1)[0];
}
function takeWeightedGear(pool, random){
  const ranks=[...new Set(pool.map(x=>x.rank))];
  const weight=r=>merchantConfig.gearWeights?.[r]??1;
  const total=ranks.reduce((sum,r)=>sum+weight(r),0);
  let cursor=random()*total;
  const rank=ranks.find(r=>(cursor-=weight(r))<0)??ranks.at(-1);
  const item=take(pool.filter(x=>x.rank===rank),random);
  pool.splice(pool.indexOf(item),1);
  return item;
}
export const merchantOpen = s => Boolean(merchantConfig.enabled && s.merchant &&
  ["prep","fight"].includes(s.phase) && s.elapsed+EPS<s.merchant.until);
export function openMerchant(s,force=false) {
  if(!merchantConfig.enabled||(!force&&(s.phase!=="prep"||s.w<=0||s.w>=40||
     s.w%merchantConfig.visitEvery||s.merchant?.wave===s.w)))return false;
  const random=s.merchantRandom||rng;
  const selectLegendary=random()<merchantConfig.legendaryChance;
  const last=s.merchant?.offers??[];
  const previousGear=new Set(last.filter(x=>x.type==="gear").map(x=>x.k));
  const previousService=new Set(last.filter(x=>x.type==="service").map(x=>x.id));
  const pricePercent=merchantPricePercent(s.w);
  const price=base=>merchantPrice(base,s.w);
  const regular=ordinary.filter(x=>!previousGear.has(x.k)&&priceOK(merchantConfig.gearPrices[x.rank]));
  const rare=legendary.filter(x=>!previousGear.has(x.k)&&priceOK(merchantConfig.gearPrices[x.rank]));
  const services=[...new Map(merchantConfig.services.filter(t=>!previousService.has(t.id)&&supported.has(t.id)&&priceOK(t.price)).map(t=>[t.id,t])).values()];
  const wantedRare=selectLegendary&&rare.length>0;
  const wantedNormal=merchantConfig.gearCount-Number(wantedRare);
  if(regular.length<wantedNormal||services.length<2)return false;
  const gear=x=>({type:"gear",k:x.k,price:price(Math.max(merchantConfig.gearPrices[x.rank],x.sale))});
  const offers=Array.from({length:wantedNormal},()=>gear(takeWeightedGear(regular,random)));
  if(wantedRare)offers.push(gear(take(rare,random)));
  for(let j=0;j<2;j++){
    const t=take(services,random);
    offers.push({type:"service",id:t.id,price:price(t.price)});
  }
  s.merchant={wave:s.w,until:+(s.elapsed+merchantConfig.visitSeconds).toFixed(6),pricePercent,
    offers,bought:Array.from({length:s.n},()=>[])};
  return true;
}
function grantBuff(s,i,svc) {
  const b=s.merchantBuffs??{power:Array(s.n).fill(null),speed:Array(s.n).fill(null),
    slow:Array(s.n).fill(null),reveal:null};
  const squad=svc.id==="reveal", old=squad?b.reveal:b[svc.id][i];
  const active=old&&old.until>s.elapsed+EPS;
  const next={value:active?Math.max(old.value,svc.value):svc.value,
    until:+(Math.max(s.elapsed,old?.until??0)+svc.duration).toFixed(6)};
  if(squad)b.reveal=next;
  else b[svc.id][i]=next;
  s.merchantBuffs=b;
  invalidate(s);
}
export function expireMerchantBuffs(s) {
  const b=s.merchantBuffs;
  if(!b)return false;
  const expired=x=>x&&x.until<=s.elapsed+EPS;
  const revealExpired=Boolean(expired(b.reveal));
  if(!revealExpired&&!kinds.some(k=>b[k].some(expired)))return false;
  const fresh={reveal:revealExpired?null:b.reveal};
  for(const k of kinds)fresh[k]=b[k].map(x=>expired(x)?null:x);
  if(fresh.reveal||kinds.some(k=>fresh[k].some(Boolean)))s.merchantBuffs=fresh;
  else delete s.merchantBuffs;
  invalidate(s);
  return revealExpired;
}
export function merchantPurchase(s,i,m){
  const visit=s.merchant;
  if(!Number.isInteger(i)||i<0||i>=s.n||s.paused||s.sync||(s.offline&(1<<i))||
     !merchantOpen(s)||!Number.isInteger(m.wave)||m.wave!==visit.wave||
     !Number.isInteger(m.slot)||m.slot<0||m.slot>=visit.offers.length||
     visit.bought[i].includes(m.slot))return false;
  const offer=visit.offers[m.slot];
  const price=merchantTalentPrice(s,i,offer,offer.type==="gear"?items[offer.k]?.sale:0);
  if(!priceOK(offer.price)||!priceOK(price)||s.gold[i]<price)return false;
  if(offer.type==="gear"){
    const item=items[offer.k];
    if(!item||item.unique||!Number.isSafeInteger(s.nextItem)||s.nextItem>=Number.MAX_SAFE_INTEGER)return false;
    const id=++s.nextItem;
    s.items[id]={id,k:offer.k,owner:i};
    s.bags[i].push(id);
    s.totals[i].items++;
  }else if(offer.type==="service"){
    const svc=merchantConfig.services.find(t=>t.id===offer.id);
    if(!svc||!Number.isFinite(svc.value)||!(svc.value>0))return false;
    if(svc.id==="xp"){
      if(!awardMerchantXp(s,i,svc.value))return false;
    }else if(svc.id==="heal"){
      if(!Number.isSafeInteger(svc.value)||s.hp<=0||s.hp>=s.maxHp)return false;
      throneHealTalent(s,i,svc.value);
    }else if(supported.has(svc.id)&&Number.isFinite(svc.duration)&&svc.duration>0)grantBuff(s,i,svc);
    else return false;
  }else return false;
  s.gold[i]-=price;
  s.totals[i].spent+=price;
  visit.bought[i].push(m.slot);
  return true;
}
