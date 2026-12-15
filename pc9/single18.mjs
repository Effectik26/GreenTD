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

let s=game(1,{map:'solo'});s.elapsed=53;const stage=s;
let proc
try{
const h=await start(1);proc=apps[0].process()
await wait(h,'.gateway');assert.equal(await h.locator('.summon').count(),0)
console.log('no gallery button')
await click(h,'options');await h.selectOption('#graphics','2');await click(h,'return')
await click(h,'solo');await wait(h,'[data-a=start]')
assert.equal(await h.locator('#field').inputValue(),'solo')
assert.equal(await h.locator('#field option').count(),4)
for (const [i,map] of ["duo","trio","pass","solo"].entries()){
 await h.selectOption('#field',map)
 await h.waitForFunction(map=>document.querySelector('.terrain img')?.getAttribute('src')===('/'+map+'.webp'),map)
 const count=[2,3,4,1][i]
 assert.equal(await h.locator('.station').count(),count)
 if(map==='trio'){
 await h.locator('.mark').last().click()
 await h.waitForFunction(()=>document.querySelector('.station:last-child').innerText.includes("Ваши"))
 await h.evaluate(()=>document.querySelector('.terrain img').decode())
 await shot(h,'lobby18')
 }
}
const set=async data=>apps[0].evaluate(({BrowserWindow},s)=>{
const wc=BrowserWindow.getAllWindows()[0].webContents
if(!globalThis.fixture){
 const send=wc.send.bind(wc)
 wc.send=(key,p,...args)=>{if(key==='game:event'&&p?.frame?.s){p.frame.s=globalThis.fixture;p.frame.n=globalThis.fixture.n;p.frame.players=['Странник','Ворон','Лист','Гром'].slice(0,p.frame.n).map((name,gate)=>({name,gate,online:true,id:gate,ready:true}))}return send(key,p,...args)}
}
globalThis.fixture=s
},data)
await set(stage);await click(h,'start')

await wait(h,'.solar.day')
const frame=async()=>{await h.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))}

await frame()
console.log('started');assert.equal(await h.locator('[data-a=team],[data-a=give]').count(),0)

for(const [i,map] of ['solo'].entries()){
 s=game(i+1,{map});s.elapsed=46
 await set(s)
 await h.evaluate(async state=>{
 const {center,navigate}=await import("vale://game/scene.mjs");center(null,state)
 document.documentElement.classList.add('panorama')
 navigate([0,0]);const c=document.querySelector('canvas')
 c.onwheel({deltaY:-1000*Math.log(.79/1.8),clientX:innerWidth/2,clientY:innerHeight/2})
 },s)
 await frame()
 await frame();await frame();await shot(h,map+"18")
 console.log('saved',map,Date.now())
}
console.log("done",errors,requests)
assert(!errors.length)
}finally{if(proc&&proc.exitCode===null)proc.kill('SIGKILL')}
