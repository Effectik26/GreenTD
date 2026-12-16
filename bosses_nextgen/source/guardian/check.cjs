const data=require('fs').readFileSync('Guardian.glb'),g=JSON.parse(data.slice(20,20+data.readUInt32LE(12)))
console.log(g.materials,g.meshes[0].primitives[0].attributes,g.images.map(a=>a.name),g.animations?.map(a=>[a.name,a.channels.length,g.accessors[a.samplers[0].input].max]),g.skins[0].joints.length)
require(process.env.VALIDATOR||'gltf-validator').validateBytes(data,{maxIssues:1e4}).then(r=>console.log(r.issues.numErrors,r.issues.numWarnings,r.issues.messages.filter(m=>m.severity<2).slice(0,3)))
