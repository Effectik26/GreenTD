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
 if(!jobs.has(name))jobs.set(name,loader.loadAsync("./amethyst-"+name+".glb").then(g=>{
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
export function closeTowerStage(){for(const [k,o] of active)if(o.userData.epoch!==epoch){removeTowerEffects(o);o.removeFromParent();active.delete(k)}}
function place(key,name,x,y,z,dir,size){
 const asset=get(name);if(!asset||!parent)return null;
 let o=active.get(key);
 if(!o||o.userData.name!==name){removeTowerEffects(o);o?.removeFromParent();o=asset.clone(true);o.userData.name=name;parent.add(o);active.set(key,o)}
 o.userData.epoch=epoch;o.position.set(x,y,z);o.rotation.y=dir;o.scale.setScalar(size);return o;
}
function id(o){return "tower-"+o.k+"-"+amethystTowerVariant(o)}
export function readyTower(o){return !!get(id(o))}
export function drawTower(o,x,y,z,dir=0,size=.91,key=o.uid,motion={}){
 towerReadabilityPreview(motion.preview);
 const root=place("tower/"+key,id(o),x,y,z,authoredFront(o.k,dir,motion.preview),size);
 if(!root)return false;
 if(!root.userData.towerFx)attachTowerEffects(root,o.k,key,amethystTowerVariant(o));
 const t=motion.time??0;
 const firedAt=motion.preview?(o.k<7?t-(t%2.8):undefined):motion.showShot!==false?o.firedAt:undefined;
 animateTowerEffects(root,t,firedAt,motion.detail??true,motion.disabled??false,motion.matchTime??t,!motion.preview);
 return true;
}