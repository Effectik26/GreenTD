import { elite, tally } from "./public/progression.mjs";
export const career = (n) => Array.from({ length: n }, tally);
function online(s, i) {
  return !(s.offline & (1 << i));
}
export function recordKill(s, u) {
  const i = u.killer,
    c = s.career?.[i];
  if (!c || !online(s, i)) return;
  c[u.k === 9 ? "boss" : elite(u) ? "elite" : "normal"]++;
  c.seq++;
}
export function participation(s, dt) {
  for (let i = 0; i < s.n; i++) {
    if (!online(s, i)) continue;
    const c = s.career[i],
      t = s.totals[i];

    const sec = Math.floor(s.elapsed) - Math.floor(s.elapsed - dt + 1e-7);
    if (sec > 0) {
      c.seconds += sec;
      c.seq++;
    }
    if (s.phase === "fight" && t.deployed > 0 && c.reach < s.w) {
      c.reach = s.w;
      c.seq++;
    }
  }
}
export function finishWave(s) {
  for (let i = 0; i < s.n; i++) {
    const c = s.career[i];
    if (!online(s, i) || (c.reach !== s.w && s.phase !== "lost")) continue;
    if (s.phase !== "lost") c.waves++;
    if (s.phase === "won") c.wins++;
    if (s.phase === "lost") c.losses++;
    c.seq++;
  }
}
