export const bossWarningSeconds=3;
// Normal is the authored strength. Multipliers apply to effect magnitude only.
export const bossAbilityScales=Object.freeze({easy:.85,normal:1,hard:1.10,siege:1.20});
const skill=(id,name,icon,description,values)=>Object.freeze({id,name,icon,description,...values});
const one=x=>Object.freeze([x]);
export const bossAbilities=Object.freeze({
 0:one(skill("undead","Армия мёртвых","☠","Скелеты идут к трону по линии босса.",{thresholds:Object.freeze([.70,.30]),count:4,summonKind:2})),
 1:one(skill("eruption","Извержение","♨","Снижает скорость атаки башен в области.",{period:20,duration:7,radius:8,value:.35})),
 2:one(skill("predator","Инстинкт хищника","➶","На время ускоряет движение босса.",{thresholds:Object.freeze([.50]),duration:8,value:.60})),
 3:one(skill("chain","Цепная молния","ϟ","Временно отключает ближайшие атакующие башни.",{period:18,duration:5,radius:10,count:3})),
 4:one(skill("nature","Сила природы","❧","Восстанавливает долю максимального здоровья каждую секунду. Оглушение прерывает.",{thresholds:Object.freeze([.40]),duration:6,value:.02})),
 5:one(skill("veil","Покров тьмы","◐","Делает босса невидимым для башен без обнаружения.",{period:20,duration:6})),
 6:one(skill("suppression","Подавление Вейрона","✦","Снижает урон ближайших башен во второй фазе.",{period:15,duration:6,radius:10,count:3,value:.30,phase:2})),
 7:one(skill("greed","Золотая жадность","◆","Получает щит, поглощающий часть входящего урона.",{thresholds:Object.freeze([.50]),value:.15})),
});
export const bossPhases=Object.freeze([
 Object.freeze({id:1,name:"Несокрушимый",threshold:1,value:.15,description:"Снижение входящего урона.",icon:"⬟"}),
 Object.freeze({id:2,name:"Подавление",threshold:.60,description:"Периодически ослабляет урон ближайших башен.",icon:"✦"}),
 Object.freeze({id:3,name:"Ярость",threshold:.25,value:.35,slowResistance:.45,description:"Ускоряется и получает сопротивление замедлению.",icon:"▲"}),
]);
