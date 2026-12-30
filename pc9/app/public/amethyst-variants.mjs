import {heart} from "./chaos.mjs";
// One visual variant table for a placed tower and its matching portrait.
export function amethystTowerVariant({k,l=1,branch=1,aura}) {
  return k===7 && aura===8 ? 7+l : l<=2 ? l-1 : (branch===2 ? 5 : 2)+l-3;
}
export function amethystTowerPortrait(tower) {
  if(tower.chaos)return heart.portrait;
  return "/amethyst-portrait-"+tower.k+"-"+amethystTowerVariant(tower)+".webp";
}
