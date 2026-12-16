const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disk-cache-size=1']})
try{
const page=await b.newPage({viewport:{width:640,height:640}})
page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,160)))
page.on('console',m=>console.log(m.text().slice(0,160)))
const server=require('http').createServer((req,res)=>{res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fs.readFileSync('Viewer.html'))});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));server.unref();const url='http://127.0.0.1:'+server.address().port+'/'
await page.goto(url+'#studio')
await page.waitForFunction(()=>window.pose!==undefined,null,{timeout:26000})
for(const shot of process.argv.slice(2)){
 const [id,w,h,k='idle',v=0,n=id]=shot.split(':')
 await page.setViewportSize({width:+w,height:+h})
 await page.evaluate(([id,w,h,k,v])=>window.pose(id,w,h,k,v),[id,+w,+h,k,+v])
 await page.screenshot({path:'renders/'+n+'.jpg',quality:93})
 console.log(n,'OK')
}
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,180));process.exitCode=1})
