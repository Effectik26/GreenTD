import {loadCitadel} from "./chaos-model.mjs";
import {createStarEye} from "./star-eye.mjs";
import {createFalcon} from "./falcon.mjs";
import {createSolar} from "./solar.mjs";
import {createWing} from "./wing.mjs";
import {createSpire} from "./thunder.mjs";
import {createWinter} from "./winter.mjs";
import {createMortar} from "./mortar.mjs";
import {createKettle} from "./cauldron.mjs";
import { createMine } from "./gold-vein.mjs";
import { towerReadabilityPreview, authoredFront } from "./tower-readability.mjs";
import { prepareHeartActorLighting } from "./heart-actor-light.mjs";
import { amethystTowerVariant } from "./amethyst-variants.mjs";
import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { attachTowerEffects, animateTowerEffects, removeTowerEffects } from "./tower-presentation.mjs";
const loader = new GLTFLoader(), assets = new Map(), jobs = new Map();
export let artRevision = 0;
const active=new Map();
let parent, epoch=0, atlasStage=false;
const warmRoots = new Map();
const warmKey = (name,variant) => name + ":" + variant;
const fieldNames = ["falcon-field","mortar-field","winter-field","spire-field","brew-field","eye-field","wing-field","solar-field/0","vein-field"];
export let towerGeometryReady = false;
let warming;
function newTower(name,k,variant,asset){
 const next=k===0?createFalcon(variant,name==="falcon"):k===5?createStarEye(variant,name==="eye"):k===7?createSolar(variant,name.startsWith("solar-preview"),Number(name.split("/")[1])):k===6?createWing(variant,name==="wing"):k===3?createSpire(variant,name==="spire"):k===2?createWinter(variant,name==="winter"):k===1?createMortar(variant,name==="mortar"):k===4?createKettle(variant,name==="brew"):k===8?createMine(asset,variant,name==="vein"):asset.clone(true);
 prepareHeartActorLighting(next);
 return next;
}
// The procedural tower factory merges thousands of triangles synchronously.
// Do this once, during map loading, rather than on the player's construction
// frame. One timer per model keeps the loading UI and host's messages live.
// Each detached root is consumed on first placement, not rendered or cloned
// every frame; other placements use the factory's already baked geometry.
export function prepareTowerGeometry(){
 if(warming)return warming;
 warming=(async()=>{
  const warm=(k,v,asset)=>new Promise(resolve=>setTimeout(()=>{
   try{
    const name=fieldNames[k],key=warmKey(name,v);
    if(!warmRoots.has(key))warmRoots.set(key,newTower(name,k,v,asset));
   }catch(e){console.warn("VOIDWARD tower prewarm",k,v,e);}
   resolve();
  },0));
  // Start fetching the mine in parallel with CPU geometry construction.
  get("vein-field");
  const chaos=loadCitadel("field").catch(()=>null);
  for(let v=0;v<8;v++)for(let k=0;k<8;k++)await warm(k,v,true);
  // A slow initial fetch must not skip warming the new mine entirely.
  let timer;await Promise.race([Promise.all([jobs.get("vein-field"),chaos]),new Promise(resolve=>{timer=setTimeout(resolve,12000)})]);clearTimeout(timer);
  if(assets.has("vein-field"))for(let v=0;v<8;v++)await warm(8,v,assets.get("vein-field"));
  towerGeometryReady=true;
 })().catch(error=>{towerGeometryReady=true;console.warn("VOIDWARD tower prewarm",error)});
 return warming;
}
// Prime PBR/effect programs in the same lighting context as the playable map.
// The roots stay detached, but the prepared materials keep the renderer's
// program references alive; no extra draw calls are added to a match.
export function prepareTowerPrograms(renderer,camera,scene){
 const staging=new T.Group();
 for(const [key,root] of warmRoots)if(fieldNames.some(name=>key.startsWith(name+":")))staging.add(root);
 if(!staging.children.length)return Promise.resolve();
 let job;
 try{job=renderer.compileAsync(staging,camera,scene);}
 catch(e){job=Promise.reject(e);}
 return Promise.resolve(job).catch(e=>console.warn("VOIDWARD tower shader prewarm",e)).finally(()=>staging.clear());
}
function get(name) {
 // Only current, authored Gold Vein assets are loaded via GLTF here.
 if(name!=="vein"&&name!=="vein-field")return null;
 if(assets.has(name))return assets.get(name);
 if(!jobs.has(name))jobs.set(name,loader.loadAsync("./"+name+".glb").then(g=>{
  g.scene.traverse(m=>{ if(!m.isMesh)return; m.castShadow=false; m.receiveShadow=true; m.geometry.computeBoundingSphere(); });
  assets.set(name,g.scene);artRevision++;
 }).catch(error=>{if(name==="vein")jobs.delete(name);console.warn("GreenTD: модель башни не загрузилась",name,error);return null;}));
 return null;
}
let previewAssetWarm;
export function prepareTowerPreviewAssets(){
 if(!previewAssetWarm){
  get("vein");
  previewAssetWarm=Promise.all([jobs.get("vein"),loadCitadel("citadel").catch(()=>null)]).finally(()=>{previewAssetWarm=null;});
 }
 return previewAssetWarm;
}
// Pre-build only the requested high-detail avatar after the portrait has
// painted. Deferred roots are consumed on first preview use, and abandoned
// requests are bounded; never compile a huge full atlas on opening it.
const previewNames=["falcon","mortar","winter","spire","brew","eye","wing","solar-preview/0","vein"];
const pendingPreview=new Map();let requestedPreview;
export function cancelTowerPreview(){requestedPreview=null;}
export function previewCached(t){if(t.chaos)return false;const k=t.k??t.j,v=amethystTowerVariant({...t,k}),name=k===7?"solar-preview/"+(t.aura??0):previewNames[k],shown=active.get("tower/atlas");return warmRoots.has(warmKey(name,v))||(shown?.userData.name===name&&shown?.userData.towerVariant===v);}
export function prepareTowerPreview(t){
 if(t.chaos){requestedPreview="chaos";return loadCitadel("citadel").then(()=>true,()=>false);}
 const k=t.k??t.j,variant=amethystTowerVariant({...t,k});
 const name=k===7?"solar-preview/"+(t.aura??0):previewNames[k];
 if(!name)return Promise.resolve(false);
 const key=warmKey(name,variant),shown=active.get("tower/atlas");requestedPreview=key;
 if(warmRoots.has(key)||(shown?.userData.name===name&&shown?.userData.towerVariant===variant))return Promise.resolve(true);
 if(pendingPreview.has(key))return pendingPreview.get(key);
 const work=new Promise(resolve=>{
   const start=async()=>{
    try{
     if(requestedPreview!==key){resolve(false);return;}
     let asset=true;
     if(k===8){get("vein");await jobs.get("vein");asset=assets.get("vein");if(!asset){resolve(false);return;}}
     if(requestedPreview!==key){resolve(false);return;}
     if(!warmRoots.has(key)){
      // A stale selection can keep geometry cached, but not unlimited roots
      // with per-instance GPU materials and particle buffers.
      rememberPreview(key,newTower(name,k,variant,asset));
     }
     resolve(true);
    }catch(error){console.warn("VOIDWARD tower preview",name,variant,error);resolve(false);}
   };
   if(typeof requestAnimationFrame==="function")requestAnimationFrame(()=>setTimeout(start,0));else setTimeout(start,0);
 });
 pendingPreview.set(key,work);void work.finally(()=>pendingPreview.delete(key));
 return work;
}
export function openTowerStage(group,preview=false){parent=group;epoch++;atlasStage=preview}
function disposeModel(o) {
 o.userData.mine?.dispose();
 o.userData.kettle?.dispose();
 o.userData.mortar?.dispose();
 o.userData.winter?.dispose();
 o.userData.spire?.dispose();
 o.userData.wing?.dispose();
 o.userData.falcon?.dispose();
 o.userData.starEye?.dispose();
 o.userData.solar?.dispose();
 removeTowerEffects(o);
 o.removeFromParent();
}
// Keep a small detached LRU of actual preview roots, not battlefield roots.
 // Rapid selection of a recently inspected tower then avoids rebuilding its
 // complex geometry or throwing away material program references on each click.
function rememberPreview(key,o){
 const saved=warmRoots.get(key);
 if(saved&&saved!==o)disposeModel(saved);
 warmRoots.delete(key);
 while([...warmRoots.keys()].filter(key=>!fieldNames.some(n=>key.startsWith(n+":"))).length>=6){
  const drop=[...warmRoots.keys()].find(key=>!fieldNames.some(n=>key.startsWith(n+":")));
  disposeModel(warmRoots.get(drop));warmRoots.delete(drop);
 }
 o.removeFromParent();warmRoots.set(key,o);
}
function remove(key,o){
 active.delete(key);
 if(key==="tower/atlas"&&o.userData.name!=null&&o.userData.towerVariant!=null)
  rememberPreview(warmKey(o.userData.name,o.userData.towerVariant),o);
 else disposeModel(o);
}
export function closeTowerStage(){for(const [k,o] of active)if(o.userData.epoch!==epoch){
 // Keep live geometry and shader programs while book model is inspected.
 // Returning to battle refreshes current roots and releases removed ones.
 if(atlasStage&&k!=="tower/atlas")o.visible=false;
 else remove(k,o);
}}
export function resetTowerStage(){for(const [k,o] of active)remove(k,o);parent=null}
const sameFamily=(root,k)=>root?.userData.towerFamily===k;
function place(key,name,k,variant,x,y,z,dir,size){
 const asset=k===0||k===5||k===7||k===6||k===3||k===2||k===1||k===4||get(name);
 if(!parent)return null;
 let o=active.get(key);
 if(!asset){
  // Keep the current imported model through the whole async load. Removing it
  // early used to expose a legacy placeholder for one or more rendered frames.
  if(key==="tower/atlas"||!sameFamily(o,k))return null;
 }else if(!o||o.userData.name!==name||o.userData.towerVariant!==variant){
  const keyForWarm=warmKey(name,variant);
  const next=warmRoots.get(keyForWarm)??newTower(name,k,variant,asset);
  warmRoots.delete(keyForWarm);
  next.userData.name=name;
  next.userData.towerFamily=k;
  next.userData.towerVariant=variant;
  if(k===4&&o?.userData.name===name)next.userData.kettle.upgradeFrom(o.userData.towerVariant);
  if(o)remove(key,o);
  parent.add(next);active.set(key,next);o=next;
 }
 o.visible=true;o.userData.epoch=epoch;o.position.set(x,y,z);o.rotation.y=dir;o.scale.setScalar(size);return o;
}
function id(k){return k===8?"vein-field":null}
export function readyTower(o) {
 if(o.k===0||o.k===5||o.k===7||o.k===6||(o.k===3&&!o.chaos)||o.k===2||o.k===1||o.k===4)return true;
 const target=id(o.k,amethystTowerVariant(o));
 return !!get(target)||sameFamily(active.get("tower/"+o.uid),o.k);
}
export function drawTower(o,x,y,z,dir=0,size=.91,key=o.uid,motion={}){
 if(o.chaos||!Number.isInteger(o.k)||o.k<0||o.k>8)return false;
 towerReadabilityPreview(motion.preview);
 const variant=amethystTowerVariant(o);
 const name=o.k===0?(motion.preview?"falcon":"falcon-field"):o.k===5?(motion.preview?"eye":"eye-field"):o.k===7?(motion.preview?"solar-preview/":"solar-field/")+(o.aura??0):o.k===6?(motion.preview?"wing":"wing-field"):o.k===3?(motion.preview?"spire":"spire-field"):o.k===2?(motion.preview?"winter":"winter-field"):o.k===1?(motion.preview?"mortar":"mortar-field"):o.k===4?(motion.preview?"brew":"brew-field"):o.k===8&&motion.preview?"vein":id(o.k,variant);
 const heading=(o.k===0||o.k===5)?(motion.preview?dir+.16:.33):o.k===7?(motion.preview?dir+.159:.26):o.k===6?(motion.preview?dir+.22:.31):o.k===3?(motion.preview?dir+.22:.31):o.k===2?(motion.preview?dir+.24:.39):o.k===1?(motion.preview?dir:0):o.k===4?(motion.preview?dir+.13:.22):o.k===8?(motion.preview?dir+.47:.62):authoredFront(o.k,dir,motion.preview);
 const root=place("tower/"+key,name,o.k,variant,x,y,z,heading,size);
 if(root&&(o.k===0||o.k===5)){
  const age=motion.preview?(motion.attackAge??10):motion.showShot&&o.firedAt!=null?motion.matchTime-o.firedAt:10
  const left=o.cd??(o.delay-age)
  const charge=motion.preview?motion.charge??0:motion.showShot&&left>0?Math.max(0,1-Math.max(0,left-(motion.frameOffset??0))/.49):0
  const part=o.k===0?root.userData.falcon:root.userData.starEye
  part.animate(motion.time??0,motion.preview?motion.aim??0:dir-heading,age,charge,motion.disabled)
  return true
 }
 if(root&&o.k===7){
  const radius=motion.preview?1.76:(motion.auraRadius??o.range??0)/size
  root.userData.solar.animate(motion.time??0,radius,motion.auraOpacity??1)
  return true
 }
 if(root&&o.k===6){
  const age=motion.preview?(motion.attackAge??10):motion.showShot&&o.firedAt!=null?motion.matchTime-o.firedAt:10
  const left=o.cd??(o.delay-age)
  const charge=motion.preview?motion.charge??0:motion.showShot&&left>0?Math.max(0,1-Math.max(0,left-(motion.frameOffset??0))/.52):0
  root.userData.wing.animate(motion.time??0,age,charge,motion.disabled)
  return true
 }
 if(root&&o.k===3){
  const age=motion.preview?(motion.attackAge??10):motion.showShot&&o.firedAt!=null?motion.matchTime-o.firedAt:10
  const left=o.cd??(o.delay-age)
  const charge=motion.preview?motion.charge??0:motion.showShot&&left>0?Math.max(0,1-Math.max(0,left-(motion.frameOffset??0))/.52):0
  root.userData.spire.animate(motion.time??0,age,charge,motion.disabled)
  return true
 }
 if(root&&o.k===2){
  const age=motion.preview?(motion.attackAge??10):motion.showShot&&o.firedAt!=null?motion.matchTime-o.firedAt:10
  const left=o.cd??(o.delay-age)
  const charge=motion.preview?motion.charge??0:motion.showShot&&left>0?Math.max(0,1-Math.max(0,left-(motion.frameOffset??0))/.66):0
  root.userData.winter.animate(motion.time??0,age,charge,motion.disabled)
  return true
 }
 if(root&&o.k===1){
  const age=motion.preview?(motion.attackAge??10):motion.showShot&&o.firedAt!=null?motion.matchTime-o.firedAt:10
  const left=o.cd??(o.delay-age)
  const charge=motion.preview?motion.charge??0:
   o.l===5?(motion.showShot&&left>0?Math.max(0,1-Math.max(0,left-(motion.frameOffset??0))/.78):0):
   age>=0&&age<o.delay?Math.max(0,1-(o.delay-age)/.51):0
  root.userData.mortar.animate(motion.time??0,age,charge,motion.disabled,motion.preview?(motion.aim??0):dir)
  return true
 }
 if(root&&o.k===4){
  const age=motion.preview?(motion.attackAge??10):motion.showShot&&o.firedAt!=null?motion.matchTime-o.firedAt:10
  const charge=motion.preview?motion.charge??0:age>=0&&age<o.delay?Math.max(0,1-(o.delay-age)/.34):0
  root.userData.kettle.animate(motion.time??0,age,charge,motion.disabled)
  if(motion.preview)document.documentElement.dataset.kettle=String(variant)
  return true
 }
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