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
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1920,1080))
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
let child
try{
 const h=await start(4);child=apps[0].process();h.setDefaultTimeout(35000)
 await h.waitForSelector('.gateway')
 await h.evaluate(async()=>{
  await document.fonts.ready
  const {WebGLRenderer}=await import('/three.js')
  const orig=WebGLRenderer.prototype.render
  WebGLRenderer.prototype.render=function(scene,camera){
    const obj=scene.children.find(o=>o.material?.uniforms?.sigil);
    if(obj?.material.uniforms.pulse.value>.95){
      const result=orig.apply(this,arguments);
      window.readySeal={px:this.domElement.width,py:this.domElement.height,pulse:obj.material.uniforms.pulse.value,calls:this.info.render.calls}
      window.sealShot=this.domElement.toDataURL()
      WebGLRenderer.prototype.render=orig
      return result
    }
    return orig.apply(this,arguments)
  }
 })
 await h.waitForFunction(()=>window.readySeal)
 console.log(await h.evaluate(()=>window.readySeal))
 await shot(h,'gateSeal20')
 await h.keyboard.press("ArrowUp");await h.keyboard.press('Enter')
 await h.waitForSelector('[data-a=quit]')
 const closed=apps[0].waitForEvent('close',{timeout:20000})
 await click(h,'quit').catch(e=>{if(!e.message.includes("closed"))throw e})
 await closed
 console.log('clean exit',errors,requests)
}finally{if(child&&child.exitCode===null)child.kill('SIGKILL')}
