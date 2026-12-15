const fs=require('node:fs'),val=require('./validator/package')
;(async function(){
for(let i=0;i<16;i++)for(let suf of ['','b']){
 const file='app/public/vale'+i+suf+'.glb'
 let v=await val.validateBytes(fs.readFileSync(file),{maxIssues:15000})
 console.log(file,v.issues.numErrors,v.issues.numWarnings,v.info.animationCount,v.info.totalTriangleCount,Array.from(new Set(v.issues.messages.map(m=>m.code))).join(' '))
 if(i==0&&!suf)console.log(v.issues.messages.slice(0,3))
}
})()
