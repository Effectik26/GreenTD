import { applyDeathMaterial } from "./combat-death-tint.mjs";
// The seven approved boss models. Veyron remains in eclipse.mjs.
import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { clone } from "./SkeletonUtils.js";
import { illuminate } from "./dusk.mjs";
import { prepareHeartActorLighting } from "./heart-actor-light.mjs";
import { abyssRoster, possessedLow } from "./abyss-roster.mjs";

export const bossModelKinds = Object.freeze([9, 10, 11, 12, 13, 14, 16]);
const abyssArt = new Map([...Object.values(abyssRoster),possessedLow].map(skin => [skin.model,skin]));
const revised = new Set([...bossModelKinds, ...abyssArt.keys()]);
const aliases = {
  idle: ["idle", "float"],
  walk: ["walk", "float", "run", "idle"],
  run: ["run", "walk", "float", "idle"],
  fly: ["float", "fly", "walk", "idle"],
  attack: ["attack", "idle"],
  cast: ["cast", "ash_burst", "eruption", "storm", "eclipse", "gold_aura", "attack", "idle"],
  hit: ["hit", "idle"],
  stun: ["stun", "idle", "float"],
  spawn: ["spawn", "idle"],
  death: ["death", "fall", "idle"],
};
const isPossessed = kind => kind === abyssRoster.possessed.model || kind === possessedLow.model;
const kindPool = kind => isPossessed(kind) ? 18 : 4;
const oneShot = new Set(["spawn", "attack", "hit", "cast", "death"]);
const flight = new Set([12, 14]);
const phase = (v, length) => Math.max(0, Math.min(1, v / length));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function resolveBossClip(kind, state, clips) {
  if (!revised.has(kind)) return null;
  return (aliases[state] || aliases.idle).find((name) => clips.has(name)) || null;
}

export function bossMotion(kind, {
  bornAge = Infinity,
  castAge = Infinity,
  attackAge = null,
  hurtAge = Infinity,
  stunned = false,
  slow = false,
  speed = 0,
} = {}) {
  if (!revised.has(kind)) return null;
  if (stunned) return { clip: "stun", rate: 0.20, phase: null };
  if (bornAge >= 0 && bornAge < 0.79)
    return { clip: "spawn", rate: 0, phase: phase(bornAge, 0.79) };
  if (castAge >= 0 && castAge < 0.82)
    return { clip: "cast", rate: 0, phase: phase(castAge, 0.82) };
  if (attackAge != null)
    return { clip: "attack", rate: 0, phase: phase(attackAge, 0.65) };
  if (hurtAge >= 0 && hurtAge < 0.33)
    return { clip: "hit", rate: 0, phase: phase(hurtAge, 0.33) };
  return { clip: flight.has(kind) ? "fly" : kind === 11 && speed > 3.6 ? "run" : "walk",
    rate: slow ? 0.62 : 1, phase: null };
}

// B0's previous sprite hovered; the replacement has a planted walk cycle.
export const bossPositionY = (kind, legacyY) => kind === 9 ? legacyY - 0.29 : legacyY;

export function bossAssetPath(kind) {
  return abyssArt.get(kind)?.path ?? (revised.has(kind) ? "./boss-models/boss-" + (kind - 9) + ".glb" : null);
}

export function createBossStage(load, report = (k, e) => console.error("VOIDWARD approved boss model unavailable", k, e)) {
  const loaded = new Map(), jobs = new Map(), active = new Map(), free = new Map(), failed = new Set();
  const stageLit = (shader) => illuminate(shader);
  let parent, dt = 0, gen = 0;

  function request(kind) {
    const url = bossAssetPath(kind);
    if (!url) return Promise.resolve(false);
    if (!jobs.has(kind)) {
      const pending = Promise.resolve().then(() => load(url)).then((asset) => {
        const clips = new Set(asset.animations.map((a) => a.name));
        // Malformed exports are explicit asset errors, never substituted with obsolete art.
        if (!asset.scene || !clips.has("idle") || !clips.has("death") || !clips.has("attack"))
          throw new Error("Boss model lacks mandatory animations");
        const materials = new Set();
        asset.scene.traverse((o) => {
          if (!o.isMesh) return;
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
        });
        if (!materials.size) throw new Error("Boss model has no meshes");
        for (const material of materials) {
          if (material.isMeshStandardMaterial) material.onBeforeCompile = stageLit;
        }
        // The fill is scoped by the Heart night cycle; authored palettes,
        // normal maps, spell emissives, and every other map remain intact.
        prepareHeartActorLighting(asset.scene,false,true);
        loaded.set(kind, asset);
        return true;
      }).catch((e) => {
        failed.add(kind);
        report(kind, e);
        return false;
      });
      jobs.set(kind, pending);
    }
    return jobs.get(kind);
  }

  function begin(nextParent, delta) {
    parent = nextParent;
    dt = Math.max(0, Math.min(0.12, delta || 0));
    gen++;
  }

  function release(key, p, keep = true) {
    active.delete(key);
    p.wrapper.removeFromParent();
    p.mixer.stopAllAction();
    p.action = null;
    p.state = null;
    p.direction = null;
    for(const {o,original} of p.fade||[]){o.material=original;o.castShadow=true;}
    const bin = free.get(p.kind) || [];
    if (keep && bin.length < kindPool(p.kind)) {
      free.set(p.kind, bin);
      bin.push(p);
    } else {
      p.mixer.uncacheRoot(p.model);
      p.model.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
      });
      for (const x of p.fade || []) for (const m of x.fading) m.dispose();
    }
  }

  function end() {
    for (const [key, p] of active) if (p.gen !== gen) release(key, p);
  }

  function reset() {
    for (const [key, p] of active) release(key, p);
  }

  function create(kind) {
    return free.get(kind)?.pop() || make(kind);
  }

  function make(kind) {
    const asset = loaded.get(kind), model = clone(asset.scene), wrapper = new T.Group();
    wrapper.name = abyssArt.get(kind)?.name ?? ("GreenTD Boss " + (kind - 9));
    wrapper.add(model);
    const mixer = new T.AnimationMixer(model);
    const actions = new Map(asset.animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
    model.traverse((o) => {
      if (!o.isMesh) return;
      // Animated rigid parts (e.g. wings) have bounds that can change substantially between poses.
      o.frustumCulled = abyssArt.has(kind);
      if (o.frustumCulled && o.isSkinnedMesh)
        o.boundingSphere = new T.Sphere(new T.Vector3(0, 1.2, 0), 3.4);
      o.castShadow = o.receiveShadow = true;
      if(o.isSkinnedMesh&&!o.skeleton.boneTexture)o.skeleton.computeBoneTexture();
    });
    const back = new T.Object3D();
    back.name = "BonusSatchelAnchor";
    back.position.set(0, 0.98, 0.03);
    wrapper.add(back);
    return { kind, wrapper, model, mixer, actions, back };
  }

  const warmJobs=new Map(), compiled=new WeakMap();
  function warm(kind,minimum=1) {
    minimum=Math.min(kindPool(kind),Math.max(1,minimum|0));
    let job=warmJobs.get(kind);
    if(job){job.minimum=Math.max(job.minimum,minimum);return job.promise;}
    job={minimum};
    warmJobs.set(kind,job);
    job.promise=(async()=>{
      if(!await request(kind))return;
      const bin=free.get(kind)||[];free.set(kind,bin);
      while(bin.length<job.minimum){
        await new Promise(resolve=>setTimeout(resolve,0));
        if(bin.length<job.minimum)bin.push(make(kind));
      }
    })().finally(()=>warmJobs.delete(kind));
    return job.promise;
  }
  async function preparePrograms(renderer,camera,scene,kind) {
    if(!loaded.has(kind))return;
    let done=compiled.get(renderer);
    if(!done)compiled.set(renderer,done=new Set());
    if(done.has(kind))return;
    done.add(kind);
    try{await renderer.compileAsync(loaded.get(kind).scene,camera,scene);}
    catch(e){done.delete(kind);console.warn("VOIDWARD boss shader prewarm",kind,e);}
  }

  function opacityFor(p, alpha, deathTint=null) {
    const independent=alpha<1||!!deathTint;
    if (independent && !p.fade) {
      p.fade = [];
      p.model.traverse((o) => {
        if (!o.isMesh) return;
        const original = o.material;
        const fading = (Array.isArray(original) ? original : [original]).map((base) => {
          const m = base.clone();
          m.onBeforeCompile = base.onBeforeCompile;
          m.customProgramCacheKey = base.customProgramCacheKey;
          m.transparent = true;
          m.depthWrite = false;
          m.forceSinglePass = true;
          return m;
        });
        p.fade.push({o, original, fading});
      });
    }
    for (const {o, original, fading} of p.fade || []) {
      for (let i = 0; i < fading.length; i++){
        const base=Array.isArray(original)?original[i]:original;
        fading[i].opacity = alpha*base.opacity;
        if(deathTint||p.tintActive)applyDeathMaterial(base,fading[i],deathTint);
      }
      o.material = !independent ? original : Array.isArray(original) ? fading : fading[0];
      o.castShadow = alpha > 0.42;
    }
    p.tintActive=!!deathTint;
  }

  function draw(key, kind, x, y, z, yaw, scale, motion, opacity = 1, deathTint=null) {
    if (!revised.has(kind)) return false;
    const old = active.get(key);
    // Do not create a body when the corresponding live model has never rendered.
    // Never switch away from the live LOD while a body is falling.
    if (motion.clip === "death" && old && isPossessed(old.kind) && isPossessed(kind)) kind=old.kind;
    if (motion.clip === "death" && key !== "book" && (!old || old.kind !== kind)) return false;
    if (!loaded.has(kind)) {
      request(kind);
      if (old && isPossessed(old.kind) && isPossessed(kind)) kind=old.kind;
      else if (isPossessed(kind)) {
        const other=kind===possessedLow.model ? abyssRoster.possessed.model : possessedLow.model;
        if (loaded.has(other)) kind=other;
        else return false;
      } else return false;
    }
    let p = old, cycle=null, heading=null;
    if (p && p.kind !== kind) {
      if (isPossessed(kind) && isPossessed(p.kind)) {
        heading=p.direction;
        if (p.state===motion.clip && p.action?.getClip().duration) cycle=p.action.time/p.action.getClip().duration;
      }
      release(key, p);
      p = null;
    }
    if (!p) {
      p = create(kind);
      p.direction=heading;
      parent.add(p.wrapper);
      active.set(key, p);
    } else if (p.wrapper.parent !== parent) parent.add(p.wrapper);
    p.gen = gen;

    const target = resolveBossClip(kind, motion.clip, p.actions);
    const action = p.actions.get(target);
    if (action !== p.action || motion.clip !== p.state) {
      const previous = p.action;
      action.reset().play();
      if (cycle != null && motion.phase == null) action.time=cycle*action.getClip().duration;
      const once = oneShot.has(motion.clip) && target !== "idle";
      action.setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity);
      action.clampWhenFinished = once;
      if (previous && previous !== action) {
        const fade = motion.clip === "hit" ? 0.063 : motion.clip === "death" ? 0.09 : 0.12;
        previous.fadeOut(fade);
        action.fadeIn(fade);
      }
      p.action = action;
      p.state = motion.clip;
    }
    const duration = action.getClip().duration;
    if (motion.phase != null || motion.age != null) {
      action.time = (motion.phase!=null ? clamp(motion.phase, 0, 0.99999)*duration : motion.age % duration);
      action.timeScale = 0;
    } else action.timeScale = motion.rate ?? 1;
    p.mixer.update(dt);
    p.wrapper.position.set(x, y, z);
    if (p.direction == null || key === "book") p.direction = yaw;
    if (motion.clip !== "death")
      p.direction += Math.atan2(Math.sin(yaw - p.direction), Math.cos(yaw - p.direction)) * (1 - Math.exp(-14 * dt));
    p.wrapper.rotation.y = p.direction;
    if(key==="book"){
      p.wrapper.userData.previewClip=target;
      p.wrapper.userData.previewTime=action.time;
    }
    p.wrapper.scale.setScalar(scale);
    opacityFor(p, clamp(opacity, 0, 1),deathTint);
    return true;
  }

  function matrix(key) {
    const p = active.get(key);
    if (!p || p.gen !== gen) return;
    p.back.updateWorldMatrix(true, false);
    return p.back.matrixWorld;
  }

  return { begin, end, reset, request, warm, preparePrograms, draw, matrix, status:kind=>loaded.has(kind)?"ready":failed.has(kind)?"failed":"pending" };
}

const loader = new GLTFLoader();
export const bossStage = createBossStage((url) => loader.loadAsync(url));
