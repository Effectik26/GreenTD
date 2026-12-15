from pathlib import Path
p=Path('app/public/scene.mjs')
s=p.read_text()
s="import { actor, openStage, endStage, loadSky, preload } from './cast.mjs';\n"+s
s=s.replace('const gl =','r.toneMapping=T.AgXToneMapping;r.toneMappingExposure=1.37;\nconst gl =').replace('let angle = 0.927','loadSky(scene,()=>{prevView=""});\npreload([0,1,2,3,7,8,9]);\nlet angle = 0.927')
s=s.replace('cache = new T.WebGLRenderTarget(w, h, {','cache = new T.WebGLRenderTarget(w, h, {\n      type:T.HalfFloatType,').replace('gl_FragColor=texture2D(tex,uv0);','gl_FragColor=texture2D(tex,uv0);\n #include <tonemapping_fragment>')
s=s.replace('    begin(moving);','    openStage(actors,t,dt,quality,book?7:zoom);\n    begin(moving);').replace('    paint(view, book);','    endStage();\n    paint(view, book);')
s=s.replace('    joint(x, y, z, angle, 0, 0, scale, () =>','''    const cast=k>=9&&s.effects.some(e=>e.k===14&&e.source&&distance(e.source,u.pos)<3)
    const mood=u.stun>0?'stun':cast?'cast':swinging?'attack':flyHeight(k)?'fly':k===3||u.speed>3.6?'run':'walk'
    if(!actor(u.id,k,x,y,z,angle,scale,mood,u.slow>0&&mood==='walk'?.62:1))
    joint(x, y, z, angle, 0, 0, scale, () =>''')
s=s.replace('let f = (t - born) / 0.49','let f = (t - born) / 0.78').replace('    joint(\n      u.pos[0],','''    if(actor(u.id,k,u.pos[0],.09+flyHeight(k)*(1-f)-Math.max(0,f-.7)*1.44,u.pos[1],yaw(u),size[k],'death'))return true
    joint(
      u.pos[0],''')
s=s.replace('    else\n      joint(0, flyHeight(j)',"""    else if(!actor('book',j,0,.026+flyHeight(j),0,spin+.187+.219*sin(time*.6),1,flyHeight(j)?'fly':time%8>6?'cast':'idle'))
      joint(0, flyHeight(j)""")
s=s.replace('ring(shine + lanes[u.i]', 'ring(lanes[u.i]').replace('1.26 * scale','1.07 * scale').replace('ring(shine + 0x8efecc','ring(0x449079').replace('0.063, 0.02','0.046, 0.02').replace('0.111, 0.018','0.076, 0.018')
p.write_text(s)

