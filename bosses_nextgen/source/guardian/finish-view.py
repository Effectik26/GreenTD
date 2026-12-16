from pathlib import Path
p=Path('source/viewer.html')
s=p.read_text().replace('opacity:.47','opacity:.24').replace('0xffdfaf,2.71','0xffdfaf,2.45').replace('0xb0ccff,1.32','0xb0ccff,1.24').replace('0xc7ad9b,1.21','0xb1a598,1.06')
s=s.replace('const ar=control.width/control.height,s=size/zoom*Math.max(1,(size>6?.98:1.23)/ar)','''const ar=control.width/control.height,shot=location.hash==='#studio'
 const clip=action.getClip(),k=clip.name,t=action.time/clip.duration
 const wide=k==='attack'||k==='cast'
 const bowed=k==='death'?T.MathUtils.smoothstep(t,.22,.91):k==='spawn'?1-T.MathUtils.smoothstep(t,0,.77):0
 const lift=k==='attack'?T.MathUtils.smoothstep(t,0,.28)*(1-T.MathUtils.smoothstep(t,.33,.58)):0
 const extent=size<6?size:size+(shot?0:1.3)+.84*lift+(wide?.45:0)+bowed*.5
 const s=extent/zoom*Math.max(1,(size>6?(wide?1.23:.98):1.23)/ar)''')
s=s.replace('cam.position.set(24*Math.sin(a)*Math.cos(b),24*Math.sin(b)+h,depth+24*Math.cos(a)*Math.cos(b));cam.lookAt(0,h,depth);r.render(scene,cam)','''const focus=new T.Vector3(0,h-bowed*1.03+lift*.26,depth+bowed*1.73)
 if(size<6){
  const mask=h>6
  model.getObjectByName(mask?'Crown':'Trunk').localToWorld(focus.set(0,mask?.71:1.49,mask?.34:.96))
 }
 cam.position.set(24*Math.sin(a)*Math.cos(b),24*Math.sin(b),24*Math.cos(a)*Math.cos(b)).add(focus)
 cam.lookAt(focus);r.render(scene,cam)''')
s=s.replace('o.material.emissiveIntensity=2.47','o.material.emissiveIntensity=2.75;o.material.map.anisotropy=4;o.material.emissiveMap.minFilter=T.LinearFilter')
s=s.replace("if(!paused)mixer.update(Math.min(.09,(now-then)*.001));then=now;draw()","if(!paused)mixer.update(Math.min(.12,(now-then)*.001));then=now;draw()")
s=s.replace("shadow.position.y=.001","shadow.position.y=.001")
p.write_text(s)
