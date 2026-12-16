const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const p=await b.newPage({viewport:{width:1168,height:720}})
const err=[]
p.on('pageerror',e=>err.push(e.message))
p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,200))})
await p.goto('http://127.0.0.1:35281/')
p.setDefaultTimeout(36000)
const ready=async()=>{await p.waitForFunction(()=>!document.querySelector('#status').textContent);if(err.length)throw Error(err.join(' '))}
await ready()
await p.locator('#compare').evaluate(b=>b.click());await ready()
await p.screenshot({path:'/workspace/output/Atelier.jpg',quality:93})
for(const cat of ['enemies','bosses','characters']){
 await p.selectOption('#kind',cat);await ready()
 if(cat==='enemies'){
  await p.locator('#lod').evaluate(b=>b.click());await ready();await p.locator('#wire').evaluate(b=>b.click());await p.locator('#wire').evaluate(b=>b.click())
  await p.selectOption('#texture','normalMap');await p.selectOption('#texture','')
  await p.selectOption('#action','walk');await p.locator('#camera').evaluate(b=>b.click());await p.locator('#camera').evaluate(b=>b.click())
 }
 if(cat==='bosses'){
  await p.selectOption('#asset','Аурекс');await ready()
  await p.screenshot({path:'/workspace/output/Aurex.jpg',quality:93})
  await p.selectOption('#asset','Вейрон');await ready()
 }
 console.log(cat,await p.locator('#tech').innerText())
}
await ready()
console.log('PASS comparison, animation, LOD, textures, game view')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
