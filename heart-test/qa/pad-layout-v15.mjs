import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const app=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app');
const load=p=>import(pathToFileURL(path.join(app,'public',p)));
const T=await load('three.js');
const {createProjection}=await load('heart-family-projection.mjs');
const {layouts,strideOf,initialPlots,position,owner,isOpen}=await load('data.mjs');
const {wireVersion}=await load('protocol.mjs');
assert.equal(wireVersion,197);
const results=[];
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function routeDist(p,route){let min=Infinity;for(let j=1;j<route.length;j++){const a=route[j-1],b=route[j],dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz;if(!den)continue;const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/den));min=Math.min(min,d(p,[a[0]+t*dx,a[1]+t*dz]));}return min}
for(const map of ['heart-solo','heart-duo','heart-trio','heart']){
 const f=layouts[map],baked=map==='heart'?16:f.bakedPads,expected=map==='heart'?16:24,free=map==='heart'?8:12;
 assert.equal(strideOf(map),map==='heart'?20:24);assert.equal(initialPlots(map),free);assert(f.pads.every(p=>p.length===expected));
 const s={map,gates:f.pads.map((_,i)=>i),built:{},unlocked:{}};
 let minPad=Infinity,minRoute=Infinity,maxRoute=0;
 for(let g=0;g<f.pads.length;g++)for(let j=0;j<expected;j++){
  const id=g*strideOf(map)+j,p=f.pads[g][j];
  assert.deepEqual(position(s,id),p);assert.equal(owner(s,id),g);assert.equal(isOpen(s,id),j<free);
  if(j<baked)continue;
  const dist=routeDist(p,f.paths[g]);minRoute=Math.min(dist,minRoute);maxRoute=Math.max(dist,maxRoute);
  assert(dist>=1.74&&dist<=5.31,'not playable '+map+' '+id+' '+dist);
  for(let row of f.pads)for(let q of row)if(q!==p){minPad=Math.min(minPad,d(p,q));assert(d(p,q)>=2.24,'pad overlap '+map+' '+id+' '+p+' / '+q);}
  assert(d(p,f.core)>=8.8&&d(p,f.paths[g][0])>=4.4,'bridge or gate conflict');
 }
 let meshes=0,triangles=0;
 if(map!=='heart'){
  const k=map.replace(/^heart-/,''),stat=new T.Group(),live=new T.Group(),tex=Array.from({length:9},()=>new T.Texture());
  const b=p=>{const v=fs.readFileSync(path.join(app,'public',p));return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)};
  const meta=(await load('heart-v13-'+k+'-meta.mjs')).default;
  const data=[meta,b('heart-v13-'+k+'.bin'),b('heart-v13-'+k+'-wind.bin'),tex[1],tex[2]];
  createProjection(data,stat,live,{value:0},{value:new T.Vector3(0,1,0)},tex,f);
  const mesh=stat.children.find(o=>o.name==='Additional authored construction sockets');assert(mesh?.isMesh);
  meshes=mesh.userData.padCount;triangles=mesh.geometry.index.count/3;
  assert.equal(meshes,f.pads.length*(expected-baked));assert.equal(triangles,meshes*1124);
  const pos=mesh.geometry.attributes.position,src=mesh.geometry.attributes.padAtlasOffset;
  const extra=f.pads.flatMap(p=>p.slice(baked));for(let i=0;i<extra.length;i++){const [x,z]=extra[i];for(let j=0;j<600;j++){const n=i*600+j;assert(Math.hypot(pos.getX(n)-x,pos.getZ(n)-z)<.981);assert(pos.getY(n)>=-.01&&pos.getY(n)<=.39);assert(Math.hypot(pos.getX(n)+src.getX(n)-f.pads[0][0][0],pos.getZ(n)+src.getY(n)-f.pads[0][0][1])<.981);}}
  for(const o of [...stat.children,...live.children])o.geometry?.dispose();
 }
 results.push({map,pads:f.pads.flat().length,perSector:expected,freePerSector:free,extraRealSockets:meshes,extraTriangles:triangles,minPad:isFinite(minPad)?minPad:null,minRoute:isFinite(minRoute)?minRoute:null,maxRoute});
 console.log('PASS',results.at(-1));
}
fs.writeFileSync('qa/pads/geometry-results.json',JSON.stringify(results,null,2));
