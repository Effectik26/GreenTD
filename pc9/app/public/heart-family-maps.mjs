// Data-only catalogue: usable identically by browser, host and QA.
import solo from "./heart-family-solo.mjs";
import duo from "./heart-family-duo.mjs";
import trio from "./heart-family-trio.mjs";
export const newHeartMaps = Object.freeze({"heart-solo":solo,"heart-duo":duo,"heart-trio":trio});
export const isNewHeart = id=>Object.hasOwn(newHeartMaps,id);
export const isHeartFamily = id=>id==="heart"||isNewHeart(id);
export function heartFooting(map,x,z,gate){
  if(!isHeartFamily(map.id??"heart"))return 0;
  const start=map.paths[gate]?.[0]??map.core;
  const clamp=x=>Math.max(0,Math.min(1,x));
  return .621*clamp((4.12-Math.hypot(x-start[0],z-start[1]))/1.18)+.4*clamp((8-Math.hypot(x-map.core[0],z-map.core[1]))/4);
}
