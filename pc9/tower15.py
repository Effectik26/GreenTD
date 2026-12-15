from edit15 import *
prepend('public/towers.mjs','import {forged} from "./forge.mjs";\nimport {bastion,crown,discharge} from "./foundry.mjs"')
pub('towers','export function foot(o) {','export function foot(o,detail=true){forged(()=>{')
pub('towers','  if (k === 5) windows(6, 0.487, 0.82, 0.55);','  if (k === 5) windows(6, 0.487, 0.82, 0.55);\n  bastion(o,h,c,detail)\n })')
pub('towers','export function tower(o, t, show = false) {','export function tower(o,t,show=false,now=0,detail=true){forged(()=>{')
span('towers','  let kick = show','  if (k < 7 && kick','''  const age=show?t%2:now-(o.firedAt??-10)
  const kick=k<7?Math.max(0,1-age/(k===1?.37:.23))**2:0
''')
pub('towers','    if (k === 2) ice(t, l);','    if (k === 2) joint(0,.17*kick,0,.41*kick,0,0,1,()=>ice(t, l));')
pub('towers','    if (k === 3) thunder(t, l);','    if (k === 3) joint(0,.12*kick,0,.53*kick,0,0,1,()=>thunder(t, l));')
pub('towers','    if (k === 4) cauldron(t);','    if (k === 4) joint(0,0,0,aim,-.18*kick,0,1,()=>cauldron(t));')
pub('towers','    if (k === 8) mine(t);\n  });','''    if (k === 8) mine(t);
    crown(o,t,c,kick,detail)
    if(k<7&&detail)discharge(k,l,c,age,t)
  });
  })''')
pub('scene','  const stamp = rows','  const detail=quality>0&&zoom>=1.45;\n  const stamp = Number(detail)+":"+rows')
pub('scene','() => foot(o)','() => foot(o,detail)')
pub('scene','() => tower(o, t)','() => tower(o,t,false,s.elapsed+(s.paused||s.sync?0:alpha*blendTime),quality>0&&zoom>=1.45)')
