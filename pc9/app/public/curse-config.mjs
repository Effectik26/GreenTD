import { validPlayMode } from "./playtest.mjs";
/** Mode-only rules. Classic never reads any of these multipliers. */
export const CURSE_RULES=Object.freeze({
  enemyHealth:1.5,bossHealth:1.75,enemySpeed:1.15,killGold:0.85,throneHealth:0.5,
  sellRefund:0.5,profileXp:2,luckCrystals:2,
  mandatoryAbyss:Object.freeze({}),abyssPrelude:3,
});
export const gameModes=Object.freeze({
  classic:Object.freeze({id:"classic",name:"Классический",description:"18 волн · Playtest"}),
  curse:Object.freeze({id:"curse",name:"Проклятие Бездны",description:"10 волн · Playtest"}),
});
export const validMode = validPlayMode;
export const cursed = s=>s?.mode==="curse";
