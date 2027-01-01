import { randomInt } from "node:crypto";
import { CURSE_CASINO, ABYSS_ARTIFACTS, ABYSS_KNOWLEDGE, ABYSS_DEALS, CURSED_TOWER_BOOSTS, CURSE_ECONOMY } from "./public/curse-economy-config.mjs";
import { invalidate } from "./public/modifiers.mjs";
import { reduceSpellCooldowns } from "./curse-spells.mjs";
import { recordCurse } from "./public/curse-career.mjs";
import { track, recordAchievementEvent } from "./career.mjs";
import { magicTowers } from "./public/defense.mjs";
import { merchantTalentPrice } from "./public/talent-resilience.mjs";

const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const random=s=>Math.max(0,Math.min(.999999,(s.curseRandom??s.random??(()=>randomInt(1_000_000)/1_000_000))()));
const enabled=s=>s.mode==="curse"&&!!s.curseEconomy;
const online=(s,i)=>!(s.offline&(1<<i));
const live=(s,i)=>enabled(s)&&[ "prep","fight" ].includes(s.phase)&&!s.sync&&!s.paused&&Number.isInteger(i)&&i>=0&&i<s.n&&online(s,i);
const lookup=(list,id)=>list.find(x=>x.id===id);
const spendGold=(s,i,amount)=>{s.gold[i]-=amount;s.totals[i].spent+=amount;};
const grantGold=(s,i,amount)=>{s.gold[i]+=amount;s.totals[i].earned+=amount;
  if(Number.isFinite(s.career?.[i]?.earned))track(s,i,"earned",amount);
};
function draw(s,arr,n){
  const pool=[...arr],out=[];
  while(out.length<n&&pool.length)out.push(...pool.splice(Math.floor(random(s)*pool.length),1));
  return out;
}
function drawCasino(s){
  let r=random(s)*100;
  return CURSE_CASINO.results.find(x=>(r-=x.weight)<0)??CURSE_CASINO.results.at(-1);
}
export function initCurseEconomy(s){
  if(s.mode!=="curse")return;
  s.curseEconomy={
    players:list(s.n,()=>({artifacts:[],knowledge:null,knowledgeSpell:null,deals:{},buffUntil:0,penaltyUntil:0,spinOrder:0,lastSpin:null,pendingSpin:null})),
    market:null,deal:null,dealEvents:[],teamDeals:{}
  };
  return s.curseEconomy;
}
export function spinCurseCasino(s,i,m){
  if(!live(s,i))return false;
  const p=s.curseEconomy.players[i];
  if(p.pendingSpin||m.order!==p.spinOrder+1||s.crystals[i]<CURSE_CASINO.price||
    (p.lastSpin&&s.elapsed<p.lastSpin.at+CURSE_CASINO.cooldown))return false;
  const result=drawCasino(s);
  s.crystals[i]-=CURSE_CASINO.price;
  const roll={order:++p.spinOrder,id:result.id,at:s.elapsed,revealAt:s.elapsed+CURSE_CASINO.animationSeconds,done:false,amount:0};
  p.lastSpin=roll;p.pendingSpin=roll.order;
  track(s,i,"spins");
  return true;
}
function settleSpin(s,i,now){
  const p=s.curseEconomy.players[i],r=p.lastSpin;
  if(!p.pendingSpin||r.done||now+1e-6<r.revealAt)return false;
  const prize=lookup(CURSE_CASINO.results,r.id);
  // Clear the pending transaction before applying the benefit; a reconnect cannot replay it.
  p.pendingSpin=null;r.done=true;
  if(prize.id==="gold"||prize.id==="jackpot"){grantGold(s,i,prize.value);r.amount=prize.value;if(prize.id==="jackpot")recordCurse(s,i,"rareCasino");}
  else if(prize.id==="tower"){p.buffUntil=Math.max(p.buffUntil,s.elapsed+prize.seconds);track(s,i,"effects");invalidate(s);}
  else if(prize.id==="cooldowns"){if(reduceSpellCooldowns(s,i,prize.value))track(s,i,"effects");}
  else if(prize.id==="crystal"){s.crystals[i]+=prize.value;r.amount=prize.value;recordAchievementEvent(s,i,"luckEarned",prize.value);}
  else if(prize.id==="goldLoss"){r.amount=-Math.min(s.gold[i],Math.floor(s.gold[i]*prize.value));spendGold(s,i,-r.amount);}
  else if(prize.id==="penalty"){p.penaltyUntil=Math.max(p.penaltyUntil,s.elapsed+prize.seconds);invalidate(s);}
  return true;
}
export function rotateBlackMarket(s){
  if(!enabled(s)||s.phase!=="prep"||!s.w||s.w>=40||s.w%CURSE_ECONOMY.visitEvery||s.curseEconomy.market?.wave===s.w)return false;
  const previous=new Set(s.curseEconomy.market?.offers.map(o=>o.id)??[]);
  const price=x=>Math.ceil(x.price*(1+(s.w/CURSE_ECONOMY.visitEvery-1)*CURSE_ECONOMY.priceScalePerVisit)-1e-7);
  function available(pool,n){
    const filtered=pool.filter(a=>!previous.has(a.id));
    return draw(s,filtered.length>=n?filtered:pool,n);
  }
  const offers=[
    ...available(ABYSS_ARTIFACTS,CURSE_ECONOMY.artifactOffers).map(x=>({type:"artifact",id:x.id,price:price(x)})),
    ...available(CURSED_TOWER_BOOSTS,CURSE_ECONOMY.towerOffers).map(x=>({type:"tower",id:x.id,price:price(x)})),
  ];
  // Use the same visit lifetime as the existing travelling merchant.
  s.curseEconomy.market={wave:s.w,until:s.merchant?.wave===s.w?s.merchant.until:s.elapsed+CURSE_ECONOMY.visitSeconds,offers,bought:list(s.n,()=>[])};
  return true;
}
function marketOffer(s,i,m,type,id){
  if(!live(s,i))return null;
  const market=s.curseEconomy.market;
  if(!market||market.wave!==m.wave||market.until<=s.elapsed||market.bought[i].includes(id))return null;
  const offer=market.offers.find(x=>x.id===id&&x.type===type);
  if(!offer)return null;
  const price=merchantTalentPrice(s,i,offer);
  return s.gold[i]>=price?{...offer,price}:null;
}
export function buyAbyssArtifact(s,i,m){
  const offer=marketOffer(s,i,m,"artifact",m.id);
  if(!offer)return false;
  const p=s.curseEconomy.players[i];
  if(!lookup(ABYSS_ARTIFACTS,offer.id)||p.artifacts.length>=CURSE_ECONOMY.artifactLimit||p.artifacts.includes(offer.id))return false;
  if(offer.id==="book"&&(!lookup(ABYSS_KNOWLEDGE,m.param)||!s.curse?.spells?.players?.[i]?.normal?.some(x=>x?.id===m.spellId)))return false;
  spendGold(s,i,offer.price);
  p.artifacts.push(offer.id);
  if(offer.id==="book"){p.knowledge=m.param;p.knowledgeSpell=m.spellId;}
  s.curseEconomy.market.bought[i].push(offer.id);
  invalidate(s);
  return true;
}
export function buyCursedTowerBoost(s,i,m){
  const offer=marketOffer(s,i,m,"tower",m.boost);
  if(!offer||!Number.isInteger(m.id))return false;
  const t=s.built[m.id];
  if(!t||t.i!==i||!t.power||t.k>=7||t.curseBoost||
    !lookup(CURSED_TOWER_BOOSTS,m.boost)||(m.boost==="magic"&&!magicTowers.includes(t.k))||(m.uid!=null&&m.uid!==t.uid))return false;
  spendGold(s,i,offer.price);
  t.curseBoost=offer.id;
  s.curseEconomy.market.bought[i].push(offer.id);
  invalidate(s);
  return true;
}
export function offerAbyssDeal(s){
  if(!enabled(s)||s.phase!=="prep"||!CURSE_ECONOMY.dealWaves.includes(s.w)||s.curseEconomy.dealEvents.includes(s.w))return false;
  const available=ABYSS_DEALS.filter(d=>d.id!==s.curseEconomy.deal?.id && (d.team?!s.curseEconomy.teamDeals[d.id]:s.curseEconomy.players.some((p,i)=>online(s,i)&&!p.deals[d.id])));
  if(!available.length)return false;
  const def=draw(s,available,1)[0];
  s.curseEconomy.dealEvents.push(s.w);
  s.curseEconomy.deal={event:s.w,wave:s.w,id:def.id,team:def.team,deadline:s.elapsed+CURSE_ECONOMY.dealSeconds,
    eligible:list(s.n,i=>online(s,i)&&(!def.team?!s.curseEconomy.players[i].deals[def.id]:true)),
    votes:list(s.n,()=>null),applied:[],status:"pending"};
  if(!s.curseEconomy.deal.eligible.some(Boolean))s.curseEconomy.deal.status="rejected";
  return true;
}
export const curseDealPending=s=>enabled(s)&&s.curseEconomy.deal?.status==="pending";
function applyPersonal(s,i,d){
  const p=s.curseEconomy.players[i];
  if(p.deals[d.id])return false;
  if(d.id==="gold"){
    const price=Math.max(1,Math.ceil(s.gold[i]*d.cost));
    if(s.gold[i]<price)return false;
    spendGold(s,i,price);
  }
  if(d.id==="crystal"){if(s.crystals[i]<d.cost)return false;s.crystals[i]-=d.cost;}
  if(d.id==="construction")p.constructionUid=s.nextTower??Math.max(0,...Object.values(s.built).map(t=>t.uid??0));
  p.deals[d.id]=true;invalidate(s);return true;
}
function applyTeam(s,d){
  if(d.id!=="throne"||s.hp<=0||s.maxHp<=1||s.curseEconomy.teamDeals[d.id])return false;
  const sacrifice=Math.max(1,Math.floor(s.maxHp*d.cost));
  s.maxHp=Math.max(1,s.maxHp-sacrifice);
  s.hp=Math.max(1,Math.min(s.maxHp,s.hp-sacrifice));
  s.curseEconomy.teamDeals[d.id]=true;
  invalidate(s);return true;
}
function resolveDeal(s){
  const event=s.curseEconomy.deal,d=lookup(ABYSS_DEALS,event.id);
  const active=event.eligible.map((x,i)=>x?i:-1).filter(i=>i>=0);
  if(event.team){
    // A participant leaving does not count as a yes, and cannot force a shared sacrifice.
    if(active.some(i=>event.votes[i]===false||!online(s,i))){event.status="rejected";return true;}
    if(active.length&&active.every(i=>event.votes[i]===true)){
      if(applyTeam(s,d)){event.applied=[...active];event.status="accepted";}
      else event.status="rejected";
      return true;
    }
  }else if(active.every(i=>event.votes[i]!==null)){
    event.status=event.applied.length?"accepted":"rejected";
    return true;
  }
  return false;
}
export function voteAbyssDeal(s,i,m){
  if(!live(s,i)||!curseDealPending(s))return false;
  const event=s.curseEconomy.deal,d=lookup(ABYSS_DEALS,event.id);
  if(event.event!==m.event||event.deadline<=s.elapsed||!event.eligible[i]||event.votes[i]!==null||typeof m.yes!=="boolean")return false;
  if(m.yes&&!d.team){if(!applyPersonal(s,i,d))return false;event.applied.push(i);}
  event.votes[i]=m.yes;
  resolveDeal(s);
  return true;
}
export function tickCurseEconomy(s,clock=s.elapsed){
  if(!enabled(s))return;
  for(let i=0;i<s.n;i++){
    const p=s.curseEconomy.players[i];
    settleSpin(s,i,clock);
    if(p.buffUntil&&p.buffUntil<=clock){p.buffUntil=0;invalidate(s);}
    if(p.penaltyUntil&&p.penaltyUntil<=clock){p.penaltyUntil=0;invalidate(s);}
  }
  if(curseDealPending(s)){
    const event=s.curseEconomy.deal;
    for(let i=0;i<s.n;i++)if(event.eligible[i]&&event.votes[i]===null&&(!online(s,i)||event.deadline<=clock))event.votes[i]=false;
    resolveDeal(s);
    if(event.status==="pending"&&event.deadline<=clock)event.status=event.applied.length?"accepted":"rejected";
  }
}
export function curseEconomyCommand(s,i,m){
  switch(m.op){
    case "curseSpin":return spinCurseCasino(s,i,m);
    case "abyssArtifact":return buyAbyssArtifact(s,i,m);
    case "curseTower":return buyCursedTowerBoost(s,i,m);
    case "abyssDealVote":return voteAbyssDeal(s,i,m);
    default:return false;
  }
}
