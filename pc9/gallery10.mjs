import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('look10')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('noirprof'+i)],
 env:{...process.env,DISPLAY:':98',XAUTHORITY:path.resolve('display/auth9'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 const p=await app.firstWindow()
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
try{const h=await start(1);await wait(h,'[data-a=create]');await h.selectOption('#graphics','2');await click(h,'size');await click(h,'create');await wait(h,'[data-a=start]');await sleep(950);await click(h,'start')
for(const [w,id] of [[1,'dawna'],[18,'duska'],[31,'nighta'],[36,'blooda']]){await h.evaluate(w=>globalThis.skyWave=w,w);await h.waitForFunction(w=>globalThis.captured===w,w,{timeout:90000});await shot(h,id);console.log('captured',id,errors.length)}
}finally{for (const a of apps)a.process().kill('SIGKILL')}
