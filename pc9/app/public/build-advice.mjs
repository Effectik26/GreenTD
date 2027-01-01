import { amethystTowerPortrait } from "./amethyst-variants.mjs";
export function evolution(k,showChaos=true){
 const steps=[{k,l:1},{k,l:5,branch:1},{k,l:5,branch:2}];
 if(k===3&&showChaos)steps.push({k,l:5,chaos:true});
 if(k===7)steps.push({k,l:5,aura:8});
 return '<div class="evolution">'+steps.map((t,i)=>
   `<figure><img src="${amethystTowerPortrait(t)}" alt=""><figcaption>${t.chaos?"✦":["I","V · A","V · Б","V · Око"][i]}</figcaption></figure>`
 ).join("")+'</div>';
}

import { stats, towers } from "./defense.mjs";
// Advice for the base tower. Upgrades do not change this comparison card.
export const buildAdvice = [
  ["Гоблины, скелеты, гарпии", "Быстрые стрелы по одиночным целям на земле и в воздухе."],
  ["Толпы гоблинов, скелетов и волков", "Взрыв накрывает группу. Не стреляет по гарпиям."],
  ["Волки и другие быстрые наземные враги", "Замедляет группу. Ставьте на повороте перед другими башнями."],
  ["Скелеты, группы врагов и гарпии", "Разряд перескакивает между целями, в том числе воздушными."],
  ["Орки, големы и живучие наземные враги", "Яд наносит урон со временем. Ставьте ближе к началу длинного участка."],
  ["Боссы, орки и големы", "Пробивает броню и бьёт издалека. Лучше против одиночных наземных целей."],
  ["Гарпии", "Наносит им в 4 раза больше урона. Стреляет и по наземным целям."],
  ["Невидимые враги и поддержка башен", "«Обнаружение» раскрывает невидимок. Остальные ауры усиливают башни или ослабляют врагов."],
  ["Не атакует", "Приносит золото после волны. Ставьте там, где не нужна атакующая башня."],
];
export function guideCards() {
  return '<aside class="build-advice"><span class="advice-idle">Наведите на башню, чтобы узнать, против кого она лучше.</span>' +
    buildAdvice.map(([target,reason],j) => {
      const power=towers[j][2], range=stats({k:j,l:1}).range;
      const numbers=power ? '<small>Урон '+power+' · Дальность '+range.toLocaleString("ru")+'</small>' : "";
      return '<div class="advice-item" id="build-advice-'+j+'" data-advice="'+j+'"><strong>'+target+'</strong><span>'+reason+'</span>'+numbers+evolution(j)+'</div>';
    }).join("") + '</aside>';
}
