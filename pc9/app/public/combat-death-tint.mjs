// The only material changed is an actor's existing independent fading clone.
// Textures, original shared PBR materials, geometry and animations stay intact.
import * as T from "./three.js";
const color=new T.Color();
const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
export function applyDeathMaterial(original,mat,tint){
 if(original.color&&mat.color){
  mat.color.copy(original.color);
  if(tint&&Number.isInteger(tint.color))mat.color.lerp(color.setHex(tint.color),clamp(tint.amount));
  if(tint)mat.color.multiplyScalar(1-clamp(tint.darken));
 }
 if(original.emissive&&mat.emissive){
  mat.emissive.copy(original.emissive);
  mat.emissiveIntensity=original.emissiveIntensity;
  if(tint&&Number.isInteger(tint.emissive)){
   const strength=clamp(tint.emission);
   mat.emissive.lerp(color.setHex(tint.emissive),strength);
   mat.emissiveIntensity=Math.max(original.emissiveIntensity??0,strength*1.6);
  }
 }
}
