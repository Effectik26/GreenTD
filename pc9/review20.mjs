import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('gatesQA'+i)],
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
 const h=await start(2);h.setDefaultTimeout(60000)
 await h.waitForSelector(".gateway");await h.evaluate(()=>document.fonts.ready)
 await sleep(2600)
 await shot(h,'main20')
 await click(h,'options');await h.selectOption('#menuFX','still')
 await h.locator('.slate summary').click();await h.selectOption('#panSpeed','1.5')
 await click(h,'sound');await click(h,'sound')
 await h.locator('.slate input').fill('42');assert.equal(await h.locator('.slate output').innerText(),'42%')
 await h.keyboard.press("Escape")
 await apps[0].evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1024,768))
 await sleep(750);await shot(h,"short20")
 await click(h,'profile');await shot(h,'player20')
 await click(h,'book');await h.waitForSelector('.book');await click(h,'back');await click(h,'return')
 await click(h,'solo');await h.waitForSelector('.lobby');await shot(h,'lobby20')
 await click(h,'start');await h.waitForSelector('.solar');await click(h,'exit');await h.locator('#exitPanel .end').click()
 await h.waitForSelector('.gateway');await click(h,'coop');await click(h,'create')
 await h.waitForSelector('.lobby-net')
 await click(h,'exit');await h.locator('#exitPanel .end').click();await h.waitForSelector('.gateway')
 console.log('OK',errors)
}finally{for(const a of apps)a.process().kill('SIGKILL')}
