import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('veyronprofile'+i)],
 env:{...process.env,DISPLAY:':98',XAUTHORITY:path.resolve('display/auth9'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 const p=await app.firstWindow()
 p.setDefaultTimeout(230000)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1360,765))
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
let proc
try{
 let p=await start(1);proc=apps[0].process();p.setDefaultTimeout(30000)
 await wait(p,'.summon');await shot(p,'start13');await click(p,'eclipse')
 await p.waitForSelector('#eclipse',{timeout:40000})
 console.log('ready')
 let set=async(mode,u)=>{
 await p.evaluate(([m,u])=>{document.querySelector('[data-clip='+m+']').click();const e=document.querySelector('#eclipse input');e.value=u;e.dispatchEvent(new Event('input'))},[mode,u])
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
 }
 await set('idle',222);await shot(p,'full13');console.log('full')
 await p.click('[data-view]');await shot(p,'face13');console.log('face')
 await p.click('[data-reset]')
 for(let [m,u] of [['attack',485],['cast',543],['death',668],['walk',309]]){await set(m,u);await shot(p,m+'13');console.log(m)}
 await p.keyboard.press('Escape');await wait(p,'.gateway');console.log('return',errors)
 assert(!errors.length)
}finally{if(proc&&proc.exitCode===null)proc.kill("SIGKILL")}
