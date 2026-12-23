import { spellPortrait } from "./curse-spell-art.mjs";
// All encyclopedia entries project the actual shared host-side definitions.
import { CURSE_RULES, gameModes } from "./curse-config.mjs";
import { SPELLS, ULTIMATES, SYNERGIES, SPELL_TUNING, SPELL_RARITIES } from "./curse-spell-defs.mjs";
import { CURSES, ELITES, MUTATIONS, HARDCORE_VARIANTS } from "./hardcore-enemies.mjs";
import { ABYSS_ARTIFACTS, ABYSS_DEALS, CURSED_TOWER_BOOSTS, CURSE_CASINO, CURSE_ECONOMY, ABYSS_KNOWLEDGE } from "./curse-economy-config.mjs";
import { curseAchievements } from "./curse-career.mjs";
const row=(id,name,kind,summary,extra={})=>({id,name,kind,summary,badge:"Новое",tags:[kind],stats:[],sections:[],...extra});
const stat=(label,value)=>({label,value:String(value)});
const section=(title,text)=>({title,text});
const pct=n=>Math.round(100*n)+"%";
const mult=n=>"×"+new Intl.NumberFormat("ru",{maximumFractionDigits:2}).format(n);
const secs=n=>n+" с";
const boss=d=>d.boss?[section("Взаимодействие с боссами",d.boss)]:[];
export function hardcoreAtlas(){
 const a=CURSE_RULES,t=SPELL_TUNING,v=HARDCORE_VARIANTS,e=CURSE_ECONOMY,c=CURSE_CASINO;
 const entries=[
  row("rules",gameModes.curse.name,"Правила","Самостоятельный режим · 40 основных волн · 1–4 игрока. В каждом матче заново собирайте билд.",{
   stats:[stat("HP врагов",mult(a.enemyHealth)),stat("HP боссов",mult(a.bossHealth)),stat("Скорость врагов",mult(a.enemySpeed)),stat("Золото за убийства",mult(a.killGold)),stat("HP трона",mult(a.throneHealth)),stat("Возврат за продажу",pct(a.sellRefund)),stat("Опыт",mult(a.profileXp)),stat("Кристаллы фарта",mult(a.luckCrystals)),stat("Врата Бездны после волн",Object.keys(a.mandatoryAbyss).join(", "))],
   sections:[section("Режим","Режим выбирается ведущим до старта. В классическом режиме все существующие правила, прогрессия и баланс остаются без изменений."),section("Билд","Старт, волны 5 и 10 — новые способности. Волны 15, 20 и 25 — улучшения. Волна 30 — ультиматум. Волна 35 — легендарное улучшение. Не более трёх обычных заклинаний и одного ультиматума.")]}),
  row("rarities","Редкости карт","Система выбора","Каждая карточка выбирается из подходящих не изученных способностей с весом редкости.",{
   stats:Object.entries(t.rarity).map(([k,n])=>stat(SPELL_RARITIES[k].name,n+"%")).concat([stat("Выбор",secs(t.draftSeconds)),stat("Обычных слотов",t.normalSlots),stat("Максимум уровня",t.maxLevel),stat("Первый переброс","Бесплатно"),stat("Базовый платный переброс",t.rerollBase+" зол."),stat("Наценка",pct(t.rerollGrowth-1)),stat("В окне",t.rerollsPerDraft+" переброса")]),
   sections:[section("Переброс","Не перезапускает таймер, не применяется к ультимативному и легендарному выбору.")]}),
  ...Object.values(SPELLS).map(d=>row("spell-"+d.id,d.name,"Обычное заклинание",d.description,{
   icon:d.icon,portrait:spellPortrait(d.id),rarity:SPELL_RARITIES[d.rarity]?.name,stats:[stat("Перезарядка",secs(d.cooldown)),stat("Радиус",d.radius),stat("Действие",secs(d.duration??0)),stat("Уровни","I–"+["","I","II","III","IV","V"][t.maxLevel])],
   sections:[...boss(d),...d.upgrades.map(u=>section("Улучшение · "+u.name,u.description)),section("Легендарное · "+d.legendary.name,d.legendary.description)]})),
  ...Object.values(ULTIMATES).map(d=>row("ult-"+d.id,d.name,"Ультиматум",d.description,{icon:d.icon,portrait:spellPortrait(d.id),rarity:"Легендарная",stats:[stat("Заряд","1 на матч"),stat("Выбор","После волны 30"),...(d.duration?[stat("Действие",secs(d.duration))]:[])],sections:boss(d)})),
  ...Object.entries(SYNERGIES).map(([id,d])=>row("synergy-"+id,d.name,"Комбинация заклинаний",d.description)),
  row("curse-system","Случайные проклятия","Проклятия","После каждой пятой пройденной основной волны, кроме финальной. Не более одного основного проклятия одновременно.",{stats:[stat("Обычный срок",v.curseDuration+" волн")]}),
  ...Object.entries(CURSES).map(([id,d])=>row("curse-"+id,d.name,"Проклятие",d.description,{icon:d.icon,stats:[stat("Длительность",(d.duration??v.curseDuration)+" волн")]})),
  row("elite-system","Элитные противники","Элита","Элита добавляется к обычным врагам. Особые модели сохраняются.",{stats:[
   ...v.eliteChance.map((p,j)=>stat(["Волны 6–10","Волны 11–20","Волны 21–30","Волны 31–40"][j],pct(p))),
   stat("HP элиты",mult(v.eliteHealth)),stat("Награда элиты",mult(v.eliteGold)),stat("Дополнительный шанс при Кровавой луне",pct(v.bloodEliteChance))]}),
  ...Object.entries(ELITES).map(([id,d])=>row("elite-"+id,d.name,"Элита",d.description,{icon:d.icon})),
  ...Object.entries(MUTATIONS).map(([id,d])=>row("mutation-"+id,d.name,"Мутация босса",d.description,{icon:d.icon,stats:[...(d.period?[stat("Интервал",secs(d.period))]:[]),...(d.radius?[stat("Радиус",d.radius)]:[]),...(d.duration?[stat("Длительность",secs(d.duration))]:[])]})),
  row("casino","Проклятое казино","Казино","На отдельной вкладке Грума тратятся кристаллы фарта. Ультимативный заряд нельзя восстановить.",{stats:[stat("Ставка",c.price+" кристаллов"),stat("Перезарядка",secs(c.cooldown)),...c.results.map(x=>stat(x.name,pct(x.weight/100)))],sections:c.results.map(x=>section(x.name,x.description))}),
  row("black-market","Чёрный рынок","Торговец","Во время обычной остановки торговца появляются дополнительные предложения.",{stats:[stat("Визиты","Каждые "+e.visitEvery+" волн"),stat("Доступ",secs(e.visitSeconds)),stat("Артефакты",e.artifactOffers),stat("Проклятые усиления",e.towerOffers),stat("Лимит артефактов",e.artifactLimit),stat("Наценка за визит",pct(e.priceScalePerVisit))]}),
  ...ABYSS_ARTIFACTS.map(d=>row("artifact-"+d.id,d.name,"Артефакт торговца",d.description,{icon:d.icon,stats:[stat("Базовая цена",d.price+" зол.")],sections:d.id==="book"?ABYSS_KNOWLEDGE.map(k=>section("Параметр",k.name)):[]})),
  ...CURSED_TOWER_BOOSTS.map(d=>row("boost-"+d.id,d.name,"Проклятая башня",d.description,{icon:d.icon,stats:[stat("Базовая цена",d.price+" зол."),stat("Лимит","1 на башню")]})),
  ...ABYSS_DEALS.map(d=>row("deal-"+d.id,d.name,"Сделка с Бездной",d.description,{stats:[stat("События",e.dealWaves.join(", ")+" волны"),stat("Время решения",secs(e.dealSeconds)),stat("Решение",d.team?"Единогласие":"Личное согласие")]})),
  ...curseAchievements.map(d=>row("achievement-"+d.id,d.name,"Достижение",d.description,{stats:[stat("Титул",d.title),stat("Косметическая рамка",({amethyst:"Аметист",sapphire:"Сапфир",ruby:"Рубин",gold:"Золото"})[d.frame]??d.frame)]}))
 ];
 return {id:"curse-mode",title:gameModes.curse.name,entries};
}
