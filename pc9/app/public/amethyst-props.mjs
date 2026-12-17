import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { dealerPose } from "./dealer-motion.mjs";
const loader = new GLTFLoader(), assets = new Map(), jobs = new Map();
export let artRevision = 0;
const active=new Map();
let parent, epoch=0;
function get(name, cb) {
 if(assets.has(name))return assets.get(name);
 if(!jobs.has(name))jobs.set(name,loader.loadAsync("./amethyst-"+name+".glb").then(g=>{
  g.scene.traverse(m=>{ if(!m.isMesh)return; m.castShadow=false; m.receiveShadow=true; m.geometry.computeBoundingSphere(); });
  assets.set(name,g.scene);artRevision++;
 }).catch(()=>null));
 if(cb)jobs.get(name).then(cb);
 return null;
}
export function openAmethyst(group){parent=group;epoch++}
export function closeAmethyst(){for(const [k,o] of active)if(o.userData.epoch!==epoch){o.removeFromParent();active.delete(k)}}
function place(key,name,x,y,z,dir,size){
 const asset=get(name);if(!asset||!parent)return null;
 let o=active.get(key);
 if(!o||o.userData.name!==name){o?.removeFromParent();o=asset.clone(true);o.userData.name=name;parent.add(o);active.set(key,o)}
 o.userData.epoch=epoch;o.position.set(x,y,z);o.rotation.y=dir;o.scale.setScalar(size);return o;
}
function id(o){const l=o.l||1;return "tower-"+o.k+"-"+(o.k===7&&o.aura===8?7+l:l<=2?l-1:(o.branch===2?5:2)+l-3)}
export function readyTower(o){return !!get(id(o))}
export function drawTower(o,x,y,z,dir=0,size=.91,key=o.uid){return !!place("tower/"+key,id(o),x,y,z,dir,size)}
export function drawCasino(s,x,z){
 const root=place("casino","casino",x,.151,z,0,s.map==="amethyst"?.965:1.18);if(!root)return false;
 const p=dealerPose(s), since=s.elapsed-Math.max(...s.history.map(h=>h.at(-1)?.at??-9));
 const phase=p.phase??Math.max(0,Math.min(1,since/2.6));
 const spin=p.clip!=="idle"&&since<3.0;
 for(let i=1;i<=3;i++){
  const reel=root.getObjectByName("Reel"+i);if(reel)reel.rotation.x=spin?Math.max(0,Math.min(1,phase*1.2-.072*(i-1)))*Math.PI*2*(i+2):0;
 }
 const lever=root.getObjectByName("Lever");if(lever)lever.rotation.x=spin?-.5*Math.sin(Math.PI*Math.min(1,phase*4)):0;
 return true;
}
export function placeMap(group,refresh){
 if(group.getObjectByName("AmethystLandscape"))return;
 const mount=()=>{const a=assets.get("map");if(!a||group.getObjectByName("AmethystLandscape")||group.userData.amethystTicket!==ticket)return;
  const o=a.clone(true);o.name="AmethystLandscape";group.add(o);refresh?.()};
 const ticket={};group.userData.amethystTicket=ticket;
 if(get("map",mount))mount();
}
