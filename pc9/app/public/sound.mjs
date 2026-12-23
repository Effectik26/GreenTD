// One local Vorbis bank for transients. Only the inexpensive source nodes
// are single-use. Loops, sample buffers and the six mix buses are shared.
import { clips } from "./audio-bank.mjs";
export const channels = {
  master: "Общая громкость",
  music: "Музыка",
  combat: "Боевые эффекты",
  environment: "Окружение",
  ui: "Интерфейс",
  alert: "Игровые оповещения",
};
const defaults = {
  master: 60,
  music: 47,
  combat: 70,
  environment: 52,
  ui: 65,
  alert: 82,
};
const storageKey = (k) => (k === "master" ? "valeLevel" : "valeMix_" + k);
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const levels = { ...defaults };
for (const k in levels) {
  const v = Number(localStorage[storageKey(k)]);
  if (Number.isFinite(v)) levels[k] = clamp(v);
}
let enabled = localStorage.valeSound !== "off",
  ctx,
  bank,
  scene = "",
  curseMusic = "",
  listener = [0, 0],
  width = 26,
  depth = 22;
const buses = {},
  cache = new Map(),
  loops = new Map(),
  voices = new Set(),
  last = {},
  recent = {};
export const volume = (k = "master") => levels[k];
export const soundOn = () => enabled;
function gain(k) {
  return k === "master" && !enabled ? 0 : levels[k] / 100;
}
function refresh(k) {
  if (ctx) buses[k].gain.setTargetAtTime(gain(k), ctx.currentTime, 0.035);
}
export function setVolume(v, k = "master") {
  if (!Object.hasOwn(levels, k) || !Number.isFinite(v)) return;
  localStorage[storageKey(k)] = levels[k] = clamp(v);
  refresh(k);
}
export function toggleSound() {
  enabled = !enabled;
  localStorage.valeSound = enabled ? "on" : "off";
  refresh("master");
  if (enabled) {
    wake();
    cue("bell");
  } else for (const voice of voices) release(voice);
}
export function listenAt(p, halfWidth, halfDepth) {
  listener = p;
  width = halfWidth;
  depth = halfDepth;
}
export function perspective(pos, ally = false) {
  if (!pos) return [1, 0];
  const dx = (pos[0] - listener[0]) / width,
    dz = (pos[1] - listener[1]) / depth;
  const d = Math.hypot(dx, dz);
  return [
    Math.max(0, 1 - d / 1.52) ** 1.25 * (ally ? 0.35 : 1),
    Math.max(-0.96, Math.min(0.96, dx * 0.91)),
  ];
}
function load(name) {
  if (!cache.has(name)) {
    const pending = fetch("/" + name + ".ogg")
      .then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .catch((err) => {
        cache.delete(name);
        console.warn("GreenTD audio", name, err);
        return null;
      });
    cache.set(name, pending);
  }
  return cache.get(name);
}
let loading;
function wake() {
  if (!enabled || !window.AudioContext || document.hidden) return;
  if (!ctx) {
    try {
      ctx = new AudioContext({ latencyHint: "interactive", sampleRate: 32000 });
    } catch (error) {
      console.warn("GreenTD audio", error);
      return;
    }
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 9;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.19;
    limiter.connect(ctx.destination);
    for (const k in levels) {
      const node = (buses[k] = ctx.createGain());
      node.gain.value = gain(k);
      node.connect(k === "master" ? limiter : buses.master);
    }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  if (!loading)
    loading = load("sfx").then((b) => {
      bank = b;
      if (!b) loading = null;
      return b;
    });
  syncLoops();
}
for (const event of ["keydown", "pointerdown"])
  window.addEventListener(
    event,
    () => {
      if (!ctx || ctx.state !== "running" || !loading) wake();
    },
    { capture: true },
  );
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    for (const v of voices) release(v);
    ctx?.suspend().catch(() => {});
  } else wake();
});
function release(v, duration = 0.022) {
  voices.delete(v);
  const t = ctx.currentTime;
  v.gain.gain.cancelAndHoldAtTime(t);
  v.gain.gain.linearRampToValueAtTime(0, t + duration);
  v.src.stop(t + duration);
  return t + duration;
}
function route(buffer, channel, pan = 0) {
  const src = ctx.createBufferSource(),
    gain = ctx.createGain();
  src.buffer = buffer;
  src.connect(gain);
  const out = pan ? ctx.createStereoPanner() : null;
  if (out) {
    out.pan.value = pan;
    gain.connect(out);
  }
  (out || gain).connect(buses[channel]);
  const v = { src, gain, channel };
  src.onended = () => {
    voices.delete(v);
    src.disconnect();
    gain.disconnect();
    out?.disconnect();
  };
  return v;
}
function syncLoops() {
  if (!ctx) return;
  const wanted = scene === "hall" ? ["hall", "theme"] : scene ? [scene] : [];
  if (curseMusic && scene !== "hall") wanted.push(curseMusic);
  for (const [key, v] of loops)
    if (!wanted.includes(key)) {
      loops.delete(key);
      if (v) release(v, key === "theme" || key.startsWith("curse-") ? 0.8 : 2.35);
    }
  for (const key of wanted) {
    if (loops.has(key)) continue;
    loops.set(key, null);
    load(key).then((b) => {
      if (!loops.has(key) || loops.get(key)) return;
      if (!b) {
        loops.delete(key);
        return;
      }
      const music = key === "theme" || key.startsWith("curse-"),
        v = route(b, music ? "music" : "environment");
      loops.set(key, v);
      v.src.loop = true;
      v.gain.gain.value = 0;
      v.gain.gain.setValueAtTime(0, ctx.currentTime);
      v.gain.gain.linearRampToValueAtTime(
        music ? (key.startsWith("curse-") ? .38 : 0.62) : 0.43,
        ctx.currentTime + 2.45,
      );
      v.src.start();
    });
  }
}
export function environment(key) {
  if (key === scene) return;
  scene = key;
  if (key === "hall") {
    curseMusic="";
    pending.clear();
    for (const v of voices) release(v, 0.06);
  }
  if (enabled) wake();
}
export function menuMusic(inHall) {
  if (inHall) environment("hall");
  else if (scene === "hall") environment("");
}
// group, priority, gain, minimum interval, polyphony
const rules = {
  shot: ["combat", 2, 0.27, 0.145, 2],
  hit: ["combat", 1, 0.15, 0.18, 2],
  hurt: ["combat", 1, 0.085, 0.76, 1],
  death: ["combat", 2, 0.17, 0.45, 2],
  crit: ["combat", 4, 0.39, 0.19, 2],
  rock: ["combat", 1, 0.18, 0.23, 1],
  wall: ["combat", 2, 0.29, 0.19, 2],
  break: ["combat", 4, 0.43, 0.36, 2],
  reveal: ["combat", 3, 0.27, 0.7, 1],
  silence: ["alert", 7, 0.59, 1, 1],
  hover: ["ui", 1, 0.2, 0.064, 1],
  choose: ["ui", 3, 0.36, 0.082, 2],
  reel: ["ui", 1, 0.23, 0.079, 2],
  gold: ["ui", 2, 0.14, 0.9, 1],
  crystal: ["ui", 4, 0.4, 0.3, 1],
  boss: ["alert", 9, 0.74, 1.7, 1],
  fall: ["alert", 9, 0.71, 0.9, 1],
  wave: ["alert", 6, 0.54, 0.7, 1],
  breach: ["alert", 7, 0.52, 0.48, 1],
  day: ["alert", 5, 0.39, 1, 1],
  night: ["alert", 5, 0.43, 1, 1],
  abyssOpen: ["alert", 8, 0.55, 2.8, 1],
  blood: ["alert", 8, 0.62, 2, 1],
  moon: ["alert", 8, 0.7, 2, 1],
  won: ["alert", 10, 0.8, 3, 1],
  lost: ["alert", 10, 0.74, 3, 1],
  collapse: ["alert", 8, 0.55, 2, 1],
  level: ["alert", 8, 0.66, 1, 1],
  jackpot: ["alert", 7, 0.66, 0.8, 1],
  treasure: ["alert", 6, 0.56, 0.6, 1],
};
// A frame can contain an entire volley. Pick the closest audible occurrence
// per cue, then allocate voices in priority order before starting any nodes.
const pending = new Map();
function flush() {
  const batch = [...pending.values()].sort((a, b) => b.weight - a.weight);
  pending.clear();
  if (!enabled || document.hidden) return;
  for (const event of batch) startVoice(event);
}
const menuCues = new Set(["hover", "choose", "bell", "talent"]);
const ordinary = ["ui", 4, 0.46, 0.14, 2];
export function cue(key, pos, ally = false) {
  if (scene === "hall" && !menuCues.has(key)) return;
  if (!enabled || document.hidden || !levels.master || !clips[key]) return;
  if (!ctx) wake();
  if (!ctx || ctx.state !== "running") return;
  if (!bank) {
    const t = performance.now(),
      before = scene;
    loading?.then((b) => {
      if (b && before === scene && performance.now() - t < 340)
        cue(key, pos, ally);
    });
    return;
  }
  const family = key.replace(/\d+$/, ""),
    [channel, priority, amount, gap, limit] = rules[family] || ordinary;
  const now = ctx.currentTime;
  const group = family === "death" || family === "fall" ? family : key;
  if (!levels[channel] || now - last[group] < gap) return;
  const [distance, pan] = perspective(pos, ally);
  if (distance < 0.035) return;
  const weight = priority + distance - (ally ? 0.8 : 0);
  if (pending.get(group)?.weight >= weight) return;
  if (!pending.size) queueMicrotask(flush);
  pending.set(group, { key, group, channel, weight, distance, amount, pan, limit });
}
function startVoice({ key, group, channel, weight, distance, amount, pan, limit }) {
  const now = ctx.currentTime;
  let combat = 0,
    same = 0,
    weakest,
    quiet;
  for (const v of voices) {
    if (v.channel === "combat") combat++;
    if (v.group === group) same++;
    if (!weakest || v.weight < weakest.weight) weakest = v;
    if (v.channel === "combat" && (!quiet || v.weight < quiet.weight))
      quiet = v;
  }
  if (same >= limit) return;
  const victim =
    channel === "combat" && combat >= 7
      ? quiet
      : voices.size >= 18
        ? weakest
        : null;
  let start = now;
  if (victim) {
    if (victim.weight >= weight) return;
    // Hand the slot over only after a short de-click fade.
    if (victim.start > now) {
      start = victim.start;
      voices.delete(victim);
      victim.src.stop(now);
    } else start = release(victim, 0.009);
  }
  const variants = clips[key],
    n = variants.length;
  const index =
    n === 1
      ? 0
      : recent[key] === undefined
        ? Math.floor(Math.random() * n)
        : (recent[key] + 1 + Math.floor(Math.random() * (n - 1))) % n;
  recent[key] = index;
  last[group] = now;
  const [offset, duration] = variants[index],
    v = route(bank, channel, pan);
  Object.assign(v, { key, group, weight, start });
  voices.add(v);
  v.src.playbackRate.value =
    1 + (Math.random() - 0.5) * (channel === "alert" ? 0.032 : 0.094);
  v.gain.gain.value = amount * distance * (0.93 + Math.random() * 0.14);
  v.src.start(start, offset, duration);
}

export function cueAbyssOpen() {
  cue("abyssOpen");
}

// Brief original warning/cast motifs, distinct by family and routed through
// existing Alert/Combat mix. No asset or music changes.
const bossMotifs=[ [98,.5], [65,.54], [136,1.7], [180,1.49], [105,1.34], [124,.75], [83,.63], [221,1.34] ];
let lastBossAudio=-Infinity;
export function cueBossAbility(boss, stage) {
 const channel=stage==="cast"?"combat":"alert";
 if(!enabled||document.hidden||!levels.master||!levels[channel]||scene==="hall")return;
 if(!ctx)wake();
 if(!ctx||ctx.state!=="running"||ctx.currentTime-lastBossAudio<.15)return;
 lastBossAudio=ctx.currentTime;
 const [root,sweep]=bossMotifs[boss]??bossMotifs[0];
 const base=ctx.currentTime+.012, span=stage==="phase"?.83:stage==="warning"?.41:.28;
 for(let j=0;j<(stage==="cast"?1:2);j++){
  const start=base+j*.10, gainNode=ctx.createGain(), o=ctx.createOscillator();
  const freq=root*(j?1.51:1)*(stage==="warning"?1.4:1);
  o.type=stage==="cast"&&(boss===1||boss===3)?"triangle":"sine";
  o.frequency.setValueAtTime(freq,start);
  o.frequency.exponentialRampToValueAtTime(freq*sweep,start+span*.62);
  gainNode.gain.setValueAtTime(.0001,start);gainNode.gain.exponentialRampToValueAtTime(.11/(j+1),start+.035);
  gainNode.gain.exponentialRampToValueAtTime(.0001,start+span);
  o.connect(gainNode);gainNode.connect(buses[channel]);
  o.onended=()=>{o.disconnect();gainNode.disconnect();};
  o.start(start);o.stop(start+span+.02);
 }
}

// Curse-mode original music and brief original sound motifs. Routes through the
// existing mixer and compressor; no classic cues or loops are replaced.
export function setCurseMusic(mode) {
  const key=mode==="final"?"curse-finale":mode==="battle"?"curse-theme":"";
  if(curseMusic===key)return;
  curseMusic=key;
  if(key && scene!=="hall" && enabled)wake();
  else syncLoops();
}
// frequency, ratio, duration, oscillator shape, chord offsets, percussion
const CURSE_MOTIFS=Object.freeze({
  meteor:[112,.48,.53,"triangle",[0,-7],.30],
  freeze:[466,1.15,.40,"sine",[0,7,12],.10],
  overload:[196,1.85,.34,"triangle",[0,12],.17],
  rift:[220,.58,.37,"sine",[0,6,12],.09],
  ward:[182,1.01,.64,"sine",[0,7,12],0],
  death:[130,.61,.44,"triangle",[0,3],.08],
  ash:[142,.82,.48,"triangle",[0,7],.27],
  cleanse:[349,1.2,.52,"sine",[0,4,12],.025],
  greed:[392,1.02,.32,"sine",[0,7,12],.05],
  distortion:[277,.5,.50,"sine",[0,3,10],.05],
  chain:[270,1.7,.21,"triangle",[0,9],.32],
  hole:[83,.42,.62,"sine",[0,6],.17],
  armageddon:[82,.43,.86,"triangle",[0,-5,12],.44],
  permafrost:[523,.85,.74,"sine",[0,5,12],.12],
  intervention:[294,1.14,.88,"sine",[0,4,7,12],.04],
  fury:[165,1.36,.78,"triangle",[0,7,12],.19],
  loop:[220,.43,.81,"sine",[0,5,12],.10],
  seal:[123,.89,.82,"sine",[0,6,12],.22],
  curse:[110,.63,.72,"triangle",[0,6],.10],
  mutation:[131,.8,.42,"triangle",[0,7],.10],
  rarity:[440,1.1,.38,"sine",[0,7],.02],
  legendary:[392,1.12,.72,"sine",[0,4,7,12],.02],
  synergy:[330,1.3,.37,"sine",[0,5,12],.025],
  ready:[523,1,.19,"sine",[0,7],0],
  draft:[294,1.25,.43,"sine",[0,5],.02],
  casino:[392,.93,.54,"sine",[0,3,9],.10]
});
let lastCurseGlobal=-Infinity,curseNoise;
const curseVoices=new Set(),lastCurse=new Map();
function noiseBuffer(){
  if(curseNoise)return curseNoise;
  curseNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.95),ctx.sampleRate);
  const d=curseNoise.getChannelData(0);
  let n=0;for(let i=0;i<d.length;i++){n=.67*n+.33*(Math.random()*2-1);d[i]=n;}
  return curseNoise;
}
export function resetCurseAudio() {
  lastCurse.clear();lastCurseGlobal=-Infinity;setCurseMusic("");
  if(ctx)for(const voice of curseVoices){
    const t=ctx.currentTime;voice.master.gain.setTargetAtTime(.0001,t,.012);
    for(const node of voice.nodes)try{node.stop(t+.06);}catch{}
  }
}
export function cueCurse(key,{pos,ally=false,urgent=false,impact=false}={}) {
  const motif=CURSE_MOTIFS[key];
  if(!motif||!enabled||document.hidden||!levels.master||scene==="hall")return;
  const channel=urgent?"alert":key==="draft"||key==="ready"||key==="rarity"||key==="legendary"||key==="casino"?"ui":"combat";
  if(!levels[channel])return;
  if(!ctx)wake();
  if(!ctx||ctx.state!=="running")return;
  const now=ctx.currentTime;
  if(now-lastCurseGlobal<.09||now-(lastCurse.get(key)??-Infinity)<.32||curseVoices.size>=4||voices.size+curseVoices.size>=20)return;
  const [distance,pan]=perspective(pos,ally);
  if(distance<.05)return;
  lastCurse.set(key,now);lastCurseGlobal=now;
  const [root,ratio,span,type,chord,noise]=motif, duration=impact?span*.62:span,
    start=now+.006, master=ctx.createGain(), out=pan?ctx.createStereoPanner():null;
  const amount=(urgent?.16:.11)*distance*(impact?1.12:1);
  master.gain.setValueAtTime(amount,start);
  if(out){out.pan.value=pan;master.connect(out);out.connect(buses[channel]);}
  else master.connect(buses[channel]);
  const nodes=[],timer={nodes,master,out};
  curseVoices.add(timer);
  let remaining=0;
  const connect=(node,amp,attack,release,st)=>{
    const gainNode=ctx.createGain();
    gainNode.gain.setValueAtTime(.0001,st);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(.001,amp),st+attack);
    gainNode.gain.exponentialRampToValueAtTime(.0001,st+release);
    node.connect(gainNode);gainNode.connect(master);nodes.push(node);remaining++;
    node.onended=()=>{node.disconnect();gainNode.disconnect();if(!--remaining){curseVoices.delete(timer);master.disconnect();out?.disconnect();}};
    node.start(st);node.stop(st+release+.005);
  };
  for(let i=0;i<chord.length;i++){
    const st=start+i*.028,osc=ctx.createOscillator(),f=root*2**(chord[i]/12)*(impact?.89:1);
    osc.type=type;osc.frequency.setValueAtTime(f,st);
    osc.frequency.exponentialRampToValueAtTime(f*ratio,st+duration*.58);
    connect(osc,.68/Math.sqrt(chord.length),.022,duration,st);
  }
  if(noise){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    src.buffer=noiseBuffer();filter.type="lowpass";filter.frequency.value=key==="freeze"?2500:900;
    // Route the noise with a fast independent envelope; avoid noisy sustains.
    const g=ctx.createGain();g.gain.setValueAtTime(noise,start);g.gain.exponentialRampToValueAtTime(.0001,start+Math.min(.48,duration));
    src.connect(filter);filter.connect(g);g.connect(master);nodes.push(src);remaining++;
    src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();if(!--remaining){curseVoices.delete(timer);master.disconnect();out?.disconnect();}};
    src.start(start);src.stop(start+Math.min(.49,duration+.01));
  }
}
