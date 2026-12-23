// Original GreenTD artwork, keyboard and text remain native UI.
import { SPELLS, ULTIMATES } from "./curse-spell-defs.mjs";
export const spellArtIds=Object.freeze([...Object.keys(SPELLS),...Object.keys(ULTIMATES)]);
export function spellPortrait(id){
 return spellArtIds.includes(id)?"/curse-spell-"+id+".webp":null;
}
export function spellIllustration(id){
 const src=spellPortrait(id);
 return src?'<img class="curse-spell-illustration" src="'+src+'" alt="" decoding="async" draggable="false">':"";
}
