// Curse of the Abyss: shared (browser and authoritative host), immutable spell catalog.
// Timing is simulation seconds, coordinates use the map's world units.
export const SPELL_TUNING=Object.freeze({rarity:{common:50,rare:30,epic:15,legendary:5},draftSeconds:30,normalSlots:3,maxLevel:5,rerollBase:100,rerollGrowth:1.5,rerollsPerDraft:3,bossDamageScale:.28,bossHitCap:.065,bossSlowCap:.34,ordinarySlowCap:.75,wardLock:18,maxZones:24,maxEffects:96,vulnerabilityCap:1.9});
export const SPELL_RARITIES=Object.freeze({common:{name:'Обычная',color:'#aab2c0'},rare:{name:'Редкая',color:'#50aaff'},epic:{name:'Эпическая',color:'#bf77ff'},legendary:{name:'Легендарная',color:'#ffd16d'}});
const upgrade=(id,name,description,add={},mul={})=>({id,name,description,add,mul});
const spell=(id,name,icon,rarity,cooldown,target,radius,duration,description,boss,params,upgrades,legendary)=>({id,name,icon,rarity,cooldown,target,radius,duration,description,boss,...params,upgrades,legendary});
export const SPELLS=Object.freeze({
 meteor:spell('meteor','Метеорит','☄','rare',90,'area',3.7,1,'Через 1 секунду огненный удар на 45% базового здоровья обычного врага.','Урон снижен и ограничен на боссах.',{power:.45,impacts:1},[
  upgrade('damage','Раскалённое ядро','Урон +30%',{},{power:1.3}),upgrade('radius','Широкое падение','Радиус +40%',{},{radius:1.4}),upgrade('cooldown','Быстрый призыв','Перезарядка −20%',{},{cooldown:.8}),upgrade('burn','Огненная земля','Горящая область 8 сек.',{burn:8}),upgrade('extra','Двойной метеор','Ещё одно падение с 50% урона',{extra:1}),upgrade('pierce','Прожигающее ядро','Игнорирует 35% сопротивления',{pierce:.35})],upgrade('legend','Метеоритный дождь','Три удара в течение двух секунд',{rain:1})),
 freeze:spell('freeze','Абсолютный ноль','❄','rare',60,'area',4,5,'Заморозка обычных противников на 5 секунд.','Боссы вместо заморозки замедляются.',{},[
  upgrade('duration','Ледяные оковы','Заморозка +2 сек.',{duration:2}),upgrade('radius','Морозный фронт','Радиус +30%',{},{radius:1.3}),upgrade('cooldown','Холодный ветер','Перезарядка −20%',{},{cooldown:.8}),upgrade('vulnerability','Хрупкий лёд','Замороженные получают +20% урона',{vulnerability:.2}),upgrade('after','Сковывающий иней','После заморозки 4 сек. замедления',{after:4})],upgrade('legend','Вечная мерзлота','Заморозка +3 сек., затем 6 сек. замедления',{duration:3,after:6})),
 overload:spell('overload','Перегрузка','ϟ','epic',90,'area',4.2,8,'Скорость атаки башен +100% на 8 секунд.','Работает и на союзные башни; не складывается.',{haste:1},[
  upgrade('duration','Долгая вспышка','Длительность +4 сек.',{duration:4}),upgrade('haste','Резонанс','Скорость атаки дополнительно +35%',{haste:.35}),upgrade('damage','Высокое напряжение','Усиленные башни: +20% урона',{towerPower:.2}),upgrade('radius','Широкий разряд','Радиус +35%',{},{radius:1.35}),upgrade('cooldown','Энергетическое ядро','Перезарядка −20%',{},{cooldown:.8})],upgrade('legend','Абсолютная перегрузка','Башни наносят дополнительно +50% урона в перегрузке',{towerPower:.5})),
 rift:spell('rift','Разлом времени','⧖','epic',120,'area',4,0,'Возвращает обычных врагов на 6 секунд пути назад.','Боссы получают замедление вместо возврата.',{rewind:6},[
  upgrade('rewind','Глубокий разлом','Возврат на 3 секунды дальше',{rewind:3}),upgrade('radius','Большой разлом','Радиус +35%',{},{radius:1.35}),upgrade('after','Временной шлейф','Замедление на 5 секунд после возврата',{after:5}),upgrade('damage','Урон времени','Дополнительно 25% базового здоровья',{power:.25}),upgrade('cooldown','Сдвиг потока','Перезарядка −20%',{},{cooldown:.8})],upgrade('legend','Разлом континуума','Повторяет возврат через 2 секунды',{echo:1})),
 ward:spell('ward','Последний рубеж','⛨','epic',180,'throne',5,6,'Трон неуязвим 6 секунд. Командная защита с общим интервалом.','Предотвращает урон и от боссов.',{},[
  upgrade('duration','Крепкий заслон','Длительность +3 сек.',{duration:3}),upgrade('slow','Сдерживающий барьер','Замедляет врагов у трона',{wardSlow:.45}),upgrade('heal','Луч надежды','Восстанавливает 5% максимального здоровья',{heal:.05}),upgrade('damage','Кара трона','Урон рядом с троном 25% базового здоровья',{power:.25}),upgrade('cooldown','Вечная стража','Перезарядка −20%',{},{cooldown:.8})],upgrade('legend','Защитник трона','Лечит трон на 8% и наносит урон в зоне защиты',{heal:.08,power:.32,wardSlow:.35})),
 death:spell('death','Проклятие смерти','☠','common',75,'area',4,10,'Враги получают +35% входящего урона на 10 секунд.','Боссы также уязвимы, но усиление ограничено.',{vulnerability:.35},[
  upgrade('damage','Боль','Входящий урон дополнительно +15%',{vulnerability:.15}),upgrade('duration','Долгое проклятие','Длительность +4 сек.',{duration:4}),upgrade('radius','Аура смерти','Радиус +30%',{},{radius:1.3}),upgrade('resist','Порча','Снижает сопротивление и броню на 15%',{shred:.15}),upgrade('spread','Заражение','При гибели проклятие переходит к соседу',{spread:1})],upgrade('legend','Чума Бездны','Проклятие переходит на двух соседей (до 2 поколений)',{spread:2,spreadDepth:2})),
 ash:spell('ash','Пепел Бездны','✹','common',60,'area',3.5,10,'Горящая область: 60% базового здоровья за 10 секунд.','Урон по боссам снижен.',{power:.6},[
  upgrade('damage','Горячий пепел','Периодический урон +30%',{},{power:1.3}),upgrade('radius','Огненный ковёр','Радиус +35%',{},{radius:1.35}),upgrade('duration','Несгораемый пепел','Длительность +4 сек.',{duration:4}),upgrade('slow','Вязкое пламя','Замедляет горящих врагов на 25%',{burnSlow:.25}),upgrade('burst','Взрыв искр','Смерть горящего врага вызывает взрыв (макс. 4 на область)',{burst:1})],upgrade('legend','Пламя хаоса','Создаёт дополнительные горящие области по текущему маршруту',{spreadFire:1})),
 cleanse:spell('cleanse','Очищение','✧','common',90,'area',4,0,'Снимает с башен временные отрицательные эффекты.','Удаляет отключения боссов, не изменяет глобальные правила.',{},[
  upgrade('radius','Чистый свет','Радиус +40%',{},{radius:1.4}),upgrade('immune','Защитное сияние','Иммунитет к отключениям 5 сек.',{immune:5}),upgrade('haste','Благословение','Скорость атаки +30% на 5 сек.',{haste:.3}),upgrade('cooldown','Лёгкость','Перезарядка −20%',{},{cooldown:.8}),upgrade('protect','Стойкость','Защита от отрицательных эффектов на 8 сек.',{immune:8})],upgrade('legend','Чистая душа','Очищение всей команды и иммунитет 8 сек.',{globalCleanse:1,immune:8})),
 greed:spell('greed','Алчность','✪','common',120,'area',3.8,10,'Обычная награда золотом за убийства в области ×2 на 10 сек.','Особые награды и прочие источники золота не затронуты.',{gold:2},[
  upgrade('duration','Долгий контракт','Длительность +5 сек.',{duration:5}),upgrade('radius','Золотой круг','Радиус +35%',{},{radius:1.35}),upgrade('multiplier','Сокровищница','Множитель золота дополнительно +0,35',{gold:.35}),upgrade('cooldown','Золотая спешка','Перезарядка −20%',{},{cooldown:.8})],upgrade('legend','Золотой вихрь','Зона следует за выбравшим область противником до его гибели',{follow:1,duration:4})),
 distortion:spell('distortion','Искажение времени','◴','legendary',180,'self',6,0,'Сокращает оставшуюся перезарядку других обычных заклинаний игрока на 50%.','Не влияет на ультимативное и собственную перезарядку.',{reduction:.5},[
  upgrade('recovery','Поток времени','Сокращение оставшегося времени до 65%',{reduction:.15}),upgrade('allies','Общий ритм','Другие игроки с башнями в области: −20% оставшейся перезарядки',{allies:.2}),upgrade('haste','Быстрый мир','Башни в области получают +25% скорости атаки на 5 сек.',{haste:.25}),upgrade('cooldown','Безвременье','Перезарядка −20%',{},{cooldown:.8})],upgrade('legend','Час Бездны','Сокращает обычные перезарядки союзников в области на 45% и ускоряет их башни',{allies:.45,haste:.4})),
 chain:spell('chain','Цепная молния','↯','common',45,'enemy',4.1,0,'Удар на 45% базового здоровья, затем шесть прыжков с ослаблением.','Урон по боссам снижен.',{power:.45,jumps:7,falloff:.8},[
  upgrade('jumps','Новая дуга','Ещё 3 цели',{jumps:3}),upgrade('damage','Высокий ток','Урон +30%',{},{power:1.3}),upgrade('radius','Большой разряд','Расстояние между целями +35%',{},{radius:1.35}),upgrade('stun','Шок','Оглушает обычных врагов на 1 сек.',{stun:1}),upgrade('extra','Разветвление','Дополнительная цепь с 50% урона',{extra:1})],upgrade('legend','Громовержец','Ещё 7 целей и ослабление урона лишь на 10% за прыжок',{jumps:7,falloff:.1})),
 hole:spell('hole','Чёрная дыра','◉','legendary',150,'area',4.2,6,'Аномалия стягивает врагов к области, наносит 70% базового здоровья за время действия.','Боссы получают урон и ограниченное замедление, но не перемещаются.',{power:.7,slow:.45,pull:2.2},[
  upgrade('duration','Долгий коллапс','Длительность +3 сек.',{duration:3}),upgrade('radius','Горизонт событий','Радиус +35%',{},{radius:1.35}),upgrade('damage','Сжатие','Периодический урон +30%',{},{power:1.3}),upgrade('burst','Коллапс','Финальный взрыв 30% базового здоровья',{finishPower:.3}),upgrade('slow','Гравитация','Дополнительно +20% замедления',{slow:.2})],upgrade('legend','Коллапс пространства','Финальный взрыв 50% базового здоровья и усиленное притяжение',{finishPower:.5,pull:1.7})),
});
const ult=(id,name,icon,description,boss,params={})=>({id,name,icon,description,boss,rarity:'legendary',target:'global',...params});
export const ULTIMATES=Object.freeze({
 armageddon:ult('armageddon','Армагеддон','☄','Массовый удар по всем активным врагам.','Босс теряет не более 19% максимального здоровья и не погибает мгновенно.',{power:1.25}),
 permafrost:ult('permafrost','Вечная мерзлота','❅','Замораживает обычных врагов на всей карте на 10 секунд.','Боссы получают замедление.',{duration:10}),
 intervention:ult('intervention','Божественное вмешательство','✚','Восстанавливает 30% максимального здоровья трона.','Нельзя воскресить уничтоженный трон.',{heal:.3,target:'throne'}),
 fury:ult('fury','Ярость защитников','⚔','Удваивает урон всех башен на 15 секунд.','Одинаковые усиления не складываются.',{duration:15,towerPower:1}),
 loop:ult('loop','Временная петля','↶','Возвращает обычных врагов к началу их маршрутов.','Боссы не перемещаются.'),
 seal:ult('seal','Печать Бездны','⟁','Входящий урон врагов повышается на 65% на 15 сек., особые способности подавляются.','Ключевые фазы Вейрона остаются.',{duration:15,vulnerability:.65}),
});
export const SYNERGIES=Object.freeze({thermal:{name:'Термический шок',description:'Метеорит наносит замороженным +25% урона.'},electric:{name:'Электрический разряд',description:'Молния наносит целям внутри чёрной дыры +20% урона.'},'cursed-flame':{name:'Проклятое пламя',description:'Пепел: +25% урона по заражённым проклятием смерти.'},'second-wind':{name:'Второе дыхание',description:'Перегрузка недавно очищенной башни: ещё +25% скорости.'},'space-break':{name:'Разрыв пространства',description:'Чёрная дыра дополнительно замедляет недавно возвращённых Разломом времени врагов.'}});
export function spellSpec(slot,player,mods={}){
 if(!slot)return null;
 const base=SPELLS[slot.id]||ULTIMATES[slot.id];if(!base)return null;
 const out={...base,level:slot.level||1};
 for(const id of slot.upgrades||[]){const u=[...(base.upgrades||[]),base.legendary].find(x=>x?.id===id);if(!u)continue;
  for(const [k,v] of Object.entries(u.add||{}))out[k]=(out[k]||0)+v;
  for(const [k,v] of Object.entries(u.mul||{}))out[k]=(out[k]||1)*v;
 }
 if(SPELLS[slot.id]){
  out.cooldown=Math.max(25,Math.round(out.cooldown*(mods.cooldown??1)*100)/100);
  out.radius=Math.min(10,out.radius*(mods.radius??1));
  out.duration=Math.min(24,out.duration*(mods.duration??1));
  for(const k of ['power','finishPower'])if(out[k])out[k]*= (1+.06*(out.level-1))*(mods.damage??1);
  if(out.heal)out.heal=Math.min(.2,out.heal*(mods.protection??1));
  if(out.id==='ward')out.duration=Math.min(12,out.duration*(mods.protection??1));
 }
 return out;
}
const active=(s,key,until)=>s.mode==='curse'&&key?.[until]>s.elapsed;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function spellTowerStats(s,t,z){
 if(s.mode!=='curse')return z;
 const haste=active(s,t,'spellHasteUntil')?clamp(t.spellHaste||0,0,1.65):0;
 const power=active(s,t,'spellPowerUntil')?clamp(t.spellPower||0,0,.9):0;
 const fury=active(s,t,'spellFuryUntil')?1:0;
 if(!(haste||power||fury))return z;
 const boost=1+Math.max(power,fury);
 return {...z,phys:z.phys*boost,magic:z.magic*boost,delay:Math.max(.12,z.delay/(1+haste))};
}
export function spellEnemyStats(s,u,z){
 if(s.mode!=='curse')return z;
 const slow=Math.max(active(s,u,'spellSlowUntil')?u.spellSlow||0:0,active(s,u,'spellAfterFreezeUntil')&&!active(s,u,'spellFrozenUntil')? .45:0)*(u.elite==='ghostly'&&!active(s,u,'spellSealUntil') ? .65 : 1);
 const shred=active(s,u,'spellDeathUntil')?u.spellShred||0:0;
 return !(slow||shred)?z:{...z,armor:Math.max(0,z.armor-shred),res:z.res===1?1:Math.max(0,z.res-shred),slow:Math.min(u.k===9?SPELL_TUNING.bossSlowCap:SPELL_TUNING.ordinarySlowCap, Math.max(z.slow,slow))};
}
export function spellIncoming(s,u,power){
 if(s.mode!=='curse')return power;
 const f=Math.max(active(s,u,'spellDeathUntil')?u.spellVulnerability||0:0,active(s,u,'spellSealUntil')?u.spellSealVulnerability||0:0,active(s,u,'spellFrozenUntil')?u.spellFrozenDamage||0:0);
 return power*Math.min(u.k===9?1.5:SPELL_TUNING.vulnerabilityCap,1+f);
}
export function spellLootFactor(s,u){
 if(s.mode!=='curse'||u.abyss||u.summon||u.k===9||u.goldFactor||!u.pos)return 1;
 let factor=1;for(const z of s.curse?.spells?.zones??[])if(z.kind==='greed'&&z.until>s.elapsed&&Math.hypot(u.pos[0]-z.pos[0],u.pos[1]-z.pos[1])<=z.radius)factor=Math.max(factor,z.gold||1);
 return Math.min(3,factor);
}
export function spellThroneProtected(s){return s.mode==='curse'&&s.hp>0&&(s.curse?.spells?.throneUntil||0)>s.elapsed;}
