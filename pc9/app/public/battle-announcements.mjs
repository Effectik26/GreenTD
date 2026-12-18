import { abyssAppearance } from "./abyss-roster.mjs";
import { bosses } from "./creatures.mjs";
import { bossAt, count, sieges } from "./waves.mjs";
import { phase, skyTime, moonNotice, modifierText } from "./sky.mjs";
import { MIDAS, invisible } from "./special.mjs";

export function bossNames(w,n=1) {
  const ids=w>=37 ? sieges[w-37] : [bossAt(w,1,n)];
  return ids?.map(k=>bosses[k]).filter(Boolean).join(" · ") || "";
}
export function skyCards(s,i,lastPhase) {
  const cards=[];
  const moon=moonNotice(s,i);
  if(moon){
    const warning=moon[0].startsWith("blood");
    if(warning) {
      const w=s.w+1;
      cards.push([moon[0],"blood","Багровая ночь близко",
        "Волна "+w+" · "+bossNames(w,s.laneSize)+(invisible(w)?" · нужна аура «Обнаружение»":"")+" · случайный штраф 10–20%"]);
    } else cards.push([moon[0],"blood","Багровая ночь",modifierText(s.weather,s.talents?.[i]) || "Волна "+s.w+" · начался бой с боссами"]);
  }
  const current=phase(s);
  if(!s.sync && !s.paused && (s.phase==="prep" || s.phase==="fight")){
    const n=skyTime(s).number, effect=modifierText(s.weather,s.talents?.[i]);
    if(current==="night")cards.push(["night"+n,"night","Наступила ночь",effect || "Ночная фаза · "+skyTime(s).duration+" с"]);
    if(current!=="blood" && lastPhase==="blood")
      cards.push(["aftermath"+s.w,"dawn","Багровая ночь закончилась",effect || (current==="day"?"Дневная фаза":"Обычная ночь")]);
    else if(current==="day" && lastPhase==="night")
      cards.push(["dawn"+n,"dawn","Наступил рассвет",effect || "Дневная фаза"]);
  }
  return {cards,current};
}
export function arrivals(s) {
  return s.units.filter(u=>u.k===9 && u.boss!==MIDAS && bosses[u.boss] && s.elapsed-(u.spawnAt??s.elapsed)<6)
    .map(u=>{
      const skin=abyssAppearance(u);
      return skin ? ["abyss-arrival"+s.w,"boss",skin.name+" вышел","Врата бездны · «Гнев бездны»"]
        : ["arrival"+s.w+"-"+u.boss,"boss","Босс вышел",bosses[u.boss]+" · волна "+s.w];
    });
}
