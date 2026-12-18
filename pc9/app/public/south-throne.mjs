import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { clone } from "./SkeletonUtils.js";
import { illuminate } from "./dusk.mjs";
import { box, bevel, drum, gem, ring, shadow, joint, bar, brass, gold, shine, PI } from "./forge.mjs";

export const southThroneSite = Object.freeze({ x:0, z:-16.65, end:-10.72, halfWidth:1.46 });
export const southThroneRoad = Object.freeze([[0,-15.22],[0,southThroneSite.end]]);
export function southThroneClear(x,z){
 const depth=z-southThroneSite.z,side=Math.abs(x);
 return (depth>-1.65 && depth<2.07 && side<2.55) ||
   (depth>=1.9 && z<southThroneSite.end+.06 && side<1.5);
}
// Same original terrain canvas, independent seed. Never touches fields/road graphs.
export function paintThroneRoad(g){
 const [[,z0],[,z1]]=southThroneRoad, q=PI/2;
 let seed=52711;
 const f=()=>(seed=(seed*48271)%2147483647)/2147483647;
 g.save();
 g.lineCap="butt";
 for(const [line,c] of [[2.96,"#5360418a"],[2.80,"#8f7028ab"],[2.65,"#987042"],[2.54,"#ba9365"]]){
  g.beginPath();g.moveTo(0,z0);g.lineTo(0,z1);
  g.lineWidth=line;g.strokeStyle=c;g.stroke();
 }
 const faces=["#c59c69","#b88e60","#d6af78","#cfaa75","#dfb97f"];
 const edges=["#a09873","#857359","#b29b76"];
 for(let row=-4;row<=4;row++){
  const curb=Math.abs(row)===4;
  for(let z=z0+(Math.abs(row)%2)*.09;z<z1-.08;){
   const w=Math.min(z1-z,.24+f()*.28),h=curb?.179:(.244+f()*.058);
   if(w<.10)break;
   g.save();g.translate(row*.305+f()*.046-.023,z);g.rotate(q+.12*(f()-.5));
   g.beginPath();g.moveTo(.021,-h*.5);g.lineTo(w-.038,-h*.5);
   g.lineTo(w-.01,-h*.24);g.lineTo(w-.025,h*.40);
   g.lineTo(w-.067,h*.5);g.lineTo(.033,h*.5);g.lineTo(.005,h*.18);g.closePath();
   const colors=curb?edges:faces;
   g.fillStyle=colors[Math.floor(f()*colors.length)];g.fill();
   g.strokeStyle=curb?"#655340":"#ad81527a";g.lineWidth=.016;g.stroke();
   g.fillStyle="#ffe4ab73";g.fillRect(.039,-h*.45,Math.max(0,w-.118),.021);
   g.restore();z+=w;
  }
 }
 // Narrow trim and a dark-gold insignia distinguish a ceremonial spur at a glance.
 for(const x of [-1.365,1.365]){
  g.strokeStyle="#6a5238";g.lineWidth=.039;
  g.beginPath();g.moveTo(x,z0);g.lineTo(x,z1);g.stroke();
 }
 g.restore();
}

function stonework(){
 const ash=0x4b4a52, edge=0x66606b, deep=0x302d3f, carmine=0x542735, cloth=0x561b34;
 shadow(0,.016,0,5.25,4.25);
 bevel(deep,0,.17,-.16,4.96,.30,3.27);
 bevel(ash,0,.32,-.20,4.76,.23,3.04);
 bevel(edge,0,.433,-.21,4.62,.136,2.86);
 // The lower three courses are actual steps, not navigation/collision surfaces.
 for(let j=0;j<3;j++){
  const y=.08+.073*j,z=1.85-j*.27,w=3.68-.25*j;
  bevel(j%2?ash:edge,0,y,z,w,.15+j*.137,.54);
  box(0xa2997b,0,y+.081+.065*j,z+.21,w*.90,.026,.048);
 }
 bevel(deep,0,.322,.48,3.26,.224,1.71);
 bevel(ash,0,.453,.50,3.17,.042,1.59);
 box(0x78605b,0,.438,1.295,3.02,.037,.078);
 // Real seat under the posed pelvis and braced footrest beneath the boots.
 bevel(ash,0,1.211,-.35,3.70,.412,1.66);
 bevel(carmine,0,1.43,-.27,3.51,.118,1.53);
 box(brass,0,1.461,.465,3.48,.051,.077);
 bevel(deep,0,2.64,-.93,4.31,2.89,.58);
 bevel(carmine,0,2.65,-.580,2.73,2.55,.211);
 box(cloth,0,2.67,-.461,1.38,2.42,.093);
 for(let j=0;j<3;j++){
  const w=2.92-j*.54,y=3.99+j*.237;
  bevel(j===0?ash:deep,0,y,-.91,w,.36,.58);
  box(brass,0,y+.138,-.609,w*.85,.048,.093);
 }
 gem(shine+0xb53945,0,4.53,-.611,.45,.64,.171);
 gem(shine+0xffba79,0,4.55,-.503,.106,.24,.043);
 for(const d of [-1,1]){
  bevel(deep,d*2.14,2.51,-.72,.613,3.34,.69);
  bevel(ash,d*2.22,1.20,.14,.55,1.37,1.05);
  bevel(edge,d*2.2,1.90,.33,.61,.21,1.43);
  box(brass,d*2.2,2.016,.36,.55,.059,1.28);
  gem(shine+0xa92a3d,d*2.17,2.075,1.019,.213,.237,.178);
  box(brass,d*2.14,3.11,-.423,.077,1.79,.070);
  box(edge,d*2.135,4.14,-.72,.69,.23,.78);
  gem(ash,d*2.155,4.34,-.75,.477,.58,.511);
  gem(gold,d*2.15,4.51,-.446,.139,.374,.133);
  bar(brass,[d*1.87,3.35,-.446],[d*1.4,3.91,-.445],.049);
  bevel(ash,d*2.11,.654,1.12,.63,.98,.62);
  box(brass,d*2.11,1.17,1.12,.644,.11,.64);
  drum(0x35232c,d*2.11,1.27,1.12,.46,.148,.46);
  gem(shine+0xff9e58,d*2.11,1.42,1.12,.153,.36,.154,.11*d);
 }
 for(const d of [-1,1])for(let j=0;j<11;j++){
  const z=1.62+j*.371;
  box(j%2===1?0x89745c:0x9d8c6a,d*1.36,.044,z,.20,.11,.354);
 }
 joint(0,.037,4.92,0,0,0,1,()=>{
  ring(gold,0,0,0,1.12,1.12,1.12,0,PI/2);
  for(let j=0;j<4;j++)box(brass,0,.002,(j-1.5)*.166,.105,.019,.092,PI/4);
 });
}
const loader=new GLTFLoader();
let seatedSource;
const scenery=new WeakMap();
export function syncSouthThrone(parent,s){
 const holder=scenery.get(parent);
 if(!holder?.parent||s?.map!=="south-study")return false;
 const visible=s.w<40;
 if(visible===holder.visible)return false;
 holder.visible=visible;
 return true;
}
export function poseSeatedVeyron(model){
 const node=name=>{
  const b=model.getObjectByName(name);
  if(!b?.isBone)throw Error("Missing Veyron seat joint "+name);
  return b;
 };
 node("Pelvis").position.y=1.39;
 node("Chest").rotation.x=.085;
 node("Crown").rotation.x=-.065;
 node("Banner").rotation.x=-.55;
 for(const tag of ["-1","1"]){
  const hip=node("Hip"+tag),knee=node("Knee"+tag),ankle=node("Foot"+tag);
  hip.rotation.x=-1.27;
  knee.rotation.x=1.36;
  ankle.rotation.x=-.09;
  const side=Number(tag);
  // Tuck the elbows and turn the eclipse inward to clear the armrests.
  node("Arm"+tag).rotation.set(-.16,0,-side*.35);
  node("Elbow"+tag).rotation.set(.198,0,-side*.08);
  node("Hand"+tag).rotation.set(-.08,side===1?-.88:0,0);
 }
 model.updateMatrixWorld(true);
 return model;
}
function source(){
 return seatedSource??=loader.loadAsync("./veyron.glb").then(g=>{
  g.scene.traverse(o=>{
   if(!o.isMesh)return;
   o.frustumCulled=false;
   o.castShadow=true;
   o.receiveShadow=true;
   o.raycast=()=>{};
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(mat?.isMeshStandardMaterial)mat.onBeforeCompile=(shader)=>illuminate(shader);
   }
  });
  return g.scene;
 });
}
export function buildSouthThrone(parent,refresh){
 joint(southThroneSite.x,0,southThroneSite.z,0,0,0,1,stonework);
 const holder=new T.Group();
 holder.name="South Gates · throne scenery (no combat)";
 holder.position.set(southThroneSite.x,.193,southThroneSite.z-.36);
 parent.add(holder);
 scenery.set(parent,holder);
 source().then(asset=>{
  if(!holder.parent)return;
  const seated=poseSeatedVeyron(clone(asset));
  seated.name="Veyron · seated set dressing";
  seated.traverse(o=>{if(o.isMesh)o.raycast=()=>{};});
  holder.add(seated);
  refresh?.();
 }).catch(e=>console.warn("South Gates throne display",e));
 return holder;
}
