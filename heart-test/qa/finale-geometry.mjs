import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app');
const load=async n=>import(pathToFileURL(path.join(root,'public',n)));
const T=await load('three.js'),{createHeartFinale,abyssBearing,heartCollapse}=await load('heart-finale.mjs'),{newHeartMaps}=await load('heart-family-maps.mjs');
function parts(name){
 const b=fs.readFileSync(path.join(root,'public',name+'.bin')),buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),magic=new DataView(buf).getUint32(0,true),delta=magic===0x34314648,compact=delta||magic===0x33314648;let o=compact?4:0;
 const out=[];
 while(o<buf.byteLength){
  const [k,n,c]=new Uint32Array(buf,o,3);o+=12;let v;
  if(compact){
   let p;
   if(delta){const raw=new Uint8Array(buf,o,n*6);p=new Int16Array(n*3);const prev=new Int16Array(3);for(let i=0;i<p.length;i++){const u=raw[i]|raw[p.length+i]<<8;p[i]=prev[i%3]=prev[i%3]+((u>>>1)^-(u&1));}}
   else p=new Int16Array(buf,o,n*3);
   o+=n*6;const color=new Uint8Array(buf,o,n*3);o+=n*3;o=(o+3)&~3;v=new Float32Array(n*6);
   for(let i=0;i<n;i++)for(let j=0;j<3;j++){v[i*6+j]=p[i*3+j]/512;v[i*6+3+j]=color[i*3+j]/255;}
  }else{v=new Float32Array(buf,o,n*6);o+=n*24}
  let ix;if(delta){const raw=new Uint8Array(buf,o,c*4);ix=new Uint32Array(c);let prev=0;for(let i=0;i<c;i++){const u=(raw[i]|raw[c+i]<<8|raw[2*c+i]<<16|raw[3*c+i]<<24)>>>0;ix[i]=prev=(prev+((u>>>1)^-(u&1)))>>>0;}}else ix=new Uint32Array(buf,o,c);
  o+=c*4;if(k===0||k===1)out.push({k,v,ix});
 }
 return out;
}
for(const [id,name,bridges] of [['heart','heart',[.785,2.356,3.927,5.498]],...Object.entries(newHeartMaps).map(([id,s])=>[id,'heart-v13-'+id.replace('heart-',''),s.bridgeAngles])]){
 const parent=new T.Group(),finale=createHeartFinale(parent,bridges);let original=0,removed=0;
 for(const {v,ix} of parts(name)){
  const mat=new T.ShaderMaterial({uniforms:{collapsePiece:{value:0}}});
  const start=finale.root.children.length,keep=finale.split(v,ix,mat),created=finale.root.children.slice(start);
  const moved=created.reduce((sum,o)=>sum+o.geometry.index.count,0);
  assert.equal(keep.length+moved,ix.length,'triangle partition neither loses nor duplicates faces');
  original+=ix.length/3;removed+=moved/3;
 }
 const objects=finale.root.children.filter(o=>o.name.startsWith('Heart authored throne section '));assert.ok(objects.length>=6);assert.ok(removed>5000);
 const crystal=new T.Mesh(new T.OctahedronGeometry(1),new T.ShaderMaterial({uniforms:{collapsePiece:{value:0}}}));crystal.position.y=3.87;finale.attachCrystal(crystal);
 const snapshots=()=>objects.map(o=>[...o.position.toArray(),...o.quaternion.toArray(),o.visible]);
 const frame=f=>finale.update({phase:'lost',finale:f},3,false);
 frame(0);assert.equal(heartCollapse.value,0);assert.ok(objects.every(o=>o.visible&&o.position.length()<1e-9));
 frame(2.65);assert.ok(objects.some(o=>o.position.length()>.15));const partial=snapshots();assert.equal(crystal.visible,true);
 frame(3.55);assert.ok(objects.some(o=>o.position.y<-.5));assert.ok(objects.some(o=>{o.updateMatrixWorld(true);const p=o.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(o.matrixWorld),base=o.geometry.boundingBox.getCenter(new T.Vector3());return Math.hypot(p.x-base.x,p.z-base.z)>3;}));
 frame(3.7);assert.ok(finale.root.userData.finale.droplets>0);assert.ok(finale.root.userData.finale.visibleSections>0);
 frame(4.99);assert.ok(objects.every(o=>!o.visible));assert.equal(crystal.visible,false);assert.equal(heartCollapse.value,1);
 frame(2.65);assert.deepEqual(snapshots(),partial,'pose deterministic after late join/rewind');
 finale.update({phase:'prep',finale:0});assert.equal(heartCollapse.value,0);assert.ok(objects.every(o=>o.visible&&o.position.length()<1e-9));assert.equal(crystal.visible,true);assert.equal(crystal.position.y,3.87);
 frame(4.99);finale.reset();assert.equal(heartCollapse.value,0);assert.ok(objects.every(o=>o.visible&&o.position.length()<1e-9));
 const a=abyssBearing(bridges),clear=Math.min(...bridges.map(b=>Math.acos(Math.cos(a-b))));assert.ok(clear>.49,'fall target clear of bridge');
 console.log('PASS',id,'source triangles',original,'falling authored triangles',removed,'sections',objects.length,'bridge clearance radians',clear.toFixed(2),'clock, liquid impact, deterministic pose and reset');
}
