// Data-only talent definitions. All values are cumulative rank values, not
// increments. The client renders these same definitions; authority validates
// the exact rank distribution before using any modifiers.
export const tierRequirements=Object.freeze([0,0,3,6,10,15,20]);
import {MAX_LEVEL} from "./playtest.mjs";
export const TREE_MAX_POINTS=MAX_LEVEL-1;
export const MAX_PRESETS=3;
export const TALENT_COMBAT=Object.freeze({destroyerEvery:10,destroyerCooldown:3,destroyerRadius:2,destroyerDamage:.75,timeInterval:30,timeDuration:3,timeSlow:.40,timeBossSlow:.20});
export const TALENT_RESILIENCE=Object.freeze({lowHpThreshold:.25,lowHpDamage:15,lowHpSpeed:10,guardianHealth:1,guardianSeconds:3,recoveryDisable:5});
const tierByIndex=[1,1,2,2,3,3,4,4,5,6];
const node=(id,name,values,mods,description,modeNotes="")=>({id,name,values,mods,description,modeNotes});
const createBranch=(id,name,color,entries)=>Object.freeze({
 id,name,color,
 talents:Object.freeze(entries.map((t,i)=>Object.freeze({
  ...t,branch:id,tier:tierByIndex[i],maxRank:t.values.length,requirement:tierRequirements[tierByIndex[i]],icon:"talent-icons/"+t.id+".webp",
  values:Object.freeze(t.values),mods:Object.freeze(t.mods)
 })))
});
export const TREE=Object.freeze([
 createBranch("power","Сила","#ed7738",[
  node("might","Могущество",[5,10,15],{damage:1},"Урон башен"),
  node("quick-strike","Быстрый удар",[3,6,10],{speed:1},"Скорость атаки"),
  node("precision","Точный выстрел",[1.5,3,5],{crit:1},"Шанс критического попадания (п. п.)"),
  node("shatter","Сокрушение",[10,20,30],{critDamage:1},"Критический урон"),
  node("pierce","Пробитие",[5,10],{penetration:1},"Игнорирование соответствующего сопротивления противника. Полный иммунитет сохраняется."),
  node("titan-hunter","Охотник на титанов",[7,15],{giant:1},"Урон по боссам"),
  node("magic-might","Магическая мощь",[7,15],{magic:1},"Магический урон башен"),
  node("mage-fury","Ярость мага",[15],{spellDamage:1,classicMagic:5},"Урон обычных активных заклинаний","Проклятие Бездны: +15% урона обычных заклинаний. Классика: +5% магического урона башен."),
  node("execution","Казнь",[20],{execute:1},"Урон по противникам с HP ниже 20%"),
  node("destroyer","Разрушитель",[1],{destroyer:1},`Каждое ${TALENT_COMBAT.destroyerEvery}-е успешное критическое попадание башни вызывает взрыв: ${TALENT_COMBAT.destroyerDamage*100}% базового урона, радиус ${TALENT_COMBAT.destroyerRadius}, перезарядка ${TALENT_COMBAT.destroyerCooldown} сек. на игрока. Не вызывает новую цепочку.`)
 ]),
 createBranch("control","Контроль","#51caff",[
  node("long-reach","Дальний рубеж",[3,6,10],{range:1},"Дальность атаки"),
  node("ice-grip","Ледяная хватка",[5,10,15],{slow:1},"Эффективность существующих замедлений. Иммунитеты и пределы сохраняются."),
  node("aura-master","Мастер аур",[5,10,15],{aura:1},"Эффективность аур"),
  node("expansion","Расширение",[5,10,15],{auraRange:1},"Радиус аур"),
  node("suppress","Подавление",[10,20],{debuffDuration:1},"Продолжительность существующих отрицательных эффектов"),
  node("magic-rift","Магический разлом",[3,6],{shred:1},"Ослабление сопротивления под отрицательными эффектами. Одинаковые эффекты союзников не складываются."),
  node("break-rhythm","Нарушение ритма",[10,20],{stunDuration:1},"Продолжительность существующих оглушений. Полный иммунитет сохраняется."),
  node("chronomancer","Хрономант",[10],{spellCooldown:1,classicDebuff:5},"Сокращение базовой перезарядки обычных заклинаний","Проклятие Бездны: −10% базовой перезарядки обычных заклинаний, не ультиматумов. Классика: +5% продолжительности отрицательных эффектов башен."),
  node("spatial-magic","Пространственная магия",[15],{spellRadius:1,classicAuraRange:5},"Радиус обычных заклинаний с областью действия","Проклятие Бездны: +15% радиуса обычных заклинаний. Классика: +5% радиуса аур."),
  node("time-lord","Повелитель времени",[1],{timeLord:1},`Каждые ${TALENT_COMBAT.timeInterval} сек. активной волны: импульс башен, замедление обычных врагов на ${TALENT_COMBAT.timeSlow*100}% на ${TALENT_COMBAT.timeDuration} сек.; боссов — на ${TALENT_COMBAT.timeBossSlow*100}% в пределах сопротивления. Импульсы не складываются.`)
 ]),
 createBranch("resilience","Устойчивость","#64df82",[
  node("economist","Экономист",[2,4,6],{build:1},"Сокращение стоимости строительства"),
  node("wealth","Богатство",[3,6,9],{killGold:1},"Золото за убийства"),
  node("recycle","Переработка",[3,6,9],{sell:1},"Возврат стоимости башни (п. п.). Не выше фактических затрат."),
  node("resilience","Стойкость",[7,14,20],{disable:1},"Сокращение продолжительности отключения башен"),
  node("defender","Защитник",[3,6],{throneDamage:1},"Сокращение входящего урона трону. В кооперативе действует максимум, а не сумма."),
  node("luck","Удача",[5,10],{drop:1},"Относительный шанс выпадения кристаллов фарта; вероятности казино не меняются."),
  node("merchant","Торговец",[5,10],{merchantDiscount:1},"Сокращение стоимости подходящих предметов торговца"),
  node("recovery","Восстановление",[15],{heal:1},`+15% эффективности инициированного игроком восстановления трона. При отсутствии лечения: дополнительные −${TALENT_RESILIENCE.recoveryDisable}% длительности отключения.`),
  node("last-hope","Последняя надежда",[1],{lowHp:1},`При HP трона ниже ${TALENT_RESILIENCE.lowHpThreshold*100}%: +${TALENT_RESILIENCE.lowHpDamage}% урона и +${TALENT_RESILIENCE.lowHpSpeed}% скорости атаки башен; исчезает при восстановлении HP.`),
  node("guardian","Хранитель трона",[1],{guardian:1},`Один раз за матч предотвращает гибель трона: ${TALENT_RESILIENCE.guardianHealth} HP и ${TALENT_RESILIENCE.guardianSeconds} сек. неуязвимости. Одна активация на всю команду; не восстанавливается.`)
 ])
]);
export const treeTalents=Object.freeze(TREE.flatMap(b=>b.talents));
export const talentById=Object.freeze(Object.fromEntries(treeTalents.map(t=>[t.id,t])));
export const treePoints=level=>Math.min(TREE_MAX_POINTS,Math.max(0,Math.floor(Number.isFinite(level)?level-1:0)));
const validObj=x=>!!x && typeof x==="object" && !Array.isArray(x);
export const treeSpent=(ranks,branch)=>treeTalents.reduce((n,t)=>n+(branch&&t.branch!==branch?0:(Number.isInteger(ranks?.[t.id])&&ranks[t.id]>=0?Math.min(t.maxRank,ranks[t.id]):0)),0);
export function validateRanks(ranks,points=TREE_MAX_POINTS){
 if(!validObj(ranks)||!Number.isInteger(points)||points<0||points>TREE_MAX_POINTS)return false;
 if(Object.keys(ranks).some(id=>!Object.hasOwn(talentById,id)||!Number.isInteger(ranks[id])||ranks[id]<0||ranks[id]>talentById[id].maxRank))return false;
 if(treeSpent(ranks)>points)return false;
 for(const branch of TREE){
  let before=0;
  for(let tier=1;tier<=6;tier++){
   const count=branch.talents.filter(t=>t.tier===tier).reduce((n,t)=>n+(ranks[t.id]||0),0);
   if(count&&before<tierRequirements[tier])return false;
   before+=count;
  }
 }
 return true;
}
export function canonicalRanks(ranks,points=TREE_MAX_POINTS){
 if(!validateRanks(ranks,points))return {};
 return Object.fromEntries(treeTalents.filter(t=>ranks[t.id]>0).map(t=>[t.id,ranks[t.id]]));
}
export function rankLock(ranks,id,points=TREE_MAX_POINTS){
 const t=typeof id==="string"&&Object.hasOwn(talentById,id)?talentById[id]:null;
 if(!t)return "Неизвестный талант";
 if(!validateRanks(ranks,points))return "Недопустимое распределение";
 if((ranks[id]||0)>=t.maxRank)return "Максимальный ранг";
 if(treeSpent(ranks)>=points)return "Нет свободных очков";
 const allocated=treeTalents.filter(x=>x.branch===t.branch&&x.tier<t.tier).reduce((n,x)=>n+(ranks[x.id]||0),0);
 if(allocated<t.requirement)return "Вложите "+t.requirement+" очков в нижние ярусы ветки";
 return "";
}
export function treeBonuses(ranks,mode="classic"){
 const safe=canonicalRanks(ranks),out={};
 const add=(k,v)=>out[k]=(out[k]||0)+v;
 for(const t of treeTalents){
  const rank=safe[t.id]||0;if(!rank)continue;
  const val=t.values[rank-1];
  for(const [key,m] of Object.entries(t.mods)){
   if(key==="classicMagic"){if(mode!=="curse")add("magic",m);continue;}
   if(key==="classicDebuff"){if(mode!=="curse")add("debuffDuration",m);continue;}
   if(key==="classicAuraRange"){if(mode!=="curse")add("auraRange",m);continue;}
   if(["spellDamage","spellCooldown","spellRadius"].includes(key)&&mode!=="curse")continue;
   add(key,val*m);
  }
 }
 return out;
}
export function talentEffectText(t,rank,mode="classic"){
 if(!t||!rank)return "Не изучен";
 if(t.tier===6||t.id==="last-hope"||t.id==="recovery")return t.description;
 if(mode!=="curse"&&t.modeNotes){
  if(t.id==="mage-fury")return "+5% магического урона башен";
  if(t.id==="chronomancer")return "+5% продолжительности отрицательных эффектов";
  if(t.id==="spatial-magic")return "+5% радиуса аур";
 }
 const value=t.values[Math.min(t.maxRank,rank)-1];
 const negative=["economist","resilience","defender","merchant","chronomancer"].includes(t.id);
 return (negative?"−":"+")+String(value).replace(".",",")+(["precision","recycle"].includes(t.id)?" п. п.":"%")+" · "+t.description;
}
export function specialization(ranks){
 const ranked=TREE.map(b=>({id:b.id,points:treeSpent(ranks,b.id)})).sort((a,b)=>b.points-a.points);
 return ranked[0].points>0&&ranked[0].points>ranked[1].points?ranked[0].id:null;
}
export const createTree=()=>({ranks:{},presets:[null,null,null],activePreset:null});
const presetName=x=>typeof x==="string"&&/^[\p{L}\p{N} _-]{1,24}$/u.test(x.trim())?x.trim():null;
export function readTree(p,points=TREE_MAX_POINTS){
 const tree=p?.talentTree;
 const out=createTree();
 if(!validObj(tree))return out;
 out.ranks=canonicalRanks(tree.ranks,points);
 out.presets=out.presets.map((_,i)=>{
  const preset=tree.presets?.[i],name=presetName(preset?.name);
  return name&&validateRanks(preset.ranks,points)?{name,ranks:canonicalRanks(preset.ranks,points)}:null;
 });
 const active=tree.activePreset;
 if(Number.isInteger(active)&&out.presets[active]&&JSON.stringify(out.ranks)===JSON.stringify(out.presets[active].ranks))out.activePreset=active;
 return out;
}
export function talentEdit(p,op,arg,points){
 if(!Number.isInteger(points)||points<0||points>TREE_MAX_POINTS)return false;
 const tree=readTree(p,points);
 const slot=typeof arg==="object"&&arg!==null?arg.slot:arg;
 switch(op){
  case "treeBuy":
   if(rankLock(tree.ranks,arg,points))return false;
   tree.ranks=canonicalRanks({...tree.ranks,[arg]:(tree.ranks[arg]||0)+1},points);
   tree.activePreset=null;break;
  case "treeReset":
   if(arg!==true||!treeSpent(tree.ranks))return false;
   tree.ranks={};tree.activePreset=null;break;
  case "treeSave":{
   if(!Number.isInteger(slot)||slot<0||slot>=MAX_PRESETS)return false;
   const name=presetName(arg?.name);if(!name)return false;
   tree.presets[slot]={name,ranks:{...tree.ranks}};tree.activePreset=slot;break;
  }
  case "treeLoad":
   if(!Number.isInteger(slot)||slot<0||slot>=MAX_PRESETS||!tree.presets[slot])return false;
   if(!validateRanks(tree.presets[slot].ranks,points))return false;
   tree.ranks={...tree.presets[slot].ranks};tree.activePreset=slot;break;
  case "treeDelete":
   if(!Number.isInteger(slot)||slot<0||slot>=MAX_PRESETS||!tree.presets[slot])return false;
   tree.presets[slot]=null;if(tree.activePreset===slot)tree.activePreset=null;break;
  default:return false;
 }
 p.talentTree=tree;
 return true;
}
