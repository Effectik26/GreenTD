const fs=require('fs'),assert=require('assert')
const data=fs.readFileSync('glb/Aurex.glb'),g=JSON.parse(data.slice(20,20+data.readUInt32LE(12)))
const p=g.meshes[0].primitives[0],clips=Object.fromEntries(g.animations.map(a=>[a.name,g.accessors[a.samplers[0].input].max[0]]))
for(const n of ['idle','walk','attack','hit','death','spawn','aura'])assert(clips[n])
for(const n of ['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0','TANGENT'])assert(n in p.attributes)
assert.equal(g.images.length,4)
require(process.env.VALIDATOR||'gltf-validator').validateBytes(data,{maxIssues:1000}).then(({issues})=>{
 const report={triangles:g.accessors[p.indices].count/3,bones:g.skins[0].joints.length,clips,images:g.images.map(a=>a.name),errors:issues.numErrors,warnings:issues.numWarnings}
 console.log(report,issues.messages.filter(m=>m.severity<2).slice(0,3))
 fs.writeFileSync('documentation/Aurex.json',JSON.stringify(report,null,2))
 assert(report.errors===0)
})
