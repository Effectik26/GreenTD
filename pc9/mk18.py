from pathlib import Path
s=Path('final16.mjs').read_text()
s=s[:s.index('let s=game')] + '''let s=game(1,{map:'solo'});s.elapsed=53;const stage=s;
''' +s[s.index('let proc'):s.index('async function capture')]
s=s.replace("p.frame.s=globalThis.fixture;", """{p.frame.s=globalThis.fixture;p.frame.n=globalThis.fixture.n;p.frame.players=['Странник','Ворон','Лист','Гром'].slice(0,p.frame.n).map((name,gate)=>({name,gate,online:true,id:gate,ready:true}))}""")
s+="""
for(const [i,map] of ['solo','duo','trio','pass'].entries()){
 s=game(i+1,{map});s.elapsed=46
 await set(s)
 await h.evaluate(async state=>{
 const {center,navigate}=await import("vale://game/scene.mjs");center(null,state)
 document.documentElement.classList.add('panorama')
 navigate([0,0]);const c=document.querySelector('canvas')
 c.onwheel({deltaY:-1000*Math.log(.79/1.8),clientX:innerWidth/2,clientY:innerHeight/2})
 },s)
 await frame()
 await shot(h,map+"18")
 console.log('saved',map,Date.now())
}
console.log("done",errors,requests)
assert(!errors.length)
}finally{if(proc&&proc.exitCode===null)proc.kill('SIGKILL')}
"""
Path('maps18.mjs').write_text(s)
