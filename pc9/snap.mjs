import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('shot')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('profile'+i)],
 env:{...process.env,DISPLAY:':97',XAUTHORITY:path.resolve('display/auth'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 const p=await app.firstWindow()
 p.setDefaultTimeout(150000)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1390,842))
 p.on('pageerror',e=>{if(errors.length<4)console.error(e);errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))})
 await p.waitForLoadState('domcontentloaded')
 console.log(i,p.url(),await p.evaluate(()=>[typeof window.vale,typeof window.require,document.title]))
 return p
}
const click=(p,a)=>p.locator('[data-a="'+a+'"]').first().click()
const wait=(p,a)=>p.locator(a).first().waitFor({timeout:150000})
const shot=(p,name)=>p.screenshot({path:name+'.png',timeout:120000})
try{
 const h=await start(5)
 const tag=process.argv[2]
 await wait(h,'[data-a=create]');await h.selectOption('#graphics',process.env.Q||'2')
 await click(h,'size');await click(h,'create');await wait(h,'[data-a=start]');await click(h,'start')
 await h.waitForFunction(()=>globalThis.doneFrame>=3,null,{timeout:90000});await shot(h,tag)
 console.log('pass',errors)
 if(process.env.EXTRA)for(let [name,...v] of [['grum',0,-16,.47,6.3],['throne',0,12,.55,5],['wide',0,-3.05,.928,1.07]]){
  const step=await h.evaluate(v=>{globalThis.view(...v);return globalThis.doneFrame},v)
  await h.waitForFunction(s=>globalThis.doneFrame>=s+2,step)
  await shot(h,name)
 }
}finally{for(const a of apps)a.process().kill('SIGKILL')}
