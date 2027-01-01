import {isChaosCue} from "./chaos-audio.mjs";
import { THRONE_BREAK, FINALE_END } from "./throne-motion.mjs";
import {fieldBank} from "./field-bank.mjs";
import {createFieldAudio,fieldChannel,hurtTrim} from "./field-audio.mjs";
// Local Vorbis banks for transients. Only the inexpensive source nodes
// are single-use. Loops, sample buffers and the mix buses are shared.
import {createSpellAudio,spellKeys} from "./spell-audio.mjs";
import {spellBank} from "./spell-bank.mjs";
import { clips } from "./audio-bank.mjs";
import { hdClips } from "./combat-hd-bank.mjs";
import { juiceSettings } from "./combat-juice-settings.mjs";
export const channels = {
  master: "Общая громкость",
  music: "Музыка",
  combat: "Боевые эффекты",
  spells: "Заклинания",
  creatures: "Существа и торговцы",
  bosses: "Боссы и Врата",
  environment: "Окружение",
  ui: "Интерфейс",
  alert: "Игровые оповещения",
};
const defaults = {
  master: 60,
  music: 47,
  combat: 70,
  spells: 84,
  creatures: 68,
  bosses: 84,
  environment: 52,
  ui: 65,
  alert: 82,
};
const storageKey = (k) => (k === "master" ? "valeLevel" : "valeMix_" + k);
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const levels = { ...defaults };
for (const k in levels) {
  const stored = localStorage[storageKey(k)];
  const v = Number(stored);
  if (stored != null && String(stored).trim() !== "" && Number.isFinite(v)) levels[k] = clamp(v);
}
let enabled = localStorage.valeSound !== "off",
  ctx,
  bank,
  hdBank,
  scene = "",
  curseMusic = "",
  curseMix = new Map(),
  curseMusicClock = null,
  listener = [0, 0],
  width = 26,
  depth = 22,
  defeat = null;
const camera={p:[0,0],w:26,d:22};
let spellLoading,spellAudio,spellBuffer,musicTrim,audioPaused=false;
let spellTrim,fieldLoading,fieldAudio,fieldMatch;
function loadField(){
 if(!ctx)return;
 if(!fieldLoading)fieldLoading=load("battle-stereo").then(b=>{
   if(b)fieldAudio=createFieldAudio(ctx,b,buses,camera,spellTrim);
   return fieldAudio;
 }).catch(e=>console.warn("VOIDWARD field sound",e)).finally(()=>{if(!fieldAudio)fieldLoading=null;});
 return fieldLoading;
}
function stopField(){fieldAudio?.stop();}
function loadSpells(){
  if(!ctx)return;
  if(!spellLoading)spellLoading=load("spell-hd").then(b=>{
    if(!b)return;
    spellAudio=createSpellAudio(ctx,b,buses.spells,camera);
    spellBuffer=b;
    return spellAudio;
  }).catch(e=>console.warn("VOIDWARD spell sound",e));
  return spellLoading;
}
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
  if (!enabled) crystalRun?.stop(.04);
  if (enabled) {
    wake();
    cue("bell");
  } else {
    if(defeat)defeat.consumed=true;
    for (const voice of voices) release(voice);
    silenceCurseSustain();stopCurseCues();stopField();
    cancelMenuRetry();
  }
}
export function listenAt(p, halfWidth, halfDepth) {
  listener = p;
  width = halfWidth;
  depth = halfDepth;
  camera.p=p;camera.w=halfWidth;camera.d=halfDepth;spellAudio?.update();fieldAudio?.update();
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
let collapseBuffer, collapseLoading;
let loading, hdLoading, menuRetry = null, menuFailures = 0;
function cancelMenuRetry() {
  if (menuRetry !== null) clearTimeout(menuRetry);
  menuRetry = null;
  menuFailures = 0;
}
// The bundled menu track and room loop may fail temporarily during startup.
// Retry locally with backoff, without restarting successful loops, or playing
// anything while the game is hidden, muted or in a match.
function retryMenuLoops() {
  if (menuRetry !== null || scene !== "hall" || !enabled || document.hidden) return;
  const delay = Math.min(15000, 1000 * 2 ** Math.min(menuFailures++, 4));
  menuRetry = setTimeout(() => {
    menuRetry = null;
    if (scene === "hall" && enabled && !document.hidden) wake();
  }, delay);
}
function ensureMenuLoops() {
  if (scene === "hall" && loops.get("theme") && loops.get("hall")) cancelMenuRetry();
}
function wake() {
  if (!enabled || !window.AudioContext || document.hidden) return;
  if (!ctx) {
    try {
      ctx = new AudioContext({ latencyHint: "interactive", sampleRate: 48000 });
    } catch (error) {
      // Some Windows audio devices do not accept a requested context rate.
      // Let Chromium choose the native device rate in that case.
      try {
        ctx = new AudioContext({ latencyHint: "interactive" });
      } catch (fallback) {
        console.warn("GreenTD audio", error, fallback);
        retryMenuLoops();
        return;
      }
    }
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 9;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.19;
    limiter.connect(ctx.destination);
    musicTrim=ctx.createGain();spellTrim=ctx.createGain();
    for (const k in levels) {
      const node = (buses[k] = ctx.createGain());
      node.gain.value = gain(k);
      node.connect(k === "master" ? limiter : k==="music"?musicTrim:k==="spells"?spellTrim:buses.master);
    }
    musicTrim.connect(buses.master);spellTrim.connect(buses.master);
  }
  if (ctx.state !== "running" && ctx.state !== "closed") {
    ctx.resume().then(() => {
      if (ctx.state === "running") { syncLoops(); scheduleDefeat(); }
    }).catch(() => retryMenuLoops());
  }
  if (!loading)
    loading = load("sfx").then((b) => {
      bank = b;
      if (!b) loading = null;
      else scheduleDefeat();
      return b;
    });
  // Decode the small stereo recording bank once, not during an attack.
  // The original bank remains the fallback if the new file cannot load.
  loadSpells();loadField();
  if ((scene !== "hall" || defeat) && !collapseLoading) {
    collapseLoading=load("throne-fall").then(buffer=>{
      if(!buffer)collapseLoading=null;
      collapseBuffer=buffer;
      scheduleDefeat();
    });
  }
  if (!hdLoading)
    hdLoading = load("combat-hd").then((b) => { hdBank = b; return b; });
  syncLoops();
  scheduleDefeat();
}
for (const event of ["keydown", "pointerdown"])
  window.addEventListener(
    event,
    () => {
      if (!ctx || ctx.state !== "running" || !loading ||
          (scene === "hall" && menuRetry === null && (!loops.has("theme") || !loops.has("hall"))))
        wake();
    },
    { capture: true },
  );
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    crystalRun?.stop(.04);
    cancelMenuRetry();
    if(defeat)defeat.consumed=true;
    for (const v of voices) release(v);
    silenceCurseSustain();stopCurseCues();stopField();
    ctx?.suspend().catch(() => {});
  } else wake();
});
function release(v, duration = 0.022) {
  voices.delete(v);
  const t = ctx.currentTime;
  if(v.start>t){v.src.stop(t);return t;}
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
  const v = { src, gain, channel, panNode:out };
  src.onended = () => {
    voices.delete(v);
    src.disconnect();
    gain.disconnect();
    out?.disconnect();
  };
  return v;
}
// One stereo recording with independent, non-looping intro, solo and co-op phrases.
// Keep the shared AudioContext, mixer, visibility policy and user volume controls.
let crystalBuffer, crystalRun;
export function playCrystal(section) {
  crystalRun?.stop(.06);
  if(!enabled || document.hidden || !levels.music || !levels.master)return;
  const offsets=[0,6.5,16.75,27];
  const start=offsets[section], length=offsets[section+1]-start;
  const token={time:performance.now(),stop};
  crystalRun=token;
  function stop(fade=.28){
    if(crystalRun!==token)return;
    crystalRun=null;
    if(token.voice)release(token.voice,fade);
    if(enabled&&!document.hidden)syncLoops();
  }
  try {
    wake();
    if(!ctx){stop();return}
    crystalBuffer??=fetch("/crystal.flac").then(response=>{
      if(!response.ok)throw Error(response.status);
      return response.arrayBuffer();
    }).then(data=>ctx.decodeAudioData(data)).catch(e=>{
      crystalBuffer=null;
      console.warn("VOIDWARD crystal theme",e);
      return null;
    });
    crystalBuffer.then(buffer=>{
      if(crystalRun!==token)return;
      const lag=(performance.now()-token.time)/1000;
      if(!buffer || document.hidden || !enabled || lag>1.75){stop();return}
      const v=token.voice=route(buffer,"music");
      const at=ctx.currentTime+.024;
      v.start=at;
      v.gain.gain.setValueAtTime(0,at);
      v.gain.gain.linearRampToValueAtTime(.95,at+(section ? .22 : .04));
      v.gain.gain.setValueAtTime(.95,at+length-.8);
      v.gain.gain.linearRampToValueAtTime(0,at+length);
      const detach=v.src.onended;
      v.src.onended=()=>{token.voice=null;detach();stop()};
      v.src.start(at,start,length);
    }).catch(error=>{console.warn("VOIDWARD crystal playback",error);stop()});
  }catch(error){console.warn("VOIDWARD crystal unavailable",error);stop()}
  return stop;
}

function syncLoops() {
  if (!ctx) return;
  const wanted = (defeat || crystalRun) ? [] : scene === "hall" ? ["hall", "theme"] : scene ? [scene] : [];
  if (!defeat && !crystalRun && scene !== "hall" && curseMix.size) {
    if(curseMusicClock===null)curseMusicClock=ctx.currentTime;
    wanted.push(...curseMix.keys());
  }
  for (const [key, v] of loops)
    if (!wanted.includes(key)) {
      loops.delete(key);
      if (v && !v.finished) release(v, crystalRun ? .18 : defeat ? .32 : key === "theme" || key.startsWith("curse-") ? 0.8 : 2.35);
    }
  for (const key of wanted) {
    if (loops.has(key)) {
      const existing=loops.get(key), target=curseMix.get(key);
      if(existing && !existing.finished && target!==undefined && existing.target!==target){
        existing.target=target;
        existing.gain.gain.setTargetAtTime(target,ctx.currentTime,.66);
      }
      continue;
    }
    loops.set(key, null);
    load(key).then((b) => {
      if (!loops.has(key) || loops.get(key)) return;
      if (!b) {
        loops.delete(key);
        if (key === "theme" || key === "hall") retryMenuLoops();
        return;
      }
      const music = key === "theme" || key.startsWith("curse-"),
        v = route(b, music ? "music" : "environment");
      loops.set(key, v);
      v.src.loop = key !== "curse-victory";
      const done=v.src.onended;
      v.src.onended=()=>{v.finished=true;done?.();};
      const target=key.startsWith("curse-") ? (curseMix.get(key)??0) : key === "theme" ? .82 : music ? .62 : .43;
      v.target=target;
      v.gain.gain.value = 0;
      v.gain.gain.setValueAtTime(0, ctx.currentTime);
      v.gain.gain.linearRampToValueAtTime(
        target,
        ctx.currentTime + (key === "theme" ? 1.2 : 2.45),
      );
      // The two original scores and their composed rhythm stems share the
      // same phase clock, so a layer inserted mid-battle stays on the beat.
      const synced=["curse-theme","curse-pulse","curse-finale","curse-finale-pulse"].includes(key);
      const offset=synced && b.duration>0 ? (ctx.currentTime-(curseMusicClock??ctx.currentTime))%b.duration : 0;
      if(synced)v.src.start(ctx.currentTime,offset);
      else v.src.start();
      if (key === "theme" || key === "hall") ensureMenuLoops();
    });
  }
}
export function environment(key) {
  if (key === "hall" && defeat) clearDefeat();
  if (key === scene) {
    if (key === "hall" && enabled && menuRetry === null) wake();
    return;
  }
  if (key !== "hall") cancelMenuRetry();
  scene = key;
  if (key === "hall") {
    curseMusic="";curseMix=new Map();curseMusicClock=null;
    silenceCurseSustain();stopCurseCues();stopField();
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
  hurt: ["combat", 1, 0.085 * hurtTrim, 0.76, 1],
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
  level: ["alert", 8, 0.66, 1, 1],
  jackpot: ["alert", 7, 0.66, 0.8, 1],
  treasure: ["alert", 6, 0.56, 0.6, 1],
};
// A frame can contain an entire volley. Pick the closest audible occurrence
// per cue, then allocate voices in priority order before starting any nodes.
const pending = new Map();
// Full B takes only on actual impacts; the existing shot reads as the launch.
// Preserve the remaining tower families, UI, ambient loops and music.
const hdRules={
  hit1:["combat",2,.32,.24,2],
  hit2:["combat",2,.36,.26,2],
  hit3:["combat",2,.34,.22,2],
  crit:["combat",4,.39,.23,2],
};
const hdStrikeKeys={
  "strike-fire":"hit1","strike-ice":"hit2","strike-electric":"hit3","strike-critical":"crit",
};

function flush() {
  const batch = [...pending.values()].sort((a, b) => b.weight - a.weight);
  pending.clear();
  if (!enabled || document.hidden) return;
  for (const event of batch) startVoice(event);
}
// One authored stereo waveform covers the whole five-second cinematic.
// A delayed decode seeks into the build-up. Never replay the impact after it passed.
const recentLosses=new Set();
function scheduleDefeat(){
  if(!defeat || defeat.consumed || audioPaused || !enabled || document.hidden ||
     ctx?.state!=="running" || !collapseBuffer) return;
  defeat.consumed=true;
  const age=Math.max(0,(performance.now()-defeat.start)/1000);
  if(age>=THRONE_BREAK || !levels.alert || !levels.master) return;
  const now=ctx.currentTime, duration=Math.min(FINALE_END,collapseBuffer.duration)-age;
  if(duration<=0)return;
  const v=route(collapseBuffer,"alert");
  Object.assign(v,{key:"throne-fall",group:"defeat",weight:100,start:now,finale:true});
  v.src.loop=false;
  v.src.playbackRate.value=1;
  const gain=v.gain.gain;
  gain.setValueAtTime(0,now);
  gain.linearRampToValueAtTime(.56,now+.012);
  voices.add(v);
  v.src.start(now,age,duration);
}
function clearDefeat(){
 if(!defeat)return;
 defeat=null;
 if(ctx)for(const v of [...voices])if(v.finale)release(v,.06);
}
export function setMatchAudioState(s,matchId){
 if(matchId!==fieldMatch){stopField();fieldMatch=matchId;}
 const pausing=!!(s?.paused||s?.sync);
 if(pausing&&!audioPaused){fieldAudio?.stop(true);spellAudio?.stop(true);silenceCurseSustain();}
 audioPaused=pausing;
 if(s?.phase!=="lost"){
  if(defeat){clearDefeat();syncLoops();}
  return;
 }
 if(defeat && defeat.id===matchId){
   if(!defeat.consumed && !pausing)defeat.start=Math.min(defeat.start,performance.now()-1000*(s.finale||0));
   scheduleDefeat();return;
 }
 clearDefeat();
 // A reconnect may pass through a lobby or a stale running frame.
 const age=Math.max(0,s.finale||0);
 const duplicate=matchId!=null && recentLosses.has(matchId);
 if(matchId!=null){
   recentLosses.add(matchId);
   if(recentLosses.size>16)recentLosses.delete(recentLosses.values().next().value);
 }
 defeat={id:matchId,start:performance.now()-1000*age,consumed:duplicate||age>=THRONE_BREAK||!enabled||document.hidden};
 pending.clear();
 if(ctx)for(const v of [...voices])release(v,.07);
 silenceCurseSustain();stopCurseCues();stopField();
 syncLoops();
 if(enabled)wake();
 scheduleDefeat();
}
const menuCues = new Set(["hover", "choose", "bell", "talent"]);
const ordinary = ["ui", 4, 0.46, 0.14, 2];
export function cue(key, pos, ally = false, strength = 1) {
  if(key==="collapse" || key==="lost")return;
  if(key==="talent-destroyer"||key==="talent-time"||key==="talent-guardian")return cueCurse(key,{pos,ally,urgent:key==="talent-guardian",impact:true,notice:key==="talent-guardian"});
  if (defeat && !menuCues.has(key)) return;
  if (scene === "hall" && !menuCues.has(key)) return;
  if (!enabled || document.hidden || !levels.master) return;
  if (Object.hasOwn(fieldBank,key)||isChaosCue(key)) {
    if (audioPaused || !levels[fieldChannel(key)] || (ally && !juiceSettings().allies)) return false;
    if (!ctx) wake();
    if (fieldAudio) return ctx.state==="running" && fieldAudio.cue(key,pos,ally,strength);
    if(isChaosCue(key))return false;
    // The previous bank is a fallback while decoding, never layered on a new cue.
    if (/^(warn|skill|phase)/.test(key))return cueBossAbility(+key.at(-1),key.startsWith("warn")?"warning":key.startsWith("skill")?"cast":"phase");
    if (key==="gate")key="abyssOpen";
    if (key==="mine"||key.startsWith("aura"))key="build";
    if (key.startsWith("hurt"))key="hurt";
  }
  if (!clips[key]) return;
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
    spatialRecording = !!(hdBank && hdClips[key]),
    [channel, priority, baseAmount, gap, limit] = (spatialRecording && hdRules[key]) || rules[family] || ordinary;
  const amount = baseAmount * Math.max(.3,Math.min(1.35,strength)) *
    (hdBank && ["shot1","shot2","shot3"].includes(key) ? .68 : 1);
  const now = ctx.currentTime;
  const group = family === "death" || family === "fall" ? family : key;
  if (!levels[channel] || now - last[group] < gap) return;
  const [distance, pan] = perspective(pos, ally);
  if (distance < 0.035) return;
  const weight = priority + distance - (ally ? 0.8 : 0);
  if (pending.get(group)?.weight >= weight) return;
  if (!pending.size) queueMicrotask(flush);
  pending.set(group, { key, group, channel, weight, distance, amount, pan, limit, spatialRecording });
  return true;
}
function startVoice({ key, group, channel, weight, distance, amount, pan, limit, spatialRecording }) {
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
  const useHD=spatialRecording && hdBank;
  const variants = useHD ? hdClips[key] : clips[key],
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
    v = route(useHD || bank, channel, pan);
  Object.assign(v, { key, group, weight, start });
  voices.add(v);
  v.src.playbackRate.value =
    1 + (Math.random() - 0.5) * (channel === "alert" ? 0.032 : 0.094);
  v.gain.gain.value = amount * distance * (0.93 + Math.random() * 0.14);
  v.src.start(start, offset, duration);
}

export function cueAbyssOpen() {
  cue("gate");
}

// Brief original warning/cast motifs, distinct by family and routed through
// existing Alert/Combat mix. No asset or music changes.
const bossMotifs=[ [98,.5], [65,.54], [136,1.7], [180,1.49], [105,1.34], [124,.75], [83,.63], [221,1.34] ];
let lastBossAudio=-Infinity;
export function cueBossAbility(boss, stage) {
 const channel="bosses";
 if(defeat||!enabled||document.hidden||!levels.master||!levels[channel]||scene==="hall")return;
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
// Additive music stems use the existing music bus and loop manager. The
// controller supplies stable mood states; no host-side audio state is needed.
const CURSE_MUSIC_MIX=Object.freeze({
  prep:{"curse-calm":.34},
  paused:{"curse-calm":.15},
  battle:{"curse-theme":.38},
  tension:{"curse-theme":.43,"curse-pulse":.33},
  boss:{"curse-finale":.43,"curse-finale-pulse":.19},
  final:{"curse-finale":.56,"curse-finale-pulse":.40},
  victory:{"curse-victory":.52},
  defeat:{"curse-calm":.17},
});
export function setCurseMusic(mode,{critical=false}={}) {
  const use=juiceSettings().music, alarm=critical&&["battle","tension","boss","final"].includes(mode);
  const signature=use ? mode+":"+Number(alarm) : "";
  if(curseMusic===signature)return;
  const mix=new Map(Object.entries(use ? (CURSE_MUSIC_MIX[mode]??{}) : {}));
  if(alarm&&mix.size)mix.set("curse-alarm",.34);
  const prior=curseMix;
  curseMusic=signature;curseMix=mix;
  if(!prior.size && mix.size && ctx)curseMusicClock=ctx.currentTime;
  if(!mix.size)curseMusicClock=null;
  if(mix.size && scene!=="hall" && enabled)wake();
  else syncLoops();
}
// frequency, ratio, duration, oscillator shape, chord offsets, percussion
const CURSE_MOTIFS=Object.freeze({
  "talent-destroyer":[91,.36,.65,"triangle",[0,-5,12],.42],
  "talent-time":[350,.45,.86,"sine",[0,6,13],.05],
  "talent-guardian":[222,1.5,.94,"sine",[0,4,7,12],.08],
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
  casino:[392,.93,.54,"sine",[0,3,9],.10],
  "strike-physical":[172,.61,.12,"triangle",[0],.22],
  "strike-fire":[105,.49,.26,"triangle",[0,-5],.40],
  "strike-ice":[580,.65,.24,"sine",[0,12],.31],
  "strike-electric":[315,1.8,.17,"triangle",[0,8],.34],
  "strike-magic":[230,.77,.25,"sine",[0,7],.14],
  "strike-poison":[150,.88,.24,"triangle",[0,3],.13],
  "strike-abyss":[98,.46,.34,"sine",[0,6],.15],
  "strike-shield":[740,.56,.17,"sine",[0,-7],.07],
  "strike-immune":[300,.85,.11,"sine",[0],.02],
  "strike-heal":[375,1.18,.33,"sine",[0,4,7],.01],
  "strike-critical":[344,1.17,.34,"triangle",[0,7,12],.16],
  "death-physical":[102,.45,.31,"triangle",[0,-7],.35],
  "death-fire":[112,.52,.61,"triangle",[0,5],.52],
  "death-ice":[692,.58,.53,"sine",[0,7,14],.49],
  "death-electric":[235,1.96,.46,"triangle",[0,9],.48],
  "death-magic":[220,.42,.55,"sine",[0,6,12],.13],
  "death-poison":[131,.72,.45,"triangle",[0,-3],.20],
  "death-abyss":[80,.37,.76,"sine",[0,6],.28],
  "death-elite":[135,.52,.70,"triangle",[0,7,12],.47],
  "boss-death0":[104,.56,.94,"triangle",[0,7,12],.40],
  "boss-death1":[82,.40,1.18,"triangle",[0,5,12],.55],
  "boss-death2":[196,.69,.86,"sine",[0,9,15],.42],
  "boss-death3":[143,1.57,.95,"triangle",[0,8,12],.48],
  "boss-death4":[98,.82,1.10,"sine",[0,7,11],.29],
  "boss-death5":[92,.50,1.17,"sine",[0,6,13],.24],
  "boss-death6":[73,.35,1.62,"triangle",[0,7,12,19],.56],
  "boss-death7":[147,1.23,1.12,"sine",[0,4,7,12],.26],
  "streak2":[294,1.12,.30,"sine",[0,7],.03],
  "streak3":[330,1.35,.34,"sine",[0,5,12],.06],
  "streak5":[220,1.17,.50,"triangle",[0,7,12],.17],
  "streak10":[165,1.20,.67,"triangle",[0,7,12,19],.26],
  "streak20":[123,1.20,.78,"triangle",[0,7,12,19],.35],
  "streak35":[98,1.36,1.04,"triangle",[0,7,12,19],.39],
  "streak50":[92,1.52,1.20,"triangle",[0,7,12,16,24],.45]
});
let lastCurseGlobal=-Infinity,curseNoise;
const CURSE_ULTS=new Set(["armageddon","permafrost","intervention","fury","loop","seal"]);
const curseVoices=new Set(),lastCurse=new Map();
function noiseBuffer(){
  if(curseNoise)return curseNoise;
  curseNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.95),ctx.sampleRate);
  const d=curseNoise.getChannelData(0);
  let n=0;for(let i=0;i<d.length;i++){n=.67*n+.33*(Math.random()*2-1);d[i]=n;}
  return curseNoise;
}
function stopCurseCues() {
  spellAudio?.stop();
  if(musicTrim){musicTrim.gain.cancelScheduledValues(ctx.currentTime);musicTrim.gain.setTargetAtTime(1,ctx.currentTime,.09);}
  if(ctx)for(const voice of curseVoices){
    const t=ctx.currentTime;voice.master.gain.setTargetAtTime(.0001,t,.012);
    for(const node of voice.extra??[])node.gain.setTargetAtTime(.0001,t,.012);
    for(const node of voice.nodes)try{node.stop(t+.06);}catch{}
  }
  curseVoices.clear();
}
export function resetCurseAudio() {
  lastCurse.clear();lastCurseGlobal=-Infinity;lastStreak=-Infinity;
  silenceCurseSustain();stopCurseCues();setCurseMusic("");
}
// Frequency/rhythm are created in the existing shared mixer. Every stage has
// its own envelope; readiness carries the spell's motif, not one generic beep.
const fieldAliases={"strike-heal":"regen","strike-shield":"wardblock","strike-immune":"resist",
 "strike-physical":"hit0","strike-ice":"hit2","strike-fire":"hit1","strike-electric":"hit3",
 "strike-poison":"hit4","strike-magic":"hit5","strike-abyss":"hit5","strike-critical":"crit",mutation:"mutate"};
export function cueCurse(key,{pos,ally=false,urgent=false,impact=false,phase,spell,notice=false,strength=1,owner=0,at=0,age=0,speed=1,legendary=false}={}) {
  const opts=juiceSettings();
  const fieldKey=fieldAliases[key];
  if(fieldAudio&&fieldKey)return cue(fieldKey,pos,ally,strength);
  const motif=(key==="ready" && CURSE_MOTIFS[spell]) || CURSE_MOTIFS[key];
  if(defeat||!motif||!enabled||document.hidden||!levels.master||scene==="hall")return false;
  const magic=spellKeys.has(key);
  if(magic){
    if(!levels.spells||audioPaused||(ally&&!opts.allies))return false;
    if(!ctx)wake();
    if(!ctx||ctx.state!=="running")return false;
    if(spellAudio){
      const ok=spellAudio.cue(key,{phase,pos,ally,owner,at,age,speed,legendary});
      if(ok&&CURSE_ULTS.has(key)&&opts.music&&levels.music){
        const t=ctx.currentTime;
        musicTrim.gain.cancelAndHoldAtTime(t);
        musicTrim.gain.linearRampToValueAtTime(.72,t+.04);
        musicTrim.gain.setTargetAtTime(1,t+.47,.31);
      }
      return ok;
    }
  }
  const isNotice=notice||key==="ready"||key.startsWith("streak");
  if((key==="ready"&&!opts.ready)||(isNotice&&!opts.noticeVolume))return false;
  if(ally && !opts.allies && !urgent)return false;
  const channel=magic?"spells":urgent?"alert":key==="draft"||key==="ready"||key==="rarity"||key==="legendary"||key==="casino"?"ui":"combat";
  if(!levels[channel])return false;
  if(!ctx)wake();
  if(!ctx||ctx.state!=="running")return false;
  // Curse uses the authoritative combat journal instead of legacy hit effects.
  // Reuse the same recorded impact and voice budget, never add a synthesized
  // strike on top of its B take. A missing HD bank retains the old cue.
  if(hdBank && hdStrikeKeys[key] && !urgent && !isNotice)
    return !!cue(hdStrikeKeys[key],pos,ally,strength);
  const now=ctx.currentTime, stage=phase??(impact?"impact":"activation"),
    family=key==="ready" ? "ready" : key.startsWith("strike-") ? "strike" : key.startsWith("death-") ? "death" : key.startsWith("boss-death") ? "boss-death" : key.startsWith("streak") ? "streak" : key+":"+stage;
  const gap=family==="ready"?.34:family==="strike"?.13:family==="death"?.22:family==="boss-death"?.9:family==="streak"?1:.24;
  if(now-(lastCurse.get(family)??-Infinity)<gap || now-lastCurseGlobal<(urgent?.045:.075))return false;
  if(curseVoices.size>=4||voices.size+curseVoices.size>=20){
    if(!urgent)return false;
    const victim=[...curseVoices].find(v=>!v.urgent);
    if(!victim)return false;
    victim.master.gain.setTargetAtTime(.0001,now,.012);
    for(const node of victim.extra??[])node.gain.setTargetAtTime(.0001,now,.012);
    curseVoices.delete(victim);
    for(const node of victim.nodes)try{node.stop(now+.045);}catch{}
  }
  const [distance,pan]=perspective(pos,ally);
  if(distance<.05)return false;
  lastCurse.set(family,now);lastCurseGlobal=now;
  let [root,ratio,span,type,chord,noise]=motif;
  if(key==="ready"){
    const ultimate=CURSE_ULTS.has(spell);
    root=Math.max(280,root*2);ratio=ultimate?1.29:1.14;span=ultimate?.47:.23;type="sine";
    chord=ultimate?[0,7,12,16]:chord.length>2?[0,chord[1],chord[2]]:chord;noise=0;
  }
  else if(stage==="prepare"){root*=.74;ratio=Math.max(1.35,ratio);span*=1.13;noise*=.25;}
  else if(stage==="impact"){root*=.88;span*=.82;noise=Math.min(.65,noise*1.35+.025);}
  else if(stage==="sustain"){root*=1.15;span*=.55;ratio=1.06;noise*=.22;}
  else if(stage==="finish"){root*=1.12;ratio=.52;span*=.58;noise*=.25;}
  const duration=span, start=now+.006, master=ctx.createGain(), out=pan?ctx.createStereoPanner():null;
  const amount=(urgent?.18:.12)*distance*(stage==="impact"?1.15:1)*Math.max(.3,Math.min(1.35,strength))*(isNotice?opts.noticeVolume:1)*(stage==="finish"?.65:1);
  master.gain.setValueAtTime(amount,start);
  if(out){out.pan.value=pan;master.connect(out);out.connect(buses[channel]);}
  else master.connect(buses[channel]);
  const nodes=[],timer={nodes,master,out,urgent,extra:[]};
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
    const st=start+i*.028,osc=ctx.createOscillator(),f=root*2**(chord[i]/12);
    osc.type=type;osc.frequency.setValueAtTime(f,st);
    osc.frequency.exponentialRampToValueAtTime(f*ratio,st+duration*.58);
    connect(osc,.68/Math.sqrt(chord.length),.022,duration,st);
  }
  // A single brief harmonic accent on the Music bus. It never restarts
  // either score and is silenced by the dynamic-music preference.
  if(urgent&&opts.music&&(CURSE_ULTS.has(key)||key.startsWith("boss-death"))&&levels.music){
    const osc=ctx.createOscillator(),g=ctx.createGain(),end=start+(key==="boss-death6"?1.35:.72);
    osc.type="sine";osc.frequency.setValueAtTime(key.startsWith("boss-death")?146.83:220,start);
    g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.055,start+.10);g.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(g);g.connect(buses.music);nodes.push(osc);timer.extra.push(g);remaining++;
    osc.onended=()=>{osc.disconnect();g.disconnect();if(!--remaining){curseVoices.delete(timer);master.disconnect();out?.disconnect();}};
    osc.start(start);osc.stop(end+.005);
  }
  if(noise){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    src.buffer=noiseBuffer();filter.type="lowpass";filter.frequency.value=(key==="freeze"||key.includes("ice")||key.includes("electric"))?2500:key.includes("poison")?520:900;
    // Route the noise with a fast independent envelope; avoid noisy sustains.
    const g=ctx.createGain();g.gain.setValueAtTime(noise,start);g.gain.exponentialRampToValueAtTime(.0001,start+Math.min(.48,duration));
    src.connect(filter);filter.connect(g);g.connect(master);nodes.push(src);remaining++;
    src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();if(!--remaining){curseVoices.delete(timer);master.disconnect();out?.disconnect();}};
    src.start(start);src.stop(start+Math.min(.49,duration+.01));
  }
  return true;
}
let lastStreak=-Infinity;
export function cueCombatStreak(count,ally=false) {
  if(!juiceSettings().streaks || !Number.isFinite(count) || count<2 || (ally&&(!juiceSettings().allies||count<10)))return false;
  if(!ctx)wake();if(!ctx || ctx.currentTime-lastStreak<1.0)return false;
  const threshold=[50,35,20,10,5,3,2].find(k=>count>=k);
  if(cueCurse("streak"+threshold,{urgent:true,notice:true,strength:ally?.68:1})){
    lastStreak=ctx.currentTime;return true;
  }
  return false;
}

// Quiet, seamless two-second synthesized beds. Buffers are cached and a spell
// family never starts more than one source even with four simultaneous casts.
// The source loops follow actual host effect durations, not visual particles.
const sustainVoices=new Map(),sustainBuffers=new Map();
const sustainFamily=Object.freeze({
  ash:"fire",meteor:"fire",hole:"abyss",ward:"shield",greed:"gold",
  freeze:"ice",permafrost:"ice",overload:"electric",fury:"electric",chain:"electric",
  death:"abyss",seal:"abyss",rift:"space",distortion:"space"
});
function sustainBuffer(family) {
  if(sustainBuffers.has(family))return sustainBuffers.get(family);
  const len=ctx.sampleRate*2,b=ctx.createBuffer(1,len,ctx.sampleRate),data=b.getChannelData(0);
  let seed=1612554,smooth=0;
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**31-1};
  for(let i=0;i<len;i++){
    const t=i/ctx.sampleRate,x=Math.PI*2*t,n=noise();
    smooth=.982*smooth+.018*n;
    const wave=f=>Math.sin(x*f),pulse=.55+.45*wave(1);
    let value=0;
    if(family==="fire")value=.23*smooth+.055*wave(45)*pulse+.014*n*(Math.max(0,wave(4))**9);
    else if(family==="abyss")value=.075*wave(44)*pulse+.035*wave(67)+.035*wave(81);
    else if(family==="space")value=.055*Math.sin(x*106+.7*wave(1))+.035*wave(159)*pulse;
    else if(family==="ice")value=.026*wave(523)*pulse+.019*wave(783)+.08*smooth;
    else if(family==="electric")value=.05*wave(109)*pulse+.021*wave(219)+.012*n*(Math.abs(wave(6))**4);
    else if(family==="gold")value=.035*wave(392)*pulse+.025*wave(588)+.012*wave(785);
    else value=.04*wave(146)+.035*wave(220)+.015*wave(292)*pulse;
    // Gentle edge envelopes remove discontinuity from the noise state.
    data[i]=value*Math.min(1,t/.07,(2-t)/.07);
  }
  sustainBuffers.set(family,b);return b;
}
function stopSustain(v) {
  try{release(v,.20)}catch{}
}
function silenceCurseSustain() {
  for(const v of sustainVoices.values())stopSustain(v);
  sustainVoices.clear();
}
export function setCurseSustain(rows=[]) {
  if(defeat||!rows.length||!enabled||document.hidden||scene==="hall"||!levels.master||!levels.spells){silenceCurseSustain();return;}
  if(!ctx)wake();if(!ctx||ctx.state!=="running")return;
  const candidates=new Map();
  for(const row of rows){
    const family=sustainFamily[row.spell];if(!family)continue;
    const [distance,pan]=perspective(row.pos,row.ally);
    if(row.ally&&!juiceSettings().allies || distance<.06)continue;
    const weight=distance*(row.ally?.92:1.08);
    if((candidates.get(family)?.weight??-1)<weight)candidates.set(family,{weight,distance,pan});
  }
  const wanted=new Map([...candidates].sort((a,b)=>b[1].weight-a[1].weight).slice(0,3));
  for(const [family,v] of sustainVoices)if(!wanted.has(family)){sustainVoices.delete(family);stopSustain(v);}
  for(const [family,row] of wanted){
    const target=(spellBuffer?.092:.14)*row.distance;
    const previous=sustainVoices.get(family);
    if(previous){
      if(Math.abs(previous.target-target)>.006){previous.target=target;previous.gain.gain.setTargetAtTime(target,ctx.currentTime,.12);}
      previous.panNode?.pan.setTargetAtTime(row.pan,ctx.currentTime,.12);
      continue;
    }
    const v=route(spellBuffer||sustainBuffer(family),"spells",row.pan || .00001);
    const [begin,duration]=spellBank["bed-"+family];
    if(spellBuffer){v.src.loopStart=begin;v.src.loopEnd=begin+duration;}
    v.src.loop=true;v.target=target;
    v.gain.gain.setValueAtTime(0,ctx.currentTime);
    v.gain.gain.linearRampToValueAtTime(target,ctx.currentTime+.25);
    sustainVoices.set(family,v);v.src.start(0,spellBuffer?begin:0);
  }
}
