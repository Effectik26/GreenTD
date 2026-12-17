import { heights } from "./amethyst-pad-heights.mjs";
import { GLTFLoader } from "./GLTFLoader.js";
import { Group } from "./three.js";
import { mountAmethystLighting } from "./amethyst-lighting.mjs";

const loader = new GLTFLoader();
const terrainFile = "./amethyst-map.glb";
const padsFile = "./amethyst-pads.glb";
let request, atmosphere, atmosphereParent;
const marker = "AmethystPass";

export const seatHeight = (slot) => heights[slot] ?? .154;

function load() {
  if (request) return request;
  request = Promise.all([loader.loadAsync(terrainFile), loader.loadAsync(padsFile)])
    .then(([terrain,pads]) => {
      terrain.scene.traverse(o => {
        if (o.isMesh) { o.castShadow = o.userData.castShadow === true; o.receiveShadow = true; }
      });
      pads.scene.traverse(o => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
      return [terrain.scene,pads.scene];
    })
    .catch(err => { request = null; throw err; });
  return request;
}
let warmed = false;
export function prepareAmethystMap() {
  if (!warmed) {
    warmed = true;
    load().catch(() => {});  // Match installation is allowed one retry.
  }
}
export function resetAmethystMap(base) {
  delete base.userData.amethystTicket;
  delete document.documentElement.dataset.amethystScene;
  document.querySelector(".amethystLoadError")?.remove();
}
export function placeMap(base, onReady) {
  const identity = {};
  base.userData.amethystTicket = identity;
  document.documentElement.dataset.amethystScene = "loading";
  load().then(([terrain,pads]) => {
    if (base.userData.amethystTicket !== identity) return;
    const group = new Group();
    group.name = marker;
    group.add(terrain.clone(true),pads.clone(true));
    base.add(group);
    document.documentElement.dataset.amethystScene = "ready";
    onReady?.();
  }).catch(err => {
    if (base.userData.amethystTicket !== identity) return;
    document.documentElement.dataset.amethystScene = "failed";
    console.error("Amethyst Pass map assets failed", err);
    const note = document.createElement("aside");
    note.className = "amethystLoadError";
    note.style.cssText = "position:fixed;z-index:5;left:50%;top:5rem;transform:translateX(-50%);background:#26182c;color:#fff1d7;padding:.5rem 1rem;border:1px solid #a578ae;pointer-events:none";
    note.textContent = "Не загрузилась карта «Аметистовый перевал». Распакуйте архив игры полностью.";
    document.querySelector(".amethystLoadError")?.remove();
    document.body.append(note);
  });
}
export function updateAmethystAtmosphere(parent, enabled, time, quality) {
  if (!enabled) {
    if (atmosphereParent) {
      atmosphere.dispose();
      atmosphere = null;
      atmosphereParent = null;
    }
    return;
  }
  if (!atmosphere) {
    atmosphere = mountAmethystLighting(parent,{quality});
    atmosphereParent = parent;
  }
  atmosphere.update(time, quality);
}
