import fs from 'node:fs'
import * as T from './app/public/three.js'
const data=fs.readFileSync('app/public/veyron.glb'),n=data.readUInt32LE(12),glb=JSON.parse(data.subarray(20,20+n)),nodes=glb.nodes.map(n=>{let o=new T.Object3D();o.name=n.name;if(n.translation)o.position.fromArray(n.translation);return o})
for(let i=0;i<nodes.length;i++)for(let j of glb.nodes[i].children||[])nodes[i].add(nodes[j])
function sample(i){
 let a=glb.accessors[i],view=glb.bufferViews[a.bufferView]
 return new Float32Array(data.buffer,data.byteOffset+28+n+view.byteOffset,view.byteLength/4)
}
const vector=(name,...xyz)=>nodes.find(o=>o.name===name).localToWorld(new T.Vector3(...xyz))
const fmt=x=>x.toArray().map(v=>v.toFixed(1)).join(',')
for(let a of glb.animations){
for(let k=0;k<=20;k++){
 for(let {sampler,target} of a.channels){
 let {output}=a.samplers[sampler],v=sample(output),j=Math.round(k/20*(glb.accessors[output].count-1))
 if(target.path==='translation')nodes[target.node].position.fromArray(v,3*j)
 else nodes[target.node].quaternion.fromArray(v,4*j)
 }
 let tip=vector('Eclipse',1.37,1.34,0),cut=vector('Eclipse',.49,.13,0),pommel=vector('Eclipse',-.556,-2.09,0),crown=vector('Crown',0,1.37,0),palm=vector('Hand-1',0,.21,.66)
 if(a.name==='attack'||(k%5===0&&['cast','death','idle','walk'].includes(a.name)))console.log(a.name,k/20,fmt(tip),fmt(cut),fmt(pommel),fmt(crown),fmt(palm))
}
}
