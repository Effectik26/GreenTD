const fs=require('node:fs'),val=require('./validator/package')
;(async()=>{
for(const name of fs.readdirSync("app/public").filter(n=>n.endsWith('.glb'))){
 const {issues:v}=await val.validateBytes(fs.readFileSync("app/public/"+name),{maxIssues:800})
 console.log(name,v.numErrors,v.numWarnings)
 if(v.numErrors||v.numWarnings)console.log(v.messages.filter(m=>m.severity<=1).slice(0,2))
}
})()
