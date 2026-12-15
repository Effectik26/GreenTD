from pathlib import Path
p=Path('public/eclipse.mjs')
s=p.read_text().splitlines(True)
def take(a,b):return ''.join(s[a-1:b])
f=take(1,2)+'''import {clone} from "./SkeletonUtils.js"
import {finalTiming} from "./waves.mjs"
'''+take(4,8)+take(34,100)+'''
// The combat rig shares immutable geometry and PBR maps. Each lane needs its
// own mixer, skin, dissolve uniform, strike ribbon and particles.
const instances=new Map()
let asset, loading
export function loadWarden(){
 return loading??=new GLTFLoader().loadAsync("./veyron.glb").then(g=>{asset=g})
}
const blob=glowMap(),glyphs=inscriptions(),plane=new T.PlaneGeometry(1,1)
function create(glb){
 const world=new T.Group(),model=clone(glb.scene)
'''+take(120,125)+take(129,147)+take(150,165)+'''
 const soul={position:V()}
'''+take(233,234)+take(424,640)+take(648,742)
f=f.replace('o.frustumCulled = false;', '''o.material=o.material.clone()
      o.material.envMapIntensity=2.15
      o.frustumCulled = false;''')
f=f.replace('const origin = V(),\n    getWorld = (o) => o.getWorldPosition(V());','const getWorld = o=>world.worldToLocal(o.getWorldPosition(V()));')
f=f[:f.index('    power.position.copy')]+f[f.index('    seal.rotation.z'):]
f=f.replace('size: 0.145,','size: 3.2, sizeAttenuation:false,')
f=f.replace('0.59 + 0.41 * cast + 0.48 * blast','0.16 + 0.17 * cast + 0.23 * blast')
f=f.replace(' #include <opaque_fragment>',''' outgoingLight += vec3(.029,.102,.143)*pow(1.0-saturate(dot(normal,normalize(vViewPosition))),3.0);
 #include <opaque_fragment>''')
f+='''
 let current,heading,afterStrike=-10,hitAt=-10,walk=0
 function draw(x,y,z,yaw,age,u,dt,t,deathTime,now){
    world.visible=true
    world.position.set(x,y,z)
    world.scale.setScalar(.89)
    if(heading==null)heading=yaw
    heading+=Math.atan2(sin(yaw-heading),cos(yaw-heading))*(1-Math.exp(-dt*14))
    world.rotation.y=heading
    let mode="walk",phase=walk
    if(deathTime!=null){mode="death";phase=deathTime}
    else if(age<finalTiming.intro){mode="intro";phase=age}
    else if(age<finalTiming.intro+finalTiming.cast){mode="cast";phase=age-finalTiming.intro}
    else if(u.attack!=null||now-afterStrike<1.82){
      if(u.attack!=null)afterStrike=now-u.attack
      mode="attack";phase=now-afterStrike
    }else if(u.stun>0||now-hitAt<.73){
      mode="hit";phase=u.stun>0?.21:now-hitAt
    }else{
      walk+=dt*(u.slow>0?.65:1.19)
      phase=walk%clips.walk.getClip().duration
    }
    const action=clips[mode],duration=action.getClip().duration
    if(current!==action){
      action.reset().play()
      if(current){current.fadeOut(.13);action.fadeIn(.13)}
      current=action
    }
    action.timeScale=0
    action.time=clamp(phase,0,duration-.0001)
    mixer.update(dt)
    world.updateMatrixWorld(true)
    for(const skin of skeletons)skin.update()
    effects(t,clamp(phase/duration,0,1),mode)
 }
 return {world,draw,hit(now){if(now-hitAt>2.2)hitAt=now},
 reset(){world.visible=false;current=null;heading=null;hitAt=afterStrike=-10;walk=0;mixer.stopAllAction()}}
}
export function resetWardens(){for(let w of instances.values())w.reset()}
export function hideWardens(){for(let w of instances.values())w.world.visible=false}
export function warden(parent,s,u,x,z,yaw,t,dt,alpha,hurt=false,death=null){
 if(!asset){loadWarden();return}
 let w=instances.get(u.i)
 if(!w){w=create(asset);parent.add(w.world);instances.set(u.i,w)}
 const now=s.elapsed+alpha
 if(hurt)w.hit(now)
 w.draw(x,.102,z,yaw,now-(u.spawnAt??0),u,dt,t,death,now)
}
'''
p.write_text(f)
