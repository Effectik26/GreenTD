const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const server=require('http').createServer((req,res)=>{
 const key=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^(index.html|B\d.js)$/.test(key)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':'text/html; charset=UTF-8');fs.createReadStream('preview/veyron/'+key).pipe(res)
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));server.unref()
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const p=await b.newPage()
 p.on('pageerror',e=>console.log('error',e.message.slice(0,140)))
 await p.goto('http://127.0.0.1:'+server.address().port+'/#studio')
 await p.waitForFunction(()=>window.shot)
 for(const id of process.argv.slice(2)){
  const path='renders/Veyron/'+(id==1?'demo/':'original/')
  fs.mkdirSync(path,{recursive:true});await p.evaluate(i=>window.loadBoss(+i),id)
  for(const k of (process.env.VIEWS||'card mask front angle side back heart game').split(' ')){
   const [w,h]=k==='card'?[860,860]:['heart','mask'].includes(k)?[1230,970]:[1330,1240]
   const [motion,f]=k.split('_')
   const img=await p.evaluate(a=>window.shot(...a),f?[motion==='death'?'end':'pose',600,600,motion,+f/100]:[k,w,h])
   fs.writeFileSync(path+k+'.jpg',Buffer.from(img,'base64'))
   
   console.log(id,k)
  }
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})
