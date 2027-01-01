import { validPlayMode, allowedMap, waveCap, MAX_LEVEL } from "./playtest.mjs";
import { merchantMaxXp } from "./merchant-config.mjs";
import { abyssMaxXp } from "./abyss-config.mjs";
import { CURSE_MODE, curseCareer, validCurseCareer, applyCurseCareer } from "./curse-career.mjs";
import { CURSE_RULES } from "./curse-config.mjs";
import {TREE_MAX_POINTS,treePoints,canonicalRanks,validateRanks,treeBonuses,createTree,readTree,talentEdit} from "./talent-tree.mjs";
import {achievementCareerTally,normalizeAchievementCareer,migrateAchievements,applyAchievementReceipt,claimAchievementRewards,achievementLoadout,permanentBonusMods} from "./achievements.mjs";
export {TREE_MAX_POINTS,treePoints} from "./talent-tree.mjs";

// Profile balance. XP in thousandths, permanent crystals in ten-thousandths.
export const MAX = MAX_LEVEL,
  LEGACY_MAX = 60,
  STEP = 3,
  XP = 1000,
  GEM = 10000,
  milestone = 10;
export const PROFILE_VERSION = 3;
export const cost = (L) => L < 30 ? 300 + 80 * (L - 1) + 3 * (L - 1) ** 2 : 5143 + 35 * (L-30);
export const chapters = ["Становление защитника","Опытный защитник","Путь полководца","Путь легенды"];
export const executeThreshold = .20;
export const commissioningSeconds = 3;
export const difficultyRate = { easy: 0.5, normal: 1, hard: 1.5, siege: 2.5 };
export const elite = (u) => u.k === 8;
export const rewards = {
  normal: [1, 0.02],
  elite: [5, 0.1],
  boss: [25, 1],
  waves: [15, 0.25],
  milestones: [100, 2],
  wins: [500, 10],
};
export const ranks = [
  [1, "Новобранец"],
  [7, "Защитник"],
  [13, "Ветеран"],
  [19, "Полководец"],
  [25, "Герой"],
  [30, "Маршал"],
  [36, "Хранитель"],
  [42, "Повелитель"],
  [48, "Владыка"],
  [50, "Легенда Южных врат"],
];
export const talents = [
  ["Оружейник", 10, "npc", 300, "Убить NPC", { damage: 3 }],
  [
    "Быстрые руки",
    15,
    "normalRun",
    25,
    "Волны за матч · обычная или выше",
    { speed: 3 },
  ],
  ["Торговец", 20, "normalWins", 1, "Победы · обычная или выше", { gold: 5 }],
  ["Искатель удачи", 30, "boss", 20, "Убить боссов", { drop: 10 }],
  [
    "Быстрое обучение",
    40,
    "waves",
    200,
    "Пройти волн за всё время",
    { xp: 15 },
  ],
  [
    "Дальнозоркость",
    50,
    "hardReach",
    30,
    "Пройти волн · сложная или выше",
    { range: 5 },
  ],
  ["Строитель",65,"built",200,`Башни в бою от ${commissioningSeconds} секунд`,{build:5}],
  ["Любимчик огра",80,"spins",50,"Прокрутки казино огра",{items:15}],
  ["Меткий стрелок",100,"npc",5000,"Убить NPC",{crit:3}],
  ["Барыга",125,"hardWins",2,"Победы · сложная или выше",{discount:1}],
  ["Охотник на великанов",150,"boss",100,"Убить боссов",{giant:7}],
  ["Мастер модернизации",175,"upgrades",300,`Улучшения в бою от ${commissioningSeconds} секунд`,{upgrade:5}],
  ["Казначей",200,"earned",100000,"Заработать золото без переводов",{start:30}],
  ["Алхимик",225,"effects",100,"Получить усиления в казино",{duration:25}],
  ["Палач",250,"siegeReach",35,"Пройти волн · Осада",{execute:15}],
  ["Фортуна",300,"spins",300,"Прокрутки казино огра",{fortune:5}],
  ["Хранитель трона",350,"perfectHard",1,"Победа без потерь HP · сложная или выше",{guard:1}],
  ["Владыка стихий",400,"siegeWins",3,"Победы · Осада",{ward:20}],
  ["Полководец",450,"boss",300,"Убить боссов",{damage:5,speed:5}],
  ["Легенда Южных врат",500,"siegeWins",10,"Победы · Осада",{gold:5,legacy:20}],
].map(([name, price, key, goal, quest, mods], i) => ({
  name,
  price,
  key,
  goal,
  quest,
  mods,
  level: STEP * (i + 1),
}));

const bonuses = [{}],
  thresholds = [0];
for (const t of talents) {
  const row = { ...bonuses.at(-1) };
  for (const [k, v] of Object.entries(t.mods)) row[k] = (row[k] || 0) + v;
  bonuses.push(Object.freeze(row));
}
for (let l = 1; l < LEGACY_MAX; l++) thresholds.push(thresholds.at(-1) + cost(l) * XP);
export const cap = thresholds[MAX-1], legacyCap=thresholds.at(-1);
const legacyLevel=xp=>Math.max(1,thresholds.findLastIndex(x=>x<=xp)+1);
const legacyRank=(n,xp=legacyCap)=>Number.isInteger(n)&&n>=0&&n<=Math.min(talents.length,Math.floor(legacyLevel(xp)/STEP))?n:0;
const perkMemo=new WeakMap();
export function perks(n,mode="classic"){
  if(Number.isInteger(n))return bonuses[n]||bonuses[0];
  if(!n||typeof n!=="object")return bonuses[0];
  const old=perkMemo.get(n)?.[mode];if(old)return old;
  // Numeric and old fixture loadouts still resolve the exact approved legacy
  // prefix. New real profiles have an independently validated rank map.
  if(!Object.hasOwn(n,"ranks")&&!Object.hasOwn(n,"achievements"))return bonuses[legacyRank(n.learned,n.xp)]||bonuses[0];
  const out={...treeBonuses(n.labRanks??canonicalRanks(n.ranks,gauge(n.xp).points),mode,!!n.labRanks)};
  const permanent=achievementLoadout(n.achievements);permanent.legacyLearned=legacyRank(permanent.legacyLearned,n.xp);
  for(const [k,v] of Object.entries(permanentBonusMods(permanent)))out[k]=(out[k]||0)+v;
  // A legacy percentage bonus does not grant additional copies of capstones.
  for(const k of ["destroyer","timeLord","guardian","lowHp"])if(out[k])out[k]=1;
  const frozen=Object.freeze(out),memo=perkMemo.get(n)||{};
  memo[mode]=frozen;perkMemo.set(n,memo);
  return frozen;
}
export const factor = (n, k,mode="classic") => (100 + (perks(n,mode)[k] || 0)) / 100;
export function towerPrice(n, base, action = "build") {
  return Math.max(1, Math.round(base * (100 - (perks(n)[action] || 0)) / 100));
}
export function personal(n, weather, key) {
  const value = weather?.[key] ?? 1;
  return value < 1 && key !== "health" ? value + (1-value)*(perks(n).ward || 0)/100 : value;
}
export function gauge(xp) {
  const safe=Number.isFinite(xp)?Math.max(0,xp):0;
  const level=Math.min(MAX,legacyLevel(safe)),need=level===MAX?0:cost(level);
  const have=need?(safe-thresholds[level-1])/XP:0;
  return {level,need,have,percent:need?100*have/need:100,points:treePoints(level),rank:ranks.findLastIndex(([l])=>level>=l)};
}
export function loadout(input) {
  // Preserve legacy XP above the displayed level-50 cap.
  const xp=Number.isSafeInteger(input?.xp)&&input.xp>=0?Math.min(legacyCap,input.xp):0;
  const src=input?.talentTree?.ranks??input?.ranks;
  if(!input||(!Object.hasOwn(input,"ranks")&&!Object.hasOwn(input,"talentTree")&&!Object.hasOwn(input,"achievements")))
    return {xp,learned:legacyRank(input?.learned,xp)};
  const achievements=achievementLoadout(input?.stats?input:(input.achievements??input));
  achievements.legacyLearned=legacyRank(achievements.legacyLearned,xp);
  return {xp,learned:0,ranks:canonicalRanks(src,gauge(xp).points),achievements};
}
const canonicalReceiptTalent=n=>Number.isInteger(n)?n>=0&&n<=talents.length?n:null:
  n&&typeof n==="object"&&!Array.isArray(n)&&Number.isSafeInteger(n.xp)&&n.xp>=0&&n.xp<=legacyCap&&
  (Object.hasOwn(n,"ranks")?validateRanks(n.ranks,gauge(n.xp).points):Number.isInteger(n.learned)&&legacyRank(n.learned,n.xp)===n.learned)
  ?loadout(n):null;
export function award(c, d, n, mode = "classic") {
  let base = 0,
    gems = 0;
  for (const [key, [x, g]] of Object.entries(rewards)) {
    const v = key === "milestones" ? Math.floor(c.waves / milestone) : c[key];
    base += x * v;
    gems += Math.round(g * GEM) * v;
  }
  const rate = difficultyRate[d],
    extra = (perks(n,mode).xp || 0) + (perks(n,mode).legacy || 0);
  const abyssXp = c.abyssXp ?? 0, merchantXp=c.merchantXp ?? 0;
  return {
    base,
    rate,
    extra,
    ...(abyssXp ? { abyssXp } : {}),
    ...(merchantXp ? { merchantXp } : {}),
    ...(mode === CURSE_MODE ? { modeRate:CURSE_RULES.profileXp } : {}),
    xp: (Math.round(base * rate * (1 + extra/100) * XP) + (abyssXp + merchantXp) * XP) * (mode === CURSE_MODE ? CURSE_RULES.profileXp : 1),
    gems: Math.round(gems * rate * factor(n,"legacy",mode)),
  };
}
export const tally = () => ({
  seq: 0, abyssXp: 0, merchantXp: 0, built: 0, upgrades: 0, effects: 0, earned: 0, perfect: 0,
  normal: 0,
  elite: 0,
  boss: 0,
  waves: 0,
  reach: 0,
  spins: 0,
  wins: 0,
  losses: 0,
  seconds: 0,
  ...achievementCareerTally(),
});
const emptyCareerStats=()=>({
  matches: 0,
  built: 0, upgrades: 0, earned: 0, effects: 0, perfect: 0, perfectHard: 0,
  easyVictories: 0, normalVictories: 0, hardVictories: 0, siegeVictories: 0,
  npc: 0,
  boss: 0,
  waves: 0,
  spins: 0,
  seconds: 0,
  wins: 0,
  losses: 0,
  normalRun: 0,
  normalWins: 0,
  hardReach: 0,
  hardWins: 0,
  siegeReach: 0,
  siegeWins: 0,
});
function baseProfile(id,name,version=PROFILE_VERSION){
  return {version,id,name,xp:0,gems:0,learned:0,stats:emptyCareerStats(),records:{},
    done:talents.map(()=>false),receipts:{},last:null};
}
export function createProfile(id,name){
  const p=baseProfile(id,name);
  p.talentTree=createTree();
  migrateAchievements(p,0);
  return p;
}
// Retained for exact legacy currency refund only; no linear purchases remain.
export const refund=(p)=>talents.slice(0,p.learned).reduce((v,t)=>v+t.price,0);
export function lock(p,i){
  if(p?.version===PROFILE_VERSION)return "Выберите талант в новом древе";
  const t=talents[i],level=legacyLevel(p.xp);
  if(i<p.learned)return "Изучен";
  if(i!==p.learned||!t)return "Сначала изучите предыдущий талант";
  if(level<t.level)return "Требуется уровень "+t.level;
  if(!p.done[i])return "Завершите испытание";
  if(Math.floor(level/STEP)<=p.learned)return "Нет свободных очков";
  if(p.gems<t.price*GEM)return "Нужны кристаллы уникальности";
  return "";
}
export function edit(p,op,arg){
  if(typeof op!=="string")return false;
  if(op.startsWith("tree"))return talentEdit(p,op,arg,gauge(p.xp).points);
  if(op==="achievementClaim")return claimAchievementRewards(p,arg,cap);
  if(op==="name"&&typeof arg==="string"&&/^[а-яёa-z0-9 _-]{1,16}$/i.test(arg)&&arg.trim()){p.name=arg.trim();return true;}
  return false;
}
// Quest counters are shared across modes, while the legacy career table and
// classic map records remain strictly classic. Maxima are merged by max, not sum.
const maxima=new Set(["normalRun","hardReach","siegeReach"]);
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
function creditStats(st,c,prev,d,first){
  const delta=k=>count(c[k])-count(prev[k]);
  if(first)st.matches++;
  st.npc+=delta("normal")+delta("elite");
  st[d+"Victories"]+=delta("wins");
  if(d==="hard"||d==="siege")st.perfectHard+=delta("perfect");
  for(const k of ["waves","spins","boss","seconds","wins","losses","built","upgrades","earned","effects","perfect"])st[k]+=delta(k);
  if(d!=="easy"){st.normalRun=Math.max(st.normalRun,count(c.waves));st.normalWins+=delta("wins");}
  if(d==="hard"||d==="siege"){st.hardReach=Math.max(st.hardReach,count(c.waves));st.hardWins+=delta("wins");}
  if(d==="siege"){st.siegeReach=Math.max(st.siegeReach,count(c.waves));st.siegeWins+=delta("wins");}
}
export function profileStats(p){
  const out=emptyCareerStats();
  for(const k of Object.keys(out)){
    const a=count(p?.stats?.[k]),b=count(p?.curseTalentStats?.[k]);
    out[k]=maxima.has(k)?Math.max(a,b):Math.min(Number.MAX_SAFE_INTEGER,a+b);
  }
  return out;
}
// Old builds discarded quest data from Curse receipts. Recover the latest
// still-retained authoritative receipt, and exact aggregate match outcomes and
// boss kills from the existing sidecar. Do not invent older NPC/upgrade totals
// or infer difficulty-specific achievements from unspecified results.
export function ensureCurseTalentStats(p){
  if(p.curseTalentStats!=null){
    const safe=emptyCareerStats();
    for(const k of Object.keys(safe))safe[k]=count(p.curseTalentStats?.[k]);
    p.curseTalentStats=safe;
  }else if(p.curse || p.last?.mode===CURSE_MODE){
    const st=emptyCareerStats(),last=p.last,raw=last?.c;
    if(last?.mode===CURSE_MODE && Object.hasOwn(difficultyRate,last.d) &&
       raw && p.receipts?.[last.id]===raw.seq &&
       Object.keys(tally()).every(k=>Number.isSafeInteger(raw[k]??0)&&(raw[k]??0)>=0&&(raw[k]??0)<=(k==="damageDealt"?1e10:1e7))){
      creditStats(st,{...tally(),...raw},tally(),last.d,true);
    }
    for(const k of ["matches","wins","losses"])st[k]=Math.max(st[k],count(p.curse?.[k]));
    st.boss=Math.max(st.boss,count(p.curse?.bossKills));
    p.curseTalentStats=st;
  }
  const total=profileStats(p);
  talents.forEach(({key,goal},i)=>{if(total[key]>=goal)p.done[i]=true;});
}
// A match UUID + monotonically increasing event counter identifies the cumulative
// receipt. Missing snapshots are harmless, and closed matches cannot be replayed.
export function applyReceipt(p, { id, map, d, n, c, mode = "classic", party, curse }) {
  const cursed = mode === CURSE_MODE;
  n=canonicalReceiptTalent(n);
  if (
    !validPlayMode(mode) || !allowedMap(map) ||
    typeof id !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(id) ||
    !Object.keys(difficultyRate).includes(d) ||
    !c ||
    n === null ||
    !Number.isInteger(c.seq) ||
    (p.receipts[id] || 0) >= c.seq
  )
    return;
  const first = !p.receipts[id];
  if (
    !first &&
    (p.last?.id !== id ||
      p.last.end ||
      p.last.d !== d ||
      p.last.map !== map ||
      JSON.stringify(canonicalReceiptTalent(p.last.n)) !== JSON.stringify(n) ||
      (p.last.mode ?? "classic") !== mode ||
      (cursed && p.last.party !== party))
  )
    return;
  // Existing profiles and pre-feature receipts have no optional-challenge XP.
  c = normalizeAchievementCareer({ ...c, abyssXp: c.abyssXp ?? 0, merchantXp: c.merchantXp ?? 0 });
  const prev = first ? tally() : normalizeAchievementCareer({ ...p.last.c, abyssXp: p.last.c.abyssXp ?? 0, merchantXp: p.last.c.merchantXp ?? 0 });
  if (
    Object.keys(prev).some(
      (k) => !Number.isSafeInteger(c[k]) || c[k] < prev[k] || c[k] > (k==="damageDealt"?1e10:1e7),
    ) ||
    c.cleanWaveStreak>waveCap(mode) || c.coopMatches>1 || c.coopWins>1 || c.coopWins>c.wins || c.abyssClears>3 || c.curseEliteBonusKills>c.normal ||
    c.abyssXp > abyssMaxXp ||
    c.merchantXp > merchantMaxXp ||
    c.waves > c.reach ||
    c.reach > waveCap(mode) ||
    c.perfect > c.wins || c.wins + c.losses > 1 ||
    (c.wins && (c.reach !== waveCap(mode) || !c.waves))
  )
    return;
  const previousCurse = first ? curseCareer() : p.last.curse;
  if (cursed && (!previousCurse || !validCurseCareer(curse, previousCurse, c, party))) return;
  ensureCurseTalentStats(p);
  const delta = (k) => c[k] - prev[k],
    st = p.stats;
  const a = award(c, d, n, mode),
    old = award(prev, d, n, mode);
  if (first) {
    p.last = { id, map, d, n, before: p.xp, newQuests: [], unlocked: [] };
    if (cursed) Object.assign(p.last,{mode,party,newCurse:[]});
    p.last.newAchievements=[];
  }
  p.xp = Math.max(p.xp,Math.min(cap, p.xp + a.xp - old.xp));
  p.gems += a.gems - old.gems;
  if (cursed) {
    p.curseTalentStats??=emptyCareerStats();
    creditStats(p.curseTalentStats,c,prev,d,first);
    p.last.newCurse.push(...applyCurseCareer(p,{c,x:curse,prev,previous:previousCurse,first,party}));
  } else {
    creditStats(st,c,prev,d,first);
    const rec = (p.records[map + "." + d] ??= { wins: 0, best: 0 });
    rec.wins += delta("wins");
    rec.best = Math.max(rec.best, c.waves);
  }
  const total=profileStats(p);
  talents.forEach(({ key, goal }, i) => {
    if (!p.done[i] && total[key] >= goal) {
      p.done[i] = true;
      p.last.newQuests.push(i);
    }
  });
  const fresh=applyAchievementReceipt(p,{c,prev,first,mode,party,curse,profileStats:total});
  (p.last.newAchievements??=[]).push(...fresh);
  p.receipts[id] = c.seq;
  Object.assign(p.last, { c: { ...c }, ...(cursed?{curse:{...curse}}:{}), a, end: !!(c.wins || c.losses) });
  return fresh;
}

// The v1 branch was strictly sequential. Only the purchased prefix was paid.
const oldPrices = [10,15,20,30,40,50,65,80,100,125];
export function migrateV1(old) {
  if (old.version !== 1 || old.done?.length !== oldPrices.length ||
      !old.done.every(v=>typeof v==="boolean") || old.learned>oldPrices.length ||
      old.learned !== legacyRank(old.learned,old.xp) || !Number.isSafeInteger(old.gems) || old.gems<0)
    throw Error("Invalid legacy profile");
  const p = baseProfile(old.id, old.name,2);
  Object.assign(p.stats, old.stats);
  const st=p.stats;
  st.easyVictories=Math.max(0,st.wins-st.normalWins);
  st.normalVictories=Math.max(0,st.normalWins-st.hardWins);
  st.hardVictories=Math.max(0,st.hardWins-st.siegeWins);
  st.siegeVictories=st.siegeWins;
  const returned=oldPrices.slice(0,old.learned).reduce((a,b)=>a+b,0);
  Object.assign(p,{xp:old.xp, gems:old.gems+returned*GEM, records:old.records, receipts:old.receipts,
    migration:{from:1,points:old.learned,returned,achievements:old.done}});
  const previous=[0,1,2,3,4,5,null,6,null,7,null,null,null,null,8];
  p.done=talents.map(({key,goal},i)=>st[key]>=goal || (previous[i]!=null && old.done[previous[i]]));
  return migrateV2(p);
}

// V2's accepted receipt history is immutable and old earned bonuses are
// grandfathered separately from the new points. Currency refund is one-time.
export function migrateV2(old){
  if(old?.version!==2||!Number.isSafeInteger(old.xp)||old.xp<0||old.xp>legacyCap||
    !Number.isInteger(old.learned)||old.learned!==legacyRank(old.learned,old.xp)||
    !Number.isSafeInteger(old.gems)||old.gems<0||!Array.isArray(old.done)||old.done.length!==talents.length||
    old.done.some(v=>typeof v!=="boolean"))throw Error("Invalid v2 profile");
  const p=structuredClone(old);
  // TEST07 exact backfill for a profile that has not yet opened that build.
  ensureCurseTalentStats(p);
  const learned=p.learned,returned=refund(p);
  migrateAchievements(p,learned);
  p.gems+=returned*GEM;
  p.talentTree=createTree();
  p.migrationTree={from:2,oldLevel:legacyLevel(p.xp),oldLearned:learned,returned};
  p.learned=0;
  p.version=PROFILE_VERSION;
  return p;
}
