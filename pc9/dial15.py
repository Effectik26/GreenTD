from edit15 import *
prepend('public/app.mjs','import {phase as sunPhase} from "./sky.mjs";\nimport {dial, updateDial} from "./sky-ui.mjs";')
pub('app','    s.phase,\n    s.w,','    s.phase,sunPhase(s),\n    s.w,')
pub('app','</section></header>','</section></header>\n   ${dial(s)}')
pub('app','  buffs(s);','  updateDial(ui,s);\n  buffs(s);')
pub('overlays','  el.textContent = text;', '  if(text.startsWith("БАГРОВАЯ"))el.classList.add("omen");\n  el.textContent = text;')
pub('dusk','import { count } from "./waves.mjs";','import {skyTime,bossWave,preparingBoss} from "./sky.mjs";')
span('dusk','const boss =','export const lightState','')
span('dusk','  const w = s.w,','const pal =','''  const {pos,c,day,left,name}=skyTime(s)
  // Each twilight straddles its mechanical boundary. The normal clock continues under the eclipse.
  const half=c.blend*.5
  const sunset=ease((pos-c.day+half)/c.blend)
  const dawn=ease(((day?pos:-left)+half)/c.blend)
  const night=day?1-dawn+sunset:sunset-dawn
  const dusk=4*night*(1-night)
  let red=Number(name==="blood")
  if(s.phase==="prep"){
    const fade=Math.min(4,c.warning,durations.between/2)
    if(bossWave(s.w))red=1-ease((durations.between-s.countdown)/fade)
    if(preparingBoss(s))red=Math.max(red,ease(1-s.countdown/fade))
  }else if(s.phase==="won"||s.phase==="lost")red=bossWave(s.w)?1-ease(s.finale/2):0
  return [dusk,night,red]
}
''')
pub('dusk','0xff4939','0xe4474a')
pub('dusk','0x958ac9','0xb19cb8')
pub('dusk','0x461223','0x501d30')
pub('dusk','  const dt = last','  const dt = last')
pub('dusk','s.phase === "won" ? 1','s.phase === "won" || s.phase==="lost" ? 1')
pub('dusk','1.72 - 0.47 * N + 0.27 * D + 0.34 * R','1.51 - 0.30 * N + 0.13 * D + 0.20 * R')
pub('dusk','1.15 - 0.17 * N - 0.14 * R','1.07 - 0.09 * N + 0.03 * R')
pub('dusk','  set(fog.color, 8);','  set(fog.color, 8);fog.near=58.9-3.6*R-1.1*N;fog.far=88-1.9*R;')
pub('dusk','2.24+.48','1.87+.41')
pub('scene','r.toneMappingExposure = 0.92','r.toneMappingExposure = 0.83')
pub('lighting','max(a-.56,0.)*.117','max(a-.69,0.)*.073')
