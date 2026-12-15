const fs=require('node:fs'),val=require('./validator/package')
;(async function(){
let i=0;{
 const file='app/public/veyron.glb'
 let v=await val.validateBytes(fs.readFileSync(file),{maxIssues:15000})
 console.log(file,v.issues.numErrors,v.issues.numWarnings,v.info.animationCount,v.info.totalTriangleCount,Array.from(new Set(v.issues.messages.map(m=>m.code))).join(' '))
 console.log(v.issues.messages.slice(0,3))
}
})()
