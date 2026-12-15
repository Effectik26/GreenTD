from pathlib import Path
def edit(file,*edits):
 p=Path(file+'.mjs')
 if not p.exists():p=Path('public')/p
 s=p.read_text()
 for a,b in edits:
  assert a in s,(file,a)
  s=s.replace(a,b)
 p.write_text(s)
edit('crystals',('price = 5','price = 3'))
edit('luck',('life = 40','life = 60'),('"loss", 0, 1400','"loss", 0, 500'),('["refund", 5','["refund", 3'),('1300, 900, 500, 180, 30, 50','1620, 1160, 700, 260, 50, 70'))
edit('defense',('export const stats =','// Authored range and level/branch growth share one multiplier.\nfor (const t of towers) if(t[2]) t[3]=+(t[3]*1.2).toFixed(3);\nexport const stats ='))
edit('upgrades',('r + f * 0.35 + (t.branch == 2 ? 1.5 : 0)','p ? +(r + 1.2*(f * 0.35 + (t.branch == 2 ? 1.5 : 0))).toFixed(3) : 0'))
edit('special',('SHADOW_WAVE = 21;', '''SHADOW_WAVE = 21, MIDAS_WAVE=35, MIDAS=7;
export const invisible=w=>[7,SHADOW_WAVE,34,38].includes(w);'''))
p=Path('public/special.mjs')
p.write_text(p.read_text().split('  if (upcoming === SHADOW_WAVE')[0]+'''  if(invisible(upcoming+1)) return ["scout"+(upcoming+1),"Волна "+(upcoming+1)+" · Невидимые "+(upcoming===37?"боссы":"враги")+"! Постройте ауру «Обнаружение»."+(upcoming===6?" Нужна и защита от воздуха.":""),"#8feafa"];
  if(invisible(upcoming)) return ["reveal"+upcoming, "Волна "+upcoming+" · "+(upcoming===38?"Боссы":"Враги")+" видны только в круге обнаружения.", "#8feafa"];
  if(upcoming===MIDAS_WAVE) return ["hoard","Волна 35 · В конце каждой линии выйдет Аурекс. Золото и кристаллы ×3!", "#ffce67"];
}
''')
edit('waves',('GOLD_WAVE, SHADOW_WAVE','GOLD_WAVE, invisible, MIDAS_WAVE, MIDAS'),('left === 1 && w % 6 === 0','left === 1 && (w % 6 === 0 || w===MIDAS_WAVE)'),('w > 36 ? sieges[w - 37][count(w, n) - left]','w===MIDAS_WAVE ? MIDAS : w > 36 ? sieges[w - 37][count(w, n) - left]'),('boss = w > 36 ? sieges[w - 37][0] : w / 6 - 1','boss = bossAt(w,count(w))'),('w === SHADOW_WAVE','invisible(w)'),('w % 6 ? [] : [9]', 'w % 6 && w!==MIDAS_WAVE ? [] : [9]'),('? "Невидимые"', '? (w===38?"Инвиз · боссы":"Невидимые") : w===MIDAS_WAVE ? "Аурекс · ×3"'),('const max = Math.round(', 'const baseMax = Math.round('),('    max,','    baseMax, max:Math.round(baseMax*(s.weather?.health??1)),'))
edit('bosses',('export const chiefs = [','export const chiefs = ['),('];','  ["Аурекс",11.5,.8,.39,.36,"Золотой сфинкс · награда ×3","Пробивание и замедление. На каждой линии свой хранитель казны."],\n];'))
edit('creatures',('  "Вейрон",','  "Вейрон","Аурекс",'),('w === 40 ? 6','w===35?7:w === 40 ? 6'),('  0x35f7ff,','  0x35f7ff,0xffca47,'),('1.48, 2.04,','1.48, 2.04,1.52,'))
edit('economy',('export const levels', 'import {MIDAS} from "./special.mjs";\nexport const levels'),('u.k === 9 ? 70','u.k === 9 ? (u.boss===MIDAS?210:70)'))
edit('wave-ui',('SHADOW_WAVE }','invisible }'),('b?.w === SHADOW_WAVE ? "21 · Нужна аура обнаружения"', 'invisible(b?.w) ? b.w+" · Нужна аура обнаружения"'))
edit('protocol',('wireVersion = 11','wireVersion = 12'))
p=Path('special.json')
import json
j=json.loads(p.read_text())
j['sky']=dict(day=240,night=60,blend=12,warning=10)
p.write_text(json.dumps(j,indent=2)+'\n')
p=Path('public/sky.mjs')
s=p.read_text().replace('day: 120','day: 240')
s=s[:s.index('  dayDamage')] + s[s.index('});\nexport function skyConfig'):]
s=s.replace('c.warning > between ||\n    c.bloodSpeed > 1','c.warning > between').replace(' и скорость башен','').replace('w % 6 === 0 || w >= 37','w % 6 === 0 || w===35 || w >= 37')
s=s.replace('    damage: c[name + "Damage"],\n    speed: name === "blood" ? c.bloodSpeed : 1,','''    number: 1+Math.floor((s.elapsed||0)/(c.day+c.night)),
    damage:s.weather?.damage??1, speed:s.weather?.speed??1,
    health:s.weather?.health??1, gold:s.weather?.gold??1,''')
s=s.split('    const loss')[0]+'''    return ["blood"+(s.w+1),"БАГРОВАЯ НОЧЬ. Босс приближается! Скорость, урон и доход снизятся на 10–20%.","#ff8874"];
  }
  if(s.phase==="fight"&&phase(s)==="blood"&&s.weather){
    const {damage,speed,gold}=s.weather;
    return ["penalty"+s.w,"БАГРОВАЯ НОЧЬ · Скорость "+percent(speed)+" · Урон "+percent(damage)+" · Золото "+percent(gold),"#ff8874"]
  }
}
'''
p.write_text(s)
edit('modifiers',('import { phase, defaults } from "./sky.mjs";',''),('const key = phase(s),\n    sky = s.sky || defaults;','const sky = s.weather, key=sky?.key;'),('const factor = sky[key + "Damage"],\n    rate = key === "blood" ? sky.bloodSpeed : 1;', 'const factor=sky?.damage??1,rate=sky?.speed??1;'))
edit('game',('import { GOLD_WAVE, SHADOW_WAVE, validateSpecial }','import { refreshSky } from "./weather.mjs";\nimport { GOLD_WAVE, invisible, MIDAS, validateSpecial }'),('skyConfig, preparingBoss, bossWave','skyConfig, preparingBoss'),('  return {\n    ...init(n),','  const s={\n    ...init(n),'),('    uid: 0,\n  };','    uid: 0,\n  };refreshSky(s);return s;'),('    if (bossWave(s.w + 1))\n      for (const t of Object.values(s.built))\n        if (t.cd > 0) t.cd /= s.sky.bloodSpeed;',''),('s.left = count(++s.w, s.n);','s.left = count(++s.w, s.n);refreshSky(s);'),('s.w === SHADOW_WAVE','invisible(s.w)'),('w === SHADOW_WAVE','invisible(w)'),('  settle(s);','  refreshSky(s);'),('  if (s.phase === "prep") {','  settle(s);\n  if (s.phase === "prep") {'),('const { max, speed, armor, res }','const { baseMax,max, speed, armor, res }'),('        max,\n        hp:', '        baseMax,max,\n        hp:'),('      if (w === GOLD_WAVE)', '      if(boss===MIDAS)s.aurumAt=s.elapsed;\n      if (w === GOLD_WAVE)'),('coins: u.goldFactor ? true : undefined','coins: u.goldFactor||u.boss===MIDAS ? true : undefined'),('    if (bossWave(w)) for (const t of ts) if (t.cd > 0) t.cd *= s.sky.bloodSpeed;', ''),('      credit(\n        s,','      income(\n        s,'),('  credit,','  income,'),('  if (["lost", "won"].includes(s.phase)) {','  if(s.phase!=="fight")refreshSky(s);\n  if (["lost", "won"].includes(s.phase)) {'))
edit('treasury',('import { randomInt }','import { MIDAS } from "./public/special.mjs";\nimport { randomInt }'),('    transfers: [],','    transfers: [],incomeRemainder:list(()=>0),aurumLoot:[],'),('export function loot','''// Accumulate hundredths of a coin, so small modifiers also affect five-gold kills.
export function income(s,i,amount){
 const total=s.incomeRemainder[i]+amount*Math.round(100*(s.weather?.gold??1))
 const paid=Math.floor(total/100)
 s.incomeRemainder[i]=total%100
 credit(s,i,paid)
 return paid
}
export function loot'''),('  credit(s, u.i, reward);','  const paid=income(s, u.i, reward);'),('credit(s, i, bonus);','income(s, i, bonus);'),('  const { chance, amount } = drops[+boss];\n  if ((s.random || rng)() < chance) {','''  const {chance,amount:base}=drops[+boss], special=u.boss===MIDAS;
  const amount=base*(special?3:1);
  if(special || (s.random || rng)()<chance){'''),('    s.crystals[lane] += amount;', '    if(special)s.aurumLoot.push({id:u.id,lane,gold:paid,crystals:amount,at:s.elapsed});\n    s.crystals[lane] += amount;'))
