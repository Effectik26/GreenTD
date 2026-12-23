import { perks } from "./progression.mjs";
// Data shared with the browser; all purchases and rolls are still host-side.
export const CURSE_CASINO = Object.freeze({
  price: 5, cooldown: 5, animationSeconds: 2.8,
  results: Object.freeze([
    {id:"gold",name:"Золото",description:"+180 золота",weight:30,value:180,icon:"◈"},
    {id:"jackpot",name:"Большой куш",description:"+550 золота",weight:15,value:550,icon:"♛"},
    {id:"tower",name:"Печать силы",description:"+25% урона и скорости атак ваших башен на 30 сек.",weight:20,value:.25,seconds:30,icon:"⚔"},
    {id:"cooldowns",name:"Осколок времени",description:"−25% оставшихся перезарядок обычных заклинаний (кроме Искажения времени)",weight:10,value:.75,icon:"◷"},
    {id:"crystal",name:"Кристалл фарта",description:"+1 кристалл фарта",weight:10,value:1,icon:"◆"},
    {id:"goldLoss",name:"Цена жадности",description:"−20% текущего золота",weight:10,value:.2,icon:"☠"},
    {id:"penalty",name:"Личное проклятие",description:"−20% урона только ваших башен на 30 сек.",weight:5,value:.2,seconds:30,icon:"☽"},
  ]),
});
export const ABYSS_ARTIFACTS = Object.freeze([
  {id:"accelerator",name:"Кристалл ускорения",description:"−10% перезарядки обычных заклинаний",price:145,icon:"◷",cooldown:.9},
  {id:"heart",name:"Сердце Бездны",description:"+20% урона заклинаний",price:175,icon:"♥",damage:1.2},
  {id:"hourglass",name:"Песочные часы",description:"+15% длительности обычных заклинаний",price:145,icon:"⌛",duration:1.15},
  {id:"sphere",name:"Сфера разрушения",description:"+20% радиуса атакующих обычных заклинаний",price:160,icon:"◉",radius:1.2},
  {id:"purity",name:"Талисман очищения",description:"−30% длительности отключения ваших башен",price:135,icon:"✧",disableDuration:.7},
  {id:"coin",name:"Монета хаоса",description:"+10% золота за обычных убитых противников",price:150,icon:"◈",killGold:1.1},
  {id:"book",name:"Книга запретных знаний",description:"Улучшает выбранный параметр выбранного обычного заклинания: урон, радиус, длительность или перезарядку",price:220,icon:"▤"},
  {id:"seal",name:"Печать защитника",description:"+20% эффективности обычных защитных заклинаний",price:155,icon:"✚",protection:1.2},
]);
export const ABYSS_KNOWLEDGE = Object.freeze([
  {id:"damage",name:"Урон +10%",value:1.1},
  {id:"radius",name:"Радиус +10%",value:1.1},
  {id:"duration",name:"Длительность +10%",value:1.1},
  {id:"cooldown",name:"Перезарядка −10%",value:.9},
]);
export const CURSED_TOWER_BOOSTS = Object.freeze([
  {id:"ruin",name:"Кровавая мощь",description:"+50% урона · −20% скорости атаки",price:155,damage:1.5,rate:.8,icon:"✹"},
  {id:"hunger",name:"Ненасытность",description:"+40% скорости атаки · −15% дальности",price:145,rate:1.4,range:.85,icon:"ϟ"},
  {id:"horizon",name:"Зрение Бездны",description:"+30% дальности · −20% урона",price:145,range:1.3,damage:.8,icon:"◎"},
  {id:"magic",name:"Чёрное пламя",description:"+45% магического урона · +40% длительности отключения (только магические башни)",price:165,magic:1.45,disableDuration:1.4,icon:"✥"},
  {id:"crit",name:"Костяное жало",description:"+35% критического урона · −15% базового урона",price:140,critMult:1.35,damage:.85,icon:"✦"},
]);
export const ABYSS_DEALS = Object.freeze([
  {id:"gold",name:"Кровавое золото",description:"Отдать 15% текущего золота. Ваши башни получают +15% урона до конца матча.",team:false,cost:.15,damage:1.15},
  {id:"crystal",name:"Ускорение времени",description:"Отдать 2 кристалла фарта. −10% перезарядки обычных заклинаний до конца матча.",team:false,cost:2,cooldown:.9},
  {id:"construction",name:"Крепость обречённых",description:"Новые башни стоят на 20% дороже; уже построенные ваши башни получают +20% урона.",team:false,construction:1.2,damage:1.2},
  {id:"throne",name:"Клятва крови",description:"Пожертвовать 10% максимального здоровья трона. Урон всех башен +12% до конца матча. Нужно согласие всех.",team:true,cost:.1,damage:1.12},
]);
export const CURSE_ECONOMY = Object.freeze({
  artifactLimit:4,artifactOffers:3,towerOffers:2,priceScalePerVisit:.10,
  visitEvery:5,visitSeconds:40,dealWaves:[15,25],dealSeconds:30,
});
export const curseEconomyPlayer=(s,i)=>s.mode==="curse"?s.curseEconomy?.players?.[i]:undefined;
export const curseConstructionFactor=(s,i)=>{
  const p=curseEconomyPlayer(s,i);
  return p?.deals?.construction?ABYSS_DEALS.find(x=>x.id==="construction").construction:1;
};
export const curseKillGoldFactor=(s,i)=>{
  const p=curseEconomyPlayer(s,i);
  return p?.artifacts?.includes("coin")?ABYSS_ARTIFACTS.find(x=>x.id==="coin").killGold:1;
};
export function curseSpellModifiers(s,i,spellId) {
  const p=curseEconomyPlayer(s,i);
  const out={cooldown:1,damage:1,duration:1,radius:1,protection:1};
  if(s.mode==="curse"){
    const b=perks(s.talents?.[i],"curse");
    out.cooldown*=1-(b.spellCooldown||0)/100;
    out.damage*=1+(b.spellDamage||0)/100;
    if(spellId!=="chain")out.radius*=1+(b.spellRadius||0)/100;
  }
  if(!p)return out;
  for(const a of ABYSS_ARTIFACTS){
    if(!p.artifacts.includes(a.id))continue;
    for(const k of Object.keys(out))out[k]*=a[k]??1;
  }
  const knowledge=ABYSS_KNOWLEDGE.find(x=>x.id===p.knowledge);
  if(p.artifacts.includes("book")&&knowledge&&spellId===p.knowledgeSpell)out[knowledge.id]*=knowledge.value;
  if(p.deals.crystal)out.cooldown*=ABYSS_DEALS.find(x=>x.id==="crystal").cooldown;
  out.cooldown=Math.max(.72,out.cooldown);
  return out;
}
export function curseEconomyModifiers(s,t) {
  const p=curseEconomyPlayer(s,t.i);
  const mods={damage:1,magic:1,rate:1,range:1,critMult:1,disableDuration:1};
  if(!p)return mods;
  const now=s.elapsed;
  if(p.buffUntil>now){mods.damage*=1.25;mods.rate*=1.25;}
  if(p.penaltyUntil>now)mods.damage*=.8;
  for(const d of ABYSS_DEALS)if(!d.team&&p.deals[d.id]&&(d.id!=="construction"||t.uid<=p.constructionUid))mods.damage*=d.damage??1;
  if(s.curseEconomy.teamDeals?.throne)mods.damage*=ABYSS_DEALS.find(x=>x.id==="throne").damage;
  if(p.artifacts.includes("purity"))mods.disableDuration*=ABYSS_ARTIFACTS.find(x=>x.id==="purity").disableDuration;
  const boost=CURSED_TOWER_BOOSTS.find(x=>x.id===t.curseBoost);
  if(boost)for(const k of Object.keys(mods))mods[k]*=boost[k]??1;
  mods.damage=Math.min(2.6,mods.damage);
  mods.disableDuration=Math.max(.6,Math.min(1.4,mods.disableDuration));
  return mods;
}
