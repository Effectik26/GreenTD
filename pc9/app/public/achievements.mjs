import { LAST_WAVE } from "./playtest.mjs";
// Achievements are earned from accepted authoritative, cumulative match receipts;
// claims are separate persistent transactions. Percent values in the reward
// definitions denote the total for the chain rank, never a repeated max reward.
import { curseAchievements } from "./curse-career.mjs";

const XP=1000,GEM=10000;
const safe=(x)=>Number.isSafeInteger(x)&&x>=0?x:0;
const plus=(a,b)=>Math.min(Number.MAX_SAFE_INTEGER,safe(a)+safe(b));
const tiers=["Бронзовая","Серебряная","Золотая","Эпическая","Легендарная"];
const roman=["I","II","III","IV","V"];
const xpRanks=[50,100,250,500,1000];
const emptyMods=Object.freeze({});
const makeReward=({xp=0,gems=0,mods={},title="",frame="",badge=""}={})=>
  Object.freeze({xp,gems,mods:Object.freeze({...mods}),title,frame,badge});

// Frozen v2 definition prefix retained exclusively for migration/grandfathering.
// Existing purchased bonuses stay independent of new skill points; old quest
// flags never cause a second reward. New legacy goals award only modest XP.
const oldTalents=[
 ["Оружейник", "npc",300,"Уничтожьте NPC",{damage:3},"combat"],
 ["Быстрые руки","normalRun",25,"Пройдите 25 волн за матч · обычная или выше",{speed:3},"progress"],
 ["Торговец","normalWins",1,"Победите · обычная или выше",{gold:5},"progress"],
 ["Искатель удачи","boss",20,"Уничтожьте боссов",{drop:10},"boss"],
 ["Быстрое обучение","waves",200,"Пройдите волны",{xp:15},"progress"],
 ["Дальнозоркость","hardReach",30,"Пройдите волны · сложная или выше",{range:5},"challenge"],
 ["Строитель","built",200,"Башни, простоявшие не менее 3 секунд в бою",{build:5},"construction"],
 ["Любимчик огра","spins",50,"Прокрутите казино огра",{items:15},"casino"],
 ["Меткий стрелок","npc",5000,"Уничтожьте NPC",{crit:3},"combat"],
 ["Барыга","hardWins",2,"Победите · сложная или выше",{discount:1},"challenge"],
 ["Охотник на великанов","boss",100,"Уничтожьте боссов",{giant:7},"boss"],
 ["Мастер модернизации","upgrades",300,"Улучшения башен, простоявших не менее 3 секунд в бою",{upgrade:5},"construction"],
 ["Казначей","earned",100000,"Заработайте золото без переводов",{start:30},"economy"],
 ["Алхимик","effects",100,"Получите усиления в казино",{duration:25},"casino"],
 ["Палач","siegeReach",35,"Пройдите волны · Осада",{execute:15},"challenge"],
 ["Фортуна","spins",300,"Прокрутите казино огра",{fortune:5},"casino"],
 ["Хранитель трона","perfectHard",1,"Победите без потери HP · сложная или выше",{guard:1},"challenge"],
 ["Владыка стихий","siegeWins",3,"Победите · Осада",{ward:20},"challenge"],
 ["Полководец","boss",300,"Уничтожьте боссов",{damage:5,speed:5},"boss"],
 ["Легенда Южных врат","siegeWins",10,"Победите · Осада",{gold:5,legacy:20},"challenge"],
].map(([name,key,goal,description,mods,category],i)=>Object.freeze({id:"legacy-"+(i+1),name,key,goal,description,mods:Object.freeze(mods),category,rank:1,chain:null,mode:"all",rarity:"Золотая",legacyIndex:i,reward:makeReward({xp:50+(Math.floor(i/5)*25)})}));

export const achievementCategories=Object.freeze([
 {id:"combat",name:"Боевые"},{id:"construction",name:"Строительство"},
 {id:"economy",name:"Экономика"},{id:"boss",name:"Боссы"},{id:"spell",name:"Заклинания"},
 {id:"casino",name:"Казино"},{id:"abyss",name:"Врата Бездны"},{id:"classic",name:"Классический режим"},
 {id:"curse",name:"Проклятие Бездны"},{id:"coop",name:"Кооператив"},{id:"challenge",name:"Особые испытания"},
 {id:"progress",name:"Прогресс"},
].map(Object.freeze));

const defineChain=(id,name,key,category,goals,description,{mode="all",bonuses=[],titles=[],frames=[],badge=false}={})=>
 goals.map((goal,i)=>Object.freeze({
  id:id+"-"+(i+1),chain:id,name:name+" "+roman[i],key,category,icon:category,mode,rank:i+1,
  rarity:tiers[i],goal,description:description+" · "+goal.toLocaleString("ru-RU"),
  reward:makeReward({xp:xpRanks[i],gems:0,mods:bonuses[i]??emptyMods,title:titles[i]??"",frame:frames[i]??"",badge:badge&&i===4?id:""})
 }));
const linear=(key,vals)=>vals.map(v=>({[key]:v}));
const chains=[
 ...defineChain("slayer","Истребитель","npc","combat",[1000,5000,15000,50000,100000],"Уничтожьте NPC",{bonuses:linear("damage",[.4,.8,1.2,1.6,2]),titles:["","","Охотник","","Истребитель"],badge:true}),
 ...defineChain("critical","Мастер критических ударов","critHits","combat",[500,2500,10000,25000,50000],"Успешные критические попадания башен",{bonuses:linear("critDamage",[.5,1,1.5,2,2.5]),badge:true}),
 ...defineChain("boss-hunter","Охотник на боссов","boss","boss",[10,50,100,250,500],"Уничтожьте боссов",{bonuses:linear("giant",[.6,1.2,1.8,2.4,3]),titles:["","","Гроза боссов","","Охотник на титанов"],badge:true}),
 ...defineChain("architect","Архитектор","built","construction",[100,500,1500,5000,10000],"Башни, простоявшие не менее 3 секунд в бою",{bonuses:linear("build",[.2,.4,.6,.8,1]),badge:true}),
 ...defineChain("archmage","Архимаг","spellCasts","spell",[100,500,1500,5000,10000],"Успешно примените заклинания",{mode:"curse",bonuses:linear("spellDamage",[.4,.8,1.2,1.6,2]),titles:["","","Маг","","Архимаг"],badge:true}),
 ...defineChain("abyss-conqueror","Покоритель Бездны","abyssClears","abyss",[5,15,30,75,150],"Успешно пройдите испытания Врат Бездны",{bonuses:linear("drop",[1,2,3,4,5]),titles:["","","Проводник Бездны","","Покоритель Врат"],badge:true}),
 ...defineChain("veteran","Ветеран осады","wins","progress",[5,15,30,75,150],"Победите в матчах",{titles:["Ветеран","","Защитник долины","","Герой осады"],frames:["","bronze","","sapphire","gold"],badge:true}),
 ...defineChain("chaos","Повелитель хаоса","curseWins","curse",[1,5,15,30,50],"Победы в режиме «Проклятие Бездны»",{mode:"curse",bonuses:linear("spellDamage",[.2,.4,.6,.8,1]),titles:["Погружённый","","Владыка хаоса","","Повелитель хаоса"],frames:["","amethyst","","ruby","gold"],badge:true}),
 ...defineChain("elite","Гроза элиты","eliteKills","combat",[10,50,250,1000,5000],"Уничтожьте элитных NPC",{badge:true}),
 ...defineChain("impact","Сокрушительная мощь","damageDealt","combat",[10000,100000,1000000,10000000,100000000],"Нанесите противникам фактический урон",{badge:true}),
 ...defineChain("upgrade","Мастер кузницы","upgrades","construction",[100,500,1500,5000,10000],"Улучшения башен, простоявших в бою",{badge:true}),
 ...defineChain("gold","Золотой дождь","earned","economy",[10000,50000,250000,1000000,5000000],"Заработайте золото без переводов",{badge:true}),
 ...defineChain("crystal","Кристаллы судьбы","luckEarned","economy",[20,100,500,2000,10000],"Заработайте кристаллы фарта",{badge:true}),
 ...defineChain("casino","Испытатель удачи","spins","casino",[20,100,500,1500,5000],"Прокрутите казино",{badge:true}),
 ...defineChain("waves","Убийца волн","waves","progress",[100,500,1000,5000,10000],"Пройдите обычные волны",{badge:true}),
 ...defineChain("classic-wins","Герой долины","classicWins","classic",[1,5,15,30,50],"Победы в классическом режиме",{mode:"classic",titles:["","","Щит долины","","Герой долины"],badge:true}),
 ...defineChain("coop","Братство защитников","coopWins","coop",[1,5,15,30,100],"Победы в кооперативе",{titles:["","","Верный союзник","","Братство защитников"],badge:true}),
 ...defineChain("clean","Ни одного прорыва","cleanWaveStreak","challenge",[10,20,30,35,40],"Пройдите подряд волны без достигших трона врагов",{badge:true}),
];
const curseRows=curseAchievements.map(x=>Object.freeze({
 id:"curse-legacy-"+x.id,name:x.name,key:null,curseId:x.id,goal:1,description:x.description,
 category:x.id==="brotherhood"?"coop":x.id==="ogre"?"casino":x.id==="titans"?"boss":"curse",
 icon:"curse",mode:"curse",rank:1,rarity:"Легендарная",chain:null,
 // Existing Curse achievements already automatically grant their cosmetics.
 reward:makeReward({title:x.title,frame:x.frame,badge:x.id})
}));
export const achievementDefinitions=Object.freeze([...oldTalents,...chains,...curseRows].filter(a=>
  !["siegeReach","siegeWins"].includes(a.key) &&
  (!["normalRun","hardReach","siegeReach","cleanWaveStreak"].includes(a.key)||a.goal<=LAST_WAVE)));
const byId=new Map(achievementDefinitions.map(x=>[x.id,x]));
const chainList=[...new Set(chains.map(x=>x.chain))];
const validIds=ids=>[...new Set(Array.isArray(ids)?ids.slice(0,achievementDefinitions.length*2).filter(x=>typeof x==="string"&&byId.has(x)):[])];
const legacyCount=x=>Math.min(20,safe(x));
export const achievementCareerTally=()=>({critHits:0,damageDealt:0,spellCasts:0,luckEarned:0,abyssClears:0,coopWins:0,coopMatches:0,cleanWaveStreak:0,curseEliteBonusKills:0});
export const achievementCounterKeys=Object.freeze(Object.keys(achievementCareerTally()));
// Old match receipts have no optional v3 counters. Preserve malformed values
// when present so validation rejects them rather than silently trusting them.
export function normalizeAchievementCareer(c){
 const out={...c};
 for(const k of achievementCounterKeys)if(out[k]===undefined)out[k]=0;
 return out;
}
const careerMax=new Set(["cleanWaveStreak"]);
const maxProfileKeys=new Set(["normalRun","hardReach","siegeReach"]);
function mergedStats(p){
 const keys=new Set([...Object.keys(p?.stats??{}),...Object.keys(p?.curseTalentStats??{})]);
 return Object.fromEntries([...keys].map(k=>[k,maxProfileKeys.has(k)?Math.max(safe(p.stats?.[k]),safe(p.curseTalentStats?.[k])):plus(p.stats?.[k],p.curseTalentStats?.[k])]));
}
const blank=()=>({version:1,legacyLearned:0,earned:[],claimed:[],inherited:[],recent:[],stats:{...achievementCareerTally(),normalKills:0,eliteKills:0}});
function readState(p){
 const raw=p?.achievements??{},a=blank();
 a.legacyLearned=legacyCount(raw.legacyLearned);
 a.earned=validIds(raw.earned);
 a.claimed=validIds(raw.claimed).filter(id=>a.earned.includes(id));
 a.inherited=validIds(raw.inherited).filter(id=>a.claimed.includes(id));
 a.recent=validIds(raw.recent).filter(id=>a.claimed.includes(id)).slice(-12);
 for(const k of Object.keys(a.stats))a.stats[k]=safe(raw.stats?.[k]);
 return a;
}
function sourceValue(p,a,row,totals){
 if(row.curseId)return Array.isArray(p?.curse?.achievements)&&p.curse.achievements.includes(row.curseId)?1:0;
 if(row.key==="curseWins")return safe(p?.curse?.wins);
 if(row.key==="classicWins")return safe(p?.stats?.wins);
 if(Object.hasOwn(a.stats,row.key))return a.stats[row.key];
 return safe(totals[row.key]);
}
function markEarned(p,a,totals,autoLegacy=false){
 const gained=[];
 for(const d of achievementDefinitions){
  const done=(d.legacyIndex!==undefined&&p.done?.[d.legacyIndex])||sourceValue(p,a,d,totals)>=d.goal;
  if(!done||a.earned.includes(d.id))continue;
  a.earned.push(d.id);
  // v2 quest flags were already recorded; inherited Curse cosmetics already
  // exist. Do not mint a second wallet reward for either on migration.
  if(d.curseId||(autoLegacy&&d.legacyIndex!==undefined)){
   a.claimed.push(d.id);
   if(autoLegacy)a.inherited.push(d.id);
   else{a.recent.push(d.id);a.recent=a.recent.slice(-12);gained.push(d.id);}
  }else gained.push(d.id);
 }
 return gained;
}
export function migrateAchievements(p,legacyLearned=0){
 const had=!!p.achievements;
 const a=readState(p);
 a.legacyLearned=Math.max(a.legacyLearned,legacyCount(p.migrationTree?.oldLearned),legacyCount(legacyLearned));
 if(!had){
   const c=p.last?.c;
   if(c&&p.receipts?.[p.last.id]===c.seq){
     // Only the retained last receipt can restore split kill totals or new
     // counters. Never estimate unknown historical damage/spins/criticals.
     a.stats.normalKills=Math.max(0,safe(c.normal)-safe(c.curseEliteBonusKills));a.stats.eliteKills=plus(c.elite,c.curseEliteBonusKills);
     for(const k of achievementCounterKeys)a.stats[k]=safe(c[k]);
   }
   // Old Curse sidecar retains exact per-party outcomes and the number of
   // mutated elites defeated. These may overlap the last receipt, so take a
   // conservative maximum rather than adding duplicate historical counters.
   const coops=[2,3,4].map(i=>p.curse?.records?.[i]);
   a.stats.coopMatches=Math.max(a.stats.coopMatches,coops.reduce((n,r)=>plus(n,r?.matches),0));
   a.stats.coopWins=Math.max(a.stats.coopWins,coops.reduce((n,r)=>plus(n,r?.wins),0));
   a.stats.eliteKills=Math.max(a.stats.eliteKills,safe(p.curse?.eliteKills));
 }
 const fresh=markEarned(p,a,mergedStats(p),!had);
 // Old purchased perks are retained by legacyLearned independently of any
 // claim. A corrupted old done flag cannot silently take away bought perks.
 for(let i=1;i<=a.legacyLearned;i++){
  const id="legacy-"+i;if(!a.earned.includes(id))a.earned.push(id);if(!a.claimed.includes(id))a.claimed.push(id);if(!a.inherited.includes(id))a.inherited.push(id);
 }
 p.achievements=a;
 return fresh;
}
export function applyAchievementReceipt(p,{c,prev,first,mode="classic",party,curse,profileStats}){
 // Called only from applyReceipt after its monotone sequence/replay guard.
 // Every receipt is cumulative; only nonnegative deltas are added here.
 if(!p.achievements)migrateAchievements(p,0);
 const a=readState(p);
 for(const k of achievementCounterKeys){
   const now=safe(c?.[k]),before=safe(prev?.[k]);
   a.stats[k]=careerMax.has(k)?Math.max(a.stats[k],now):plus(a.stats[k],Math.max(0,now-before));
 }
 const bonusElite=Math.max(0,safe(c.curseEliteBonusKills)-safe(prev?.curseEliteBonusKills));
 a.stats.normalKills=plus(a.stats.normalKills,Math.max(0,safe(c.normal)-safe(prev?.normal)-bonusElite));
 a.stats.eliteKills=plus(a.stats.eliteKills,plus(Math.max(0,safe(c.elite)-safe(prev?.elite)),bonusElite));
 const fresh=markEarned(p,a,profileStats??mergedStats(p));
 p.achievements=a;
 return fresh;
}
export function achievementRows(p){
 const a=readState(p),totals=mergedStats(p);
 return achievementDefinitions.map(d=>{
  const current=sourceValue(p,a,d,totals),earned=a.earned.includes(d.id)||current>=d.goal||Boolean(p.done?.[d.legacyIndex]);
  const inherited=a.inherited.includes(d.id),purchased=d.legacyIndex!==undefined&&d.legacyIndex<a.legacyLearned;
  const reward=inherited&&d.legacyIndex!==undefined?makeReward({mods:purchased?d.mods:{}}):d.reward;
  return {...d,reward,icon:d.icon??d.category,current:earned?Math.max(current,d.goal):current,
   earned,claimed:a.claimed.includes(d.id)||(d.curseId&&earned)||false,inherited};
 });
}
// Canonical network payload contains claim IDs, not client-provided bonus
// values. A multi-rank chain must carry its contiguous prefix; this prevents a
// malformed high rank from silently granting a final-tier bonus.
function canonicalClaims(ids){
 const asserted=new Set(validIds(ids)),out=[];
 for(const d of achievementDefinitions){
  if(!asserted.has(d.id))continue;
  if(d.chain){
   let valid=true;
   for(let i=1;i<d.rank;i++)if(!asserted.has(d.chain+"-"+i)){valid=false;break;}
   if(!valid)continue;
  }
  out.push(d.id);
 }
 return out;
}
export function achievementLoadout(input){
 const raw=input?.achievements&&typeof input.achievements==="object"?input.achievements:input??{};
 const fromProfile=Array.isArray(raw.claimed);
 const earned=new Set(validIds(raw.earned));
 const ids=fromProfile?validIds(raw.claimed).filter(id=>earned.has(id)):raw.claims;
 return {claims:canonicalClaims(ids),legacyLearned:legacyCount(raw.legacyLearned)};
}
export function permanentBonusMods(input){
 const {claims,legacyLearned}=achievementLoadout(input),out={};
 const add=(mods)=>{for(const [key,val] of Object.entries(mods))out[key]=(out[key]??0)+val;};
 for(let i=0;i<legacyLearned;i++)add(oldTalents[i].mods);
 for(const chain of chainList){
  const highest=achievementDefinitions.filter(d=>d.chain===chain&&claims.includes(d.id)).at(-1);
  if(highest)add(highest.reward.mods);
 }
 for(const k of Object.keys(out))out[k]=Math.round(out[k]*1000)/1000;
 return out;
}
export const achievementBonuses=p=>permanentBonusMods(achievementLoadout(p));
export function achievementSummary(p){
 const rows=achievementRows(p),a=readState(p),claimed=rows.filter(r=>r.claimed),earned=rows.filter(r=>r.earned);
 const uniq=xs=>[...new Set(xs.filter(Boolean))];
 return {earned:earned.length,claimed:claimed.length,total:rows.length,claimable:earned.length-claimed.length,
  titles:uniq(claimed.map(r=>r.reward.title)),frames:uniq(claimed.map(r=>r.reward.frame)),
  badges:uniq(claimed.map(r=>r.reward.badge)),recent:a.recent.map(id=>byId.get(id)).filter(Boolean),
  mods:achievementBonuses(p),stats:{...mergedStats(p),...a.stats,classicWins:safe(p.stats?.wins),curseWins:safe(p.curse?.wins)}};
}
export function claimAchievementRewards(p, ids, cap=Number.MAX_SAFE_INTEGER){
 if(!p.achievements||(!Array.isArray(ids)&&ids!=="all")||!Number.isFinite(cap)||cap<0)return false;
 const a=readState(p),rows=achievementRows(p),eligible=new Set(rows.filter(r=>r.earned&&!r.claimed).map(r=>r.id));
 const wanted=new Set(ids==="all"?eligible:validIds(ids));
 // Claiming rank N may also collect its earned, not-yet-collected lower ranks
 // in the same transaction. A double-click/replay cannot grant them again.
 for(const id of [...wanted]){
  const d=byId.get(id);
  if(d?.chain&&eligible.has(id))for(let i=1;i<d.rank;i++)wanted.add(d.chain+"-"+i);
 }
 let changed=false;
 for(const d of achievementDefinitions){
  if(!wanted.has(d.id)||!eligible.has(d.id)||a.claimed.includes(d.id))continue;
  if(d.chain&&Array.from({length:d.rank-1},(_,i)=>d.chain+"-"+(i+1)).some(id=>!a.claimed.includes(id)))continue;
  a.earned.push(...(a.earned.includes(d.id)?[]:[d.id]));a.claimed.push(d.id);a.recent.push(d.id);changed=true;
  p.xp=Math.min(cap,plus(p.xp,d.reward.xp*XP));
  p.gems=plus(p.gems,d.reward.gems*GEM);
 }
 if(changed){a.recent=a.recent.slice(-12);p.achievements=a;}
 return changed;
}
