const {chromium}=require("playwright-core"),fs=require('fs'),assert=require('assert')
;(async()=>{
 const server=require('http').createServer((req,res)=>{
 const key=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^(index.html|B\d.js)$/.test(key)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':'text/html; charset=UTF-8');fs.createReadStream('preview/veyron/'+key).pipe(res)
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));server.unref()
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[]
 p.on("pageerror",e=>errors.push(e.message.slice(0,100)))
 const url='http://127.0.0.1:'+server.address().port+'/'
 await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
 await p.goto(url)
 p.setDefaultTimeout(60000)
 await p.waitForSelector('#loading',{state:'hidden'})
 assert.equal(await p.title(),'GreenTD • Вейрон')
 for(const option of ['1','0','1']){
  if(option!==await p.locator('#boss').inputValue())await p.selectOption('#boss',option)
  await p.waitForSelector('#loading',{state:'hidden'})
  assert.equal(await p.textContent('h1'),option==='1'?'Падший король':'Вейрон')
  await p.evaluate(()=>{
   for(const id of ['walk','attack','hit','death','spawn','cast','idle','pause','turn','wire','wire','turn','pause'])document.getElementById(id).click()
   const select=document.getElementById('perspective')
   for(const o of select.options){select.value=o.value;select.dispatchEvent(new Event('change'))}
   select.value='hero';select.dispatchEvent(new Event('change'))
  })
  console.log(option,await p.textContent('h1'))
 }
 assert.deepEqual(errors,[])
 console.log('Local dependencies OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,350));process.exitCode=1})
