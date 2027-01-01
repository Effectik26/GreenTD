import { prizes } from "./luck.mjs";

// A greeting belongs to the local window. Only committed rolls drive group gestures.
let greeting = -Infinity;
export function greetDealer() {
  greeting = performance.now();
}
export const greetingPhase=(now=performance.now())=>(now-greeting)/900;

export function dealerPose(s, now = performance.now()) {
  const clock = s.elapsed + (s.finale || 0);
  let priority = 0, id = -1, pose;
  for (const history of s.history) {
    const r = history.at(-1);
    if (!r) continue;
    const age = clock - r.at;
    if (age < 0) continue;
    let clip, phase, score;
    if (!r.done) {
      clip = "cast";
      phase = age / r.duration;
      score = 2;
    } else {
      const rare = r.rank >= 4 || prizes[r.pid]?.type === "jackpot";
      if (prizes[r.pid]?.type === "loss") continue;
      clip = rare ? "jackpot" : "win";
      phase = (age - r.duration) / (rare ? 1.8 : 1.1);
      if (phase < 0 || phase >= 1) continue;
      score = rare ? 3 : 1;
    }
    if (score > priority || (score === priority && r.rollId > id)) {
      priority = score;
      id = r.rollId;
      pose = { clip, phase };
    }
  }
  if (pose) return pose;
  const phase = greetingPhase(now);
  return phase < 1 ? { clip: "greet", phase } : { clip: "idle", phase: null };
}
