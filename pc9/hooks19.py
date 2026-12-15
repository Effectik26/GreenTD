from pathlib import Path
def change(file,*items):
 p=Path(file)
 s=p.read_text()
 for a,b in zip(*[iter(items)]*2):
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s)
change("game.mjs","export function game(",'''import { career, participation, finishWave } from "./career.mjs";
export function game(''','difficulty = "normal",','difficulty = "normal", talents = [],','...init(n),','...init(n), talents: Array.from({length:n},(_,i)=>talents[i]??0),career:career(n),offline:0,','s.elapsed = +(s.elapsed + dt).toFixed(6);','s.elapsed = +(s.elapsed + dt).toFixed(6); participation(s,dt);','if (s.phase !== "fight") refreshSky(s);','if (s.phase !== "fight") {finishWave(s); refreshSky(s);}')
change('public/modifiers.mjs','const cache =','import {factor} from "./progression.mjs";\nconst cache =','const factor = sky?.damage ?? 1,\n    rate = sky?.speed ?? 1;', '''const n=s.talents?.[t.i], powerFactor=(sky?.damage??1)*factor(n,"damage"), rate=(sky?.speed??1)*factor(n,"speed");''','* factor,','* powerFactor,','range: t.range +','range: t.range * factor(n,"range") +')
change('public/luck.mjs','export function odds(k) {','''import {price} from "./crystals.mjs";
import {factor,perks} from "./progression.mjs";
export const stake=n=>price-(perks(n).discount||0);
export const duration=n=>Math.round(life*factor(n,"duration"));
export const prizeName=(p,n)=>p.type==="buff"?boostNames[p.value]+" · "+duration(n)+" с":p.name;
const totalItems=prizes.reduce((v,p)=>v+(p.type==="item"?p.weight:0),0);
export function weight(p,n){
 const mul=factor(n,"items");
 return p.weight*(p.type==="item"?mul:(10000-totalItems*mul)/(10000-totalItems));
}
export function odds(k,n) {''','p.weight / 100 / p.pool','weight(p,n) / 100 / p.pool','function draw(random) {\n  let r = Math.floor(random() * 10000);','function draw(random,n) {\n  let r = random() * 10000;', 'r -= p.weight','r -= weight(p,n)')
change('treasury.mjs','  price,','  stake,','  life,','  duration,','function rng() {','''import {factor} from "./public/progression.mjs";
import {recordKill} from "./career.mjs";
function rng() {''','export function income(s, i, amount) {','export function income(s, i, amount, sky=true) {','amount * Math.round(100 * (s.weather?.gold ?? 1))','Math.round(amount * (sky ? (s.weather?.gold ?? 1) : 1)*10000*factor(s.talents?.[i],"gold"))/100','Math.floor(total / 100)','Math.floor((total+1e-7) / 100)','total % 100','Math.round((total-paid*100)*100)/100','tot.kills++;','tot.kills++; recordKill(s,u);','if (special || (s.random || rng)() < chance) {\n    const lane = u.originOwner ?? u.i;', '''const lane = u.originOwner ?? u.i;
  if (special || (s.random || rng)() < Math.min(1,chance*factor(s.talents?.[lane],"drop"))) {''','const h = s.history[i];','const h = s.history[i],n=s.talents?.[i],price=stake(n);','draw(s.random || rng)','draw(s.random || rng,n)','s.crystals[i] -= price;', '''s.crystals[i] -= price;
  if(s.career){s.career[i].spins++;s.career[i].seq++}''','...result,','...result, talents:n,','s.crystals[i] += p.value','s.crystals[i] += p.id===2?stake(result.talents):p.value','credit(s, i, p.value)','income(s, i, p.value,false)','s.buffs[i][p.value] = life','s.buffs[i][p.value] = duration(result.talents)')
change('public/protocol.mjs','wireVersion = 13','wireVersion = 14')
change('authority.mjs','validate();','''import {award,loadout,gauge,cap} from "./public/progression.mjs";
validate();
function levelOf(r,i){
 const p=r.players[i],xp=p.profile.xp+(r.s?award(r.s.career[i],r.difficulty,p.profile.learned).xp:0);
 return Math.min(cap,xp);
}
function bank(r){
 if(r.s) r.players.forEach((p,i)=>p.profile.xp=levelOf(r,i));
}''','function startRound(r) {','function startRound(r) { bank(r);','...r, gates:', '...r, talents:r.players.map(q=>q.profile.learned), gates:', 'players: r.players.map((p) => ({','players: r.players.map((p,i) => ({ level:gauge(levelOf(r,i)).level,','id: crypto.randomUUID(),\n            gate,','id: crypto.randomUUID(),profile:loadout(m.profile),\n            gate,','p.ws = ws;','p.ws = ws; if(r.s)r.s.offline &= ~(1<<i);','r.s = null;', 'bank(r); r.s = null;', 'p.ws = null;', 'p.ws = null; if(r.s)r.s.offline |= 1<<i;')
change('client.mjs','n: a.n, name','n: a.n, name,profile:a.profile','code: a.code, name','code: a.code, name,profile:a.profile','function incoming(data) {','let lastReceipt="";\nfunction incoming(data) {','latestFrame = pending = m;', '''const c=m.s?.career?.[session.i];
  if(c?.seq && lastReceipt!==m.matchId+"."+c.seq){
    lastReceipt=m.matchId+"."+c.seq;
    emit("progress",{receipt:{id:m.matchId,map:m.map,d:m.difficulty,n:m.s.talents[session.i],c}});
  }
  latestFrame = pending = m;''')
change('public/panels.mjs','export function settings','import {difficultyRate,elite} from "./progression.mjs";\nexport function settings','HP</div></div>','HP<br>Опыт и кристаллы профиля ×${num(difficultyRate[difficulty])}</div></div>','? "Босс" : "Противник"', '? "Босс" : elite(u)?"Элита":"Противник"')
