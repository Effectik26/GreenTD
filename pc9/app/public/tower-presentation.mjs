import { attachTowerHalo, updateTowerHalo, disposeTowerHalo } from "./tower-halo.mjs";
import * as T from "./three.js";
import { addPoisonSolution, cloneFinishedTowerMaterial } from "./tower-surface.mjs";

// Renderer-only: use simulation timestamps for timing, never invent gameplay shots.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tau=2*Math.PI;
const grain=(x)=>{x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967295;};
const hash=(key)=>Array.from(String(key)).reduce((n,c)=>Math.imul(31,n)+c.charCodeAt(0)|0,7);
const color=[0xe5d5ff,0xffb25b,0xcaedff,0xdfbaff,0xa6ce70,0xffdaa0,0xdec4ff,0xf5db94,0xffc879];
const sparkGeom = new T.OctahedronGeometry(1,0);
const frostGeom = new T.IcosahedronGeometry(1,0);
const sparkMats=new Map();
const dummy=new T.Object3D(), tint=new T.Color();
const arcCore=new T.MeshBasicMaterial({color:0xbfc4ff,transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
const arcSoft=new T.MeshBasicMaterial({color:0x765bff,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
const frozen = [
 null,
 null,
 /^Метель ·/,
 /^(Разряд ·|Шпиль · (лиловый разряд|дальний разряд)$)/,
 /^Зелье · (яркие пузырьки|зелёный испарённый контур)$/,
 null,null,null,null,
];
const recoilGroups = {
 1:/^(Тёмный металл верхнего блока|Бордовая эмаль|Горячая сердцевина)$/,
 5:/^(Линза · золотая грань|Печать звезды ·)/,
 6:/^(Дуб под маслом ·|Бордовое дерево ·|Оксидная сталь · бордо$)/,
};
const pulseGroups = [
 /Аметист · грань|Янтарь галереи/,
 /Горячая сердцевина|Тлеющ/,
 /Северный кристалл · грань|Голубая руна/,
 /Грозовой аметист|Шпиль · сердцевина|нить перенапряжения/,
 /Зелье · тёмный тон|Декоративное зелье|Зелье · травяной отблеск/,
 /Линза · золотая грань|Звёздный кристалл/,
 /(?:Небесный|Холодный) кристалл/,
 /(?:линза|инкрустация|Печать|руна)/i,
 /Шахта · лампа|Шахта · жила/,
];
const towerTip = [2.34,2.1,2.3,2.31,2.38,2.52,2.3,1.92,1.45];

function arcMesh(mat, factor) {
  const positions=new Float32Array(1200*3);
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=4+factor;
  m.name=factor===1?"Lightning core":"Lightning corona";
  return m;
}
function particles(k) {
  if(!sparkMats.has(k))sparkMats.set(k,new T.MeshBasicMaterial({color:color[k],transparent:true,opacity:k===4?.42:.76,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const p=new T.InstancedMesh(k===4?frostGeom:sparkGeom,sparkMats.get(k),14);
  p.frustumCulled=false;p.renderOrder=3;p.name="Living tower particles";
  return p;
}
function bolt(seed, start, end, segments, jitter) {
  // Preset endpoints are held still. Texture of the discharge is reproducible
  // and re-struck in timed bursts without sim RNG or authority state.
  const points=[start];
  for(let i=1;i<segments;i++){
    const t=i/segments;
    const wave=Math.sin(Math.PI*t)*jitter;
    points.push(new T.Vector3().lerpVectors(start,end,t).add(new T.Vector3(
      (grain(seed+13*i)-.5)*wave,(grain(seed+29*i)-.5)*wave,(grain(seed+47*i)-.5)*wave)));
  }
  points.push(end);
  return points;
}
const up=new T.Vector3(0,1,0), right=new T.Vector3(1,0,0), V=(x,y,z)=>new T.Vector3(x,y,z);
function writeBolts(obj, paths, thickness) {
 const p=obj.geometry.getAttribute("position");
 let n=0;
 for(const {path,w} of paths){
   const count=path.length-1;
   for(let i=0;i<count;i++){
    const a=path[i],b=path[i+1], axis=b.clone().sub(a).normalize();
    const normal=axis.clone().cross(Math.abs(axis.y)>.93?right:up).normalize();
    const cross=axis.clone().cross(normal).normalize();
    for(const pAxis of [normal,cross]){
      const aw=w*thickness*(1-.83*i/count), bw=w*thickness*(1-.83*(i+1)/count);
      const u=a.clone().addScaledVector(pAxis,aw), v=a.clone().addScaledVector(pAxis,-aw);
      const u2=b.clone().addScaledVector(pAxis,bw), v2=b.clone().addScaledVector(pAxis,-bw);
      for(const q of [u,v,u2,u2,v,v2]) p.setXYZ(n++,q.x,q.y,q.z);
    }
   }
 }
 obj.geometry.setDrawRange(0,n);p.needsUpdate=true;obj.visible=n>0;
}
function powerlight(v,t,shot,detail) {
 const paths=[], fps=shot>.16?23:15, step=Math.floor(t*fps), phase=t*fps-step;
 const seed=v.seed+step*257, h=v.tip;
 const c=shot>.2?3:detail?2:1;
 for(let i=0;i<c;i++){
   const mode=grain(seed+i*619);
   if(i===1 && shot===0 && mode<.41)continue;
   const yaw=grain(seed+i*91+44)*tau;
   const length=.52+mode*.51+shot*.18;
   const start=V(Math.cos(yaw)*.12,h+.014,Math.sin(yaw)*.12);
   const end=V(Math.cos(yaw)*length,h+(.16+grain(seed+i*31+7)*.45)*(i===1?-1:1),Math.sin(yaw)*length);
   const p=bolt(seed+i*751,start,end,detail?7:5,.30+shot*.04);
   const w=(.010+.008*shot)*(phase>.67?.72:1);
   paths.push({path:p,w});
   if(detail){
    const a=p[2], angle=yaw+(i===1?-1:1)*.43;
    const end=a.clone().add(V(Math.cos(angle)*(.26+shot*.15),.08+mode*.22,Math.sin(angle)*(.3+shot*.14)));
    paths.push({path:bolt(seed+i*51+44,a,end,4,.16),w:w*.73});
   }
 }
 writeBolts(v.core,paths,1);
 writeBolts(v.soft,paths,2.6);
}
function animateParticles(v,t,shot,detail) {
 const {particles:p,k,tip,seed}=v;
 const n=detail?(k===2?12:k===4?10:k===3?9:6):k===2?6:k===4?5:shot>0?3:0;
 p.count=n;p.visible=n>0;
 for(let i=0;i<n;i++){
  const b=grain(seed+i*97), c=grain(seed+i*221+7), q=(t*(k===3?1.4:.73+b*.33)+b)%1, angle=c*tau+t*(k===2?1.24:.42);
  let r=.21+c*.47,y=tip+(q-.12)*(.56+c*.31), sx=.027+b*.023, sy=1;
  if(k===2){r+=.16*Math.sin(q*Math.PI); y=tip+.22+Math.sin(angle*1.19+i)*.27;sy=1.55;}
  else if(k===3){y=tip+.16+(q-.5)*.64;r+=q*.28;sx*=.60;sy=1.57;}
  else if(k===4){r*=.85;y=tip-.32+q*(.63+shot*.31);sx*=(.62+.82*q);sy=1.14;}
  else if(k===7){r=(.54+c*.29);y=tip-.36+.12*Math.sin(i+angle)+q*.26;sx*=.60;}
  else if(k===8){r=.28+c*.31;y=.83+.29*q;sx*=.51;}
  else {
    if(shot<.025) {sx=0;}
    else {r=(1-shot)*.30+b*.10;y=tip+(1-shot)*.26*c;sx*=.43+.63*shot;}
  }
  if(k!==2)sx*=Math.sin(Math.PI*q)**.40;
  dummy.position.set(r*Math.cos(angle),y,r*Math.sin(angle));
  if([0,1,5,6].includes(k))dummy.position.z+=.49;
  dummy.scale.set(sx,sx*sy,sx);
  dummy.rotation.set(angle, angle*.7, t*.75);
  dummy.updateMatrix(); p.setMatrixAt(i,dummy.matrix);
  tint.setScalar(.55+.45*b);p.setColorAt(i,tint);
 }
 p.instanceMatrix.needsUpdate=true;
 if(p.instanceColor)p.instanceColor.needsUpdate=true;
}
export function attachTowerEffects(root, kind, key, variant=0) {
 const v={k:kind, seed:hash(key), pulse:[], recoil:[], tip:towerTip[kind], hidden:0};
 let tip=-Infinity;
 root.traverse((mesh)=>{
  if(!mesh.isMesh||Array.isArray(mesh.material))return;
  const m=mesh.material, name=m.name;
  mesh.geometry.computeBoundingBox();
  const bbox=mesh.geometry.boundingBox;
  if(frozen[kind]?.test(name)){
    mesh.visible=false;v.hidden++;
    return;
  }
  const tips=[
   /Отблеск фонаря/,/^Горячая сердцевина$/,/^Северный кристалл · грань/,
   /^Шпиль · сердцевина молний$/,/^Декоративное зелье ·/,/^Линза · золотая грань/,
   /^Небесный кристалл ·/,/(?:линза|кристалл)/i,/Шахта · лампа/,
  ];
  if(tips[kind]?.test(name))tip=Math.max(tip,bbox.max.y);
  if(pulseGroups[kind]?.test(name)&&m.emissive&&m.emissive.getHex()!==0){
   mesh.material=cloneFinishedTowerMaterial(m);
   v.pulse.push({m:mesh.material,gain:m.emissiveIntensity});
  }
  if(recoilGroups[kind]?.test(name)&&bbox.min.y>=1.03)v.recoil.push({mesh,x:mesh.position.x,y:mesh.position.y,z:mesh.position.z});
 });
 if(Number.isFinite(tip))v.tip=tip-(kind===3?.055:kind===2?.16:0);
 if(kind===4&&!root.userData.bakedPoisonSolution){v.solution=addPoisonSolution(root,variant);v.tip=v.solution.height+.12;}
 v.halo=attachTowerHalo(root,kind,variant);
 v.particles=particles(kind);root.add(v.particles);
 if(kind===3){
  v.core=arcMesh(arcCore,1);v.soft=arcMesh(arcSoft,0);
  root.add(v.soft,v.core);
 }
 root.userData.towerFx=v;
 return v;
}
export function removeTowerEffects(root) {
 const v=root?.userData?.towerFx;
 if(!v)return;
 disposeTowerHalo(v.halo);
 for(const p of v.pulse)p.m.dispose();
 v.core?.geometry.dispose();v.soft?.geometry.dispose();
 v.particles.dispose();
 v.solution?.mesh.material.dispose();
}
export function animateTowerEffects(root, t, firedAt, detail=true, disabled=false, matchTime=t, field=true) {
 const v=root.userData.towerFx;
 if(!v)return;
 const age=matchTime-(firedAt??-10), window=v.k===1?.48:v.k===3?.38:.28;
 const shot=!disabled&&age>=-.0001&&age<window ? (1-clamp(age/window,0,1))**1.55:0;
 updateTowerHalo(v.halo,t,v.seed,shot,detail,disabled,field);
 const ambient=disabled?.48:.91+.17*Math.sin(t*3.23+v.seed*.141);
 for(const {m,gain} of v.pulse)m.emissiveIntensity=gain*(ambient+shot*(v.k===3?1.3:.88));
 for(const {mesh,x,y,z} of v.recoil){
  mesh.position.set(x,y+shot*(v.k===1?.032:.01),z-shot*(v.k===1?.105:.046));
 }
 if(v.k===3){
  if(!disabled)powerlight(v,t,shot,detail);
  else { v.core.visible=false;v.soft.visible=false; }
 }
 if(v.solution){
  if(!disabled)v.solution.clock.value=t+(v.seed&255)*.012;
  v.solution.surge.value=shot;
 }
 if(disabled){v.particles.visible=false;return;}
 animateParticles(v,t,shot,detail);
}
