const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const p=await b.newPage()
p.on('pageerror',e=>console.error('ERR',e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
await p.goto('http://127.0.0.1:35281/index.html#render')
for(const key of await p.evaluate(()=>registry.map(i=>i.mesh))){
 const dst='renders/'+key+'.webp'
 if(fs.existsSync(dst)&&!process.env.REDO?.split(",").some(s=>key.startsWith(s)))continue
 const image=await p.evaluate(k=>window.proof(k),key)
 fs.writeFileSync(dst,Buffer.from(image,'base64'));console.log(key,image.length)
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
