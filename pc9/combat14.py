exec(open('../wave14.py').read().split("sub('package.json'")[0])
f='public/scene.mjs'
sub(f,'import { titleStage }', '''import { loadWarden, warden, hideWardens, resetWardens } from "./eclipse.mjs";
import { finalTiming } from "./waves.mjs";
import { titleStage }''')
sub(f,'await preload(Array.from({ length: 16 }, (_, i) => i));','''await Promise.all([loadWarden(),preload(Array.from({ length: 16 }, (_, i) => i))]);''')
sub(f,'    hitTimes.clear();','    hitTimes.clear();\n    recoil.clear(); resetWardens();')
sub(f,'  hitTimes = new Map(),','  hitTimes = new Map(),recoil=new Map(),')
sub(f,'    if (prev && prev.hp > u.hp) hitTimes.set(u.id, time);','''    if(prev && prev.hp>u.hp){
     hitTimes.set(u.id,time)
     if(time-(recoil.get(u.id)??-2)>1.32)recoil.set(u.id,time)
    }''')
sub(f,'      hitTimes.delete(id);','      hitTimes.delete(id);recoil.delete(id);')
sub(f,'        fallen.push({ u, born: time });','        if(u.boss!==6)fallen.push({ u, born: time });')
sub(f,'function combat(s, t, dt, selectedUnit) {','''// Instanced embers, motes, feathers and impact streaks. Colour and trajectory
// follow each creature family. The distant LOD emits fewer motes.
function motes(k,id,x,y,z,r,t,impact,ability=false) {
 const c=auraColors[k],a=id*.76+t*1.7
 const count=(k>=9?7:2)+(ability?6:0)+(quality>1&&zoom>2?3:0)
 const winged=[5,8,12,14].includes(k),spirit=[6,9,11,12].includes(k)
 const heavy=[4,10,13].includes(k)
 if(quality===0&&!impact&&k<9)return
 for(let i=0;i<count;i++){
  let phase=(t*(heavy?.51:1.03)+i*.618+id*.313)%1,side=i%2?1:-1,
  angle=a+i*2.4+phase*(spirit?2.5:.2),
  radius=r*((winged?1.01:heavy?.67:.48)+phase*.25),
  h=y+r*(.22+phase*(spirit?1.93:heavy?.95:1.46)),
  w=r*(.029+impact*.041+(ability?.033:0))*sin(phase*PI)
  let X=x+cos(angle)*radius,Z=z+sin(angle)*radius
  if(winged){X=x+side*radius;h+=.14*sin(t*6+angle)}
  if(k===13)leaf(0x92b656,X,h,Z,w*2,w*3,w,angle,t)
  else gem(shine+c,X,h,Z,w,(spirit?4:2.1)*w,w,angle,side*.38)
 }
 if(ability||k>=9){
  glow(c,x,y+r*.94,z,r*(.65+.15*sin(t*3)+Number(ability)*.61))
  const q=(t*.77+id*.13)%1,d=(1.19+q*.76)*r
  if(q<.76)ring(shine+c,x,y+.041+.08*q,z,d,d,d,0,PI/2)
 }
}
function combat(s, t, dt, selectedUnit) {''')
sub(f,'    if (swinging) {','    if (swinging && k!==15) {')
sub(f,'    const mood =\n      u.stun > 0','''    const hurtAt=t-(recoil.get(u.id)??-5)
    const mood =
      u.stun > 0''')
sub(f,': flyHeight(k)\n              ? "fly"', ''': hurtAt<.33?"hit":flyHeight(k)
              ? "fly"''')
sub(f,'    actor(\n      u.id,\n      k,\n      x,','''    if(u.boss===6){
      warden(actors,s,u,x,z,angle,t,dt,s.paused||s.sync?0:alpha*blendTime,hit>0)
    }else{
    motes(k,u.id,x,y,z,scale,t,hit,cast)
    actor(
      u.id,
      k,
      x,''')
sub(f,'      mood === "attack" ? u.attack : null,\n    );','      mood === "attack" ? u.attack : mood==="hit"?hurtAt:null,\n    );\n    }')
sub(f,'  fallen = fallen.filter','''  for (const v of s.fallenWardens??[]){
    const since=s.elapsed+s.finale-v.at
    if(since<finalTiming.death)
      warden(actors,s,v,v.pos[0],v.pos[1],yaw(v),t,dt,0,false,since)
  }
  fallen = fallen.filter''')
sub(f,'shine + 0xe39250,\n          u.pos[0]', 'shine + auraColors[k],\n          u.pos[0]')
sub(f,'const { s, id, book, selectedUnit } = state();','const { s, id, book, selectedUnit, localPlayer } = state();')
sub(f,'    if (s?.phase === "lost" || s?.phase === "won") {','''    // Locate this player's entrance once. Camera controls remain available.
    if(s?.w===40 && s.phase==="fight" && lastBoss!==40){
     const local=s.units.find(u=>u.i===localPlayer&&u.boss===6)
     if(local){focus=[local.pos[0],local.pos[1]-1.24];zoom=2.3}
    }
    if (s?.phase === "lost" || s?.phase === "won") {''')
sub(f,'      const a = Math.min(1, f / 1.75),','''      const last=s.fallenWardens?.at(-1)
      const slain=last?.at===s.elapsed && s.phase==="won"
      const a = Math.min(1, f / (slain?.63:1.75)),''')
sub(f,'      focus = fields[s.map].core.map(','''      focus = (slain?last.pos:fields[s.map].core).map(''')
sub(f,'(s.phase === "won" ? 3.2 + 0.35 * f : 4.22)','(slain?4.16:s.phase === "won" ? 3.2 + 0.35 * f : 4.22)')
sub(f,'    openStage(actors,','    hideWardens();\n    openStage(actors,')
sub(f,'    return;\n  }\n  const ever','    return;\n  }\n  const ever') if False else None
sub('public/overlays.mjs','banner.hidden = s.phase !== "won" || s.finale >= 5;', 'banner.hidden = s.phase !== "won" || s.finale >= 5 || (s.fallenWardens?.at(-1)?.at===s.elapsed&&s.finale<3.4);')
sub('public/cast.mjs','if (clip === "death")','if (clip === "death"||clip==="hit")')
sub('public/cast.mjs','p.anim.fadeOut(0.158);\n      a.fadeIn(0.158);','const fade=clip==="hit"||p.anim===p.actions.hit?.074:.158;\n      p.anim.fadeOut(fade);a.fadeIn(fade);')
sub('public/ogre.mjs','    radial(14, 1.61','''    for(let j=0;j<10;j++){
     const v=(t*.44+j*.618)%1,a=2*t+j*2.4
     gem(shine+0xffbe59,1.27*sin(a),.52+v*2.68,1.27*cos(a)-.63,.053,.092,.043,a)
    }
    radial(14, 1.61''')
