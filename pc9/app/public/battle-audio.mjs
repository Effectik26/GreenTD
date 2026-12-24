import { phase } from "./sky.mjs";
import { bossId } from "./creatures.mjs";
const effectNames = {
  10: "rock",
  11: "wall",
  12: "break",
  13: "crit",
  14: "silence",
  15: "bell",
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
  if(s.phase==="lost")return;
  const a = before?.s;
  // The first snapshot on entry or reconnect establishes a baseline.
  if (!a || before.matchId !== frame.matchId || frame.seq <= before.seq) return;
  const ended = ["won", "lost"].includes(s.phase),
    journal=s.mode==="curse"&&Array.isArray(s.curse?.combatEvents);
  if (ended && s.phase !== a.phase) play(s.phase);
  if (!ended) {
    if (phase(a) !== sky) play(sky);
    if (a.w !== s.w && sky !== "blood") play("wave");
  }
  if (frame.players[i].level > before.players[i].level) play("level");
  if (s.history[i].length > a.history[i].length) play("spin");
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
      if (prev?.uid !== t.uid) play("build", t.pos);
      else if (t.l > prev.l) play("upgrade", t.pos);
    }
    if (
      t.firedAt != null &&
      t.firedAt !== prev?.firedAt &&
      s.elapsed - t.firedAt < 0.36
    )
      play("shot" + t.k, t.pos, t.i !== i);
  }
  const old = new Map(a.units.map((u) => [u.id, u]));
  for (const u of s.units) {
    const prev = old.get(u.id);
    if (!prev && u.k === 9 && u.i === i) play("boss" + u.boss);
    if (prev && !u.hidden && [0,1,7].includes(u.k) && prev.hp / prev.max > u.hp / u.max + 1e-9)
      play("hurt", u.pos, u.i !== i);
  }
  for (const e of s.effects) {
    if (e.id <= a.event || e.age > 0.48) continue;
    // New Curse journal identifies the actual source and damage type.
    // Legacy hosts without it retain these original sample cues.
    if(journal&&(e.k===9||e.k<=6||e.k===13))continue;
    if (e.k === 9) {
      const ally = e.source != null && e.source !== i;
      if (e.type === 9)
        play("fall" + (e.boss ?? bossId(s.w)), ally ? e.pos : undefined, ally);
      else play("death" + e.type, e.pos, ally);
    } else if (e.k <= 6) {
      play("hit" + e.k, e.pos, e.source != null && e.source !== i);
    } else if (effectNames[e.k])
      play(effectNames[e.k], e.pos, e.k>=17?e.source!=null&&e.source!==i:e.to != null && e.to !== i);
  }
}
