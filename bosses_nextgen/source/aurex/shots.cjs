const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const server=require('http').createServer((req,res)=>{
 if(/^\/original\/[a-z0-9_.-]+$/.test(req.url)){
    const f=process.env.G+'/'+req.url.split('/').pop()
    if(!fs.existsSync(f)){res.writeHead(404);res.end();return}
    res.setHeader('Content-Type',f.endsWith('js')?'text/javascript':'image/webp');fs.createReadStream(f).pipe(res);return
 }
 const key=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^(index.html|B\d.js)$/.test(key)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',key.endsWith('.js')?'text/javascript':'text/html; charset=UTF-8');fs.createReadStream('preview/gallery/'+key).pipe(res)
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));server.unref()
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
 const p=await b.newPage()
 p.on('pageerror',e=>console.log('error',e.message.slice(0,140)))
 await p.goto('http://127.0.0.1:'+server.address().port+'/#studio')
 await p.waitForFunction(()=>window.shot)
 for(const id of process.argv.slice(2)){
  const path='renders/Aurex/'+(id==0?'original/':'demo/')
  fs.mkdirSync(path,{recursive:true});await p.evaluate(i=>window.loadBoss(+i),id)
  for(const k of (process.env.VIEWS||'card mask front angle side back heart game').split(' ')){
   const [w,h]=k==='card'?[900,640]:['heart','mask'].includes(k)?[962,860]:[1280,872]
   const [motion,f]=k.split('_')
   const img=await p.evaluate(a=>window.shot(...a),f?[motion==='death'?'end':'pose',864,625,motion,+f/100]:[k,w,h])
   fs.writeFileSync(path+k+'.jpg',Buffer.from(img,'base64'))
   
   console.log(id,k);if(process.env.A&&['card','mask'].includes(k))require('child_process').execFileSync('convert',[path+k+'.jpg','-resize','648x500',process.env.A+'/'+id+k+'.jpg'])
  }
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})
