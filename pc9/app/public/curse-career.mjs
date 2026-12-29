// Authoritative Curse of the Abyss statistics and backward-compatible profile sidecar.
// No DOM, RNG, or gameplay dependencies: the host owns every statistic and emits
// cumulative monotonic values alongside the already-deduplicated career receipt.
export const CURSE_MODE = "curse";
export const isCurse = s => s?.mode === CURSE_MODE;
import { SPELLS, ULTIMATES, SYNERGIES } from "./curse-spell-defs.mjs";
export const curseSpellNames = Object.freeze(Object.fromEntries(
  Object.values({...SPELLS,...ULTIMATES}).map(x=>[x.id,x.name]),
));
const spellIds = Object.keys(curseSpellNames);
const synergyIds = Object.keys(SYNERGIES);
const normalCount = Object.keys(SPELLS).length;
const exactDamage = new WeakMap();
const mask = (ids,id) => ids.includes(id) ? (1 << ids.indexOf(id)) : 0;
const popcount = n => n.toString(2).replace(/0/g,"").length;
const countKeys = ["spellDamage","spellKills","eliteKills","bossKills","teamBosses","escapedBosses"];
const flagKeys = ["ultimateUses","levelV","rareCasino","lastChance","allBosses"];
const maskKeys = ["choices","synergies"];
const matchKeys = [...countKeys,...flagKeys,...maskKeys];
export const curseCareer = () => Object.fromEntries(matchKeys.map(k=>[k,0]));
const active = (s,i) => isCurse(s) && !(s.offline & (1<<i)) && s.curseCareer?.[i] && s.career?.[i];
export function initCurseCareer(s) {
  if (!isCurse(s)) return;
  s.curseCareer=Array.from({length:s.n},curseCareer);
  exactDamage.set(s,Array(s.n).fill(0));
}
export function recordCurse(s,i,key,value=1) {
  if (!active(s,i) || !Number.isFinite(value) || value<=0) return false;
  const c=s.curseCareer[i], previous=c[key];
  if (key==="spellDamage") {
    const rows=exactDamage.get(s)??Array.from(s.curseCareer,x=>x.spellDamage);
    exactDamage.set(s,rows);
    rows[i]=Math.min(1e10,rows[i]+value);
    c[key]=Math.round(rows[i]);
  }
  else if (countKeys.includes(key)) c[key]=Math.min(1e10,c[key]+Math.round(value));
  else if (flagKeys.includes(key)) c[key]=1;
  else return false;
  if (c[key]===previous) return false;
  s.career[i].seq++;
  return true;
}
export function recordCurseTeam(s,key,value=1) {
  if (!isCurse(s) || !["teamBosses","escapedBosses"].includes(key) ||
      !Number.isSafeInteger(value) || value<=0) return false;
  // Team facts are global, even while a player is temporarily disconnected.
  for (let i=0;i<s.n;i++) {
    const c=s.curseCareer?.[i];
    if (!c || !s.career?.[i]) continue;
    c[key]=Math.min(1e10,c[key]+value);
    s.career[i].seq++;
  }
  return true;
}
function addMask(s,i,key,bit) {
  if (!active(s,i) || !bit || (s.curseCareer[i][key]&bit)) return false;
  s.curseCareer[i][key]|=bit;
  s.career[i].seq++;
  return true;
}
export function trackCurseSpell(s,i,id) {
  return addMask(s,i,"choices",mask(spellIds,id));
}
export function trackCurseSynergy(s,i,id) {
  return addMask(s,i,"synergies",mask(synergyIds,id));
}
export function finishCurse(s) {
  if (!isCurse(s) || s.phase!=="won") return;
  for (let i=0;i<s.n;i++) {
    if (s.career?.[i]?.wins!==1) continue;
    if (s.hp>0 && s.hp<=s.maxHp*.05) recordCurse(s,i,"lastChance");
    const c=s.curseCareer?.[i];
    if (c?.teamBosses && !c.escapedBosses) recordCurse(s,i,"allBosses");
  }
}

// First/next receipt validation before any profile or currency change.
// Choice and synergy masks can gain bits but can never remove existing ones.
export function validCurseCareer(c,prev=curseCareer(),main={},party=1) {
  if (!c || typeof c!=="object" || Array.isArray(c) || !Number.isInteger(party) || party<1 || party>4) return false;
  if (Object.keys(c).length!==matchKeys.length || matchKeys.some(k=>!Object.hasOwn(c,k))) return false;
  if (matchKeys.some(k=>!Number.isSafeInteger(c[k]) || c[k]<0 || c[k]>1e10 || c[k]<(prev[k]??0))) return false;
  if (flagKeys.some(k=>c[k]>1)) return false;
  if (c.choices>=(1<<spellIds.length)|| c.synergies>=(1<<synergyIds.length)) return false;
  if (maskKeys.some(k=>((prev[k]??0)&c[k])!==(prev[k]??0))) return false;
  if (popcount(c.choices&((1<<normalCount)-1))>3 || popcount(c.choices>>>normalCount)>1) return false;
  if ((c.allBosses && (!c.teamBosses || c.escapedBosses)) ||
      ((c.allBosses||c.lastChance)&&!main.wins)) return false;
  // No over-counting a main boss compared to the same authoritative kill tally.
  if (c.bossKills>(main.boss??0) || c.bossKills>c.teamBosses) return false;
  return true;
}
export const curseAchievements=Object.freeze([
  {id:"first",name:"Первое погружение",description:"Первое успешное прохождение режима.",title:"Погружённый",frame:"amethyst",qualify:({c})=>!!c.wins},
  {id:"conqueror",name:"Покоритель Бездны",description:"Победа на 10-й волне.",title:"Покоритель Бездны",frame:"amethyst",qualify:({c})=>!!c.wins&&c.reach===10},
  {id:"untouched",name:"Неприкосновенный трон",description:"Победа без полученного троном урона.",title:"Страж неприкосновенного трона",frame:"sapphire",qualify:({c})=>!!c.perfect},
  {id:"archmage",name:"Архимаг",description:"Победа с заклинанием V уровня.",title:"Архимаг Бездны",frame:"sapphire",qualify:({c,x})=>!!c.wins&&!!x.levelV},
  {id:"last-chance",name:"Последний шанс",description:"Победа с остатком здоровья трона не выше 5%.",title:"Последняя надежда",frame:"ruby",qualify:({c,x})=>!!c.wins&&!!x.lastChance},
  {id:"no-mistakes",name:"Без права на ошибку",description:"Победа без ультимативной способности.",title:"Непоколебимый",frame:"ruby",qualify:({c,x})=>!!c.wins&&!x.ultimateUses},
  {id:"solo",name:"Один против Бездны",description:"Победа в одиночной игре.",title:"Одинокий рыцарь Бездны",frame:"gold",qualify:({c,party})=>!!c.wins&&party===1},
  {id:"brotherhood",name:"Братство Бездны",description:"Победа в кооперативе на четырёх игроков.",title:"Рыцарь Братства",frame:"gold",qualify:({c,party})=>!!c.wins&&party===4},
  {id:"ogre",name:"Любимчик огра",description:"Получение редкой награды проклятого казино.",title:"Любимчик бездны",frame:"amethyst",qualify:({x})=>!!x.rareCasino},
  {id:"titans",name:"Охотник на титанов",description:"Победа над всеми боссами за один успешный матч.",title:"Охотник на титанов",frame:"gold",qualify:({c,x})=>!!c.wins&&!!x.allBosses},
  {id:"elements",name:"Мастер стихий",description:"Активация не менее двух разных комбинаций заклинаний.",title:"Мастер стихий",frame:"sapphire",qualify:({x})=>popcount(x.synergies)>=2},
].filter(a=>!["archmage","elements","no-mistakes"].includes(a.id)).map(Object.freeze));
const record=()=>({matches:0,wins:0,losses:0,maxWave:0,bestTime:0});
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const safeRecord=x=>{
  const r=record();
  for (const k of Object.keys(r)) r[k]=count(x?.[k]);
  return r;
};
export const createCurseProfile=()=>({
  ...record(),spellKills:0,spellDamage:0,eliteKills:0,bossKills:0,
  choices:Object.fromEntries(spellIds.map(k=>[k,0])),
  records:Object.fromEntries([1,2,3,4].map(k=>[k,record()])),
  achievements:[],
});
// Optional additive sidecar: old v2 readers continue accepting the profile.
// Broken sidecar values are sanitized, never cause a reset of valid XP or talents.
export function readCurseProfile(p) {
  const old=p?.curse, next=createCurseProfile();
  Object.assign(next,safeRecord(old));
  for (const k of ["spellKills","spellDamage","eliteKills","bossKills"]) next[k]=count(old?.[k]);
  for (const id of spellIds) next.choices[id]=count(old?.choices?.[id]);
  for (const size of [1,2,3,4]) next.records[size]=safeRecord(old?.records?.[size]);
  if (Array.isArray(old?.achievements))
    next.achievements=curseAchievements.filter(a=>old.achievements.includes(a.id)).map(a=>a.id);
  return next;
}
function applyRecord(r,c,prev,first) {
  if(first) r.matches++;
  const won=c.wins-prev.wins;
  r.wins+=won;
  r.losses+=c.losses-prev.losses;
  r.maxWave=Math.max(r.maxWave,c.reach);
  if (won&&c.seconds>0) r.bestTime=r.bestTime?Math.min(r.bestTime,c.seconds):c.seconds;
}
export function applyCurseCareer(p,{c,x,prev,previous,first,party}) {
  const stats=readCurseProfile(p);
  applyRecord(stats,c,prev,first);
  applyRecord(stats.records[party],c,prev,first);
  for (const k of ["spellKills","spellDamage","eliteKills","bossKills"]) stats[k]+=x[k]-previous[k];
  for (const [i,id] of spellIds.entries())
    if ((x.choices&(1<<i)) && !(previous.choices&(1<<i))) stats.choices[id]++;
  const fresh=[];
  for (const a of curseAchievements) {
    if (!stats.achievements.includes(a.id) && a.qualify({c,x,party})) {
      fresh.push(a.id); stats.achievements.push(a.id);
    }
  }
  p.curse=stats;
  return fresh;
}
export function curseCosmetic(p) {
  const unlocked=readCurseProfile(p).achievements;
  const a=curseAchievements.filter(a=>unlocked.includes(a.id))
    .sort((a,b)=>["amethyst","sapphire","ruby","gold"].indexOf(b.frame)-["amethyst","sapphire","ruby","gold"].indexOf(a.frame))[0];
  if (!a) return {title:"Странник Бездны",frame:"none"};
  return {title:a.title,frame:a.frame};
}
