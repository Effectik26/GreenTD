import { applyDeathMaterial } from "./combat-death-tint.mjs";
import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { clone } from "./SkeletonUtils.js";
import { RGBELoader } from "./RGBELoader.js";
const meshes = new Map(),
  jobs = new Map(),
  active = new Map(),
  free = new Map(), failed = new Set();
import { illuminate } from "./dusk.mjs";
import { prepareHeartActorLighting } from "./heart-actor-light.mjs";
const loader = new GLTFLoader();
const newNPCKinds = /^([0-8])b?$/;
const requiredNPCClips = ["idle", "walk", "run", "fly", "attack", "hit", "cast", "stun", "death"];
// Keep only the approved Amethyst character family. Alternate LOD is the
// same sculpt, not an earlier actor generation. Casino actors are supplied
// by the Heart-specific animated scene.
function loadActorAsset(id) {
  if (!newNPCKinds.test(id)) return Promise.reject(new Error("Unsupported actor art " + id));
  return loader.loadAsync("./npc-" + id + ".glb").then((asset) => {
    const names = new Set(asset.animations.map((clip) => clip.name));
    if (!requiredNPCClips.every((clip) => names.has(clip))) throw new Error("Incomplete amethyst NPC rig");
    asset.amethyst = true;
    return asset;
  });
}
const alternateLOD = id => newNPCKinds.test(id) ? id.endsWith("b") ? id.slice(0,-1) : id+"b" : null;
export const npcAssetStatus = id => meshes.has(String(id)) ? "ready" : failed.has(String(id)) ? "failed" : jobs.has(String(id)) ? "requested" : "unrequested";
let group,
  clock,
  delta,
  q,
  wide,
  gen = 0;
function request(id) {
  if (!jobs.has(id))
    jobs.set(
      id,
      loadActorAsset(id).then((g) => {
        g.scene.traverse((o) => {
          if (!o.isSkinnedMesh) return;
          o.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2.48);
          o.frustumCulled = true;
          o.castShadow = o.receiveShadow = true;
            // Blender cannot encode vertex-color-driven emission in standard glTF.
            // The exporter emitted a constant white glow over the entire creature.
            o.material.emissive.setHex(0);
            o.material.emissiveIntensity = 0;
            o.material.transparent = false;
            o.material.depthTest = true;
            o.material.depthWrite = true;
            o.material.opacity = 1;
            o.material.onBeforeCompile = (shader) => {
              illuminate(shader);
              // Select saturated crystals or wisps; keep skin, armor, and seams opaque.
              shader.fragmentShader = shader.fragmentShader.replace(
                "#include <emissivemap_fragment>",
                `#include <emissivemap_fragment>
                vec3 palette = diffuseColor.rgb;
                float violet = smoothstep(0.12, 0.38, palette.b - palette.g)
                             * smoothstep(0.16, 0.46, palette.b);
                float cyan = smoothstep(0.12, 0.38, palette.b - palette.r)
                           * smoothstep(0.26, 0.60, palette.g);
                totalEmissiveRadiance += palette * (0.16 * max(violet, cyan));`,
              );
            };
            // A distinct key preserves authored sculpt-specific emission.
            o.material.customProgramCacheKey = () => "amethyst-npc-vertex-emission-v1";
        });
        // Preserve vertex-color sculpt emission and torch pass; add the
        // Heart-only fill to shared opaque character materials once per asset.
        prepareHeartActorLighting(g.scene);
        meshes.set(id, g);
        return true;
      }).catch(error=>{
        failed.add(id);
        console.error("VOIDWARD approved actor asset unavailable",id,error);
        return false;
      }),
    );
  return jobs.get(id);
}
export function loadSky(scene, refresh) {
  new RGBELoader().load("./light.hdr", (t) => {
    t.mapping = T.EquirectangularReflectionMapping;
    scene.environment = t;
    scene.environmentIntensity = 0.29;
    refresh();
  });
}
export function openStage(parent, t, dt, quality, zoom) {
  group = parent;
  clock = t;
  delta = dt;
  q = quality;
  wide = zoom;
  gen++;
}
// Reuse the expensive cloned skeleton + bound animation tracks between
// waves. Warm a few actors off the render callback, prioritising the next
// wave's kinds. The bounded free pool excludes live actors.
const POOL_PER_LOD = 24, POOL_TOTAL = 144;
const warmJobs = new Map();
const yieldTask = () => new Promise(resolve => setTimeout(resolve, 0));
let created = 0, cold = 0;
function makeActor(id) {
  const asset = meshes.get(id), root = clone(asset.scene),
    mix = new T.AnimationMixer(root);
  root.traverse(m => {
    if (!m.isSkinnedMesh) return;
    m.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2.48);
    // A bone texture is otherwise first allocated synchronously at draw.
    if (!m.skeleton.boneTexture) m.skeleton.computeBoneTexture();
  });
  created++;
  return { root, mix, id, amethyst: !!asset.amethyst,
    actions: Object.fromEntries(asset.animations.map(a => [a.name, mix.clipAction(a)])) };
}
function disposeActor(p) {
  p.mix.uncacheRoot(p.root);
  p.root.traverse(m => m.skeleton?.dispose());
  p.fade?.forEach(f => f.mat.dispose());
}
function binFor(id) {
  const bin = free.get(id) || [];
  // Insertion order is recency: warm and active types retain priority.
  free.delete(id); free.set(id, bin);
  return bin;
}
function totalFree() {
  let n = 0;
  for (const bin of free.values()) n += bin.length;
  return n;
}
function roomFor(id) {
  if (totalFree() < POOL_TOTAL) return true;
  for (const [other, bin] of free)
    if (other !== id && bin.length > 2) {
      disposeActor(bin.shift()); return true;
    }
  return false;
}
function release(key, p) {
  active.delete(key);
  p.root.removeFromParent();
  p.mix.stopAllAction();
  p.anim = null; p.facing = null;
  if (p.fade) for (const {o, original} of p.fade) {
    o.material = original; o.castShadow = true;
  }
  const bin = binFor(p.id);
  if (bin.length < POOL_PER_LOD && roomFor(p.id)) bin.push(p);
  else disposeActor(p);
}
async function warmId(id, minimum) {
  let job = warmJobs.get(id);
  if (job) { job.minimum = Math.max(job.minimum, minimum); return job.promise; }
  job = {minimum};
  warmJobs.set(id, job);
  job.promise = (async () => {
    if (!await request(id)) return;
    const bin = binFor(id);
    while (bin.length < job.minimum) {
      // Yield before every clone. No clone batch inside an animation frame.
      await yieldTask();
      if (bin.length >= job.minimum || !roomFor(id)) break;
      bin.push(makeActor(id));
    }
  })().finally(() => warmJobs.delete(id));
  return job.promise;
}
export async function warmNPCInstances(kinds, minimum=2) {
  minimum = Math.min(POOL_PER_LOD, Math.max(1, minimum|0));
  for (const k of kinds) {
    if (!Number.isInteger(k) || k<0 || k>8) continue;
    // Sequential LODs avoid several expensive clones in a single task.
    await warmId(String(k), minimum);
    await warmId(k+"b", minimum);
  }
}
export function npcPoolStats() {
  return {created,cold,free:totalFree(),active:active.size,
    byId:Object.fromEntries([...free].map(([id,bin])=>[id,bin.length]))};
}
export function resetNPCStage() {
  for (const [key,p] of active) release(key,p);
}
const compiled = new WeakMap();
export async function prepareNPCPrograms(renderer,camera,scene,kinds) {
  let done=compiled.get(renderer);
  if(!done)compiled.set(renderer,done=new Set());
  for (const k of kinds) for (const id of [String(k), k+"b"]) {
    if (done.has(id) || !meshes.has(id)) continue;
    done.add(id);
    try { await renderer.compileAsync(meshes.get(id).scene,camera,scene); }
    catch(e) { done.delete(id); console.warn("VOIDWARD NPC shader prewarm",id,e); }
    await yieldTask();
  }
}
export function endStage() {
  for (const [key, p] of active) if (p.gen !== gen) release(key, p);
}
// Update just the ancestors of this attachment before the renderer runs.
export function spineMatrix(key) {
  const p = active.get(key);
  if (!p || p.gen !== gen) return;
  const spine = (p.spine ??= p.root.getObjectByName("Spine"));
  spine?.updateWorldMatrix(true, false);
  return spine?.matrixWorld;
}
export function actor(
  key,
  k,
  x,
  y,
  z,
  angle,
  scale,
  clip,
  rate = 1,
  phase = null,
  opacity = 1,
  deathTint = null,
) {
  // A falling battlefield actor retains its LOD. Atlas uses a shared book
  // key across selections, so retaining the previous book ID is incorrect.
  let id = (key !== "book" && clip === "death" && active.get(key)?.id) ||
        "" + k + (wide < 1.65 || (q === 0 && wide < 3.1) ? "b" : "");
  if (!meshes.has(id)) {
    if (!newNPCKinds.test(id)) return false;
    request(id);
    const a = alternateLOD(id);
    // Use the equivalent modern LOD until the preferred one is decoded.
    if (a && meshes.has(a)) id=a;
    else {
      if(a)request(a);
      return false;
    }
  }
  let p = active.get(key);
  let carry, heading;
  if (p && p.id !== id) {
    if (p.anim === p.actions[clip])
      carry = p.anim.time / p.anim.getClip().duration;
    heading = p.facing;
    release(key, p);
    p = null;
  }
  if (!p) {
    p = binFor(id).pop();
    if (!p) { cold++; p=makeActor(id); }
    p.facing = heading;
    group.add(p.root);
    active.set(key, p);
  }
  p.gen = gen;
  // Only a fading or elementally tinted body needs an independent material. Textures stay shared.
  const independent=opacity<1||!!deathTint;
  if (independent && !p.fade) {
    p.fade = [];
    p.root.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const original = o.material,
        mat = original.clone();
      mat.transparent = true;
      mat.onBeforeCompile = original.onBeforeCompile;
      mat.customProgramCacheKey = original.customProgramCacheKey;
      if (p.amethyst) {
        mat.transparent = false;
        mat.alphaHash = true;
      } else mat.forceSinglePass = true;
      p.fade.push({ o, original, mat });
    });
  }
  if (p.fade)
    for (const { o, original, mat } of p.fade) {
      mat.opacity = opacity;
      if(deathTint||p.tintActive)applyDeathMaterial(original,mat,deathTint);
      o.material = independent ? mat : original;
      o.castShadow = opacity > 0.42;
    }
  p.tintActive=!!deathTint;
  const a = p.actions[clip];
  if (p.anim !== a) {
    a.reset().play();
    if (carry != null) a.time = carry * a.getClip().duration;
    if (clip === "death" || clip === "hit") {
      a.setLoop(T.LoopOnce, 1);
      a.clampWhenFinished = true;
    }
    if (p.anim) {
      const fade = clip === "hit" || p.anim === p.actions.hit ? 0.074 : 0.158;
      p.anim.fadeOut(fade);
      a.fadeIn(fade);
    } else if (clip !== "death" && carry == null)
      a.time = ((Number(key) || 0) * 0.137) % a.getClip().duration;
    p.anim = a;
  }
  if (phase !== null)
    a.time =
      (clip === "death")
        ? Math.min(0.99999, phase) * a.getClip().duration
        : phase;
  a.timeScale = rate;
  p.mix.update(delta);
  p.root.position.set(x, y, z);
  if (p.facing == null || key === "book") p.facing = angle;
  if (clip !== "death")
    p.facing +=
      Math.atan2(Math.sin(angle - p.facing), Math.cos(angle - p.facing)) *
      (1 - Math.exp(-14 * delta));
  p.root.rotation.y = p.facing;
  p.root.scale.setScalar(scale);
  return true;
}
export async function preload(list = Array.from({length:9},(_,i)=>i)) {
  const done=[];
  for (const k of list) {
    if (!Number.isInteger(k)||k<0||k>8) continue;
    const id=String(k), statuses=await Promise.all([request(id),request(id+"b")]);
    done.push({kind:k,high:statuses[0],low:statuses[1]});
  }
  return done;
}
