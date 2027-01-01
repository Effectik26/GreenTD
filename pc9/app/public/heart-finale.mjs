// Destruction of the actual authored Heart architecture, not a substitute
// model or a screen-space overlay. Each pose is derived from the finale
// clock so dropped frames, pause and late join cannot rewind the collapse.
import * as T from "./three.js";
import {heartStress} from "./heart-core-v9.mjs";
import {THRONE_BREAK,seed,smooth,clamp01} from "./throne-motion.mjs";
export const emptyCollapseMask=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);emptyCollapseMask.needsUpdate=true;
function rockShard(crystal=false){
 const g=crystal?new T.OctahedronGeometry(1,0):new T.IcosahedronGeometry(1,1);
 const p=g.attributes.position;
 // Same deterministic displacement for identical vertices, including split
 // UV seams. Irregular textured pieces, not regular geometric primitives.
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=.82+.21*Math.sin(x*12.8+y*8.2+z*14.6)+.13*Math.cos(x*6.1-y*10.7+z*7.2);
  p.setXYZ(i,x*n+(crystal?.14*y:0),y*n*(crystal?1.24:.83),z*n+(crystal?.12*y:0));}
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export const heartCollapse={value:0};
export function splitThroneFaces(v,idx){
 const keep=[],groups=Array.from({length:6},()=>[]);
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i]*6,b=idx[i+1]*6,c=idx[i+2]*6;
  const x=(v[a]+v[b]+v[c])/3,y=(v[a+1]+v[b+1]+v[c+1])/3,z=(v[a+2]+v[b+2]+v[c+2])/3;
  // Retain the circular plinth, stairs, separate torch stands and bridges.
  // The arched seat, crown, side buttresses and inlaid gold are distinct
  // authored surfaces in this rectangle above the plinth.
  const torchStand=Math.abs(Math.abs(x)-2.68)<.42&&Math.abs(z+2.48)<.42&&y<3.14;
  const region=!torchStand&&Math.abs(x)<3.78&&z> -3.24&&z<.92&&y>.49&&
    Math.abs(v[a])<4.25&&Math.abs(v[b])<4.25&&Math.abs(v[c])<4.25&&
    (Math.min(v[a+1],v[b+1],v[c+1])>.30||y>1.45);
  const side=x<-.70?0:x>.70?2:1, tier=y>4.5?3:0;
  (region?groups[side+tier]:keep).push(idx[i],idx[i+1],idx[i+2]);
 }
 return {keep:new Uint32Array(keep),groups};
}
export function abyssBearing(bridges=[.785,2.356,3.927,5.498]){
 let best=Math.PI/2,bestScore=-Infinity;
 for(let a=.28;a<Math.PI-.27;a+=.035){
  const clear=Math.min(...bridges.map(b=>Math.acos(Math.cos(a-b))));
  const score=clear-.18*Math.abs(a-Math.PI/2);
  if(score>bestScore){bestScore=score;best=a;}
 }
 return best;
}
function geometryOf(v,faces){
 const lookup=new Map(),pos=[],colors=[],ix=[];
 for(const k of faces){let a=lookup.get(k);if(a===undefined){a=lookup.size;lookup.set(k,a);const j=k*6;pos.push(v[j],v[j+1],v[j+2]);colors.push(v[j+3],v[j+4],v[j+5]);}ix.push(a)}
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function createHeartFinale(live,bridges){
 const root=new T.Group();root.name="Heart · falling throne";live.add(root);
 const bearing=abyssBearing(bridges),dir=new T.Vector3(Math.cos(bearing),0,Math.sin(bearing));
 const axis=new T.Vector3(dir.z,0,-dir.x),pieces=[];
 const mask={value:emptyCollapseMask};
 let canvas,ctx,ortho=63,vertical=41,centerY=1.28,tilt=.777;
 function configureAtlas(width,height,y=1.28,angle=.777){
  ortho=width;vertical=height;centerY=y;tilt=angle;
  if(typeof document==="undefined")return;
  canvas=document.createElement("canvas");canvas.width=1536;canvas.height=Math.round(1536*height/width);
  ctx=canvas.getContext("2d");ctx.fillStyle="#000";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=ctx.strokeStyle="#fff";ctx.lineJoin="round";ctx.lineWidth=5;
 }
 function triangle(ax,ay,az,bx,by,bz,cx,cy,cz){
  if(!ctx)return;
  const c=Math.cos(tilt),s=Math.sin(tilt),w=canvas.width,h=canvas.height;
  const X=x=>(.5+x/ortho)*w,Y=(y,z)=>(.5-((y-centerY)*c-z*s)/vertical)*h;
  ctx.beginPath();ctx.moveTo(X(ax),Y(ay,az));ctx.lineTo(X(bx),Y(by,bz));ctx.lineTo(X(cx),Y(cy,cz));ctx.closePath();ctx.fill();ctx.stroke();
 }
 function addFaceMask(v,indices){
  if(!ctx)return;
  for(let i=0;i<indices.length;i+=3){const a=indices[i]*6,b=indices[i+1]*6,c=indices[i+2]*6;triangle(v[a],v[a+1],v[a+2],v[b],v[b+1],v[b+2],v[c],v[c+1],v[c+2]);}
 }
 function finishMask(){
  if(!canvas)return;
  const softened=document.createElement("canvas");softened.width=canvas.width;softened.height=canvas.height;
  const c=softened.getContext("2d");c.fillStyle="#000";c.fillRect(0,0,softened.width,softened.height);
  c.filter="blur(2px)";c.drawImage(canvas,0,0);
  const t=new T.CanvasTexture(softened);t.colorSpace=T.NoColorSpace;t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;
  if(mask.value!==emptyCollapseMask)mask.value.dispose();mask.value=t;
  canvas=ctx=null;
 }
 function split(v,idx,mat){
  const {keep,groups}=splitThroneFaces(v,idx);
  if(!groups.some(g=>g.length))return idx;
  const local=mat.clone();local.uniforms={...mat.uniforms,collapsePiece:{value:1}};
  for(let j=0;j<groups.length;j++){
   if(!groups[j].length)continue;
   addFaceMask(v,groups[j]);
   const g=geometryOf(v,groups[j]),o=new T.Mesh(g,local);
   const center=g.boundingBox.getCenter(new T.Vector3());o.name="Heart authored throne section "+j;o.frustumCulled=false;
   root.add(o);pieces.push({o,center,j,crystal:false});
  }
  return keep;
 }
 function attachCrystal(o){
  o.updateMatrixWorld(true);
  if(ctx){const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();o.traverse(m=>{
   if(!m.isMesh||!m.geometry?.attributes.position)return;
   const pos=m.geometry.attributes.position,idx=m.geometry.index,n=idx?.count??pos.count;
   const at=(v,i)=>v.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(m.matrixWorld);
   for(let i=0;i<n;i+=3){at(a,i);at(b,i+1);at(c,i+2);triangle(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);}
  });}
  const center=new T.Box3().setFromObject(o).getCenter(new T.Vector3());
  // Keep the source crystal at its exact authored coordinates. For the
  // original map this also keeps its projected UV anchored to source.
  if(o?.material?.uniforms?.collapsePiece)o.material.uniforms.collapsePiece.value=1;
  pieces.push({o,center,j:7,crystal:true,base:o.position.clone(),baseRot:o.rotation.clone(),baseScale:o.scale.clone()});
 }
 const debris=new T.InstancedMesh(rockShard(false),new T.MeshStandardMaterial({color:0xa89a8e,roughness:.91,metalness:.09,emissive:0x301929,emissiveIntensity:.13}),48);
 debris.name="Ceremonial stone wreckage";debris.frustumCulled=false;debris.count=0;root.add(debris);
 const chips=new T.InstancedMesh(rockShard(true),new T.MeshStandardMaterial({color:0xc59be1,emissive:0x7023a0,emissiveIntensity:.37,roughness:.35,metalness:.27}),36);
 chips.name="Broken Heart crystal shards";chips.frustumCulled=false;chips.count=0;root.add(chips);
 const droplets=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({color:0xd36fe9,emissive:0x9b28bb,emissiveIntensity:.8,roughness:.23,metalness:.14}),100);
 droplets.name="Arcane liquid splash";droplets.frustumCulled=false;droplets.count=0;root.add(droplets);
 const shades=[0x957a68,0x7e6a65,0x4d4850,0xb39b80,0x746852],gemShades=[0xaf70c5,0x9a63c8,0xc69fe5,0xd99be0,0x7553bc],shade=new T.Color();
 for(let i=0;i<48;i++)debris.setColorAt(i,shade.setHex(shades[i%shades.length]));
 for(let i=0;i<36;i++)chips.setColorAt(i,shade.setHex(gemShades[i%gemShades.length]));
 debris.instanceColor.needsUpdate=chips.instanceColor.needsUpdate=true;
 function textures(rock){if(rock){debris.material.map=rock;debris.material.needsUpdate=true;}}
 const waveG=new T.RingGeometry(.82,1,64);waveG.rotateX(-Math.PI/2);
 const waves=Array.from({length:3},()=>{const m=new T.Mesh(waveG,new T.MeshBasicMaterial({color:0xd58cff,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));m.visible=false;m.position.set(dir.x*5.75,-2.91,dir.z*5.75);root.add(m);return m;});
 const obj=new T.Object3D(),quat=new T.Quaternion(),temp=new T.Vector3(),vec=new T.Vector3();
 function reset(){
  heartCollapse.value=0;root.visible=true;
  for(const {o,crystal,base,baseRot,baseScale} of pieces){o.visible=true;if(crystal){o.position.copy(base);o.rotation.copy(baseRot);o.scale.copy(baseScale)}else{o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(1);}}
  debris.count=chips.count=droplets.count=0;for(const w of waves)w.visible=false;
 }
 let wasLost=false;
 function update(s,quality=2,soft=false){
  if(!s||s.phase!=="lost"){if(wasLost)reset();wasLost=false;return false}
  wasLost=true;
  const f=Number(s.finale)||0,u=f-THRONE_BREAK,q=smooth((f-.65)/1.46);
  heartCollapse.value=smooth((u+.02)/.35);
  heartStress.value=q*(1-smooth((u-.18)/1.65))*.9;
  for(const p of pieces){
   const {o,center,j,crystal,base,baseRot,baseScale}=p;
   if(!o)continue;
   const d=Math.max(0,u-(crystal?-.13:.035*(5-j))),tip=smooth(d/.69),flight=Math.max(0,d-.54);
   const fall=Math.min(13,2.1*flight+6.2*flight*flight);
   const travel=5.85*smooth(Math.max(0,d-.04)/1.34),spread=(j%3-1)*1.02*smooth(d/.9);
   const a=tip*(crystal?1.30:1.44+.12*(j%3))+.25*flight;
   const tremor=(1-tip)*q*.038*Math.sin(f*37+j*.8);
   quat.setFromAxisAngle(axis,a+tremor);
   // Pivot each heavy section about its own original centroid, then let the
   // falling body accelerate toward the liquid. Core is a portable mesh.
   vec.copy(center).applyQuaternion(quat);
   temp.copy(center).sub(vec).addScaledVector(dir,travel).addScaledVector(axis,spread);
   temp.y-=fall;temp.y+=Math.sin(Math.PI*tip)*.16;
   if(crystal){
    o.position.copy(base).applyQuaternion(quat).add(temp);o.rotation.copy(baseRot);o.quaternion.premultiply(quat);o.scale.copy(baseScale);
   }else{o.position.copy(temp);o.quaternion.copy(quat);}
   // Disappear only after the highest part has passed below the opaque abyss.
   o.visible=fall<12.5;
  }
  const tier=soft?Math.min(quality,1):quality;
  debris.count=u>=0? [16,24,36,48][tier]:0;chips.count=u>=0?[10,18,28,36][tier]:0;
  for(const [batch,crystal] of [[debris,false],[chips,true]]){
   for(let i=0;i<batch.count;i++){
    const a=i*2.399963,delay=.26*seed(i+7),t=Math.max(0,u-delay),r0=.35+1.6*seed(i+3);
    const speed=1.1+1.75*seed(i+19),vx=Math.sin(a)*speed+dir.x*(crystal?2.8:1.3),vz=Math.cos(a)*speed+dir.z*(crystal?2.8:1.3);
    const height=(crystal?3.1:1.15)+2.5*seed(i+21),vy=1.3+2.05*seed(i+31);
    const gravity=8.4,land=(vy+Math.sqrt(vy*vy+2*gravity*(height-.48)))/gravity;
    const s=Math.min(t,land),X=Math.sin(a)*r0+vx*s,Z=-.42+Math.cos(a)*r0+vz*s;
    const inPit=Math.hypot(X,Z)>4.18,after=Math.max(0,t-land);
    const Y=t<land?height+vy*t-.5*gravity*t*t:inPit?.48-5.7*after-3.4*after*after:.48+.24*Math.sin(Math.min(Math.PI,after*12))*Math.exp(-after*3);
    const size=(crystal?.052:.065)+.105*seed(i+42)+((i%9===0&&!crystal)?.09:0);
    obj.position.set(X,Y,Z);obj.rotation.set(i+t*5.8,a+t*3.1,i*.2+t*4.2);
    const k=t<=0||Y< -3.5?0:size;obj.scale.set(k*(.68+.6*seed(i+2)),k*(crystal?1.6+1.2*seed(i+11):.48+.54*seed(i+9)),k*(.54+.67*seed(i+6)));obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);
   }
   batch.instanceMatrix.needsUpdate=true;
  }
  // Liquid impact is delayed until the falling mass reaches the ring. A
  // dense spray follows parabolic trajectories then returns below its surface.
  const splash=u-1.37;
  droplets.count=splash>0&&splash<1.45?[20,40,68,100][tier]:0;
  for(let i=0;i<droplets.count;i++){
   const t=Math.max(0,splash-.13*seed(i)),a=i*2.399963,r=(.4+1.65*seed(i+12))*t;
   const y=-3.1+(3.1+3.8*seed(i+4))*t-5.3*t*t;
   obj.position.set(dir.x*5.75+Math.sin(a)*r,y,dir.z*5.75+Math.cos(a)*r);obj.rotation.set(a,0,t*8);
   const size=y< -3.12?0:(.047+.095*seed(i+6))*(1-.32*t);
   obj.scale.set(size,size*(1.4+Math.abs(3.8-10.6*t)*.17),size);obj.updateMatrix();droplets.setMatrixAt(i,obj.matrix);
  }
  droplets.instanceMatrix.needsUpdate=true;
  waves.forEach((w,i)=>{const a=splash-i*.14;w.visible=a>0&&a<1.12;w.scale.setScalar(.28+Math.max(0,a)*2.35);w.material.opacity=.78*(1-clamp01(a/1.12));});
  root.userData.finale={age:f,sections:pieces.filter(p=>!p.crystal).length,visibleSections:pieces.filter(p=>!p.crystal&&p.o.visible).length,fall:splash,droplets:droplets.count};
  return true;
 }
 return {root,split,attachCrystal,update,reset,configureAtlas,finishMask,mask,textures};
}
