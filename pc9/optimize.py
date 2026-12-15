from pathlib import Path
p=Path('app/public/towers.mjs');s=p.read_text()
s=s.replace('export function tower(o, t, show = false) {','''export function foot(o) {
 const {k,l}=o,c=auras[o.aura]?.color||towers[k][6],h=towerBase(k,l)
 plinth(l,c,h,k,o.branch)
 if(k===5)windows(6,.487,.82,.55)
}
const towerBase=(k,l)=>[.49,.45,.47,.57,.45,1.01,.56,.55,.25][k]+.102*(l-1)
export function tower(o, t, show = false) {''')
a=s.index('    h =\n      [0.49');b=s.index('  if (l >= 3 &&',a)
s=s[:a]+'''    h=towerBase(k,l);
  if(show)foot(o);
'''+s[b:]
p.write_text(s)
p=Path('app/public/scene.mjs');s=p.read_text().replace('import { tower, heights }','import { foot, tower, heights }')
s=s.replace('scene.add(base, actors);','''scene.add(base,actors)
const keep=new T.Group(),masonry=batch(keep)
actors.add(keep)
let lastFootprint=''
function structures(s) {
 keep.visible=!!s
 if(!s)return
 const rows=Object.values(s.built)
 const stamp=rows.map(o=>[o.uid,o.k,o.l,o.branch,o.aura,o.disabledUntil>s.elapsed,...o.pos].join('/')).join(';')
 if(lastFootprint===stamp)return
 lastFootprint=stamp
 begin(masonry)
 for(const o of rows){
 const build=()=>joint(o.pos[0],.269,o.pos[1],0,0,0,.91,()=>foot(o))
 if(o.disabledUntil>s.elapsed)dim(build);else build()
 }
 end()
}''')
s=s.replace('    begin(moving);','    structures(book?null:s);\n    begin(moving);')
s=s.replace('  function frame(ms) {','''  const meter=document.createElement('output')
  meter.id='perf';meter.hidden=true;document.body.append(meter)
  let windowStart=0,frames=0,lastDraw=0,samples=[]
  addEventListener('keydown',e=>{
   if(e.code==='F8'&&!e.repeat){
     meter.hidden=!meter.hidden
     windowStart=lastDraw=0;frames=0;samples=[];meter.textContent='FPS …'
   }
  })
  function stats(ms){
   if(meter.hidden)return
   if(!windowStart||ms-lastDraw>4000){windowStart=lastDraw=ms;frames=0;samples=[];return}
   samples.push(ms-lastDraw);lastDraw=ms;frames++
   if(ms-windowStart<1200)return
   samples.sort((a,b)=>a-b)
   meter.textContent=Math.round(1000*frames/(ms-windowStart))+' FPS  ·  p95 '+samples[Math.floor(.95*frames)].toFixed(1)+' мс  ·  '+r.domElement.width+'×'+r.domElement.height
   samples=[];frames=0;windowStart=ms
  }
  function frame(ms) {''').replace('    paint(view, book);','    paint(view, book);stats(ms);')
s=s.replace('  terrainCache', '  terrainCache')
s=s.replace('    const mood=u.stun','    const mood=u.stun')
p.write_text(s)
p=Path('app/public/cast.mjs');s=p.read_text().replace("o.frustumCulled=false;", """o.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.48);o.frustumCulled=true;""")
s=s.replace("const asset=meshes.get(id),root=clone(asset.scene),mix=new T.AnimationMixer(root)","""const asset=meshes.get(id),root=clone(asset.scene),mix=new T.AnimationMixer(root)
 root.traverse(m=>{if(m.isSkinnedMesh)m.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.48)})""")
p.write_text(s)
p=Path('app/public/regalia.css');p.write_text(p.read_text()+'''
#perf{position:fixed;bottom:6px;right:12px;padding:4px 10px;background:#07161af0;color:#92e5be;border:1px solid #726244;font:12px monospace;pointer-events:none;z-index:88}
body:not(.game):not(.collection) #perf{display:none}
.menu .left{padding:13px 15px;border-left:1px solid #6f5a39}
@media(max-height:750px){.menu .left{padding:8px}}
''')

