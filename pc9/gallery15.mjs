import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('atlas14test'+i)],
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
let proc
try{
const p=await start(1);proc=apps[0].process()
await wait(p,'.gateway')
await click(p,'book');await wait(p,'.book')
const toggle=async(a,j)=>p.locator('[data-a="'+a+'"][data-j="'+j+'"]').click()
for(const [tab,k,l] of [[0,2,1],[0,2,5],[0,0,4],[0,1,5],[0,3,5],[0,4,4],[0,5,5],[0,6,4],[0,7,5],[0,8,5],[1,0],[2,4]]){
await p.evaluate(([tab,k,l])=>{
function press(a,j){document.querySelector('[data-a="'+a+'"][data-j="'+j+'"]').click()}
press('tab',tab);press('item',k);if(l)press('level',l)
},[tab,k,l])
await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
await shot(p,'atlas15-'+tab+k+(l||0))
console.log(tab,k,await p.innerText('.info h2'))
}
await click(p,'back');await wait(p,'.gateway');assert(!errors.length)
}finally{if(proc&&proc.exitCode===null)proc.kill("SIGKILL")}
