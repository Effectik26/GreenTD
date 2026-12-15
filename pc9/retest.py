from pathlib import Path
s=Path("four.mjs").read_text().replace("path.resolve('app')","path.resolve('verify/Vale/resources/app')").replace(":97",":98").replace('display/auth','display/auth9').replace("'profile'+i","'verifyprof'+i").replace("await sleep(700);await shot(h,'newscreen');","").replace("await shot(h,'newparty')","").replace("await shot(h,'newjoin');","")
a=s.index("  console.log('Starting")
b=s.index('  console.log("4 desktop',a)
s=s[:a]+"""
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
""" +s[b:]
s=s[:s.index('}catch(e){console.error(e);')]+''' }catch(e){console.error(e);for(const app of apps)console.log(await app.windows()[0]?.evaluate(()=>[globalThis.seen,document.body.innerText.slice(0,120)]).catch(()=>''));process.exitCode=1}
finally{for(const app of apps)app.process().kill("SIGKILL")}
'''
Path('retest.mjs').write_text(s)
