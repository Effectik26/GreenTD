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
function release(key, p) {
  active.delete(key);
  p.root.removeFromParent();
  const bin = free.get(p.id) || [];
  free.set(p.id, bin);
  if (bin.length < 10) {
    p.mix.stopAllAction();
    p.anim = null;
    p.facing = null;
    bin.push(p);
  } else {
    p.root.traverse((m) => m.skeleton?.dispose());
    p.fade?.forEach((f) => f.mat.dispose());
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
  let id = (clip === "death" && active.get(key)?.id) ||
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
    p = free.get(id)?.pop();
    if (!p) {
      const asset = meshes.get(id),
        root = clone(asset.scene),
        mix = new T.AnimationMixer(root);
      root.traverse((m) => {
        if (m.isSkinnedMesh)
          m.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2.48);
      });
      p = {
        root,
        mix,
        id,
        amethyst: !!asset.amethyst,
        actions: Object.fromEntries(
          asset.animations.map((a) => [a.name, mix.clipAction(a)]),
        ),
      };
    }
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
