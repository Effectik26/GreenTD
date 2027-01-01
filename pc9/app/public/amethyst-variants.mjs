import {heart} from "./chaos.mjs";
// One visual variant table for a placed tower and its matching portrait.
export function amethystTowerVariant({k,l=1,branch=1,aura}) {
  return k===7 && aura===8 ? 7+l : l<=2 ? l-1 : (branch===2 ? 5 : 2)+l-3;
}
export function amethystTowerPortrait(tower) {
  if(tower.chaos)return heart.portrait;
  if(tower.k===7&&tower.aura>0&&tower.aura<8)return "/solar-"+tower.aura+"-"+amethystTowerVariant(tower)+".webp";
  return "/amethyst-portrait-"+tower.k+"-"+amethystTowerVariant(tower)+".webp";
}

// Match, Atlas and the construction screen use the exact same portrait URLs.
// Decode base and featured evolution portraits off the interaction frame, with
// bounded concurrency, then warm the remaining ranks and aura variants.
let portraitWarm;const decodedPortraits=new Map();
export function warmTowerPortraits(){
  if(typeof Image==="undefined")return Promise.resolve();
  if(portraitWarm)return portraitWarm;
  const priority=[],rest=[];
  for(let k=0;k<9;k++){
    const ids=k===7?Array.from({length:9},(_,i)=>i):[0];
    for(const aura of ids)for(let l=1;l<=5;l++)for(const branch of l<3?[0]:aura===8&&k===7?[2]:[1,2]){
      const path=amethystTowerPortrait({k,l,branch,aura});
      (l===1||((k!==7||aura===0||aura===8)&&l===5)?priority:rest).push(path);
    }
  }
  const paths=[...new Set([...priority,heart.portrait,...rest])];
  const next=()=>new Promise(resolve=>{
    const run=()=>resolve();
    if(typeof requestIdleCallback==="function")requestIdleCallback(run,{timeout:1000});else setTimeout(run,30);
  });
  const decode=async src=>{const img=new Image();img.decoding="async";img.src=src;try{await img.decode();decodedPortraits.set(src,img);}catch{/* real UI still gets its normal image request and error diagnostics */}};
  portraitWarm=(async()=>{for(let i=0;i<paths.length;i+=4){await next();await Promise.all(paths.slice(i,i+4).map(decode));}})();
  return portraitWarm;
}
if(typeof window!=="undefined"){
  if(document.readyState==="complete")void warmTowerPortraits();
  else window.addEventListener("load",()=>void warmTowerPortraits(),{once:true});
}

// Preserve already visible/decoded portraits across snapshot-driven HUD and
// inventory rebuilds. Only nodes with the exact same asset and presentation
// class/size are reused, so an upgrade can never retain a stale-rank image.
const portraitNodeKey=i=>[i.getAttribute("src"),i.className,i.getAttribute("width"),i.getAttribute("height")].join("|");
const isTowerPortrait=i=>/^\/(?:amethyst-portrait-|solar-|chaos\.webp$)/.test(i.getAttribute("src")??"");
export function keepTowerPortraitNodes(root){
 const cache=new Map();
 for(const i of root?.querySelectorAll("img[src]")??[]){
  if(!isTowerPortrait(i)||!i.complete||!i.naturalWidth)continue;
  const key=portraitNodeKey(i);if(!cache.has(key))cache.set(key,[]);cache.get(key).push(i);
 }
 return cache;
}
export function restoreTowerPortraitNodes(root,cache){
 if(!cache?.size)return;
 for(const next of root?.querySelectorAll("img[src]")??[]){
  if(!isTowerPortrait(next))continue;
  const old=cache.get(portraitNodeKey(next))?.shift();if(old)next.replaceWith(old);
 }
}
