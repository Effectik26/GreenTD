from edit15 import *
pub('eclipse','    asset = g;','    asset = g;\n    shareSteel(g.scene,glyphs);')
prepend('public/eclipse.mjs','import {shareSteel} from "./forge.mjs";')
pub('forge','import { enamel }','import {illuminate} from "./dusk.mjs";\nimport { enamel }')
pub('forge','const luminous =','''// The tower fittings use the Warden's existing scratched steel and enamel maps.
const steel=new T.MeshStandardMaterial({color:0xffffff,metalness:.69,roughness:.69,envMapIntensity:2.3,normalScale:new T.Vector2(.48,.48)})
steel.onBeforeCompile=shader=>illuminate(shader)
const seal=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:.72})
let workshop=0
const fittings=new Set([brass,gold,iron,ink,silver,teal,0x12304a,0x1c4d77,0x443356,0x32738b,0x986333])
export function shareSteel(scene,glyphs){
 scene.traverse(o=>{
  const m=o.material
  if(!m||m.name!=="Midnight steel")return
  for(const key of ["map","normalMap","metalnessMap","roughnessMap"])steel[key]=m[key]
  steel.needsUpdate=true
 })
 seal.map=glyphs;seal.needsUpdate=true
}
export function forged(fn){workshop++;try{fn()}finally{workshop--}}
export function inscription(color,y,r,a=0,tilt=PI/2){
 if(!seal.map)return
 vec.position.set(0,y,0);vec.rotation.set(tilt,0,a,"XYZ")
 vec.scale.setScalar(2*r);put(plane,color,seal)
}
const luminous =''')
pub('forge','p.mat === stone;','p.mat === stone||p.mat===steel;')
pub('forge','  let key = g.id','  if(workshop&&mat===stone&&fittings.has(c)&&g.attributes.uv)mat=steel;\n  let key = g.id')
pub('forge','  if (dark) color','  if(mat===steel)color.multiplyScalar(1.65);\n  if (dark) color')
pub('forge','  let vertices = [];','  let vertices = [],uv=[];')
pub('forge','      vertices.push(...a, ...b, ...c, ...a, ...c, ...d);','''      vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
      const u=j/n,v=(j+1)/n,y=(k-1)/(points.length-1),z=k/(points.length-1)
      uv.push(u,y,v,y,v,z,u,y,v,z,u,z)''')
pub('forge','  g.computeVertexNormals();','  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));\n  g.computeVertexNormals();')
