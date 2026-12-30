import * as T from "./three.js";
import {mergeGeometries} from "./BufferGeometryUtils.js";

// The original eight upgrade indices share two GLBs. Static batches and maps
// are cached once per shape, moving assemblies remain independent per plot.
export const veinRanks=[1,2,3,4,5,3,4,5];
export function minePaid(a,s){
 return a?.phase==="fight" && (s.phase==="prep"||s.phase==="won") &&
   a.w===s.w && a.abyss?.status!=="active";
}
export function visibleMinePart(name,v){
 const rank=veinRanks[v];
 switch(name){
  case "Cottage": return rank===1;
  case "LowLoft": return rank===2;
  case "HighLoft": return rank>=3;
  case "Rich": return rank===5;
  case "Cart": return rank>=2;
  case "Basket": case "Cable": case "Crane": return rank>=4;
  case "Yield": return v>=2&&v<5;
  case "Buyback": return v>=5;
  default:return name==="Bedrock";
 }
}
const compiled=new WeakMap();
const coinGeo=new T.CylinderGeometry(.056,.056,.021,12);
const coinMat=new T.MeshStandardMaterial({color:0xffc23a,emissive:0xff8505,emissiveIntensity:1.33,roughness:.19,metalness:.73});
const sparkMat=new T.MeshBasicMaterial({color:new T.Color(3.1,1.14,.071),blending:T.AdditiveBlending,transparent:true,depthWrite:false});
const sparkGeo=new T.OctahedronGeometry(.012);
const dummy=new T.Object3D();
function assemble(asset,v){
 let variants=compiled.get(asset);
 if(!variants)compiled.set(asset,variants=new Map());
 if(variants.has(v))return variants.get(v);
 const root=new T.Group(), motions=new Set(["Basket","Cable","Cart"]);
 const batches=new Map();
 for(const group of asset.children){
  if(!visibleMinePart(group.name,v))continue;
  const key=motions.has(group.name)?group.name:"Pithead";
  if(!batches.has(key))batches.set(key,new Map());
  const bin=batches.get(key);
  for(const mesh of group.children){
   const m=mesh.material;
   if(!bin.has(m))bin.set(m,[]);
   bin.get(m).push(mesh.geometry);
  }
 }
 for(const [name,bin] of batches){
  const piece=new T.Group();piece.name=name;
  for(const [mat,geos] of bin){
   const g=geos.length===1?geos[0]:mergeGeometries(geos);
   const m=new T.Mesh(g,mat);
   m.castShadow=!mat.emissive.getHex();m.receiveShadow=true;
   piece.add(m);
  }
  root.add(piece);
 }
 variants.set(v,root);
 return root;
}
function particles(root,geo,mat,count){
 const layer=new T.InstancedMesh(geo,mat,count);
 layer.frustumCulled=false;layer.instanceMatrix.setUsage(T.DynamicDrawUsage);
 root.add(layer);return layer;
}
export function createMine(asset,v,preview){
 const root=assemble(asset,v).clone(true);
 const cart=root.getObjectByName("Cart"),chain=root.getObjectByName("Cable"),load=root.getObjectByName("Basket");
 const coins=particles(root,coinGeo,coinMat,10),sparks=particles(root,sparkGeo,sparkMat,14);
 if(preview){
  const warm=new T.PointLight(0xff950d,1.66,1.43,2);
  warm.position.set(0,.65,.988);root.add(warm);
  const loft=new T.PointLight(0xffa524,.86,.94,2);
  loft.position.set(-.574,1.46,0);loft.visible=v>0;root.add(loft);
 }
 const phase=(v+1)*.315;
 function animate(time,paidAge,detail,disabled,seed=0){
  const t=time+phase+seed*.673;
  const pay=preview?(time+2.1)%4.8:paidAge;
  const active=!disabled&&pay>=0&&pay<1.32;
  const pull=active?Math.min(1,pay*6,(1.32-pay)*4):0;
  if(cart){
   const cycle=.5-.5*Math.cos((preview?time:t)*Math.PI/2.4);
   cart.position.z=-.798*cycle**1.35*(1-pull);
   cart.position.y=.0036*Math.sin(31*t)*cycle*(1-cycle)*4;
  }
  if(chain){
   const dz=-.157*(1-Math.cos(t*2.19));
   chain.scale.y=1-dz/.454;chain.position.y=2.457*(1-chain.scale.y);
   load.position.y=dz;
  }
  coins.visible=active;
  if(active){
   coins.count=detail?10:5;
   for(let j=0;j<coins.count;j++){
    const u=Math.min(1,Math.max(0,(pay-.039*j)/.954)),a=2.4*j;
    const y=.57+4*u*(1-u)*(.92+.41*Math.sin(j*12.72));
    dummy.position.set(Math.sin(a)*u*.67,y,.965+.366*u*Math.cos(a));
    dummy.rotation.set(a+9*u,4*u,2*u);
    dummy.scale.setScalar(Math.sin(Math.PI*u)**.52);dummy.updateMatrix();coins.setMatrixAt(j,dummy.matrix);
   }
   coins.instanceMatrix.needsUpdate=true;
  }
  sparks.visible=detail&&!disabled;
  if(sparks.visible){
   for(let j=0;j<14;j++){
    const u=(t*.54+j*.618)%1,upper=j%2&&v>0;
    dummy.position.set(.24*Math.sin(9*j+u*2),upper?(veinRanks[v]===2?1.71:2.03)+u*.64:.32+u*.62,upper?.251*Math.sin(3*j):.928+.155*Math.cos(11*j+u*2));
    dummy.rotation.set(t,j,t*2);dummy.scale.setScalar(.84*Math.sin(Math.PI*u));dummy.updateMatrix();sparks.setMatrixAt(j,dummy.matrix);
   }
   sparks.instanceMatrix.needsUpdate=true;
  }
 }
 root.userData.mine={animate,dispose(){coins.dispose();sparks.dispose()}};
 return root;
}
