const fs=require('fs'),data=fs.readFileSync('glb/Veyron.glb'),size=data.readUInt32LE(12),g=JSON.parse(data.subarray(20,20+size))
const acc=i=>{let a=g.accessors[i],n={VEC3:3,VEC4:4,MAT4:16,SCALAR:1}[a.type],Type=({5126:Float32Array,5121:Uint8Array})[a.componentType]
return new Type(data.buffer,data.byteOffset+28+size+g.bufferViews[a.bufferView].byteOffset,n*a.count)}
const file='documentation/Veyron.json'
;(async()=>{
const T=await import(process.env.THREE||'three'),check=await require(process.env.VALIDATOR||'gltf-validator').validateBytes(data,{maxIssues:10})
console.log('Issues',check.issues.numErrors,check.issues.numWarnings,check.issues.messages.slice(0,2))
const joints=g.skins[0].joints, bind=acc(g.skins[0].inverseBindMatrices)
let nodes=g.nodes.map(n=>{let x=new T.Object3D();x.name=n.name;if(n.translation)x.position.fromArray(n.translation);return x})
g.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[i].add(nodes[j])))
let pos=joints.map(()=>[]),tri=0
for(let p of g.meshes[0].primitives){
 const a=p.attributes,q=acc(a.POSITION),j=acc(a.JOINTS_0),w=acc(a.WEIGHTS_0)
 tri+=g.accessors[p.indices].count/3
 for(let i=0;i<q.length/3;i++)pos[j[4*i]].push([q[i*3],q[i*3+1],q[i*3+2],w[i*4],j[i*4+1]])
}
const summary={triangles:tri,bones:joints.length,materials:g.materials.length,images:g.images.length,errors:check.issues.numErrors,warnings:check.issues.numWarnings,clips:{}}
for(let anim of g.animations){
 let dur=acc(anim.samplers[0].input).length,ranges={}
 let tracks=anim.channels.map(ch=>[nodes[ch.target.node],ch.target.path,acc(anim.samplers[ch.sampler].output)])
 for(let frame=0;frame<dur;frame++){
  for(let [n,p,d] of tracks)if(p==='translation')n.position.fromArray(d,frame*3);else n.quaternion.fromArray(d,frame*4)
  nodes[1].updateMatrixWorld(true)
  const m=joints.map((i,j)=>nodes[i].matrixWorld.clone().multiply(new T.Matrix4().fromArray(bind,16*j)).elements)
  const Y=(k,x,y,z)=>m[k][1]*x+m[k][5]*y+m[k][9]*z+m[k][13]
  let low=100
  for(let i=0;i<pos.length;i++){
   let min=100
   for(let l=0;l<pos[i].length;l++){
    const [x,y,z,w,j]=pos[i][l]
    min=Math.min(min,Y(i,x,y,z)*w+Y(j,x,y,z)*(1-w))
   }
   let name=nodes[joints[i]].name
   if(min<.1||name==='Eclipse'||name.includes('Foot')){
    let entry=ranges[name]??=[100,-100,0]
    if(min<entry[0]){entry[0]=+min.toFixed(4);entry[2]=frame}
    entry[1]=Math.max(entry[1],+min.toFixed(4))
   }
   low=Math.min(low,min)
  }
  let ground=ranges.floor??=[100,-100]
  ground[0]=Math.min(ground[0],+low.toFixed(4));ground[1]=Math.max(ground[1],+low.toFixed(4))
 }
 console.log(anim.name,JSON.stringify(ranges))
 summary.clips[anim.name]={frames:dur,ground:ranges.floor,axe:ranges.Eclipse}
}
fs.writeFileSync(file,JSON.stringify(summary,null,2))
})()
