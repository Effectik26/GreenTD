const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disk-cache-size=1']})
try{
const page=await b.newPage({viewport:{width:640,height:640}})
page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,160)))
page.on('console',m=>console.log(m.text().slice(0,160)))
const server=require('http').createServer((req,res)=>{res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fs.readFileSync('Viewer.html'))});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));server.unref();const url='http://127.0.0.1:'+server.address().port+'/'
await page.goto(url)
await page.waitForSelector('#idle',{timeout:60000,state:'attached'})
const result=await page.evaluate(()=>{
 const buttons=document.querySelectorAll('#clips button[id]')
 if(buttons.length!==7)throw Error('clips missing')
 for(const b of buttons){b.click();if(!b.classList.contains('active'))throw Error('bad clip')}
 const wire=document.querySelector('#wire')
 wire.click();wire.click()
 const opt=document.querySelector('#perspective')
 for(const o of opt.options){opt.value=o.value;opt.onchange({target:opt})}
 const pause=document.querySelector('#clips button:last-child')
 pause.click()
 if(pause.textContent!=='Продолжить')throw Error('pause')
 return [buttons.length,opt.options.length,document.querySelectorAll('canvas').length,performance.getEntriesByType('resource').filter(x=>/^https?:/.test(x.name)).length]
})
console.log('clips, views, canvas, http subrequests',result)
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,160));process.exitCode=1})
