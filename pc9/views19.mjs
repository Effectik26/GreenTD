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
import {openStore} from './app/profile-store.mjs'
import {createProfile,applyReceipt,tally} from './app/public/progression.mjs'
const store=openStore("profile19QA3");store.init("Хранитель")
const grant={id:crypto.randomUUID(),map:"pass",d:"siege",n:0,c:{...tally(),normal:1028,elite:166,boss:20,waves:40,reach:40,spins:10,wins:1,seconds:2000,seq:4000}}
for(let j=0;j<8;j++)store.credit({...grant,id:crypto.randomUUID()})
for(let j=0;j<9;j++)store.change("learn",j)
let fixture=createProfile(crypto.randomUUID(),"Хранитель");applyReceipt(fixture,grant)
try{
 const h=await start(3);h.setDefaultTimeout(50000)
 await click(h,'profile');await click(h,'learn');await sleep(1000);await shot(h,"max19")
 console.log("max",await h.evaluate(()=>[document.querySelector('.sanctum').scrollHeight,innerHeight,document.querySelectorAll('.known').length]))
 await click(h,"reset");await click(h,"resetYes")
 assert.equal(await h.locator(".known").count(),0)
 await click(h,"learn")
 await h.reload()
 await click(h,"profile");assert.equal(await h.locator(".known").count(),1)
 await h.evaluate(async p=>{
 const {results}=await import('/gear-ui.mjs'),{ascend}=await import('/profile-ui.mjs')
 const r={s:{map:'pass',difficulty:'siege',phase:'won',elapsed:2000,finale:5,totals:[{damage:210000}],history:[[]],expanded:[5],talents:[0]},matchId:p.last.id,players:[{online:true,name:p.name,level:10}]}
 document.body.className="game"
 document.querySelector("#ui").innerHTML=results(r,0,p)
 ascend(document.querySelector("#ui"),p,r.matchId)
 },fixture)
 await sleep(1400);await shot(h,"results19")
 console.log("ok",errors)
}finally{for(const a of apps)a.process().kill('SIGKILL')}
