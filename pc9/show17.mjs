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

let s=game(1,{gates:[2]});s.w=34;s.gold[0]=5500;s.elapsed=243;s.countdown=14
function advance(count=0){for(let j=0;j<count;j++)tick(s);return JSON.parse(JSON.stringify(s))}
const stage=advance()
let proc
try{
const h=await start(1);proc=apps[0].process()
await wait(h,'.gateway');assert.equal(await h.locator('.summon').count(),0)
console.log('no gallery button')
await click(h,'options');await h.selectOption('#graphics','2');await click(h,'return')
await click(h,'book');await wait(h,'.book')
const toggle=async(a,j)=>h.locator('[data-a="'+a+'"][data-j="'+j+'"]').click()
await toggle("tab",2);await toggle("item",6)
await sleep(1600);await shot(h,'aurum17')
console.log(await h.innerText('.info h2'))
await click(h,'back');await wait(h,'.gateway')
await click(h,'solo');await wait(h,'[data-a=start]')
const set=async data=>apps[0].evaluate(({BrowserWindow},s)=>{
const wc=BrowserWindow.getAllWindows()[0].webContents
if(!globalThis.fixture){
 const send=wc.send.bind(wc)
 wc.send=(key,p,...args)=>{if(key==='game:event'&&p?.frame?.s)p.frame.s=globalThis.fixture;return send(key,p,...args)}
}
globalThis.fixture=s
},data)
await set(stage);await click(h,'start')

await wait(h,'.solar.night')
const frame=async()=>{await h.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))}

await frame()
console.log('started')
async function capture(name,x,z,zoom,angle=.927,t=53){
 s.elapsed=t;await set(advance(0))
 await h.evaluate(async ([x,z,zoom,angle,old])=>{
   const {navigate}=await import('vale://game/scene.mjs')
   const c=document.querySelector('canvas')
   const saved=c.setPointerCapture;c.setPointerCapture=()=>{};c.onpointerdown({clientX:480,clientY:400,button:2,pointerId:1})
   c.onpointermove({clientX:480,clientY:400+(angle-old[1])/.005})
   c.onpointerup?.({pointerId:1});c.setPointerCapture=saved
   navigate([x,z])
   c.onwheel({deltaY:-1000*Math.log(zoom/Math.max(old[0],1.8)),clientX:innerWidth/2,clientY:innerHeight/2})
 },[x,z,zoom,angle,prev])
 prev=[zoom,angle];await frame();await shot(h,name)
 console.log('saved',name)
}
await shot(h,'night17')
console.log(await h.innerText(".solar"))
command(s,0,{op:'wave'});s.left=1;tick(s);s.units[0].d=5.2;s.units[0].pos=point(2,5.2,s.map)
let prev=[.954,1.057]
await capture('boss17',-9,-15.6,5.5,.56,248)
console.log(await h.innerText(".solar"))
await h.keyboard.press("F9");await frame();await shot(h,'beast17')
await h.keyboard.press("F9")
s.units[0].hp=0;tick(s);await set(advance())
await frame();await shot(h,"reward17")
console.log("done",errors,requests)
assert(!errors.length)
}finally{if(proc&&proc.exitCode===null)proc.kill('SIGKILL')}
