const fs=require('node:fs'),path=require('node:path'),val=require(process.env.VALIDATOR||'gltf-validator')
async function test(){
const all={}
for(const f of fs.readdirSync('.',{recursive:true}).filter(p=>p.endsWith('.glb')).sort()){
 const b=fs.readFileSync(f),json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const out=await val.validateBytes(b,{uri:f,maxIssues:10000,externalResourceFunction:async url=>fs.readFileSync(path.join(path.dirname(f),url))})
 const issues=out.issues
 all[f]={errors:issues.numErrors,warnings:issues.numWarnings,details:[...new Set(issues.messages.filter(i=>i.severity<2).map(i=>i.code))]}
 if(issues.numErrors||issues.numWarnings)console.log(f,issues.numErrors,issues.numWarnings,all[f].details.join(','))
 for(const m of json.meshes)for(const p of m.primitives)for(const attr of ['POSITION','NORMAL','TEXCOORD_0'])if(!Object.hasOwn(p.attributes,attr))throw Error(f+' '+attr)
 if(json.animations.length<2)throw Error('animations '+f)
 if(!f.startsWith('towers')&&!json.skins?.length)throw Error('rig '+f)
}
fs.writeFileSync('documentation/validation.json',JSON.stringify(all,null,2))
console.log('checked',Object.keys(all).length)
}
test().catch(e=>{console.error(e);process.exitCode=1})
