exec(open('../systems17.py').read().split("edit('crystals'")[0])
edit('app',('    sunPhase(s),','    sunPhase(s),s.weather.key,'),('"P" +\n                      (pay.from + 1) +','clean(m.players[pay.from].name) +'),('"Вы передали P" + (pay.to + 1) + " " + pay.amount','"Вы передали " + clean(m.players[pay.to].name) + " · " + pay.amount'),('book.tab === 2 ? 6','book.tab === 2 ? 7'))
edit('panels',('      fields[s.map].sectors[s.gates[j]] +','      room.players[j].name+" · "+fields[s.map].sectors[s.gates[j]] +'),('row("Награда на линии", reward(u))','row("Базовая награда", reward(u)+" зол."+(u.boss===7?" · 3 ♦":""))'))
edit('gear-ui',('Одна находка даёт 1 ♦.','За Аурекса — 3 ♦ гарантированно.'),('Награды действуют до конца матча.', 'Предметы остаются до конца матча. Усиления длятся 60 с.'))
edit('reels',('const k = 24 * (1 - (1 - p) ** 2.15);','const k = 24 * (1 - (1 - p) ** 2.15) + (p>.8 ? .15*Math.sin((p-.8)*10*Math.PI)*(1-p)*5 : 0);'))
edit('front',('21　Невидимые враги','7 · 21 · 34 · 38　Невидимость'),('До конца 20-й волны поставьте ауру «Обнаружение». В её круге весь отряд видит скрытых врагов. Приготовьтесь отбивать и воздушные атаки.', 'До волны 7 поставьте «Обнаружение» и башню против воздуха. На 38-й скрыты даже боссы.</p><h3>35　Аурекс</h3><p>Золотой сфинкс приносит тройную награду. Грум берёт 3 ♦ за розыгрыш.'),('Особые волны　14　·　21','Волны　7 · 14 · 21 · 34 · 35 · 38'))
edit('library',('На 21-й волне','На волнах 7, 21, 34 и 38'),('  "Предводитель шестой','  "Предводитель шестой'),('];\nexport function library', '  "Аурекс хранит казну затонувшего города. В конце 35-й волны на каждом пути появляется золотой сфинкс. За победу владелец линии получит 210 золота до модификаторов и 3 кристалла фарта.",\n];\nexport function library'),('bosses][tab][k]', 'bosses][tab][tab===2&&k===6?7:k]'),('"Страж", "Князь"','"Страж", "Князь","Аурекс"'),('(k + 1) * 6 + " / 8','(k===6?35:(k + 1) * 6) + " / 8'))
p=Path('public/sky-ui.mjs')
s=p.read_text().replace('Багровая луна','Багровая ночь')
s=s[:s.index('export function dial')]+'''function clock(n){
 const h=Math.floor(n/3600),m=Math.floor(n/60)%60
 return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
export function dial(s) {
 const {name,number,c,damage,speed,gold,health}=skyTime(s),blood=name==="blood"
 const mod=(label,v,hostile=false)=>'<strong class="'+((v>1)!==hostile?'boon':'curse')+'">'+label+' '+percent(v)+'</strong>'
 return `<div class="solar ${name}" tabindex="0" aria-label="${title[name]}"><svg viewBox="0 0 40 40">${disc[name]}</svg><b>${title[name]} ${blood?'· '+s.w:'№'+number}</b><time></time><span>${mod('Урон',damage)}${mod('Скор.',speed)}${blood?'':mod('HP врагов',health,true)}${mod('Зол.',gold)}</span><i></i><small>День · ${c.day} с　 Ночь · ${c.night} с<br>Скорость атаки и урон башен, здоровье врагов,<br>доход от убийств, шахт и завершения волн.${blood?"<br>Штрафы заменяют обычные до зачистки.<br>Полоса показывает прогресс волны.":""}</small></div>`
}
''' +s[s.index('export function updateDial'):]
s=s[:s.index('  const value =')] + '''  const value=(blood?"До зачистки":clock(seconds))+"　·　Матч "+clock(Math.floor(s.elapsed));
''' +s[s.index('  const time ='):]
p.write_text(s)
p=Path('public/overlays.mjs')
s=p.read_text()
s=s.replace('const tip =', '''// Anchor follows camera projection. Only the compositor advances the text.
const bursts=Array.from({length:16},()=>{
 const el=element(layer,"skyLabel critHit"),label=element(el,"", "span")
 el.hidden=true
 return {el,label}
})
let lastCrit=0
function queueCritical(s){
 const mode=localStorage.valeCrit,limit=mode==="off"?0:mode==="few"?3:16
 for(const e of s.effects){
   if(e.k!==13||e.id<=lastCrit)continue
   lastCrit=e.id
   if(!limit)continue
   const row=bursts.slice(0,limit).find(r=>!r.active)
   if(!row)continue
   row.active=true;row.pos=e.pos;row.started=false
   row.label.textContent="КРИТ! "+(e.amount>=1?Math.round(e.amount):e.amount).toLocaleString("ru")
 }
}
function clearBursts(){
 for(const r of bursts){
  r.active=false;r.el.hidden=true;r.anim?.cancel()
 }
}
const tip =''')
s=s.replace('  keys = "";','  keys = "";lastCrit=0;clearBursts();')
s=s.replace('  const notice = moonNotice(s) || specialNotice(s);','''  queueCritical(s)
  const treasure=s.aurumAt&&(!first||s.elapsed-s.aurumAt<5)?["aurum","АУРЕКС · Золотой сфинкс вышел на каждой линии!","#ffd366"]:null
  for(const notice of [moonNotice(s),specialNotice(s),treasure])''').replace('notice[0] === "gold"','["aurum","gold","hoard"].includes(notice[0])')
s=s.replace('  if (s.pauseChange', '''  for(const drop of s.aurumLoot||[]){
    const key="treasury"+drop.id
    if(shown.has(key))continue
    shown.add(key)
    if(first&&s.elapsed-drop.at>5)continue
    notify("Аурекс повержен · "+clean(r.players[drop.lane].name)+"   +"+drop.gold+" зол.   +"+drop.crystals+" ♦","#ffda71",true)
    cue("treasure")
  }
  if (s.pauseChange''')
s=s.replace('  if (!room?.s || t - lastPaint < 29)', '  if (!room?.s || t - lastPaint < 14)')
s=s.replace('    tip.hidden = true;', '    tip.hidden = true;clearBursts();')
s=s[:s.index('  const max =\n    idx +')]+'''  for(const r of bursts){
   if(!r.active)continue
   place(r.el,r.pos,2.78)
   if(r.started)continue
   r.started=true
   r.anim=r.label.animate([
    {opacity:0,transform:"translateY(6px) scale(.76)"},
    {offset:.14,opacity:1,transform:"translateY(-5px) scale(1.13)"},
    {offset:.31,opacity:1,transform:"translateY(-15px) scale(1)"},
    {offset:.69,opacity:1,transform:"translateY(-34px) scale(1)"},
    {opacity:0,transform:"translateY(-53px) scale(.96)"}
   ],{duration:1110,fill:"forwards"})
   r.anim.onfinish=e=>{if(e.target===r.anim){r.active=false;r.el.hidden=true}}
  }
''' +s[s.index('  for (; idx < pool.length;'):]
s=s.replace('  if (hover >= 0 && owner','''  const ally=s.built[hover]
  if(ally&&ally.i!==mine){
    tip.textContent="P"+(ally.i+1)+" · "+clean(room.players[ally.i].name)
    place(tip,ally.pos,3.48)
  }else if (hover >= 0 && owner''')
p.write_text(s)
