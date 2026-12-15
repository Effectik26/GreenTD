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
 env:{...process.env,DISPLAY:':95',XAUTHORITY:path.resolve('display/auth9'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 const p=await app.firstWindow()
 p.setDefaultTimeout(50000)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1440,900))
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
import { Worker } from "node:worker_threads";
const live = [];
const host = "127.0.0.1";
async function until(fn, timeout = 30000) {
  const end = performance.now() + timeout;
  while (!fn()) {
    if (performance.now() > end) throw Error("timeout " + fn);
    await sleep(15);
  }
}
function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, resolve);
  });
}
async function player(name) {
  const worker = new Worker(new URL("./app/client.mjs", import.meta.url));
  const c = {
    msg: (m) => worker.postMessage(m),
    act: (op, x = {}) =>
      c.msg({
        type: "action",
        action: { op, name, matchId: c.m?.matchId, ...x },
      }),
    errors: [],
    rtt: [],
  };
  live.push(worker);
  worker.on("message", (m) => {
    if (m.type === "frame") {
      c.m = m.frame;
      c.msg({ type: "drawn", generation: m.generation, applied: !c.hold });
    } else if (m.type === "quality") c.rtt.push(m.rtt);
    else if (m.type === "notice") c.errors.push(m.message);
    else c[m.type] = m;
  });
  worker.postMessage({ type: "init" });
  await until(() => c.idle);
  return c;
}
const map=process.argv[2]||"pass", pre="demo23/"+map+"-";
try{
 const h=await start(1)
 await wait(h,'.gateway')
 await click(h,'options');await h.selectOption('#menuFX','still');await h.selectOption('#graphics','2');await click(h,'return')
 await click(h,'coop');await h.locator('[data-a="size"][data-j="4"]').click();await click(h,'create')
 await wait(h,'#field')
 await h.selectOption('#field',map)
 await sleep(400)
 const code=(await h.locator('.lobby h2').first().innerText()).trim()
 console.log("lobby",code,await h.locator('#field').inputValue())
 const guests=[]
 for(const name of ["Ворон","Лист","Гром"]){
 const p=await player(name);guests.push(p)
 p.act("join",{ip:"127.0.0.1",port:3070,code})
 await until(()=>p.m||p.errors.length)
 assert(!p.errors.length,p.errors.join())
 assert.equal(p.m.map,map)
 p.act("clientReady")
 }
 await wait(h,'[data-a=start]:enabled')
 if(map==='demo')await shot(h,pre+'new-lobby')
 await h.evaluate(()=>document.querySelector('[data-a=start]').click())
 await wait(h,'#core-score');await until(()=>guests.every(p=>p.m.s&&!p.m.s.sync))
 console.log("synced",guests.map(p=>[p.m.map,p.m.s.map,p.m.s.gates]))
 guests[0].act('pause',{want:true});await until(()=>guests[0].m.s.paused)
 const frames=async(n=3)=>h.evaluate(async n=>{const t=[];for(let j=0;j<n;j++)t.push(await new Promise(requestAnimationFrame));return t.slice(1).map((x,i)=>Math.round(x-t[i]))},n)
 const view=async (x,z,zoom)=>{await h.evaluate(async ([x,z,zoom])=>{
 const {navigate,center}=await import("vale://game/scene.mjs");center(null);navigate([x,z])
 document.documentElement.classList.add("panorama")
 document.querySelector("canvas").onwheel({deltaY:-1000*Math.log(zoom/1.8),clientX:innerWidth/2,clientY:innerHeight/2})
 },[x,z,zoom]);await frames(2)}
 await view(0,0,.79);await frames(3);await shot(h,pre+'preview');await view(0,-2,1.04);await shot(h,pre+'after');await view(-6,-6.5,2.7);await shot(h,pre+'close')
 await frames(2);await view(0,-16.9,6.15);await shot(h,"demo23/ogre-after")
 console.log('captured',errors)
 await h.evaluate(()=>document.documentElement.classList.remove('panorama'))
 await h.mouse.click(720,355)
 await wait(h,'#vault[open].isCasino [data-op=spin]')
 console.log('clicked dealer: spin button visible',await h.locator('[data-op=spin]').innerText())
 assert.deepEqual(errors,[])
}finally{for(const w of live)await w.terminate();for(const a of apps)a.process().kill("SIGKILL")}
