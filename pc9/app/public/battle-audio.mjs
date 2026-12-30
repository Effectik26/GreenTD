import {elites,changes} from "./field-variants.mjs";
import {merchantSite} from "./merchant-site.mjs";
import {MUTATIONS} from "./hardcore-enemies.mjs";
import { phase } from "./sky.mjs";
import { bossId } from "./creatures.mjs";
const effectNames = {
  10: "rock",
  11: "wall",
  12: "break",
  13: "crit",
  14: "silence",
  15: "restore",
  16: "reveal",
  17: "talent-destroyer",
  18: "talent-time",
  19: "talent-guardian",
};

export function battleAudio(before, frame, i, play, environment) {
  const s = frame.s;
  if (!s) return;
  const sky = phase(s);
  environment(sky);
  // Terminal defeat is owned by the mixer timeline; no stale combat, breach,
  // gold, shot or death events may overlap the collapse sequence.
  if(s.phase==="lost"||s.paused||s.sync)return;
  const a = before?.s;
  // The first snapshot on entry or reconnect establishes a baseline.
  if (!a || before.matchId !== frame.matchId || frame.seq <= before.seq) return;
  const ended = ["won", "lost"].includes(s.phase);
  if (ended && s.phase !== a.phase) play(s.phase);
  if (!ended) {
    if (phase(a) !== sky) play(sky);
    if (a.w !== s.w && sky !== "blood") play("wave");
  }
  if (frame.players[i].level > before.players[i].level) play("level");
  const spin=s.curseEconomy?.players?.[i]?.lastSpin,oldSpin=a.curseEconomy?.players?.[i]?.lastSpin;
  if(s.history[i].at(-1)?.rollId>a.history[i].at(-1)?.rollId || s.history[i].length>a.history[i].length)play("spin");
  if(spin && (spin.order!==oldSpin?.order || spin.done!==oldSpin.done)){
    play(!spin.done?"spin":spin.id==="jackpot"?"jackpot":["penalty","goldLoss"].includes(spin.id)?"miss":"loot");
  }
  for(const [visit,oldVisit,key] of [[s.merchant,a.merchant,"merchant"],[s.curseEconomy?.market,a.curseEconomy?.market,"market"]]){
    if(!visit||visit.until<=s.elapsed)continue;
    if(visit.wave!==oldVisit?.wave||visit.until!==oldVisit?.until)play(key,key==="merchant"?merchantSite(s.map):undefined);
    else if(visit.bought[i].length>oldVisit.bought[i].length)play("trade");
  }
  const deal=s.curseEconomy?.deal;
  if(deal?.status==="pending"&&deal.eligible?.[i]&&deal.deadline!==a.curseEconomy?.deal?.deadline)play("deal");
  const payout=a.phase==="fight"&&["prep","won"].includes(s.phase)&&a.w===s.w&&a.abyss?.status!=="active";
  let paid=false;
  if (
    s.totals[i].earned > a.totals[i].earned ||
    s.receipts.some((p) => p.to === i && p.order > a.payments[p.from])
  )
    play("gold");
  for (const key in a.built) {
    const t = a.built[key];
    if (t.i === i && s.built[key]?.uid !== t.uid) play("sell", t.pos);
  }
  for (const key in s.built) {
    const t = s.built[key],
      prev = a.built[key];
    if (t.i === i) {
      if (prev?.uid !== t.uid) play(t.k===7?"aura"+t.aura:t.k===8?"mine":"build", t.pos);
      else if(t.chaos&&!prev.chaos) play("rift3",t.pos);
      else if (t.l > prev.l) play(t.k===7?"aura"+t.aura:"upgrade", t.pos);
      if(payout&&!paid&&t.k===8){paid=true;play("income",t.pos);}
    }
    if (
      t.k<7 && t.firedAt != null &&
      t.firedAt !== prev?.firedAt &&
      s.elapsed - t.firedAt < 0.36
    )
      play(t.chaos ? (t.charge===0?"rift2":"rift1") : "shot"+t.k,t.pos,t.i!==i,.94+.045*Math.min(5,t.l||1));
  }
  const old = new Map(a.units.map((u) => [u.id, u]));
  const voice=(k,abyss)=>abyss?(k===8?10:9):k;
  const boss=(id,abyss)=>abyss?8:id??bossId(s.w);
  for (const u of s.units) {
    const prev = old.get(u.id),ally=u.i!==i;
    if(u.hidden || u.hp<=0)continue;
    if(!prev){
      if(u.k===9)play("boss"+boss(u.boss,u.abyss),u.pos,ally);
      else {
        play("arrive"+voice(u.k,u.abyss),u.pos,ally);
        if(elites.includes(u.elite))play("elite"+elites.indexOf(u.elite),u.pos,ally);
      }
    }else if(prev.hp/prev.max>u.hp/u.max+1e-9){
      if(u.k!==9)play("hurt"+voice(u.k,u.abyss),u.pos,ally);
      else {
        const crossed=f=>prev.hp/prev.max>f&&u.hp/u.max<=f;
        if(u.mutations?.includes("fury")&&crossed(MUTATIONS.fury.threshold)&&!(u.spellSealUntil>s.elapsed))
          play("mutation"+changes.indexOf("fury"),u.pos,ally);
        else if([.75,.5,.15].some(crossed))play("wound"+boss(u.boss,u.abyss),u.pos,ally);
      }
    }
  }
  for(const e of s.curse?.alerts??[]){
    if(e.id<=a.event||s.elapsed-e.at>.48||s.elapsed>=e.until||e.type==="curse")continue;
    const u=s.units.find(unit=>unit.id===e.uid);
    if(u?.hidden)continue;
    const ally=u?.i!=null&&u.i!==i;
    if(e.type==="elite-cast")play("elite",e.pos,ally);
    if(e.type==="warning"||e.type==="mutation")play("mutate",e.pos,ally,e.type==="warning"?1:.56);
    if(e.type==="mutation-cast"&&changes.includes(e.kind))play("mutation"+changes.indexOf(e.kind),e.pos,ally);
  }
  // Consume each skill once per sequence, independent of the HUD and FPS.
  for(const e of s.bossEvents??[]){
    if(e.id<=a.event||s.elapsed-e.at>.48||e.at>s.elapsed)continue;
    const key=e.stage==="warning"?"warn"+e.boss:e.stage==="cast"?"skill"+e.boss:
      e.stage==="phase"&&e.phase>=2?"phase"+e.phase:null;
    const owner=s.units.find(u=>u.id===e.uid)?.i;
    if(key)play(key,e.pos,owner!=null&&owner!==i);
  }
  for (const e of s.effects) {
    if (e.id <= a.event || e.age > 0.48) continue;
    const ally=e.source!=null&&e.source!==i;
    if(e.k===9)play(e.type===9?"fall"+boss(e.boss,e.abyss):"death"+voice(e.type,e.abyss),e.pos,ally);
    else if(e.k<=6&&!e.chaos)play("hit"+e.k,e.pos,ally);
    else if(effectNames[e.k])play(effectNames[e.k],e.pos,e.k>=17?ally:e.to!=null&&e.to!==i);
  }
}
