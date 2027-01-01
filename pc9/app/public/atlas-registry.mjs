import { heart, recipe } from "./chaos.mjs";
import { chaosTitle, chaosRule, chaosDescription, chaosHint } from "./chaos-ui.mjs";
import { t as tr } from "./i18n.mjs";
import { waveCap } from "./playtest.mjs";

// Read-only projection of the same registries/estimators used by the game.
import { towers,stats,airTowers,magicTowers } from "./defense.mjs";
import { names } from "./tower-names.mjs";
import { auras } from "./auras.mjs";
import { amethystTowerPortrait } from "./amethyst-variants.mjs";
import { layouts,monsters,initialPlots } from "./data.mjs";
import { catalog, mapName, mapDescription, playerLabel, orderedMapEntries } from "./map-catalog.mjs";
import { levels,throneHP,durations,repairCost,wallDamage,breachDamage,reward } from "./economy.mjs";
import { troops,chiefs } from "./enemies.mjs";
import { pattern,count,kindAt,bossAt,profile,preview,regen } from "./waves.mjs";
import { defaults as specialDefaults,GOLD_WAVE,MIDAS,MIDAS_WAVE,invisible } from "./special.mjs";
import { defaults as skyDefaults,bossWave,weatherRules } from "./sky.mjs";
import { items,rarities } from "./items.mjs";
import { icon as itemIcon } from "./sigils.mjs";
import { prizes,odds,prizeName,price,cooldown,drops,duration,weight } from "./luck.mjs";
import { merchantConfig,merchantPrice,merchantPricePercent } from "./merchant-config.mjs";
import { abyssConfig } from "./abyss-config.mjs";
import { abyssRoster } from "./abyss-roster.mjs";
import { abyssEnemyProfile } from "./abyss-stats.mjs";
import { bossAbilities,bossPhases,bossAbilityScales,bossWarningSeconds } from "./boss-abilities.mjs";
import { MAX,cost,ranks,rewards,milestone,difficultyRate } from "./progression.mjs";
import { TREE,treeTalents,talentEffectText,tierRequirements } from "./talent-tree.mjs";
import { achievementDefinitions,achievementCategories } from "./achievements.mjs";
import { limits } from "./limits.mjs";

const f=new Intl.NumberFormat("ru",{maximumFractionDigits:4});
const fmt=n=>f.format(n);
const p=n=>fmt(n*100)+"%";
const seconds=n=>fmt(n)+" с";
const stat=(label,value,hint)=>({label,value:String(value),hint});
const text=(title,body)=>({title,text:body});
const sec=(id,title,entries)=>({id,title,entries});
const row=(id,name,kind,summary,rest={})=>({id,name,kind,summary,tags:[],stats:[],sections:[],...rest});

const when=ww=>ww.length?ww.join(", "):"Вне основных волн";
const normalHeals=new Map(troops.map((_,k)=>[k,regen({k})]));
const middle=wave=>wave[Math.floor(wave.length/2)];
const money=v=>fmt(v)+" зол.";
const keyForAuction = o => o.unique ? "Уникальные" : rarities[o.rank];
const namedBonus=(v,k)=>({damage:"Урон",speed:"Скорость атак",gold:"Золото",drop:"Шанс кристаллов фарта",xp:"Опыт",range:"Дальность",build:"Скидка на стройку",upgrade:"Скидка на улучшение",items:"Шанс предмета у Грума",crit:"Шанс крита",discount:"Скидка у Грума",giant:"Урон по боссам",start:"Стартовое золото",duration:"Длительность услуг Грума",execute:"Добивание",fortune:"Бесплатная прокрутка",guard:"Защита трона",ward:"Защита от штрафов",legacy:"Опыт и кристаллы уникальности"}[k]??k)+": "+fmt(v)+(["discount","start","guard"].includes(k)?"":"%");
const profileStats=(e,w,ww)=>[
 stat("Здоровье",fmt(e.max),"Базовое значение на волне "+w+" без текущего эффекта погоды"),
 stat("Скорость",fmt(e.speed)+" ед/с"),stat("Броня",p(e.armor)),stat("Сопротивление магии",p(e.res)),stat("Основные волны",when(ww)),
];
const towerKinds=(k)=>k===7?"Поддержка":k===8?"Экономика":magicTowers.includes(k)?"Магический урон":"Физический урон";
function towerStats(k,v){
 const s=stats(v), nm=towers[k];
 return [stat(v.l===1?"Строительство":"Цена этого уровня",money((k>=0&&k<=7)&&v.l>1?stats({...v,l:v.l-1}).cost:s.cost)),
  ...(k===7?[stat("Эффект ауры",auras[v.aura]?.text),stat("Сила",fmt(s.boost)),stat("Радиус",fmt(s.range))]:
   k===8?[stat("Доход после волны",money(s.income))]:[stat("Урон",fmt(s.power)),stat("Радиус",fmt(s.range)),stat("Интервал атаки",seconds(s.delay)),stat("Тип",towerKinds(k)),stat("Цели",airTowers.includes(k)?"Наземные и воздушные":"Наземные")]),
  stat("Назначение",nm[5])];
}
function chaosEntry(){
 const cost=mode=>{
  const s={mode},r=recipe(s);
  return chaosHint(s)+" · "+fmt(r.gold)+" "+tr("зол.")+" + "+r.shards+" ◆";
 };
 return row("tower-chaos",heart.name,chaosTitle,chaosDescription,{
  badge:"Новое",portrait:heart.portrait,preview:{tab:0,j:3,l:5,chaos:true},
  tags:["Молния","Воздух",chaosTitle],stats:[
    stat("Урон",fmt(heart.power)),stat("Сингулярность",fmt(heart.power*2)),stat("Дальность",heart.range),
    stat("Интервал атаки",seconds(heart.delay)),stat("Физический / магия","40% / 60%"),
    stat("Пробитие брони / магии","40% / 40%"),stat("Радиус",fmt(heart.radius)+" → "+fmt(heart.novaRadius)),
  ],sections:[
    text("Классический",cost("classic")),text("Проклятие Бездны",cost("curse")),
    text("Пробудить",tr("Выберите свою Молнию и нажмите «Пробудить». Обе ветки подходят. Снаряжение сохранится.")+" "+tr(chaosRule)),
    text("Сингулярность","Луч Бездны наносит соседям 60% урона. Сингулярность поражает все видимые цели в круге на полную силу."),
  ]});
}
function tower(k,special){
 const auraIds=k===7?auras.map(a=>a.id):[0];
 const branches=k===8?["Доход","Выкуп 90%"]:k===7?["Усиление","Радиус"]:["Сила","Радиус и темп"];
 const variants=auraIds.flatMap(aura=>Array.from({length:5},(_,i)=>i+1).flatMap(l=>(l<3?[0]:k===7&&auras[aura]?.key==="detect"?[2]:[1,2]).map(branch=>{
  const shape={k,l,aura,branch,baseRange:special.detectionRadius};
  return {label:(k===7?auras[aura].name+" · ":"")+"Уровень "+l+(branch?" · "+branches[branch-1]:""),preview:{tab:0,j:k,l,branch,aura},portrait:amethystTowerPortrait(shape),stats:towerStats(k,shape)};
 })));
 const help=k===7?"Работает на соседние цели или союзные башни; из одинаковых аур действует сильнейшая.":k===8?"Не атакует. Выбирай, если хватает обороны; «Выкуп» выгоднее при перестройке.":airTowers.includes(k)?"Достает воздушные цели. Смотри сопротивление конкретного противника.":"Не заменяет противовоздушную оборону; подбирай башню по броне и магическому сопротивлению.";
 return row("tower-"+k,names[k],towerKinds(k),towers[k][5],{tags:[towerKinds(k),...(airTowers.includes(k)?["Воздух"]:[])],stats:variants[0].stats,variants,preview:variants[0].preview,portrait:amethystTowerPortrait({k}),sections:[text("Применение",help)]});
}
const serviceText=x=>x.description;
const abilityRows=(b,d)=>{
 const scale=bossAbilityScales[d]??1;
 return (bossAbilities[b]||[]).map(a=>{
  const trigger=a.thresholds?.length?a.thresholds.map(x=>p(x)+" HP").join(" и "):
     a.period?"Каждые "+seconds(a.period):"По фазе боя";
  const lasts=a.duration*(["chain","veil"].includes(a.id)?scale:1);
  return text([a.icon,a.name].filter(Boolean).join(" "),[a.description,trigger,lasts?"Длительность: "+seconds(lasts):null,
   a.radius?"Радиус: "+fmt(a.radius):null,a.count?"За применение: до "+a.count:null,
   a.value!=null?"Сила эффекта: "+p(a.value*scale)+(a.id==="nature"?" максимального HP/с":""):null,
   a.phase?"Только фаза "+a.phase:null,"Предупреждение: "+seconds(bossWarningSeconds)].filter(Boolean).join(" · "));
 });
};
function casinoItem(it,merchant){
 return row("item-"+it.k,it.name,keyForAuction(it),it.desc,{tags:[keyForAuction(it)],rarity:rarities[it.rank],icon:itemIcon(it),
  stats:[stat("Шанс у Грума",fmt(odds(it.k,0))+"%","За один розыгрыш, до бонусов талантов"),stat("Продажа",money(it.sale)),
         ...(!it.unique&&merchant.enabled?[stat("Базовая цена у торговца",money(merchant.gearPrices[it.rank]))]:[])],
  sections:[text("Где получить",!it.unique&&merchant.enabled?"Грум или временная лавка торговца.":"Грум."),text("Использование","Купленный предмет лежит в сумке. Одинаковые предметы на одной башне не дают повторный бонус.")]});
}
export function buildAtlas(difficulty="normal",players=1,live={}){
 const waves=Array.from({length:live.lab?40:waveCap(live.mode)},(_,i)=>i+1);
 const d=Object.hasOwn(levels,difficulty)?difficulty:"normal", n=Math.max(1,Math.min(4,Number(players)||1));
 const s={mode:live.mode,difficulty:d,n,laneSize:live.laneSize??n,special:live.special??specialDefaults,weather:null};
 const sky=live.sky??skyDefaults, merchant=merchantConfig;
 const seen=waves.map(w=>({w,units:Array.from({length:count(w,s.laneSize)},(_,j)=>{const l=count(w,s.laneSize)-j,k=kindAt(w,l,s.laneSize);return {k,b:k===9?bossAt(w,l,s.laneSize):null};})}));
 const npc=troops.map((raw,k)=>{
  const played=seen.filter(x=>x.units.some(y=>y.k===k)).map(x=>x.w);
  const w=played[0]??1,e=profile(s,w,k);
  const hidden=played.filter(invisible);
  const regen=normalHeals.get(k);
  return row("npc-"+k,monsters[k],k===8?"Элита":k===5?"Воздух":"Противник",raw[5],{
   tags:[...(k===5?["Воздух"]:[]),...(hidden.length?["Невидимость"]:[]),...(e.res===1?["Иммунитет"]:[])],
   stats:profileStats(e,w,played),preview:{tab:1,j:k},sections:[text("Как остановить",raw[6]),
    ...(hidden.length?[text("Невидимость","Этого противника нужно обнаруживать на волнах "+when(hidden)+".")]:[]),
    ...(regen?[text("Регенерация",p(regen)+" максимального HP/с.")]:[])]});
 });
 const bosses=chiefs.map((raw,b)=>{
   const played=seen.filter(x=>x.units.some(y=>y.b===b)).map(x=>x.w);
   if(!played.length)return null; const w=played[0], e=profile(s,w,9,b);
   return row("boss-"+b,raw[0],b===MIDAS?"Особый босс":"Босс",b===6?"Главный босс финальной волны.":"Обладает отдельной способностью.",{
    tags:["Босс",...(b===MIDAS?["Событие"]:[])],preview:{tab:2,j:b},
    stats:[...profileStats(e,w,played),stat("Трофейное золото",money(reward({k:9,boss:b}))),stat("Урон трону",breachDamage({k:9})+" HP")],
    sections:[...abilityRows(b,d),...(b===6?bossPhases.map((a,i)=>text(a.name,[p(a.threshold)+"–"+p(bossPhases[i+1]?.threshold??0)+" HP",a.description,a.value!=null?p(a.value*(bossAbilityScales[d]??1)) : null,a.slowResistance!=null?"Сопротивление замедлению: "+p(a.slowResistance*(bossAbilityScales[d]??1)):null].filter(Boolean).join(" · "))):[]),text("Как остановить",raw[6])]});
 });
 const allItems=items.map(it=>casinoItem(it,merchant));
 const casino=[
   row("groom","Прокрутка Грума","Розыгрыш","Оплата кристаллами фарта; результат случаен.",{
    stats:[stat("Ставка",price+" крист."),stat("Перезарядка",seconds(cooldown)),stat("Обычный враг",p(drops[0].chance)),stat("Босс",p(drops[1].chance)),stat("Длительность баффа",seconds(duration(0)))],
    sections:[text("Источники","Кристаллы фарта выпадают за убийства. Успешные Врата бездны тоже их дают. Это не кристаллы уникальности профиля.")] }),
   ...prizes.map(o=>row("prize-"+o.id,prizeName(o,0),"Результат","Вероятность до талантов.",{stats:[stat("Шанс",fmt(weight(o,0)/100)+"%"),...(o.pool.length?[stat("Предметов в группе",o.pool.length)]:[])]})),
   ...allItems,
 ];
 const visitW=waves.filter(w=>w%merchant.visitEvery===0&&w<waves.length);
 const shop=merchant.enabled?[
  row("shop","Таинственный торговец","Лавка","Золото списывается только за выбранный товар.",{stats:[stat("После волн",when(visitW)),stat("Визит",seconds(merchant.visitSeconds)),stat("Экипировка",merchant.gearCount),stat("Шанс легендарки",p(merchant.legendaryChance))],sections:[text("Смена склада","Два соседних визита не повторяют одни и те же товары. В коопе список общий, у каждого покупателя свой лимит."),text("Наценка",visitW.map(w=>w+" → +"+(merchantPricePercent(w)-100)+"%").join(" · "))]}),
  ...merchant.services.map(x=>row("merchant-"+x.id,x.name,"Услуга",serviceText(x),{icon:x.icon,stats:[stat("Базовая цена",money(x.price)),stat("Последний визит",money(merchantPrice(x.price,visitW.at(-1)))),stat("Действие",x.duration?seconds(x.duration):"Сразу")]})),
  ...items.filter(it=>!it.unique).map(it=>({...casinoItem(it,merchant),id:"shop-item-"+it.k,stats:[stat("Первый визит",money(merchantPrice(merchant.gearPrices[it.rank],visitW[0]))),stat("Последний визит",money(merchantPrice(merchant.gearPrices[it.rank],visitW.at(-1))))]})),
 ]:[];
 const abyssNpc=[
  [abyssRoster.possessed,abyssConfig.ordinary[0],null,abyssConfig.levels[0]],
  [abyssRoster.brute,abyssConfig.eliteKind,null,abyssConfig.levels.find(l=>l.special==="elite")],
  [abyssRoster.lord,9,abyssConfig.bossId,abyssConfig.levels.find(l=>l.special==="boss")],
 ].filter(([,k,,tier])=>k!=null&&tier).map(([unit,k,b,tier],i)=>{
  const w=abyssConfig.checkpoints[i]??abyssConfig.checkpoints[0];
  const e=abyssEnemyProfile(s,w,k,b??undefined,tier,n);
  return row("rift-model-"+i,unit.name,unit.type,"Только во Вратах бездны.",{tags:["Событие"],preview:{tab:k===9?2:1,j:k===9?b:k,abyss:i+1},
   stats:profileStats(e,w,[]).slice(0,-1),sections:[text("Испытание",i===0?"Пехота всех сложностей.":tier.title),text("Особенности",i===2?"Финальный босс события. Не использует способность обычного босса основной волны.":"Выходит из существующих ворот отряда.")]});
 });
 if(abyssConfig.enabled)bosses.push(...abyssNpc.filter(x=>x.preview.tab===2));
 const abyss=abyssConfig.enabled?[
  row("abyss","Врата бездны","Испытание","Использует существующие порталы. Не считается основной волной.",{stats:[stat("После волн",when(abyssConfig.checkpoints)),stat("Выбор",seconds(abyssConfig.offerSeconds)),stat("Голосование",seconds(abyssConfig.voteSeconds))],sections:[text("Кооп","Все активные участники должны согласиться. В одиночке голосование не нужно."),text("Прорыв","Доход за убийства остаётся. Бонусы кристаллов фарта и XP отменяются при любом прорыве.")] }),
  ...abyssConfig.levels.map(t=>row("rift-"+t.id,t.title,"Уровень сложности","Значения на каждой активной линии.",{stats:[stat("Врагов",t.count),stat("Здоровье","×"+fmt(t.health)),stat("Скорость","×"+fmt(t.speed)),stat("Золото","×"+fmt(t.gold)),stat("Кристаллы фарта",t.crystals),stat("Опыт",t.xp+" XP")],sections:[text("Последний враг",t.special==="elite"?abyssRoster.brute.name:t.special==="boss"?abyssRoster.lord.name:abyssRoster.possessed.name)]})),
  ...abyssNpc,
 ]:[];
 const events=[
  row("day","День и ночь","Погода","Фаза идёт по времени матча.",{stats:[stat("День",seconds(sky.day)),stat("Ночь",seconds(sky.night)),stat("Модификатор",weatherRules.normal.min+"–"+weatherRules.normal.max+"%")],sections:[text("Что меняется","Выбирается один показатель: урон, скорость атаки, золото или здоровье врагов. Днём эффект в пользу защиты, ночью в пользу врагов.")]}),
  row("blood","Багровая луна","Погода","Начинается на волнах с боссами.",{stats:[stat("Волны",when(waves.filter(bossWave))),stat("Штраф",weatherRules.blood.min+"–"+weatherRules.blood.max+"%"),stat("Предупреждение",seconds(sky.warning))],sections:[text("Что меняется","Штрафует один из показателей: урон башен, скорость атаки или золото.")] }),
  row("gold","Золотая волна","Особая волна","Трофей получает владелец линии.",{stats:[stat("Волна",GOLD_WAVE),stat("Награда","×"+fmt(s.special.goldMultiplier))]}),
  row("invis","Невидимые волны","Особая волна","Нужна аура обнаружения или фонарь торговца.",{stats:[stat("Волны",when(waves.filter(invisible))),stat("Базовый радиус обнаружения",fmt(s.special.detectionRadius))]}),
  ...shop.slice(0,1),...abyss.slice(0,1),
 ];
 const effects=[
  ...auras.map(a=>row("aura-"+a.id,a.name,"Аура",a.text,{icon:a.icon,stats:[stat("Базовая сила",a.base),stat("Базовый радиус",a.radius),stat("Цена башни",money(a.cost))],sections:[text("Суммирование","Из одинаковых аур на одну цель действует сильнейшая.")]})),
  ...merchant.services.filter(x=>x.duration).map(x=>row("effect-"+x.id,x.name,"Услуга",x.description,{stats:[stat("Длительность",seconds(x.duration))]})),
  row("stacking","Пределы эффектов","Правила","Ограничения действуют даже при нескольких источниках.",{stats:[stat("Замедление врага",p(limits.slow)),stat("Замедление босса",p(limits.bossSlow)),stat("Суммарный бонус золота за добивание",p(limits.gold))]}),
 ];
 const profileRows=[
  row("profile","Профиль и звания","Прогресс","Опыт, уровни и кристаллы уникальности сохраняются между матчами.",{stats:[stat("Максимум",MAX+" уровней"),stat("До уровня 2",cost(1)+" XP"),stat("Текущая сложность",levels[d].name),stat("Множитель",live.lab?0:difficultyRate[d]),...ranks.filter(([l])=>l<=MAX).map(([l,t])=>stat("Уровень "+l,t))],sections:[text("Награды",Object.entries(rewards).map(([k,v])=>({normal:"Враг",elite:"Элита",boss:"Босс",waves:"Волна",milestones:"Каждые "+milestone+" волн",wins:"Победа"}[k]??k)+": "+fmt(v[0])+" XP / "+fmt(v[1])+" кр.").join(" · "))]}),

 ];
 const talentRows=[
  row("talent-rules","Таланты и достижения","Правила","Три независимые ветки; очки профиля распределяются вручную и могут быть сброшены бесплатно.",{stats:[stat("Очки","30 максимум"),stat("Уровни","2–31"),stat("Веток",TREE.length),stat("Талантов",treeTalents.length),stat("Пресетов",3)],sections:[text("Доступ к рангу","Первый ярус доступен сразу, второй после 3 очков в ветке, третий после 6. Можно получить до 30 очков; финальный ярус после 20."),text("Кооп","Билд фиксируется хостом в момент старта. Командные импульсы ограничены: одинаковое замедление не суммируется, Хранитель трона срабатывает один раз на команду."),text("Достижения","Автоматический прогресс из авторитетных событий обоих режимов. Награду можно получить в меню, постоянные бонусы применяются со следующего матча. Ранги цепочек не складывают максимальный бонус повторно.")] }),
  ...TREE.flatMap(b=>b.talents.map(t=>row("new-talent-"+t.id,t.name,"Талант",b.name+" · ярус "+(t.tier===6?"Финальный":t.tier),{portrait:"/"+t.icon,tags:[b.name],stats:[stat("Ярус",t.tier===6?"Финальный":t.tier),stat("Вложено в нижние ярусы",t.requirement),stat("Цена ранга","1 очко"),stat("Максимум рангов",t.maxRank)],sections:[...t.values.map((v,i)=>text("Ранг "+(i+1),talentEffectText(t,i+1,"classic")+(t.modeNotes?" · Проклятие: "+talentEffectText(t,i+1,"curse"):""))),...(t.modeNotes?[text("Режимы",t.modeNotes)]:[])]}))),
  ...achievementDefinitions.map(a=>row("new-achievement-"+a.id,a.name,"Достижение",a.description,{portrait:"/achievement-icons/"+(a.icon??a.category)+".webp",tags:[achievementCategories.find(c=>c.id===a.category)?.name??a.category],stats:[stat("Цель",a.goal),stat("Ступень",a.rarity),stat("Режим",a.mode==="all"?"Все режимы":a.mode==="curse"?"Проклятие Бездны":"Классика"),stat("Опыт",a.reward.xp??0)],sections:[text("Награда",[Object.entries(a.reward.mods??{}).map(([k,v])=>namedBonus(v,k)).join(" · "),a.reward.title,a.reward.frame,a.reward.badge].filter(Boolean).join(" · ")||"Отметка профиля")]})),
 ];
 const maps=orderedMapEntries().map(([id,m])=>row("map-"+id,mapName(id),"Карта",mapDescription(id),{tags:[playerLabel(id)],
  stats:[stat("Игроков",playerLabel(id)),stat("Путей",m.paths.length),stat("Открыто на старте",initialPlots(id)),stat("Площадок",m.pads.map(p=>p.length).join(" / ")),stat("Баррикады",m.walls.length?"Есть":"Нет")],
  mapPreview:{paths:m.paths,pads:m.pads,positions:m.paths.map(v=>v[0]),core:m.core},sections:[text("Режим","Выбери свободную позицию до старта. Врата меняют только ворота активных линий.")]}));
 const calendar=seen.map(({w,units})=>{
   const data=preview(s,w);
   const grouping=new Map();
   for(const u of units){const name=u.k===9?chiefs[u.b][0]:monsters[u.k];grouping.set(name,(grouping.get(name)??0)+1);}
   const specials=[w===GOLD_WAVE?"Золотая волна":null,invisible(w)?"Обнаружение":null,bossWave(w)?"Багровая луна":null,
     merchant.enabled&&visitW.includes(w)?"Торговец после зачистки":null,live.mode!=="curse"&&abyssConfig.enabled&&abyssConfig.checkpoints.includes(w)?"Врата бездны после зачистки":null].filter(Boolean);
   return row("wave-"+w,"Волна "+w,"Календарь",data.label,{tags:specials,stats:[stat("Врагов на линии",units.length),stat("Всего",data.total),...Array.from(grouping,([k,v])=>stat(k,v))],sections:[text("События",specials.join(" · ")||"Обычная волна")]});
 });
 const basics=[
  row("economy","Экономика и валюты","Правила","Золото расходуется в матче. Валюты не взаимозаменяемы.",{stats:[stat("Стартовое золото",money(levels[d].gold)),stat("Трон",throneHP(n)+" HP")],sections:[text("Золото","Награда за убийство идёт хозяину исходной линии. Тратить можно на башни, улучшения, заслон и товары."),text("Валюты","Кристаллы фарта для Грума. Кристаллы уникальности — постоянная валюта профиля. Таланты используют очки профиля. Токены строительства открывают новые площадки.")]}),
  row("build","Строительство","Правила","Поставь башню на открытой площадке, затем выбери улучшение.",{stats:[stat("Открытые площадки в начале",initialPlots(live.map)),stat("Ремонт заслона",money(repairCost))],sections:[text("Подбор","Воздушные цели доступны не всем башням. Оцени броню, сопротивление, дальность и поддержку.")] }),
  row("pt2-curse","Проклятие Бездны","Режим","Выбери заклинание перед боем и после пятой волны. Для победы удержи трон до конца сороковой волны.",{stats:[stat("Опыт","×2"),stat("Здоровье трона","50%"),stat("Здоровье врагов","+50%"),stat("Здоровье боссов","+75%")]}),
  row("match-rules","Победа, поражение и кооп","Правила","Доведите оборону до финала; если трон разрушен, матч проигран.",{stats:[stat("Основных волн",waves.length),stat("Первый старт",seconds(durations.initial)),stat("Обычная подготовка",seconds(durations.between))],sections:[text("Подключение","Создайте лобби, сообщите адрес и код комнаты, выберите свободные позиции и подтвердите готовность. Используйте одинаковую версию клиента."),text("Сложность","Доступны: "+Object.values(levels).map(x=>x.name).join(", ")+"."),text("Интерфейс","Атлас и профиль можно смотреть во время матча, не ставя его на паузу.")] }),
 ];
 return [sec("towers","Башни",[...towers.map((_,k)=>tower(k,s.special)),chaosEntry()]),sec("npcs","Обычные противники",npc),sec("bosses","Боссы",bosses.filter(Boolean)),
  sec("casino","Казино Грума",casino),sec("merchant","Таинственный торговец",shop),sec("abyss","Врата бездны",live.mode==="curse"?[]:abyss),sec("events","Игровые события",events),
  sec("items","Предметы и эффекты",[...allItems,...effects]),sec("profile","Профиль и звания",profileRows),sec("talent-tree","Таланты и достижения",talentRows),sec("maps","Карты",maps),
  sec("waves","Календарь волн",calendar),sec("basics","Основы игры",basics)].filter(x=>x.entries.length);
}
