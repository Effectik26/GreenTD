import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('nav12profile'+i)],
 env:{...process.env,DISPLAY:':98',XAUTHORITY:path.resolve('display/auth9'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 const p=await app.firstWindow()
 p.setDefaultTimeout(230000)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1440,810))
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
const p=await start(2),app=apps[0],go=a=>click(p,a),esc=()=>p.keyboard.press('Escape')
const resize=(w,h)=>app.evaluate(({BrowserWindow},[w,h])=>BrowserWindow.getAllWindows()[0].setSize(w,h),[w,h])
const menu=()=>p.locator('.gateway').first().waitFor({timeout:30000})
const bounds=async()=>{
 const layout=await p.evaluate(()=>[...document.querySelectorAll(".gateway,.valeMark,.chronicle,.captain,.slate,.buildNo")].map(e=>{
 const r=e.getBoundingClientRect();return [e.className.baseVal||e.className,Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight]}))
 console.log(layout)
 assert(layout.every(r=>r.at(-1)))
}
await menu()
await p.evaluate(()=>document.fonts.ready)
await sleep(1700)
await shot(p,'haven12')
await bounds()
await p.mouse.move(1077,330);await sleep(950)
await shot(p,'motion12')
await p.keyboard.press("ArrowDown");assert.equal(await p.evaluate(()=>document.activeElement.dataset.a),'solo')
await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter')
await wait(p,'[data-a=join]');await go('join');await wait(p,"#joinPanel[open]");await esc();await esc();await menu()
await go('profile');await p.fill('#heroName','Рубеж12');await p.keyboard.press('Enter')
assert.equal(await p.innerText('.identity b'),'Рубеж12')
await go('sound');const muted=await p.getAttribute('[data-a=sound]','aria-pressed');await p.keyboard.press('m'); assert.notEqual(await p.getAttribute('[data-a=sound]','aria-pressed'),muted)
await go('options');await p.selectOption('#graphics','0');await p.selectOption('#crits','few');await p.selectOption('#menuFX','still')
await resize(1000,680);await sleep(550);await bounds();await shot(p,'settings12')
await go('return');await menu();await bounds();await shot(p,'minimum12')
await go('journal');await wait(p,'.slate');await esc()
await go('book');await wait(p,'.book');await go("next");await go('back');await menu()
console.log('book and keyboard OK')
await go('coop');await p.locator('[data-a=size][data-j="2"]').click()
await p.locator('[data-a=size][data-j="4"]').click()
await p.locator('[data-a=size][data-j="3"]').click();await shot(p,'party12')
await go('create');await wait(p,'#invitation select');assert.equal(await p.locator('.slot').count(),3)
await go('exit');await p.locator('#exitPanel .stay').click();await wait(p,'.lobby')
await go('exit');await p.locator('#exitPanel .end').click();await menu()
console.log('party lobby OK');assert.equal(await p.innerText('.identity b'),'Рубеж12')
await go('options');assert.equal(await p.inputValue('#graphics'),'0');assert.equal(await p.inputValue('#menuFX'),'still');await esc()
await go('solo');await wait(p,'#field');assert.equal(await p.locator('.slot').count(),1)
await go('exit');await menu();await go('leave');await go('return');await go('leave')
console.log('solo lobby, settings persisted, quit cancellation OK',errors,requests.length)
assert.equal(errors.length,0)
const closed=app.waitForEvent('close',{timeout:14000});await go("quit").catch(()=>{});await closed;console.log('QUIT OK')
}finally{for(const app of apps)if(app.process().exitCode===null)app.process().kill('SIGKILL')}
