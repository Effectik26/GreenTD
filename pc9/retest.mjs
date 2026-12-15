import { _electron } from 'playwright-core'
import path from 'node:path'
import assert from 'node:assert/strict'
const apps=[],errors=[],requests=[]
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const packageMode=!!process.env.PACKAGED
async function start(i){
 const app=await _electron.launch({
 executablePath:path.resolve(packageMode?'pack/electron':'linux/electron'),
 args:[...(packageMode?[]:[path.resolve('verify/Vale/resources/app')]),'--no-sandbox','--disable-dev-shm-usage','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--disable-gpu-sandbox','--user-data-dir='+path.resolve('verifyprof'+i)],
 env:{...process.env,DISPLAY:':98',XAUTHORITY:path.resolve('display/auth9'),XDG_CONFIG_HOME:path.resolve('display/config'),XDG_CACHE_HOME:path.resolve('display/cache'),ELECTRON_ENABLE_LOGGING:'1'},
 timeout:50000})
 apps.push(app)
 app.process().stderr.on('data',buf=>{if(/error|warning|uncaught/i.test(buf)&&!/dbus|sandbox|bus\.|Fontconfig|vSync|GL Driver|DevTools|GTK/.test(buf))console.log('log',String(buf).slice(0,390))})
 const p=await app.firstWindow()
 p.setDefaultTimeout(230000)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1024,684))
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
 const h=await start(1)
 await wait(h,'[data-a=create]')
 await h.locator('.nickname').fill('Рубеж')
 await h.selectOption('#graphics','0')
 await click(h,'join');await h.keyboard.press('Escape')
  if(process.env.THREE){
  await h.locator('[data-a=size]').last().click()
  await click(h,'create');await wait(h,'#invitation select')
  await h.locator('#invitation button').click()
  const invite=await apps[0].evaluate(({clipboard})=>clipboard.readText())
  console.log('Invitation',invite)
  assert(/:\d+#[0-9A-F]{5}$/.test(invite))
  const group=[h]
  for(let j=2;j<=4;j++){
   const p=await start(j);group.push(p)
   await wait(p,'[data-a=create]');await p.selectOption('#graphics','0')
   await p.locator('.nickname').fill(j===2?'Восток':j===3?'Север':'Искра')
   await click(p,'join');await p.fill('#address',invite)
   assert.equal(await p.locator('#code').inputValue(),invite.split('#')[1])
   await p.locator('#joinPanel button.main').click()
   await wait(p,'[data-a=clientReady]')
   await click(p,'clientReady')
  }
  await wait(h,'[data-a=start]:enabled');

  await Promise.all(group.map((p,i)=>p.evaluate(i=>{
    let fired=false
    const seen=globalThis.seen=[]
    const watch=()=>{
      const btn=document.querySelector('[data-a=pause]')
      if(!btn)return
      const held=document.querySelector('.stopped')?.textContent||''
      const clock=document.querySelector('#clock')
      const battle=document.querySelector('#leftCount')
      if(held.includes('Пауза')&&!seen.includes('paused')){
        seen.push('paused')
        if(i===1)setTimeout(()=>document.querySelector('[data-a=pause]')?.click(),1600)
      }else if(!held&&clock&&!seen.includes('prep')){
        seen.push('prep')
        if(i===3)setTimeout(()=>document.querySelector('[data-a=pause]')?.click(),200)
      }else if(!held&&seen.includes('paused')&&!seen.includes('resumed')){
        seen.push('resumed')
        if(i===0)setTimeout(()=>document.querySelector('[data-a=wave]')?.click(),350)
      }
      if(battle&&!seen.includes('battle')){
        seen.push('battle')
        if(i===0)setTimeout(()=>document.querySelector('[data-a=pause]')?.click(),3500)
      }
    }
    new MutationObserver(watch).observe(document.body,{subtree:true,childList:true})
    setInterval(watch,100)
  },i)))
  console.log('Starting on 4 windows',new Date());await click(h,'start')
  await Promise.all(group.map(p=>p.waitForFunction(()=>seen.includes('battle'),null,{polling:250,timeout:120000})))
  const seen=await Promise.all(group.map(p=>p.evaluate(()=>globalThis.seen)))
  console.log(seen,new Date());assert(seen.every(s=>['paused','resumed','battle'].every(x=>s.includes(x))))
  await sleep(5400)
  console.log('clients',await Promise.all(group.map(p=>p.locator('.ping b').innerText())))
  await shot(h,'fullfight')
  await h.locator('[data-a=exit]').dispatchEvent('click')
  await h.locator('.end').dispatchEvent('click')
  await Promise.all(group.map(p=>wait(p,'[data-a=create]')))
  console.log("4 desktop clients: clipboard, LAN lobby, pause, first wave and disconnect OK")
 }
 assert.deepEqual(requests,[])
 assert.deepEqual(errors,[])
 console.log("No external HTTP requests, no renderer errors. PASS")
 }catch(e){console.error(e);for(const app of apps)console.log(await app.windows()[0]?.evaluate(()=>[globalThis.seen,document.body.innerText.slice(0,120)]).catch(()=>''));process.exitCode=1}
finally{for(const app of apps)app.process().kill("SIGKILL")}
