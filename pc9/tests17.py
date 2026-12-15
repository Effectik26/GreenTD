exec(open('../systems17.py').read().split("edit('crystals'")[0])
edit('authority',('import { SHADOW_WAVE }','import { invisible }'),('r.s.w === SHADOW_WAVE','invisible(r.s.w)'))
edit('special-test',('10000 + 5 * s.special.goldMultiplier','10000 + Math.round(5 * s.special.goldMultiplier *s.weather.gold)'))
edit('pass-test',('assert.deepEqual(s.gold, [279, 279, 279]);','const balance=240+Math.round(39*s.weather.gold);assert.deepEqual(s.gold, [balance,balance,balance]);'),('[279, 279, 254]','[balance,balance,balance-25]'))
edit('dusk-test',('import assert', 'import {refreshSky} from "./weather.mjs";\nimport assert'),('  check(s, elapsed % 180 < 120 ? 1.05 : 0.95);','''  refreshSky(s);const day=elapsed%300<240
  assert.equal(phase(s),day?'day':'night')
  const {speed,damage,gold,health}=s.weather
  const rates=[speed,damage,gold,2-health]
  assert.equal(rates.filter(v=>v>1).length,day?3:1)
  assert(rates.every(v=>Math.abs(v-1)>=.01999&&Math.abs(v-1)<=.07001))
  const prev=s.weather;refreshSky(s);assert.equal(s.weather,prev)
  check(s,damage,speed);'''),('[120, 180, 300]','[240,300,540]'),('30, 36, 37','30, 35, 36, 37'),('[42, 151]','[42, 251]'),('    const mul = red || elapsed > 120 ? 0.95 : 1.05;','''    const prev=s.weather;refreshSky(s)
    const {damage:mul,speed,gold,health}=s.weather
    if(red){
      assert([mul,speed,gold].every(x=>x>=.8&&x<=.9))
      assert.equal(health,1)
      if(elapsed===251)assert.equal(s.weather,prev)
    }'''),('mul, red ? 0.8 : 1','mul,speed'),('  check(s, 1.05);','  refreshSky(s);check(s,s.ordinary.damage,s.ordinary.speed);'),('/снижена на 20%/','/10–20%/'),('blend: 3, dayDamage: 1.12','blend: 3'),('check(s, 1.12);','refreshSky(s);check(s,s.weather.damage,s.weather.speed);'))
