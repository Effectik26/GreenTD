import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('qa14'+i)],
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
import {game,command,tick} from "./app/game.mjs"
import {point} from './app/public/data.mjs'
import {damage} from './app/treasury.mjs'

import {refreshSky} from "./app/weather.mjs"
let s=game(3);s.w=19;s.gold.fill(500);s.elapsed=246;s.countdown=11
refreshSky(s)
command(s,1,{op:"build",id:20,k:3})
s.crystals[0]=6
function advance(count=0){for(let j=0;j<count;j++)tick(s);return JSON.parse(JSON.stringify(s))}
const stage=advance()
let proc
try{
const h=await start(1);proc=apps[0].process()
await wait(h,'.gateway');assert.equal(await h.locator('.summon').count(),0)
console.log('no gallery button')
await click(h,'options');await h.selectOption('#graphics','2');await click(h,'return')
await click(h,'solo');await wait(h,'[data-a=start]')
const set=async data=>apps[0].evaluate(({BrowserWindow},s)=>{
const wc=BrowserWindow.getAllWindows()[0].webContents
if(!globalThis.fixture){
 const send=wc.send.bind(wc)
 wc.send=(key,p,...args)=>{if(key==='game:event'&&p?.frame?.s){p.frame.s=globalThis.fixture;p.frame.n=3;p.frame.players=['Странник','Ворон','Лист'].map((name,gate)=>({name,gate,online:true,id:gate,ready:true}))}return send(key,p,...args)}
}
globalThis.fixture=s
},data)
await set(stage);await click(h,'start')

await wait(h,'.solar.night')
const frame=async()=>{await h.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))}

await frame()
console.log('started')

const solar=await h.innerText('.solar')
console.log(solar)
await h.mouse.move(723,402)
await frame()
console.log('tip',await h.locator('.landTip').textContent(),await h.locator('.landTip').isVisible())
await shot(h,'cycle17')
await click(h,'give');await wait(h,'#bank[open]')
console.log(await h.locator('#bank select').textContent())
assert((await h.locator('#bank select').textContent()).includes('Ворон'))
await shot(h,'gift17')
await h.keyboard.press('Escape')
await h.evaluate(()=>{window.logs=[];const old=Element.prototype.animate;Element.prototype.animate=function(keys,opts){const a=old.call(this,keys,opts);if(this.closest(".critHit")){window.burst=a;logs.push(['anim',a.effect.getKeyframes().length,a.effect.getTiming().duration])}return a}})
s.effects=[{k:13,id:11,pos:[5,.7],age:.32,amount:528}]
await set(advance())
await h.waitForFunction(()=>window.burst!=null,null,{timeout:32000})
console.log(await h.evaluate(async()=>{let a=window.burst;return [0,160,530,950,1109].map(x=>{a.pause();a.currentTime=x;let c=getComputedStyle(a.effect.target);return [x,c.transform,c.opacity]})}))
await h.evaluate(()=>{burst.currentTime=210;burst.play()})
await sleep(1800);console.log(await h.evaluate(()=>[window.logs,burst.playState]))
await click(h,'casino');await wait(h,'#vault[open]')
assert((await h.locator('#vault').innerText()).includes("Разыграть · 3"))
await shot(h,'grum17')
console.log("done",errors,requests)
assert(!errors.length)
}finally{if(proc&&proc.exitCode===null)proc.kill('SIGKILL')}
