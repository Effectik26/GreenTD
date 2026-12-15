import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('audioQA'+i)],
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
 const h=await start(1);h.setDefaultTimeout(32000)
 await h.waitForSelector(".gateway")
 const warnings=[]
 h.on('console',m=>{if(m.text().includes('GreenTD audio'))warnings.push(m.text())})
 await h.addInitScript(()=>{
 window.starts=[];window.loads=[]
 const play=AudioBufferSourceNode.prototype.start,decode=AudioContext.prototype.decodeAudioData
 AudioBufferSourceNode.prototype.start=function(...a){window.starts.push([this.loop,this.buffer.duration,a[1],a[2],this.context.state]);return play.apply(this,a)}
 AudioContext.prototype.decodeAudioData=async function(...a){const b=await decode.apply(this,a);window.loads.push([b.duration,b.numberOfChannels]);return b}
 })
 await h.reload();await h.waitForSelector(".gateway");await click(h,"options")
 const sliders=h.locator('[data-mix]');assert.equal(await sliders.count(),6)
 await h.selectOption("#menuFX","still")
 await sliders.evaluateAll(ns=>ns.forEach((n,i)=>{n.value=60+i;n.dispatchEvent(new Event('input',{bubbles:true}))}))
 await shot(h,"settings21")
 await h.reload();await h.waitForSelector(".gateway");await click(h,"options")
 assert.deepEqual(await sliders.evaluateAll(ns=>ns.map(n=>+n.value)),[60,61,62,63,64,65])
 await h.waitForFunction(()=>window.loads.length>=3)
 console.log(await h.evaluate(()=>[window.loads,window.starts]))
 await click(h,"return");await click(h,"solo");await h.waitForSelector(".lobby")
 if(await h.locator('[data-a=start]').isDisabled())await click(h,'gate')
 await click(h,"start");await h.waitForSelector("#core-score",{state:"attached"})
 await sleep(850);
 console.log('match',await h.evaluate(()=>[window.starts.slice(-4),window.loads]))
 const res=await h.evaluate(async()=>{
 const m=await import("/sound.mjs"),bank=await import("/audio-bank.mjs")
 m.environment("night");await new Promise(r=>setTimeout(r,900))
 m.environment("blood");await new Promise(r=>setTimeout(r,900))
 const before=window.starts.length;
 for(const key of Object.keys(bank.clips))m.cue(key,[0,0])
 m.cue("won")
 await Promise.resolve()
 return [window.starts.slice(before),window.loads]
 })
 console.log("voices",res[0].length,"buffers",res[1]);assert(res[0].length>0&&res[0].length<=18);assert(res[1].length===6)
 assert.equal(requests.length,0);assert.deepEqual(errors,[]);assert.deepEqual(warnings,[])
 console.log("OK")
}finally{for(const a of apps)a.process().kill('SIGKILL')}
