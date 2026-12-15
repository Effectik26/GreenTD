from pathlib import Path
import json
def sub(f,a,b):
 p=Path(f);s=p.read_text();assert a in s,(f,a);p.write_text(s.replace(a,b,1))
def pub(f,a,b):sub('public/'+f+'.mjs',a,b)
def prepend(f,line):p=Path(f);p.write_text(line+'\n'+p.read_text())
def span(f,start,end,content):
 p=Path('public/'+f+'.mjs');s=p.read_text();a=s.index(start);b=s.index(end,a);p.write_text(s[:a]+content+s[b:])
if __name__=='__main__':
 p=Path('special.json')
 p.write_text(json.dumps(dict(json.loads(p.read_text()),sky=dict(day=120,night=60,blend=12,warning=10,dayDamage=1.05,nightDamage=.95,bloodDamage=.95,bloodSpeed=.8)),indent=2)+'\n')
 sub('game.mjs','const special = validateSpecial(\n  JSON.parse(','''import {skyConfig,preparingBoss,bossWave} from "./public/sky.mjs";
const options=JSON.parse(''')
 sub('game.mjs','  ),\n);\nexport function game','  );\nconst special=validateSpecial(options),sky=skyConfig(options.sky,durations.between);\nexport function game')
 sub('game.mjs','    special,','    special,sky,')
 sub('game.mjs','export function command(s, i, m) {','export function command(s, i, m, fromPlayer=false) {')
 sub('authority.mjs','command(r.s, i, m)','command(r.s, i, m, true)')
 sub('game.mjs','    s.phase = "fight";','''    // A host may shorten the delay, but all clients get the entire warning.
    if(fromPlayer && preparingBoss(s)){
      s.countdown=Math.min(s.countdown,s.sky.warning);
      return true;
    }
    if(bossWave(s.w+1)) for(const t of Object.values(s.built)) if(t.cd>0)t.cd/=s.sky.bloodSpeed;
    s.phase = "fight";''')
 sub('game.mjs','    s.phase = w == 40','    if(bossWave(w))for(const t of ts)if(t.cd>0)t.cd*=s.sky.bloodSpeed;\n    s.phase = w == 40')
 sub('game.mjs','    t.cd = z.delay','    t.firedAt=s.elapsed;\n    t.cd = z.delay')
 pub('protocol','baseRange"','baseRange firedAt"')
 pub('protocol','wireVersion = 10','wireVersion = 11')
 prepend('public/modifiers.mjs','import {phase,defaults} from "./sky.mjs";')
 pub('modifiers','  if (c.attack.has(t))','''  const key=phase(s),sky=s.sky||defaults;
  if(c.phase!==key||c.sky!==sky){ c.attack.clear();c.phase=key;c.sky=sky }
  const factor=sky[key+"Damage"], rate=key==="blood"?sky.bloodSpeed:1;
  if (c.attack.has(t))''')
 pub('modifiers',' * phy,',' * phy * factor,')
 pub('modifiers',' * arc,',' * arc * factor,')
 pub('modifiers','t.delay / speed),','t.delay / speed) / rate,')
 for f in ('DESKTOP.md','FINAL-SIEGE.md','public/index.html','public/front.mjs','package.json'):
  sub(f,'0.14','0.15')
 pub('app','Выйти</button>`;\n    \'<div class="systemRow">','Выйти</button>` +\n    \'<div class="systemRow">')
 pub('app','ПК 0.12','ПК 0.15')
 pub('lobby','data-j="${g}"','data-j="${i===j?-1:g}"')
 pub('lobby','<button class="mark"','<button class="mark" title="${f.sectors[g]} · ${j<0?"Свободно":clean(r.players[j].name)}${i===j?" · снять выбор":""}"')
 prepend('public/overlays.mjs','import {moonNotice} from "./sky.mjs";')
 pub('overlays','const notice = specialNotice(s);','const notice = moonNotice(s)||specialNotice(s);')
 pub('overlays','cue(notice[0] ===','cue(notice[0].startsWith("blood")?"moon":notice[0] ===')
 pub('sound','  if (key === "reel")','''  if(key==="moon"){
    v("noise",421,51,.73,.19);
    for(const d of [0,.34]){v("sine",110,49,.94,.36,d);v("triangle",185,128,.97,.136,d);v("triangle",191,131,1.12,.078,d)}
    return
  }
  if (key === "reel")''')
