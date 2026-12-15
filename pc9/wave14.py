from pathlib import Path
def sub(f,a,b):
 p=Path(f)
 s=p.read_text();assert a in s,(f,a)
 p.write_text(s.replace(a,b))
def cut(f,a,b):
 p=Path(f);s=p.read_text();i=s.index(a);j=s.index(b,i);p.write_text(s[:i]+s[j:])
sub('package.json','0.13.0','0.14.0')
sub('public/index.html','ПК 0.13','ПК 0.14')
sub('public/index.html','    <link rel="stylesheet" href="/eclipse.css" />\n','')
sub('public/front.mjs','0.13.0','0.14.0')
cut('public/front.mjs',' ${start ? \'<button data-a="eclipse"',' <span class="buildNo">')
sub('public/app.mjs','stageRenderer, setup','setup')
cut('public/app.mjs','    if (a === "eclipse")','    if (["options"')
sub('public/app.mjs','  if (page === "eclipse") return;','')
cut('public/scene.mjs','let exhibition =','function applyQuality()')
sub('public/scene.mjs','document.hidden || exhibition','document.hidden')
sub('public/library.mjs','Повелитель последней волны.','Предводитель шестой осады.')
sub('public/bosses.mjs','\n];','''  ["Вейрон", 32, 0.74, 0.4, 0.38, "Хранитель затмения · Печать тишины на 10 с", "Вся команда атакует в радиусе своих башен"],
];''')
sub('public/creatures.mjs','  "Князь затмения",','  "Князь затмения",\n  "Вейрон",')
sub('public/creatures.mjs','(w) => Math.max','(w) => w === 40 ? 6 : Math.max')
sub('public/creatures.mjs','  0xff3619,','  0xff3619,\n  0x35f7ff,')
sub('public/creatures.mjs','  1.51, 1.48,','  1.51, 1.48, 2.04,')
sub('public/waves.mjs','import { levels,','import { fields, levels,')
sub('public/waves.mjs','[1, 3, 4, 2, 0, 5]','[6]')
sub('public/waves.mjs','"Последняя осада"','"Вейрон"')
sub('public/waves.mjs','const banners =','''// A single global spawn. Ties use the gate number, independently of slot order.
export function finalLane(s) {
 const f=fields[s.map], gates=s.gates??Array.from({length:s.n},(_,i)=>i)
 return gates.reduce((best,g,i)=>f.lengths[g]>f.lengths[gates[best]] ||
 (f.lengths[g]===f.lengths[gates[best]]&&g<gates[best])?i:best,0)
}
export function finalRoute(s){
 const i=finalLane(s)
 return fields[s.map].sectors[s.gates?.[i]??i]
}
export const finalTiming = {intro:3.6,cast:3.4,seal:5.65,impact:1.15,death:3.75}
const banners =''')
sub('public/waves.mjs','(k === 9 ? " · Печать','(k === 9 && boss!==6 ? " · Печать')
sub('public/waves.mjs','total: count(w, s.n) * s.n','total: w===40 ? 1 : count(w, s.n) * s.n')
sub('public/checks.mjs','info.total === count(w, 3) * 3','info.total === (w===40?1:count(w, 3) * 3)')
sub('game.mjs','profile, bossAt, regen','profile, bossAt, regen, finalLane, finalTiming')
sub('game.mjs','if (!chance(s, 0.05)) return;', 'if (u.boss !== 6 && !chance(s, 0.05)) return;')
sub('game.mjs','for (let i = 0; i < s.lanes; i++) {','''const lane=w===40 ? finalLane(s):0
    for (let i=lane;i<(w===40?lane+1:s.lanes);i++) {''')
sub('game.mjs','if (k === 9) silence(s, s.units.at(-1));','''if(w===40) s.units.at(-1).spawnAt=s.elapsed
      else if (k === 9) silence(s, s.units.at(-1));''')
sub('game.mjs','  let ts = Object.values(s.built);','''  const final=w===40?s.units[0]:null
  if(final && final.hp>0 && !final.rolled && s.elapsed-final.spawnAt>=finalTiming.seal-1e-6) silence(s,final)
  let ts = Object.values(s.built);''')
sub('game.mjs','(shared || u.i === t.i','(u.boss !== 6 || s.elapsed-u.spawnAt>=1.35) &&\n          (shared || u.boss===6 || u.i === t.i')
sub('game.mjs','(shared || v.i === p.source','(shared || v.boss===6 || v.i === p.source')
sub('game.mjs','      loot(s, u, reward(u));','''      if(u.boss===6) s.lastStand={pos:u.pos,i:u.i,d:u.d,id:u.id}
      loot(s, u, reward(u));''')
sub('game.mjs','const stopped = u.stun > 0;', '''const stopped = u.stun > 0 || (u.boss===6 && s.elapsed-u.spawnAt < finalTiming.intro+finalTiming.cast-1e-6);''')
sub('game.mjs','if (u.attack >= 0.65)', 'if (u.attack >= (u.boss===6 ? finalTiming.impact-1e-6 : 0.65))')
sub('public/protocol.mjs','hidden goldFactor"','hidden goldFactor spawnAt"')
sub('public/protocol.mjs','wireVersion = 9','wireVersion = 10')
sub('public/app.mjs','(centerGuard || u.i === i)','(u.boss===6 || centerGuard || u.i === i)')
sub('public/app.mjs','let target = boss ? bosses','let target = boss?.boss===6?"Вейрон · Хранитель затмения":boss ? bosses')
sub('public/app.mjs','  if (count)\n    count.textContent =','  if(count && s.w===40 && s.phase==="fight")count.textContent="Общая цель · "+(s.left+s.units.length);\n  else if (count)\n    count.textContent =')
sub('public/wave-ui.mjs','import { preview }','import { preview, finalRoute }')
sub('public/wave-ui.mjs','${s.n} напр.',"${viewed===40 ? finalRoute(s) : s.n+' напр.'}")
sub('public/wave-ui.mjs','${info.total} врагов','${info.total===1?"одна цель":info.total+" врагов"}')
sub('public/wave-ui.mjs','next.total +\n        " врагов"','(w===40?finalRoute(s):next.total+" врагов")')
sub('public/wave-ui.mjs','s.n * (s.left','(w===40?1:s.n) * (s.left')
sub('public/wave-ui.mjs','${b?.w === SHADOW_WAVE ?', '${w===40?finalRoute(s):w===39?"Вейрон · "+finalRoute(s):b?.w === SHADOW_WAVE ?')
sub('public/panels.mjs','import { bosses, bossId }','import { finalTiming } from "./waves.mjs";\nimport { bosses, bossId }')
sub('public/panels.mjs','const attacking = u.attack != null;', '''const ritual=u.boss===6 && s.elapsed-u.spawnAt<finalTiming.intro+finalTiming.cast
  const attacking = u.attack != null;''')
sub('public/panels.mjs','num(attacking || u.stun','num(ritual || attacking || u.stun')
sub('public/panels.mjs','    attacking\n      ?','    ritual ? (s.elapsed-u.spawnAt<finalTiming.intro?"Явление":"Заклинание") : attacking\n      ?')
sub('public/panels.mjs','if (u.k === 9) effects.push','if(u.boss===6)effects.push("Хранитель затмения · Печать тишины один раз на 10 с");else if (u.k === 9) effects.push')
sub('siege-test.mjs','(w - 34) * n','w===40?1:(w - 34) * n')
sub('siege-test.mjs','u.k === 9 && u.rolled','u.k === 9 && (w===40?u.boss===6:u.rolled)')
sub('siege-test.mjs','seen, count(w, n) * n','seen, w===40?1:count(w, n) * n')
sub('siege-test.mjs','3/4/5/6 per active lane','3/4/5 per active lane then one Veyron')
