import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('stress22'+i)],
 env:{...process.env,DISPLAY:':96',XAUTHORITY:path.resolve('display/auth9'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 const p=await app.firstWindow()
 p.setDefaultTimeout(50000)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1280,720))
 p.on('pageerror',e=>{if(errors.length<4)console.error(e);errors.push(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 await p.waitForLoadState('domcontentloaded')
 console.log(i,p.url(),await p.evaluate(()=>[typeof window.vale,typeof window.require,document.title]))
 return p
}
const click=(p,a)=>p.locator('[data-a="'+a+'"]').first().click()
const wait=(p,a)=>p.locator(a).first().waitFor({timeout:50000})
const shot=(p,name)=>p.screenshot({path:name+'.jpg',quality:94,timeout:120000})
import {game,command,tick} from "./app/game.mjs"
import {point} from './app/public/data.mjs'
const s=game(4);s.gold.fill(9000);s.w=34;s.elapsed=232
for(let i=0;i<4;i++)for(let j=0;j<10;j++)command(s,i,{op:"build",k:(j+i)%7,id:i*20+j})
command(s,0,{op:'wave'})
for(let i=0;i<480;i++)tick(s)
console.log("late",s.w,s.units.length,Object.keys(s.built).length,s.shots.length,s.effects.length)
try{
const h=await start(1)
await wait(h,'.gateway');await click(h,'options');await h.selectOption('#graphics','2');await h.selectOption('#menuFX','still')
await click(h,'return');await click(h,'solo');await wait(h,'[data-a=start]')
const set=async (data,map)=>apps[0].evaluate(({BrowserWindow},[s,map])=>{
 const wc=BrowserWindow.getAllWindows()[0].webContents
 if(!globalThis.fixture){
 const send=wc.send.bind(wc)
 wc.send=(key,p,...args)=>{if(key==='game:event'&&p?.frame?.s){
 p.frame.s=globalThis.fixture;p.frame.map=globalThis.map;p.frame.n=4;p.frame.players=['Странник','Ворон','Лист','Гром'].map((name,gate)=>({name,gate,online:true,id:gate,ready:true,level:1}))
 }return send(key,p,...args)}
 }
 globalThis.fixture=s;globalThis.map=map
},[data,map])
await set(s,"pass");await h.evaluate(()=>document.querySelector('[data-a=start]').click());await wait(h,'#core-score')
const measure=async n=>h.evaluate(async n=>{
 const c=document.querySelector("canvas"),gl=c.getContext("webgl2"),t=[]
 for(let j=0;j<=n;j++){
 await new Promise(requestAnimationFrame)
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 t.push(performance.now())
 }
 return t.slice(1).map((v,i)=>Math.round(v-t[i]))
},n)
const position=async(map)=>h.evaluate(async([map,s])=>{
 const {navigate,center}=await import('/scene.mjs')
 if(map==='demo')center(null,s,map)
 center(null);navigate([0,-2])
 document.querySelector("canvas").onwheel({deltaY:-1000*Math.log(1.02/1.8),clientX:innerWidth/2,clientY:innerHeight/2})
 document.documentElement.classList.add('panorama')
},[map,s])
for(const map of ['pass','demo']){
 if(map==="demo"){await set(s,map);await h.evaluate(async()=>{const mod=await import("/demo-landscape.mjs");await mod.prepareDemo()})}
 await position(map);await measure(4)
 console.log('late wave ms',map,await measure(9))
 if(map==="demo"){
 await shot(h,'demo22/night')
 const red=structuredClone(s);red.w=36;red.elapsed=265;await set(red,map)
 await measure(5)
 await shot(h,'demo22/blood')
 }
}
console.log("end",errors,requests)
}finally{for(const a of apps)a.process().kill("SIGKILL")}
