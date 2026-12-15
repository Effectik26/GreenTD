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
};

// Death events only carry a type and position. On mixed siege waves the
// nearest departed boss identifies the voice without altering the protocol.
function departed(old, current, pos, type) {
  let best,
    dist = Infinity;
  for (const u of old) {
    if (u.k !== type || current.has(u.id)) continue;
    const d = (pos[0] - u.pos[0]) ** 2 + (pos[1] - u.pos[1]) ** 2;
    if (d < dist) {
      best = u;
      dist = d;
    }
  }
  return best;
}
export function battleAudio(before, frame, i, play, environment) {
  const s = frame.s;
  if (!s) return;
  const sky = phase(s);
  environment(sky);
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
  const old = new Map(a.units.map((u) => [u.id, u])),
    current = new Set();
  for (const u of s.units) {
    current.add(u.id);
    const prev = old.get(u.id);
    if (!prev && u.k === 9 && u.i === i) play("boss" + u.boss);
    if (prev && !u.hidden && prev.hp / prev.max > u.hp / u.max + 1e-9)
      play("hurt", u.pos, u.i !== i);
  }
  for (const e of s.effects) {
    if (e.id <= a.event || e.age > 0.48) continue;
    if (e.k === 9) {
      const u = departed(a.units, current, e.pos, e.type);
      if (e.type === 9) {
        if (!u || u.i === i) play("fall" + (u?.boss ?? bossId(s.w)));
        else play("fall" + u.boss, e.pos, true);
      } else play("death", e.pos, !!u && u.i !== i);
    } else if (e.k <= 6) {
      // Older shots still carry their owner. Match a hit to its closest arrival.
      let nearest,
        dist = 1;
      for (const p of a.shots) {
        if (p.k !== e.k) continue;
        const d = (e.pos[0] - p.to[0]) ** 2 + (e.pos[1] - p.to[1]) ** 2;
        if (d < dist) {
          nearest = p;
          dist = d;
        }
      }
      play("hit" + e.k, e.pos, !!nearest && nearest.source !== i);
    } else if (effectNames[e.k])
      play(effectNames[e.k], e.pos, e.to != null && e.to !== i);
  }
}
