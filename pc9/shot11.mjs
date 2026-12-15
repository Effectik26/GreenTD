import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('test11')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('profile11'+i)],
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
function frame(w){
const s=game(1);s.w=w-1;s.gold[0]=100000;
for(const [id,k] of [[6,2],[4,w===21?7:3],[2,0],[9,1]]){
 assert(command(s,0,{op:'build',id,k,aura:8}))
 if(k!==7)for(let j=1;j<4;j++)assert(command(s,0,{op:'up',id,branch:1}))
}
command(s,0,{op:"wave"});s.elapsed=940;s.gold[0]=470;
for(let j=0;j<8;j++){s.timer=0;tick(s);const u=s.units.at(-1);u.d=14.5-j*1.61;u.pos=point(0,u.d,s.map);u.speed=0}
s.units[3].hp=0;tick(s);for(let j=0;j<3;j++)tick(s)
console.log(w,s.units.map(u=>[u.k,u.goldFactor,u.hidden]),s.effects.map(e=>e.k))
return JSON.parse(JSON.stringify(s))
}
try{
const h=await start(1);await wait(h,'[data-a=create]');await h.selectOption('#graphics','2');await click(h,'size');await click(h,'create');await wait(h,'[data-a=start]')
await apps[0].evaluate(({BrowserWindow},s)=>{
const wc=BrowserWindow.getAllWindows()[0].webContents,send=wc.send.bind(wc)
globalThis.fixture=s
wc.send=(key,p,...args)=>{if(key==='game:event'&&p?.frame?.s)p.frame.s=globalThis.fixture;return send(key,p,...args)}
},frame(14))
await click(h,'start')
for(const w of [14,21]){
if(w===21)await apps[0].evaluate((_,s)=>{globalThis.fixture=s},frame(w))
await h.waitForFunction(n=>globalThis.shownWave===n,w,{timeout:80000});await shot(h,'gold'+w);console.log('verified',w,errors.length)
}
await h.evaluate(async()=>{let {chooseAura}=await import('./gear-ui.mjs');chooseAura({gold:[240],special:{detectionRadius:5.5}},0,1,()=>{})})
console.log(await h.locator('[data-aura="8"]').innerText())
await shot(h,'choose11')
}finally{for(const a of apps)a.process().kill('SIGKILL')}
