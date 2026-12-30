import { createMine } from "./gold-vein.mjs";
import { prepareTowerReadability, towerReadabilityPreview, authoredFront } from "./tower-readability.mjs";
import { prepareTowerSurfaces } from "./tower-surface.mjs";
import { amethystTowerVariant } from "./amethyst-variants.mjs";
import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { attachTowerEffects, animateTowerEffects, removeTowerEffects } from "./tower-presentation.mjs";
const loader = new GLTFLoader(), assets = new Map(), jobs = new Map();
export let artRevision = 0;
const active=new Map();
let parent, epoch=0;
function get(name) {
 if(assets.has(name))return assets.get(name);
 if(!jobs.has(name))jobs.set(name,loader.loadAsync(name.startsWith("vein")?"./"+name+".glb":"./amethyst-"+name+".glb").then(g=>{
  g.scene.traverse(m=>{ if(!m.isMesh)return; m.castShadow=false; m.receiveShadow=true; m.geometry.computeBoundingSphere(); });
  if(name.startsWith("tower-")){
   prepareTowerSurfaces(g.scene,()=>{artRevision++;});
   prepareTowerReadability(g.scene,Number(name.split("-")[1]));
  }
  assets.set(name,g.scene);artRevision++;
 }).catch(error=>{console.warn("GreenTD: модель башни не загрузилась",name,error);return null;}));
 return null;
}
export function openTowerStage(group){parent=group;epoch++}
function remove(key,o) {
 o.userData.mine?.dispose();
 removeTowerEffects(o);
 o.removeFromParent();
 active.delete(key);
}
export function closeTowerStage(){for(const [k,o] of active)if(o.userData.epoch!==epoch)remove(k,o)}
export function resetTowerStage(){for(const [k,o] of active)remove(k,o);parent=null}
const sameFamily=(root,k)=>root?.userData.towerFamily===k;
function place(key,name,k,variant,x,y,z,dir,size){
 const asset=get(name);
 if(!parent)return null;
 let o=active.get(key);
 if(!asset){
  // Keep the current imported model through the whole async load. Removing it
  // early used to expose a legacy placeholder for one or more rendered frames.
  if(!sameFamily(o,k))return null;
 }else if(!o||o.userData.name!==name||o.userData.towerVariant!==variant){
  const next=k===8?createMine(asset,variant,name==="vein"):asset.clone(true);
  next.userData.name=name;
  next.userData.towerFamily=k;
  next.userData.towerVariant=variant;
  if(o)remove(key,o);
  parent.add(next);active.set(key,next);o=next;
 }
 o.userData.epoch=epoch;o.position.set(x,y,z);o.rotation.y=dir;o.scale.setScalar(size);return o;
}
function id(k,variant){return k===8?"vein-field":"tower-"+k+"-"+variant}
export function readyTower(o) {
 const target=id(o.k,amethystTowerVariant(o));
 return !!get(target)||sameFamily(active.get("tower/"+o.uid),o.k);
}
export function drawTower(o,x,y,z,dir=0,size=.91,key=o.uid,motion={}){
 towerReadabilityPreview(motion.preview);
 const variant=amethystTowerVariant(o);
 const name=o.k===8&&motion.preview?"vein":id(o.k,variant);
 const heading=o.k===8?(motion.preview?dir+.47:.62):authoredFront(o.k,dir,motion.preview);
 const root=place("tower/"+key,name,o.k,variant,x,y,z,heading,size);
 if(root&&o.k===8){
  const w=motion.preview?size:size*.817;
  root.scale.set(w,size,w);
  root.userData.mine.animate(motion.time??0,motion.paidAge??Infinity,motion.detail??true,motion.disabled,Number(o.uid)||0);
  if(motion.preview)document.documentElement.dataset.vein=String(variant);
  return true;
 }
 if(!root)return false;
 if(!root.userData.towerFx)attachTowerEffects(root,o.k,key,root.userData.towerVariant);
 const t=motion.time??0;
 const firedAt=motion.preview?(o.k<7?t-(t%2.8):undefined):motion.showShot!==false?o.firedAt:undefined;
 animateTowerEffects(root,t,firedAt,motion.detail??true,motion.disabled??false,motion.matchTime??t,!motion.preview);
 return true;
}