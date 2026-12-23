// Separate, bounded GPU instance pool for Curse effects. Allocated once, no
// gameplay meshes/shadow casters, no per-cast material or buffer allocations.
import * as T from "./three.js";
const solid=new T.MeshBasicMaterial({color:new T.Color(1.35,1.18,1.18)});
const tex=new Uint8Array(32*32*4);
for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const d=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5),i=(y*32+x)*4;
 tex[i]=tex[i+1]=tex[i+2]=255;tex[i+3]=Math.round(255*Math.max(0,1-d)**2);
}
const texture=new T.DataTexture(tex,32,32);
texture.needsUpdate=true;texture.magFilter=texture.minFilter=T.LinearFilter;
const halo=new T.MeshBasicMaterial({map:texture,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.75});
const haze=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.28});
const shapes={
 contour:[new T.TorusGeometry(1,.012,3,32),solid,64],
 ring:[new T.TorusGeometry(.486,.024,3,24),solid,24],
 rim:[new T.TorusGeometry(.44,.06,3,16),solid,24],
 box:[new T.BoxGeometry(),solid,96],
 gem:[new T.OctahedronGeometry(.5),solid,128],
 rock:[new T.DodecahedronGeometry(.55),solid,8],
 orb:[new T.IcosahedronGeometry(.5,0),solid,8],
 beam:[new T.CylinderGeometry(.5,.5,1,4),solid,80],
 glow:[new T.PlaneGeometry(),halo,16],
 smoke:[new T.PlaneGeometry(),haze,6]
};
const vec=new T.Object3D(),color=new T.Color(),delta=new T.Vector3(),up=new T.Vector3(0,1,0);
let current=null;
export function createCurseFxPool(parent){
 const group=new T.Group();group.name="Curse FX (no shadows)";parent.add(group);
 const items={};
 for(const [id,[g,m,cap]] of Object.entries(shapes)){
  const mesh=new T.InstancedMesh(g,m,cap);
  mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0,new T.Color(0xffffff));mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  mesh.count=0;mesh.visible=false;group.add(mesh);items[id]={mesh,cap,n:0};
 }
 group.visible=false;
 return {group,items,used:0,alpha:0,bounds:null,detail:2,limit:0,alphaLimit:0,alphaArea:0,areaLimit:0};
}
export function beginCurseFx(pool,enabled,detail=2,bounds=null){
 current=pool;pool.group.visible=enabled;pool.detail=detail;pool.bounds=bounds;
 pool.used=pool.alpha=pool.alphaArea=0;
 // Four explicit client-only quality budgets. GPU allocations and shadow
 // state never change when quality drops or combat intensity increases.
 pool.detail=Math.max(0,Math.min(3,Math.round(detail)));
 pool.limit=[42,100,180,240][pool.detail];
 pool.alphaLimit=[0,4,10,12][pool.detail];
 pool.areaLimit=[0,18,54,68][pool.detail];
 for(const p of Object.values(pool.items))p.n=0;
}
// Run one invisible warm-up during preparation so the first cast does not
// upload new primitive buffers or compile its three shader variants mid-wave.
export function prewarmCurseFx(pool){
 if(pool.warmed||!pool.group.visible)return;
 pool.warmed=true;
 vec.position.set(-1000,-1000,-1000);vec.scale.setScalar(.001);vec.rotation.set(0,0,0);vec.updateMatrix();
 for(const {mesh,n} of Object.values(pool.items)){
  if(n)continue;
  mesh.setMatrixAt(0,vec.matrix);mesh.setColorAt(0,color.setHex(0xffffff));
  mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,16);mesh.instanceMatrix.needsUpdate=true;
  mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.addUpdateRange(0,3);mesh.instanceColor.needsUpdate=true;
  mesh.count=1;mesh.visible=true;
 }
}
export function endCurseFx(){
 if(!current)return;
 for(const p of Object.values(current.items)){
  const {mesh,n}=p;mesh.count=n;mesh.visible=!!n;
  if(!n)continue;
  mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,n*16);mesh.instanceMatrix.needsUpdate=true;
  mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.addUpdateRange(0,n*3);mesh.instanceColor.needsUpdate=true;
 }
 current=null;
}
export function visibleCurseFx(x,z,r=1){
 const b=current?.bounds;
 return !b||x+r>=b[0]&&x-r<=b[1]&&z+r>=b[2]&&z-r<=b[3];
}
export function remainingCurseFx(){return current?.group.visible?Math.max(0,current.limit-current.used):0;}
function put(id,c,x,y,z,w,h,d,yaw=0,tilt=0,roll=0,quaternion=null){
 if(!current?.group.visible||!visibleCurseFx(x,z,Math.max(w,h,d)))return;
 const p=current.items[id];
 if(p.n>=p.cap||current.used>=current.limit)return;
 if(id==="glow"||id==="smoke"){
  const area=w*h;
  if(current.alpha>=current.alphaLimit||current.alphaArea+area>current.areaLimit)return;
  current.alpha++;current.alphaArea+=area;
 }
 vec.position.set(x,y,z);vec.scale.set(w,h,d);
 if(quaternion)vec.quaternion.copy(quaternion);else vec.rotation.set(tilt,yaw,roll,"YXZ");
 vec.updateMatrix();p.mesh.setMatrixAt(p.n,vec.matrix);
 color.setHex(c&0xffffff);p.mesh.setColorAt(p.n++,color);current.used++;
}
const part=id=>(c,x,y,z,w,h=w,d=w,yaw=0,tilt=0,roll=0)=>put(id,c,x,y,z,w,h,d,yaw,tilt,roll);
export const contour=part("contour"),ring=part("ring"),rim=part("rim"),box=part("box"),gem=part("gem"),jewel=gem,rock=part("rock"),orb=part("orb");
const orient=new T.Quaternion();
export function beam(c,a,b,r){
 delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const h=delta.length();
 if(h<.0001)return;
 orient.setFromUnitVectors(up,delta.normalize());
 put("beam",c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,h,r,0,0,0,orient);
}
export function glow(c,x,y,z,size){
 size=Math.min(3.0,Math.max(.05,size));put("glow",c,x,y,z,size,size,1,0,-.63);
}
export function smoke(x,y,z,w,age,t){
 w=Math.min(2.1,w);put("smoke",0x91929a,x,y,z,w*(1-age*.76),w*(1-age*.56),1,0,-.68,t*.39+age);
}
// Shared purely decorative energy wave. This uses the same fixed pool and
// no DOM/global renderer or game authority.
export function shockWave(x,z,r,c,p,d=1){
 const f=Math.max(0,Math.min(1,p)),a=r*(.09+.91*(1-(1-f)**3)),fade=(1-f)**.72;
 const shade=(f)=>{const k=Math.max(0,Math.min(1,f));return Math.round(8+((c>>16&255)-8)*k)*65536+Math.round(6+((c>>8&255)-6)*k)*256+Math.round(23+((c&255)-23)*k);};
 const circle=(r,col,y)=>{if(r>.015)contour(0x1000000+col,x,y,z,r,r,r,0,Math.PI/2);};
 circle(a,shade(.3+.7*fade),.27+.05*f);
 if(d>0&&fade>.08)circle(a*.88,shade(.45*fade),.32);
 if(d>=2&&fade>.35)glow(shade(fade),x,.30,z,Math.min(3.5,a*1.45)*fade);
}
// Adaptive detail is based on frame intervals, not simulation ticks. Drops
// only the optional Curse cosmetics, never resolution, towers, or gameplay.
export function createCurseFrameBudget(){
 let level=3,bad=0,good=0;
 return {reset(){level=3;bad=good=0},sample(ms,casting,ceiling){
  if(!casting){bad=0;if(++good>=45){level=3;good=0;}return Math.min(level,ceiling);}
  if(ms>42){good=0;if(++bad>=2){level=Math.max(0,level-1);bad=0;}}
  else if(ms<22){bad=0;if(++good>=90){level=Math.min(3,level+1);good=0;}}
  else{bad=0;good=0;}
  return Math.min(level,ceiling);
 }};
}
