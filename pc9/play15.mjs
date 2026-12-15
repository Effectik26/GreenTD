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

const s=game(1,{gates:[2]});s.w=35;s.gold[0]=99999
for(const [j,k] of [[0,6],[1,3],[2,2],[3,5],[4,4],[6,8],[7,7],[8,0]]){
 const id=40+j;assert(command(s,0,{op:'build',id,k}))
 for(let v=1;v<5;v++)assert(command(s,0,{op:'up',id,branch:j%2+1}))
}
s.elapsed=62;s.gold[0]=284;s.countdown=14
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
 wc.send=(key,p,...args)=>{if(key==='game:event'&&p?.frame?.s)p.frame.s=globalThis.fixture;return send(key,p,...args)}
}
globalThis.fixture=s
},data)
await set(stage);await click(h,'start')

await wait(h,'.solar.day')
const frame=async()=>{await h.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))}
await frame();await shot(h,'day15');console.log("day",await h.innerText(".solar"))
await set(advance(82));await wait(h,'.omen')
console.log("warning",await h.innerText('.omen'))
s.elapsed=143;await set(advance(2));await wait(h,'.solar.night')
await click(h,'home');await frame()
console.log("night",await h.innerText(".solar"));await shot(h,'night15')
s.elapsed=162;s.countdown=.05
await set(advance(2));await wait(h,'.solar.blood')
s.left=1;s.timer=0
await set(advance(2));await wait(h,'.boss')
await h.mouse.move(510,294);await h.mouse.wheel(0,-585)
await frame()
console.log("blood",await h.innerText(".solar"),await h.innerText(".boss"))
await set(advance(47));await frame()
await shot(h,'moon15')
damage(s,s.units.at(-1),1e8,0,0);await set(advance(1));await frame()
console.log("after death",errors,requests)
assert(!errors.length)
}finally{if(proc&&proc.exitCode===null)proc.kill('SIGKILL')}
