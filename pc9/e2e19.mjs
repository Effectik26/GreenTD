import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('profile19QA'+i)],
 env:{...process.env,DISPLAY:':98',XAUTHORITY:path.resolve('display/auth9'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 console.log("ready",await app.evaluate(({app})=>app.isReady()));const p=await app.firstWindow({timeout:11000})
 p.setDefaultTimeout(230000)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1280,720))
 p.on('pageerror',e=>{if(errors.length<4)console.error(e);errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 await p.waitForLoadState('domcontentloaded')
 console.log(i,p.url(),await p.evaluate(()=>[typeof window.vale,typeof window.require,document.title]))
 return p
}
const click=(p,a)=>p.locator('[data-a="'+a+'"]').first().click()
const wait=(p,a)=>p.locator(a).first().waitFor({timeout:230000})
const shot=(p,name)=>p.screenshot({path:name+'.png',timeout:120000})
try{
 const h=await start(4);h.setDefaultTimeout(65000)
 await wait(h,'.gateway')
 await h.evaluate(()=>{
 let fire=false;
 window.vale.listen(m=>{
 if(m.type!=="frame")return
 const {s,matchId}=m.frame
 if(!s||s.sync)return
 if(!fire){fire=true
 for(const a of [{op:"build",id:0,k:0},{op:"wave"}])window.vale.send({type:"action",action:{matchId,...a}})
 }
 if(s.career[0].normal>0)window.confirmed=s.career[0].normal
 })
 })
 await click(h,"solo");await click(h,"start")
 await h.waitForFunction(()=>window.confirmed>0)
 const before=await h.evaluate(async()=>{
 const p=await window.vale.profile("name","Ошибка")
 window.vale.send({type:"leave"})
 return [p.id,p.name,p.xp,p.stats.npc]})
 console.log("confirmed",before)
 await h.waitForSelector(".gateway")
 const after=await h.evaluate(async()=>{const p=(await window.vale.profile("init")).profile;return [p.id,p.name,p.xp,p.stats.npc]})
 assert.equal(before[0],after[0]);assert.equal(after[1],"Странник");assert(after[2]>=before[2]&&before[2]>0)
 console.log("reload",after,errors)
}finally{for(const a of apps)a.process().kill('SIGKILL')}
