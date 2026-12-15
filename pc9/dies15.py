from edit15 import *
f='art-source/refine.py'
sub(f," if g['asset'].get('extras',{}).get('grounded'):return"," grounded=g['asset'].get('extras',{}).get('grounded')")
sub(f," skin=g['skins']",''' def save(extra=b''):
  for i,a in enumerate(A):
   if 'min' in a or 'max' in a:
    data=view(i)
    a.update(min=data.min(0).tolist(),max=data.max(0).tolist())
  g['buffers'][0]['byteLength']=len(raw)+len(extra)
  meta=json.dumps(g,separators=(',',':')).encode();meta+=b' '*(-len(meta)%4)
  p.write_bytes(struct.pack('<5I',0x46546c67,2,len(meta)+len(raw)+len(extra)+28,len(meta),0x4e4f534a)+meta+struct.pack('<II',len(raw)+len(extra),0x004e4942)+raw+extra)
 if grounded:return save()
 skin=g['skins']''')
p=Path(f);s=p.read_text();p.write_text(s[:s.rindex(" g['buffers'][0]['byteLength']")]+" save(extra)\n"+s[s.index('for k in map(int'):])
pub('dusk','const dawn=ease','const dawn=(s.elapsed||0)<half?1:ease')
pub('cast','  phase = null,','  phase = null,opacity=1,')
pub('cast','  const id = "" + k','  const id = (clip==="death" && active.get(key)?.id) || "" + k')
pub('cast','  const a = p.actions[clip];','''  // Only a fading body needs an independent material. Textures stay shared.
  if(opacity<1&&!p.fade){
    p.fade=[]
    p.root.traverse(o=>{
      if(!o.isSkinnedMesh)return
      const original=o.material,mat=original.clone()
      mat.transparent=true
      mat.onBeforeCompile=original.onBeforeCompile
      mat.forceSinglePass=true
      p.fade.push({o,original,mat})
    })
  }
  if(p.fade)for(const {o,original,mat} of p.fade){
    mat.opacity=opacity
    o.material=opacity<1?mat:original
    o.castShadow=opacity>.42
  }
  const a = p.actions[clip];''')
pub('cast','  } else p.root.traverse((m) => m.skeleton?.dispose());','  } else {p.root.traverse((m) => m.skeleton?.dispose());p.fade?.forEach(f=>f.mat.dispose())}')
pub('cast','  if (phase !== null) a.time = phase;','  if (phase !== null) a.time = clip==="death"?Math.min(.99999,phase)*a.getClip().duration:phase;')
pub('cast','  p.facing +=','  if(clip!=="death")p.facing +=')
pub('scene','if (u.boss !== 6) fallen.push({ u, born: time });','''if (u.boss !== 6){
          const k=kind(u,lastState.w), angle=yaw(u)
          const side=u.attack==null?0:((u.id%3)-1)*.356
          const pos=[u.pos[0]+side*cos(angle),u.pos[1]-side*sin(angle)]
          fallen.push({u:{...u,pos},born:time,k,angle})
        }''')
span('scene','  fallen = fallen.filter','    if (quality > 0 && f > 0.35)', '''  fallen = fallen.filter(({ u, born,k,angle }) => {
    const mass=size[k], age=t-born, heavy=k>=9
    const fall=(k===3||k===11?.74:.85)*Math.sqrt(mass)+(heavy?.35:0)
    const fade=heavy?.82:.49,hold=heavy?.36:.2
    const f=age/(fall+hold+fade)
    if(f>=1)return false
    const opacity=1-T.MathUtils.smoothstep(age,fall+hold,fall+hold+fade)
    const motion=Math.min(1,age/fall)
    const y=.097+flyHeight(k)*(1-T.MathUtils.smoothstep(motion,.09,.67))
    const [x,z]=u.pos
    shadow(x,.101,z,(1.6+.35*motion)*mass*opacity,1.36*mass*opacity)
    actor(u.id,k,x,y,z,angle,mass,"death",0,motion,opacity)
    if(u.goldFactor&&opacity>.5)attached(spineMatrix(u.id),satchel)
''')
pub('eclipse','smooth(u, 0.47, 0.982)','smooth(u, 0.765, 0.998)')
pub('eclipse','    heading +=','    if(deathTime==null)heading +=')
pub('eclipse','      phase = deathTime;','      phase = deathTime;')
pub('scene','const since = s.elapsed + s.finale - v.at;', 'const since = s.elapsed + s.finale - v.at;') if 'const since = s.elapsed + s.finale - v.at;' in Path('public/scene.mjs').read_text() else None
