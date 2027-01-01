import {isHeartFamily,isNewHeart,heartFooting} from "./heart-family-maps.mjs";
import {eyeHeight} from "./star-eye.mjs";
import {falconHeight} from "./falcon.mjs";
import {starShot,starHit,falconShot,falconHit} from "./star-shot.mjs";
import {solarSignals,solarAuraOpacity} from "./solar.mjs";
import {perks as solarPerks} from "./progression.mjs";
import {wingHeight,wingFX} from "./wing.mjs";
import {spireHeight,spireFX} from "./thunder.mjs";
import {winterHeight,winterFX} from "./winter.mjs";
import {muzzle,siegeFX} from "./mortar.mjs";
import {minePaid} from "./gold-vein.mjs";
import { chaosStage, loadCitadel } from "./chaos-model.mjs";
import { chaosEffects, previewAttack } from "./chaos-fx.mjs";
import { THRONE_BREAK } from "./throne-motion.mjs";
import { heartCollapse,abyssBearing } from "./heart-finale.mjs";
import { updateCombatJuiceVfx,resetCombatJuiceVfx,combatKillFor,combatHitFor,deathTint,pruneCombatCorpses,
  drawCombatJuiceVfx,drawCombatUnitHit,drawCombatShotFX,combatShake,combatLightPulse } from "./combat-juice-vfx.mjs";
import { renderCombatJuice,resetCombatJuice } from "./combat-juice-ui.mjs";
import { updateCombatJuiceAudio,resetCombatJuiceAudio } from "./curse-juice-audio.mjs";
import { juiceSettings } from "./combat-juice-settings.mjs";
import {createSpellStage} from "./spell-stage.mjs";
import { createCurseFxPool, beginCurseFx, endCurseFx, prewarmCurseFx, createCurseFrameBudget } from "./curse-fx-pool.mjs";
import { drawCurseEffects, drawCurseUnit, labelCurseEffects, resetCurseEffects, curseAtmosphereVisual, curseDetail, setCurseDetail } from "./curse-effects.mjs";
import { drawBossEffects, drawBossStatus, labelBossEffects, resetBossEffects } from "./boss-effects.mjs";
import { merchantSite, activeMerchant, createMerchantStage } from "./merchant-scene.mjs";
import { abyssAppearance, abyssRoster, possessedLow } from "./abyss-roster.mjs";
import { createAbyssVisualStage } from "./abyss-visuals.mjs";
import { createPlotArt } from "./plot-art.mjs";let builtTowerY=.014,builtTowerShadowY=.029;
import { syncSouthThrone } from "./south-throne.mjs";
import { createFinaleClock, finaleDuration, finalePresentation } from "./finale-clock.mjs";
import { guardianActive, displayThroneHp, RESILIENCE_RULES } from "./talent-resilience.mjs";
import { openTowerStage, closeTowerStage, resetTowerStage, readyTower, drawTower, artRevision, prepareTowerGeometry, prepareTowerPrograms, towerGeometryReady } from "./imported-towers.mjs";
import { sphinxAura } from "./aurum.mjs";
import { bossModelKinds, bossMotion, bossPositionY, bossStage } from "./boss-cast.mjs";
import { preparingBoss } from "./sky.mjs";
import { visual } from "./tuning.mjs";
import { loadWarden, warden, hideWardens, resetWardens, previewWarden } from "./eclipse.mjs";
import { finalTiming, pattern } from "./waves.mjs";
import { setHeartActorLighting } from "./heart-actor-light.mjs";
import { weatherAt } from "./heart-weather.mjs";
import { daylight, lightState, wind } from "./dusk.mjs";
import { composition } from "./lighting.mjs";
import { terrainCache } from "./biome.mjs";
import {
  spineMatrix,
  actor,
  openStage,
  endStage,
  loadSky,
  warmNPCInstances, prepareNPCPrograms, resetNPCStage,
} from "./cast.mjs";
import {alchemyEffects,kettleHeight} from "./cauldron.mjs";
import { dim } from "./forge.mjs";
import { getLanguage } from "./i18n.mjs";
import { isOpen, landPrice } from "./data.mjs";
import { renderOverlays, resetOverlays } from "./overlays.mjs";
import { detector, auras } from "./auras.mjs";
import { combatStats } from "./modifiers.mjs";
import * as T from "./three.js";
import {
  layouts as fields,
  isSquad,
  owner,
  towers,
  point,
  wallPosition,
  distance,
  flight,
} from "./data.mjs";
import {
  PI,
  TAU,
  sin,
  cos,
  shine,
  brass,
  gold,
  ink,
  iron,
  silver,
  ivory,
  wood,
  bark,
  teal,
  lanes,
  joint,
  attached,
  contour,
  radial,
  box,
  rock,
  orb,
  gem,
  drum,
  spike,
  ring,
  rim,
  beam,
  fang,
  bar,
  bevel,
  taper,
  jewel,
  leaf,
  glow,
  lathe,
  shadow,
  batch,
  begin,
  end,
} from "./forge.mjs";
import {
  fortress,
  selectField,
  landscape,
  plots,
  objects,
  ambience,
} from "./world.mjs";
import { foot, tower, heights } from "./towers.mjs";
import { bossId, kind, size, flyHeight, auraColors } from "./creatures.mjs";
import { listenAt, cue, cueAbyssOpen } from "./sound.mjs";
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-20, 20, 15, -15, 0.1, 160);
const r = new T.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
document.body.prepend(r.domElement);
r.toneMapping = T.ACESFilmicToneMapping;
r.toneMappingExposure = visual.exposure;
const gl = r.getContext(),
  debug = gl.getExtension("WEBGL_debug_renderer_info");
const gpuName = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : "WebGL";
const soft = /swiftshader|llvmpipe|software rasterizer|basic render driver|\bwarp\b/i.test(gpuName);
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;

const sun = new T.DirectionalLight(0xffeac5, 2.36),
  back = new T.DirectionalLight(0x80e6ff, 0.48);
back.position.set(4, 6, -9);
sun.position.set(-15, 24, 10);
sun.castShadow = true;
let quality = [0, 1, 2, 3].includes(+localStorage.valeQuality)
  ? +localStorage.valeQuality
  : soft
    ? 1
    : 2;
export function qualityPicker() {
  return (
    '<label class="graphics">Графика　<select id="graphics">' +
    ["Низкое", "Среднее", "Высокое", "Ультра"]
      .map(
        (v, j) =>
          `<option value="${j}" ${quality === j ? "selected" : ""}>${v}</option>`,
      )
      .join("") +
    "</select></label>"
  );
}
function applyQuality() {
  r.shadowMap.enabled = quality > 0;
  r.setPixelRatio(
    [
      0.77,
      1,
      Math.min(1.4, Math.max(1, devicePixelRatio)),
      Math.min(1.75, Math.max(1.18, devicePixelRatio)),
    ][quality],
  );
  sun.shadow.mapSize.setScalar([512, 1024, 2048, 4096][quality]);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  r.shadowMap.needsUpdate = true;
}
applyQuality();
function heartAA(){if(!soft&&isHeartFamily(mapName)&&quality>=2)r.setPixelRatio(Math.min(quality===3?1.6:1.3,Math.max(devicePixelRatio,quality===3?1.5:1.2)));}
export function changeQuality(j) {
  quality = j;
  localStorage.valeQuality = j;
  prevView = "";
  applyQuality();heartAA();
}
sun.shadow.normalBias = 0.031;
sun.shadow.bias = -0.00018;
const hemi = new T.HemisphereLight(0xcbdff5, 0xbda4c7, 1.24);
scene.add(hemi, sun, back);
const mist = new T.Fog(0x273348, 58.9, 88);
const base = new T.Group(),
  actors = new T.Group(),
  moving = batch(actors),
  atlas = batch(base),
  plotArt = createPlotArt(base);
scene.add(base, actors);
import {heartScene} from "./heart-stage.mjs";
const vista=heartScene(base,actors);
import {createHeartFamilyScene} from "./heart-family-stage.mjs";
const familyVista=createHeartFamilyScene(base,actors);
const currentHeartVista=id=>isNewHeart(id)?familyVista:vista;
import {createHeartGateStage} from "./heart-gates.mjs";
const gateStage=createHeartGateStage(actors);
const signals=solarSignals(actors);
const cutters=wingFX(actors);
const stormBolts=spireFX(actors);
const iceStorm=winterFX(actors);
const siege=siegeFX(actors);
const brews=alchemyEffects(actors);
const hearts=chaosStage(actors), attacks=chaosEffects(actors);
const spellStage=createSpellStage(actors);
const curseFxPool=createCurseFxPool(actors), curseFrameBudget=createCurseFrameBudget();
let curseLastFrame=0;
const abyssStage=createAbyssVisualStage(actors,cueAbyssOpen);
const keep = new T.Group(),
  masonry = batch(keep);
actors.add(keep);
let lastFootprint = "";
function structures(s) {
  keep.visible = !!s;
  if (!s) return;
  const rows = Object.values(s.built);
  const detail = quality > 0 && zoom >= visual.closeZoom;
  const stamp =
    s.map + artRevision +
    ":" +
    (s.phase === "lost") +
    ":" +
    Number(detail) +
    ":" +
    rows
      .map((o) =>
        [
          o.uid,
          o.k,
          o.l,
          o.branch,
          o.chaos,
          o.aura,
          o.disabledUntil > s.elapsed,
          ...o.pos,
        ].join("/"),
      )
      .join(";");
  if (lastFootprint === stamp) return;
  lastFootprint = stamp;
  begin(masonry);
  if (s.phase !== "lost") fortress();
  for (const o of rows) {
    if (o.k===3 || o.chaos) loadCitadel("field");
    if (o.chaos || readyTower(o)) continue;
    const build = () =>
      joint(o.pos[0], builtTowerY, o.pos[1], 0, 0, 0, 0.91, () => foot(o, detail));
    if (o.disabledUntil > s.elapsed) dim(build);
    else build();
  }
  end();
}
let baked = false,
  cache,
  sheetScene,
  screenCam,
  prevView = "",
  viewTime = 0;
// Preserve static depth as well as color on software WebGL. Characters may walk behind scenery.
const post = composition(r, scene, cam);
const merchantStage = createMerchantStage(actors);
let prevStatic;
function paint(view, album) {
  const bakedHeart=!album&&isHeartFamily(mapName);
  const heartMap=!album&&isHeartFamily(mapName);
  if (!soft || album) {
    r.autoClear = true;
    r.shadowMap.autoUpdate = true;
    if (!heartMap && quality >= 2 && (!album || album.chaos || (album.tab===0&&(album.k===0||album.k===5||album.k===7||album.k===6||album.k===3||album.k===2||album.k===1||album.k===4||album.k===8))) && gl.getExtension("EXT_color_buffer_float"))
      post(quality);
    else r.render(scene, cam);
    return;
  }
  let w = r.domElement.width,
    h = r.domElement.height;
  if (!cache) {
    cache = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      samples: bakedHeart && quality>0 ? 2 : 0,
      depthTexture: new T.DepthTexture(w, h),
    });
    screenCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    sheetScene = new T.Scene();
    const copy = new T.ShaderMaterial({
      uniforms: {
        tex: { value: cache.texture },
        z: { value: cache.depthTexture },
      },
      vertexShader:
        "varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.0,1.0);}",
      fragmentShader: `uniform sampler2D tex,z; varying vec2 uv0;
 void main(){gl_FragDepth=texture2D(z,uv0).x;gl_FragColor=texture2D(tex,uv0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    });
    sheetScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), copy));
  }
  // Resolve the Cycles pass in display space once. Dynamic actors retain ACES.
  const resolve=sheetScene.children[0].material;
  if(resolve.toneMapped===bakedHeart){resolve.toneMapped=!bakedHeart;resolve.needsUpdate=true;}
  r.shadowMap.autoUpdate = false;
  if (!prevView || view !== prevStatic) {
    prevStatic = view;
    cache.setSize(w, h);
    actors.visible = false;
    r.shadowMap.needsUpdate = true;
    r.setRenderTarget(cache);
    r.autoClear = true;
    r.render(scene, cam);
    r.setRenderTarget(null);
    actors.visible = true;
  }
  base.visible = false;
  r.autoClear = true;
  r.render(sheetScene, screenCam);
  if(bakedHeart&&!soft&&quality>=2)r.shadowMap.needsUpdate=true;
  r.autoClear = false;
  r.render(scene, cam);
  base.visible = true;
}
terrainCache(() => {
  prevView = "";
});
loadSky(scene, () => {
  prevView = "";
});
// The high-quality guardian casting is built from Veyron's loaded mesh.
// Never enter landscape() while that source is still pending: the previous
// failed bake left terrain, forest and props attached, then rebuilt them
// every frame until the mesh arrived. This could leave a blank scene and
// dozens of duplicate draw calls for the rest of the match.
let matchPreload, wardenWarm, wardenState="pending", bakeFailed=false, mapBakeCount=0, firstMapPaint=false;
let towerProgramsReady=true,towerProgramsPending=false,towerWarmEpoch=0;
export function prepareWardenArt() {
  if (!wardenWarm) {
    let timeout;
    wardenWarm=Promise.race([
      loadWarden(),
      new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error("Warden art load timed out")),8000);})
    ]).then(()=>{wardenState="ready";},error=>{
      wardenState="failed";console.warn("VOIDWARD guardian art unavailable; using existing sentinel fallback",error);
    }).finally(()=>clearTimeout(timeout));
  }
  return wardenWarm;
}
// Prepare upcoming wave clones outside the render loop and retain them
// between waves. The initial batch and native shader compilation take
// priority over speculative asset streaming.
let preparedWaveKey="", upcomingActors=Promise.resolve();
function upcomingKinds(s){
  const w=Math.max(1,(s.w||0)+(s.phase==="prep"?1:0));
  return [...new Set((pattern[w-1]||"").split("").map(Number).filter(k=>k>=0&&k<9))];
}
function prepareUpcomingActors(s){
  if(s.phase!=="prep")return;
  const kinds=upcomingKinds(s),key=s.map+":"+s.w+":"+kinds.join(",");
  if(key===preparedWaveKey)return;
  preparedWaveKey=key;
  const want=Math.min(24,Math.max(12,Math.ceil((fields[s.map]?.paths.length||1)*8/Math.max(1,kinds.length))));
  upcomingActors=warmNPCInstances(kinds,want).then(async()=>{
    if(!soft&&firstMapPaint)await prepareNPCPrograms(r,cam,scene,kinds);
    // A quick-start after the next intermission still has at least the
    // first arrivals prepared, even if that intermission is very short.
    if(preparedWaveKey===key&&lastState?.phase!=="fight"){
      const lookahead=upcomingKinds({...s,w:(s.w||0)+1}).filter(k=>!kinds.includes(k));
      await warmNPCInstances(lookahead,4);
      if(!soft&&firstMapPaint)await prepareNPCPrograms(r,cam,scene,lookahead);
    }
  }).catch(e=>console.warn("VOIDWARD wave actor prewarm",e));
}
async function waitForPreparation(){
  // Do not decode unrelated GLBs or allocate their pools while creeps are
  // fighting. Incoming-wave requests still run independently on demand.
  while(lastState?.phase==="fight")await new Promise(resolve=>setTimeout(resolve,250));
  await upcomingActors;
}
function prepareActorsAfterMap(){
  if(!matchPreload)matchPreload=new Promise(resolve=>setTimeout(resolve,120))
    .then(async()=>{
      await upcomingActors;
      if(!soft&&lastState?.phase==="prep")await prepareNPCPrograms(r,cam,scene,upcomingKinds(lastState));
      // Warm all approved kinds only lightly; full pools are allocated for
      // upcoming wave composition. Yield between each individual clone.
      for(let k=0;k<9;k++){
        await waitForPreparation();
        await warmNPCInstances([k],2);
        if(!soft&&k===0)await prepareNPCPrograms(r,cam,scene,[k]);
      }
      const models=[...bossModelKinds,possessedLow.model,...Object.values(abyssRoster).map(s=>s.model)];
      for(const k of models){
        await waitForPreparation();
        await bossStage.warm(k,1);
      }
    }).catch(error=>console.warn("VOIDWARD match model prewarm",error));
}
const bossPrepared=new Map();
function prepareBossActor(kind,minimum=1){
  if((bossPrepared.get(kind)||0)>=minimum)return;
  bossPrepared.set(kind,minimum);
  bossStage.warm(kind,minimum).then(()=>{
    if(!soft)return bossStage.preparePrograms(r,cam,scene,kind);
  }).catch(e=>console.warn("VOIDWARD boss actor prewarm",e));
}
const mapStatus=document.createElement("output");
mapStatus.id="map-render-status";mapStatus.hidden=true;mapStatus.setAttribute("role","status");
Object.assign(mapStatus.style,{position:"fixed",left:"50%",top:"46%",transform:"translate(-50%,-50%)",padding:"14px 26px",background:"#151326ef",border:"1px solid #9b77c3",color:"#eadcff",font:"600 18px system-ui",zIndex:"87",pointerEvents:"none",borderRadius:"6px",boxShadow:"0 5px 24px #0009"});
document.body.append(mapStatus);
function showMapStatus(failed=false){
  mapStatus.textContent=getLanguage()==="ru"?(failed?"Не удалось загрузить карту. Выйдите и начните новый матч.":"Загрузка карты…"):(failed?"Could not load the map. Exit and start a new match.":"Loading map…");
  mapStatus.hidden=false;
  if(failed)window.dispatchEvent(new Event("vale-map-error"));
}
let angle = 0.927295218,
  zoom = 1,
  focus = [0, 0],
  drag,
  spin = 0,
  tilt = 0.18,
  hover = -1;
const ray = new T.Raycaster(),
  plane = new T.Plane(new T.Vector3(0, 1, 0), -0.26);
// Ground projection uses the same orthographic camera and plane as normal picking.
export function groundAt(e) {
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
  const v=ray.ray.intersectPlane(plane,new T.Vector3());
  return v?[v.x,v.z]:null;
}
export function projectGround(p,y=.26) {
  const v=new T.Vector3(p[0],y,p[1]).project(cam);
  return [(v.x+1)*innerWidth*.5,(1-v.y)*innerHeight*.5];
}
export function enemyAt(e){
  const p=groundAt(e);if(!p)return null;
  let best=1.15,found=null;
  for(const u of targets){
    const top=u.z-(u.y+u.height-.26)/Math.tan(angle),bottom=u.z-(u.y-.26)/Math.tan(angle);
    const gap=Math.max(0,top-p[1],p[1]-bottom);
    const score=((u.x-p[0])**2+(gap*sin(angle))**2)/u.r**2;
    if(score<best){best=score;found={id:u.id,pos:[u.x,u.z]};}
  }
  return found;
}
let mapName = "heart-solo",
  chosen = [...fields[mapName].paths.keys()];
function camera() {
  return fields[mapName].camera ?? [0, -3.05, 0.954, 1.057, 26, 26];
}
function clampView(v, i) {
  const bound = camera()[4 + i];
  return T.MathUtils.clamp(v, -bound, bound);
}
export function center(i, initial, variant) {
  if (initial) {
    // Atlas fetches selected art; match prep starts the first approved NPC
    // before terrain completes, with the rest streamed after first paint.
    prepareWardenArt();
    preparedWaveKey="";bossPrepared.clear();
    prepareUpcomingActors(initial);
    if(isHeartFamily(initial.map)&&!towerGeometryReady)prepareTowerGeometry();
    // SwiftShader cannot asynchronously precompile all 72 tower variants.
    // Geometry still warms below; let new Cycles family maps reach the
    // first painted frame instead of synchronously blocking for minutes.
    // Native graphics and the original Heart keep the existing prewarm.
    towerProgramsReady=!isHeartFamily(initial.map)||(soft&&isNewHeart(initial.map));towerProgramsPending=false;towerWarmEpoch++;
    bakeFailed=false;mapBakeCount=0;firstMapPaint=false;
    r.domElement.dataset.mapBakes="0";
    r.domElement.dataset.mapReady="false";
    vista.detach();familyVista.detach();mapName = initial.map;applyQuality();heartAA();builtTowerY=isHeartFamily(mapName)?.31:.014;builtTowerShadowY=builtTowerY+.015;if(mapName==="heart")vista.load();else if(isNewHeart(mapName))familyVista.load(fields[mapName]);
    chosen = initial.gates;
    if (baked) {
      for (const o of [...base.children])
        if (!o.isInstancedMesh || o.userData.forest) {
          o.userData.retireGarden?.();
          base.remove(o);
          if (o.userData.forest) o.dispose();
          o.geometry?.dispose();
          o.material?.map?.dispose();
          o.material?.dispose();
        }
      baked = false;
      prevView = "";
    }
    document.documentElement.classList.remove("panorama");
    resetOverlays();
    resetBossEffects(); resetCurseEffects(); spellStage.reset(); curseFrameBudget.reset(); curseLastFrame=0;
    resetCombatJuiceVfx();resetCombatJuice();resetCombatJuiceAudio();
    latest = 0;
    lastRadar = 0;
    lastFootprint = "";
    motionStart.clear();
    cinema = null;
    finaleClock.reset();
    lastState = previousCore = null;
    minePulses.clear();
    guardianVisualKey=null;
    strikes = [];
    flashes = [];
    particles = [];
    fallen = [];
    hitTimes.clear();
    recoil.clear();
    resetWardens();
    resetTowerStage();
    bossStage.reset();
    resetNPCStage();
    bossBorn.clear();
    lastBoss = 0;
    hover = -1;
    abyssStage.reset();
    selectField(initial, variant);
  }
  // Keep the two ranks of plots behind the gate statues and the spires in view.
  const [x, z, scale, tilt] = camera();
  angle = tilt;
  focus = i == null ? [x, z] : [...fields[mapName].views[i]];
  zoom = i == null ? scale : 1.82;
}
const minePulses=new Map();
let lastState,
  oldUnits = new Map(),
  stamp = 0,
  motionStart = new Map(),
  bossBorn = new Map(),
  blendTime = 0.1,
  latest = 0,
  particles = [],
  hitTimes = new Map(),
  recoil = new Map(),
  fallen = [],
  flashes = [],
  lastBoss = 0;
function debris(pos, k, type, time, y = 0.8) {
  let death = k === 9,
    large = type === 9 && death;
  const n = large
    ? 33
    : k === 12
      ? 23
      : k === 9 || k === 1 || k === 10
        ? 13
        : 5;
  let cols = death
    ? [iron, brass, ink, silver]
    : k >= 10
      ? type === 2
        ? [iron, 0x73695b, silver]
        : [wood, bark, brass]
      : [towers[k]?.[6] || gold, gold, ivory];
  for (let j = 0; j < n; j++) {
    let a = j * 2.4 + Math.random() * 0.36,
      speed = (0.73 + Math.random() * 2.3) * (large ? 1.65 : 1),
      crash = k >= 9;
    particles.push({
      x: pos[0],
      z: pos[1],
      y: y * 0.74,
      dx: sin(a) * speed,
      dz: cos(a) * speed,
      dy: 1.41 + Math.random() * 3.46,
      a,
      born: time,
      life: crash ? 1.33 : 0.48,
      scale: (crash ? 0.075 : 0.049) + Math.random() * (crash ? 0.18 : 0.071),
      c: cols[j % 3] + (crash ? 0 : shine),
      plank: k === 10 || k === 12,
    });
  }
  const limit = [180, 375, 620, 950][quality];
  if (particles.length > limit) particles.splice(0, particles.length - limit);
}
function update(s, time, seat=0, detail=quality) {
  if (s === lastState) return;
  const curseMode=s.mode==="curse",juice=curseMode?juiceSettings():null;
  const typed=curseMode&&Array.isArray(s.curse?.combatEvents);
  for(const [uid,start] of minePulses)if(time-start>1.4)minePulses.delete(uid);
  if(minePaid(lastState,s)){
    for(const [key,mine] of Object.entries(s.built))
      if(mine.k===8&&mine.uid===lastState.built[key]?.uid)minePulses.set(mine.uid,time);
  }
  if (lastState) {
    for (const [j, p] of Object.entries(s.unlocked))
      if (!lastState.unlocked[j]) {
        flashes.push({
          pos: plots[j],
          born: time,
          c: p.method === "token" ? 0x38ffd8 : gold,
        });
        cue(p.method === "token" ? "stamp" : "build", plots[j]);
      }
    for (let [key, t] of Object.entries(s.built))
      if (t.l !== lastState.built[key]?.l || (t.chaos&&!lastState.built[key]?.chaos)) {
        flashes.push({ pos: t.pos, born: time, c: t.chaos ? 0xe148ff : gold });
      }
    s.walls.forEach((hp, i) => {
      if (lastState.walls[i] < hp)
        cue("build", wallPosition(s.map, s.gates[i]));
    });
  }
  prepareUpcomingActors(s);
  if (preparingBoss(s)) prepareBossActor(9 + bossId(s.w + 1),4);
  if (["offer","vote","active"].includes(s.abyss?.status))
    for (const skin of [possessedLow, ...Object.values(abyssRoster)]) prepareBossActor(skin.model,skin===possessedLow||skin===abyssRoster.possessed?8:2);
  oldUnits = new Map(lastState?.units.map((u) => [u.id, u]));
  let ids = new Set();
  for (let u of s.units) {
    ids.add(u.id);
    let prev = oldUnits.get(u.id);
    if (!prev && u.k === 9 && u.boss !== 6) bossBorn.set(u.id, time);
    if (prev && prev.hp / prev.max > u.hp / u.max + 1e-9) {
      hitTimes.set(u.id, time);
      if (time - (recoil.get(u.id) ?? -2) > 1.32) recoil.set(u.id, time);
    }
    if (u.k === 9 && lastBoss !== s.w) {
      lastBoss = s.w;
    }
  }
  for (let [id, u] of oldUnits)
    if (!ids.has(id)) {
      hitTimes.delete(id);
      recoil.delete(id);
      bossBorn.delete(id);
      const actualKill=typed?combatKillFor(id):null;
      // Only a host-authored kill, or its existing k=9 death event if the
      // compact journal was coalesced, may leave a body. A leak/disconnect is
      // not a death. Keep the previous heuristic solely for Classic/old hosts.
      const confirmedDeath=typed&&!actualKill&&(s.effects??[]).some(e=>e.k===9&&e.type===u.k&&e.source===u.i&&e.boss===u.boss&&distance(e.pos,u.pos)<1.2);
      if (!u.hidden && (actualKill||confirmedDeath||!typed&&distance(u.pos, fields[s.map].core) > 0.85)) {
        const elemental=actualKill&&juice.deaths&&(juice.allies||actualKill.owner===seat||u.k===9||u.elite);
        if (u.boss !== 6) {
          const k = kind(u, lastState.w),
            angle = yaw(u);
          const side = u.attack == null ? 0 : ((u.id % 3) - 1) * 0.356;
          // Use the actual authoritative last-hit location, with the same
          // lateral correction as the existing live/death animation.
          const source=actualKill?.pos??u.pos;
          const pos = [
            source[0] + side * cos(angle),
            source[1] - side * sin(angle),
          ];
          fallen.push({u:{...u,pos},born:elemental?Math.min(time,actualKill.born):time,k,angle,
            ...(elemental?{juice:actualKill}:{})});
        }
        // A verified elemental death already has pooled fragments; never
        // double up the legacy earth/metal particle burst on top of it.
        if(!elemental)debris(u.pos,9,u.k,time);
      }
    }
  if(curseMode)fallen=pruneCombatCorpses(fallen,detail,seat);
  for (let e of s.effects)
    if (e.id > latest) {
      latest = e.id;
      if (e.chaos || e.k===0 || e.k===5 || e.k===6 || e.k===3 || e.k===2 || e.k===1 || e.k===4 || e.k === 9 || e.k === 16 || e.k===19) continue;
      if(typed&&(e.k<=6||e.k===13))continue; // actual typed impact/crit events drive the bounded pool
      if (e.k === 13) {
        flashes.push({ pos: e.pos, born: time, c: 0xffbd33, k: 0, y: 1.45 });
        continue;
      }
      if (e.k === 14) continue;
      if(e.k===17||e.k===18){
        // One bounded capstone ring effect per owner; no extra emitters/lights.
        flashes.push({pos:e.pos,born:time,c:e.k===17?0xff7b27:0x62bcff,k:e.k,radius:e.radius||2});
        continue;
      }
      if (e.k === 15) {
        flashes.push({pos:e.pos,born:time,c:0x87ffde});
        continue;
      }
      debris(e.pos, e.k, e.material, time, e.y);
      if (e.k <= 6)
        flashes.push({
          pos: e.pos,
          born: time,
          c: towers[e.k][6],
          k: e.k,
          radius: e.radius,
          y: e.y,
        });
    }
  // A command can trigger another frame at the same simulation step. Never
  // rewind or restart walking just because someone bought a tower.
  if (s.step !== lastState?.step || s.w !== lastState?.w) {
    let steps = s.step - (lastState?.step ?? s.step);
    let previous = Math.min(1, (time - stamp) / blendTime);
    if (steps > 0 && steps <= 4 && time - stamp < 0.4) {
      let start = new Map();
      for (let [key, unit] of oldUnits) {
        let d = motionStart.get(key) ?? unit.d;
        start.set(key, d + (unit.d - d) * previous);
      }
      motionStart = start;
    } else motionStart.clear();
    blendTime = Math.min(0.11, Math.max(0.05, steps * 0.05));
    stamp = time;
  }
  lastState = s;
}
function particlesAt(time, delta) {
  flashes = flashes.filter((f) => {
    let a = (time - f.born) * 2.3;
    if (a >= 1) return false;
    let [x, z] = f.pos,
      w = (f.k === 2 ? f.radius * 2 : f.k === 1 ? 4.2 : 1.42) * (0.2 + 0.8 * a);
    glow(f.c, x, f.y || 0.39, z, (1 - a) * (f.k === 1 ? 3.45 : 1.51));
    if(f.k===17||f.k===18){
      const radius=(f.radius||2)*(.18+.82*a),c=shine+f.c;
      ring(c,x,.12,z,radius*2,radius*2,radius*2,a*2,PI/2);
      ring(c,x,.26,z,radius*1.45,radius*1.45,radius*1.45,-a*3,PI/2);
      for(let j=0;j<8;j++){
        const ang=j*TAU/8+a*(f.k===18?1.5:.3);
        gem(c,x+sin(ang)*radius*.78,.16+sin(a*PI)*.9,z+cos(ang)*radius*.78,.09,.34*(1-a),.09,ang,a);
      }
      return true;
    }
    if (f.k === 1) {
      for (let j = 0; j < 11; j++) {
        const ang = j * 2.399,
          d = (0.38 + (j % 4) * 0.15) * a,
          v = Math.sin(a * PI) * (0.36 + (j % 3) * 0.28);
        const xx = x + Math.sin(ang) * d,
          zz = z + Math.cos(ang) * d;
        fang(
          shine + (j % 3 ? 0xff6820 : 0xffdb65),
          [xx, 0.14 + v, zz],
          [
            xx + 0.12 * sin(ang),
            0.13 + v + 0.54 * (1 - a),
            zz + 0.13 * cos(ang),
          ],
          0.18 * (1 - a),
        );
        if (j % 2 === 0)
          rock(
            0x483339,
            xx,
            0.25 + v + a * 0.85,
            zz,
            0.24 * (1 - a),
            0.32 * (1 - a),
            0.23 * (1 - a),
            ang,
          );
      }
    } else if (f.k === 3 || f.k === 4) {
      for (let j = 0; j < 4; j++) {
        const ang = j * 1.57 + 5 * a;
        const c = shine + (f.k === 3 ? 0xd9c3ff : 0xb0fc44);
        beam(
          c,
          [x, 0.2, z],
          [x + 0.39 * cos(ang), 0.19 + a * 0.69, z + 0.39 * sin(ang)],
          0.041 * (1 - a),
        );
        gem(
          c,
          x + 0.39 * cos(ang),
          0.17 + a * 0.72,
          z + 0.39 * sin(ang),
          0.09 * (1 - a),
          0.15 * (1 - a),
          0.07,
        );
      }
    } else if ([0, 5, 6].includes(f.k)) {
      for (let j = 0; j < 5; j++) {
        const ang = j * 2.4;
        beam(
          shine + 0xffcf7b,
          [x + 0.43 * a * sin(ang), 0.35 + a * 0.41, z + 0.46 * a * cos(ang)],
          [x + 0.69 * a * sin(ang), 0.36 + a * 0.62, z + 0.7 * a * cos(ang)],
          0.042 * (1 - a),
        );
      }
    }
    if (f.k === 1 || f.k == null || f.k === 2)
      ring(shine + f.c, x, 0.109, z, w, w, w, 0, PI / 2);
    if (f.k === 2)
      for (let j = 0; j < 16; j++) {
        let o = (j * TAU) / 16,
          r = w * 0.47;
        gem(
          shine + (j % 2 ? 0x8af5ff : 0xd2edff),
          x + sin(o) * r,
          0.11 + sin(a * PI) * 0.84,
          z + cos(o) * r,
          0.145,
          0.66 * (1 - a),
          0.15,
          o,
          a * 1.4,
        );
      }
    if (f.k == null)
      for (let j = 0; j < 7; j++)
        gem(
          shine + gold,
          x + sin((j * TAU) / 7) * 0.85,
          0.2 + a * 2.94,
          z + cos((j * TAU) / 7) * 0.85,
          0.102,
          0.37,
          0.106,
        );
    return true;
  });
  particles = particles.filter((o) => {
    let age = (time - o.born) / o.life;
    if (age > 1) return false;
    // Substeps keep fast fragments above the floor even on a slow GPU.
    for (let dt = delta; dt > 0; dt -= 0.016) {
      let h = Math.min(0.016, dt);
      o.x += o.dx * h;
      o.z += o.dz * h;
      o.dy -= 14 * h;
      o.y += o.dy * h;
      if (o.y < 0.092) {
        o.y = 0.092;
        o.dy *= -0.41;
        o.dx *= 0.68;
        o.dz *= 0.68;
      }
    }
    let w = o.scale * Math.min(1, 4 * (1 - age));
    if (o.plank)
      box(
        o.c,
        o.x,
        o.y,
        o.z,
        w * 2.11,
        w * 0.6,
        w * 0.7,
        o.a + age * 4,
        age * 11,
      );
    else
      rock(o.c, o.x, o.y, o.z, w, w * 1.52, w * 0.84, o.a + age * 7, age * 13);
    return true;
  });
}
const cameraAngleForAbyss=()=>angle;
function health(x, y, z, w, a, col) {
  joint(x, y, z, 0, -angle, 0, 1, () => {
    box(shine + 0x201929, 0, 0, 0, w + 0.046, 0.076, 0.018);
    if (a > 0)
      box(shine + col, ((a - 1) * w) / 2, 0, 0.014, w * a, 0.046, 0.02);
  });
}
function yaw(u) {
  let b = point(chosen[u.i], u.d + 0.04, mapName) || fields[mapName].core;
  return Math.atan2(b[0] - u.pos[0], b[1] - u.pos[1]);
}
const core = document.getElementById("core"),
  durability = document.getElementById("durability");
const mark = new T.Vector3(),
  labels = document.getElementById("impact-labels");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let previousCore,
  impactTime = -10,
  strikes = [],
  labelIdx = 0;
let guardianVisualKey=null, guardianVisualStart=0;
function coreFeedback(s, t) {
  cam.updateMatrixWorld();
  const field = fields[s.map],
    [cx, cz] = field.core;
  mark.set(cx, 4.52, cz).project(cam);
  if (isSquad(s.map)) mark.set(cx, 0.45, cz + 2.96).project(cam);
  let x = ((1 + mark.x) * innerWidth) / 2,
    y = ((1 - mark.y) * innerHeight) / 2;
  const shown =
    x > 65 && x < innerWidth - 65 && y > 100 && y < innerHeight - 12;
  core.hidden = !shown || s.phase === "lost" || s.phase === "won";
  if (shown)
    core.style.transform =
      "translate3d(" +
      Math.round(x - 62) +
      "px," +
      Math.round(y - 37) +
      "px,0)";
  const pct = s.hp / s.maxHp;
  if (previousCore !== s) {
    const amount = previousCore ? previousCore.hp - s.hp : 0;
    if (previousCore?.hp !== s.hp) {
      durability.textContent = displayThroneHp(s.hp) + " / " + displayThroneHp(s.maxHp) + " HP";
      document.body.style.setProperty(
        "--core-color",
        pct > 0.5 ? "#6df1b9" : pct > 0.25 ? "#ffc260" : "#ff6756",
      );
      core.style.setProperty("--hp", String(pct));
    }
    if (amount > 0 && s.phase !== "lost") {
      impactTime = t;
      const label = document.createElement("b");
      label.textContent = (shown ? "" : "Ядро  ") + "−" + displayThroneHp(amount) + " HP";
      if (!labels.childElementCount) labelIdx = 0;
      const lane = labelIdx++ % 3;
      labels.querySelector('[data-lane="' + lane + '"]')?.remove();
      label.dataset.lane = lane;
      const px = shown ? x + [0, 78, -78][lane] : innerWidth / 2;
      label.style.left = Math.max(46, Math.min(innerWidth - 46, px)) + "px";
      label.style.top =
        (shown ? Math.max(92, y - 61) : innerHeight * 0.7 + lane * 24) + "px";
      labels.append(label);
      setTimeout(() => label.remove(), 1080);
      cue("breach",field.core);
      const hud = document.getElementById("core-score");
      if (!reduceMotion.matches) {
        hud?.animate(
          [
            { color: "#fff4e4", textShadow: "0 0 15px #ff3300" },
            { color: "#ff5a31" },
            { color: "var(--core-color)" },
          ],
          { duration: 730 },
        );
        core.animate(
          [{ filter: "brightness(2.1)" }, { filter: "brightness(1)" }],
          { duration: 440 },
        );
      }
      for (let i = 0; i < s.n; i++) {
        let laneHit = s.damageByLane[i] - previousCore.damageByLane[i];
        if (laneHit <= 0) continue;
        const path = field.paths[s.gates[i]],
          end = path.at(-2),
          len = distance(end, field.core) || 1;
        const a = (end[0] - cx) / len,
          b = (end[1] - cz) / len;
        strikes.push({ born: t, a, b, big: laneHit >= 8 });
        if (!reduceMotion.matches)
          debris([cx + a * 1.69, cz + b * 1.69], 1, 0, t, 1.74);
      }
    }
    previousCore = s;
  }
  joint(cx, 0, cz, 0, 0, 0, 1, () => {
    // A single bounded emerald/gold protective dome. The host owns the
    // three-second deadline; interpolated local time only animates geometry.
    if(guardianActive(s)){
      const age=Math.max(0,RESILIENCE_RULES.guardianSeconds-(s.guardianUntil-s.elapsed));
      if(guardianVisualKey!==s.guardianUntil){guardianVisualKey=s.guardianUntil;guardianVisualStart=t-age;}
      const a=Math.max(age,t-guardianVisualStart),p=Math.min(1,a/RESILIENCE_RULES.guardianSeconds);
      const pulse=reduceMotion.matches?1:1+.035*sin(t*8);
      const radius=3.0*pulse, top=3.9;
      glow(0x34f2b1,0,1.4,0,4.2);
      const rows=reduceMotion.matches?2:4;
      for(let i=0;i<rows;i++){
        const h=(i+.1)/rows*.90, r=2*radius*Math.sqrt(1-h*h);
        ring(shine+(i%2?0xffd47b:0x76ffbe),0,.14+top*h,0,r,r,r,0,PI/2);
      }
      if(!reduceMotion.matches){
        for(let i=0;i<4;i++)for(let j=0;j<4;j++){
          const theta=i*TAU/4+t*.4,u=j*PI/8,v=(j+1)*PI/8;
          beam(shine+(i%2?0xffde8b:0x72ffc0),
            [cos(theta)*radius*cos(u),.13+top*sin(u),sin(theta)*radius*cos(u)],
            [cos(theta)*radius*cos(v),.13+top*sin(v),sin(theta)*radius*cos(v)],.035);
        }
        if(a<1.1){const r=2.4+8.5*a;ring(shine+(p<.17?0xffeaa2:0x48ce91),0,.18,0,r,r,r,0,PI/2);}
      }
    }
    strikes = strikes.filter(({ born, a, b, big }) => {
      const f = (t - born) / 0.82;
      if (f >= 1) return false;
      if (reduceMotion.matches) return true;
      let power = (1 - f) * (big ? 1.65 : 1);
      if (f < 0.35)
        beam(
          shine + 0xffd57d,
          [2.12 * a, 0.56, 2.12 * b],
          [0, 2.8, 0],
          0.179 * power,
        );
      glow(0xff4a14, a * 1.57, 1.45, b * 1.57, (big ? 5 : 3) * power);
      glow(0xff7146, 0, 3.01, 0.81, 4.75 * power);
      const w = 2.86 + f * (big ? 6.04 : 3.56);
      ring(
        shine + (f < 0.24 ? 0xffdf81 : f < 0.6 ? 0xfa6537 : 0xa74525),
        0,
        0.17,
        w * 0.001,
        w,
        w,
        w,
        0,
        PI / 2,
      );
      for (let j = 0; j < 14; j++) {
        let rad = j * 2.4 + f * 0.42,
          spread = power * (0.086 + (j % 3) * 0.035);
        gem(
          shine + 0xff9746,
          cos(rad) * w * 0.45,
          1.68 + sin(f * PI) * 1.36 - f * 1.52,
          sin(rad) * w * 0.45,
          spread,
          spread * 2.57,
          spread,
          rad,
          0,
          rad,
        );
      }
      return true;
    });
  });
  return reduceMotion.matches ? 0 : Math.max(0, 1 - (t - impactTime) / 0.51);
}
// Selection volumes follow the interpolated, animated models on the last drawn frame.
const targets = [];
// One reusable sack profile, bound to the goblin's animated spine in both LODs.
const sack = lathe(
  [
    [0, -0.45],
    [0.29, -0.43],
    [0.404, -0.32],
    [0.446, -0.14],
    [0.424, 0.102],
    [0.315, 0.279],
    [0.149, 0.405],
    [0.163, 0.47],
    [0.26, 0.58],
    [0.23, 0.61],
    [0, 0.54],
  ],
  13,
);
function satchel() {
  joint(0, 0.17, -0.546, 0, -0.139, 0, 1, () => {
    sack(0xc88132, 0, 0, 0, 1, 1, 0.886);
    for (const d of [-1, 1]) {
      beam(0x623b24, [0, 0.18, -0.371], [d * 0.293, 0.319, 0.455], 0.08);
      beam(
        0x593016,
        [d * 0.307, -0.16, -0.25],
        [d * 0.401, -0.04, 0.398],
        0.062,
      );
    }
    rim(0x744122, 0, 0.417, 0, 0.387, 0.387, 0.387, 0, PI / 2);
    rim(gold, 0, 0.48, 0, 0.429, 0.429, 0.429, 0, PI / 2);
    drum(shine + 0xffb233, 0, 0.574, 0, 0.47, 0.077, 0.434);
    for (let j = -1; j <= 1; j++)
      drum(
        shine + (j === 0 ? 0xffeb90 : 0xffbb2d),
        j * 0.13,
        0.651 - 0.027 * Math.abs(j),
        j * 0.069,
        0.185,
        0.055,
        0.181,
        0.47,
        0.67,
        j * 0.627,
      );
    drum(brass, 0, -0.063, -0.391, 0.396, 0.05, 0.396, 0, PI / 2);
    gem(shine + 0xffd875, 0, -0.063, -0.433, 0.174, 0.283, 0.085);
  });
}
function specialFX(e, f) {
  const [x, z] = e.pos;
  if (e.coins) {
    for (let j = 0; j < (quality === 0 ? 4 : 8); j++) {
      const a = e.id * 1.87 + j * 2.4,
        r = (0.22 + f) * (0.56 + (j % 3) * 0.194);
      const h = 0.139 + 0.54 * (1 - f) + (2.75 + 0.83 * (j % 4)) * f * (1 - f);
      const d = 0.184 * Math.min(1, (1 - f) * 5);
      drum(
        shine + (j % 2 ? 0xffd756 : 0xffab14),
        x + r * sin(a),
        h,
        z + r * cos(a),
        d,
        d * 0.24,
        d,
        a,
        14 * f + j,
        a,
      );
    }
    glow(0xff9e21, x, 0.55, z, 1.87 * (1 - f));
  } else if (e.k === 16) {
    const width = 0.33 + 1.475 * f;
    ring(
      shine + detector.color,
      x,
      0.17 + f * 1.73,
      z,
      width,
      width,
      width,
      0,
      PI / 2,
    );
    glow(0x26e6fd, x, 0.856, z, 2.082 * (1 - f));
  }
}
// Instanced embers, motes, feathers and impact streaks. Colour and trajectory
// follow each creature family. The distant LOD emits fewer motes.
function motes(k, id, x, y, z, r, t, impact, ability = false) {
  const c = auraColors[k],
    a = id * 0.76 + t * 1.7;
  const count =
    (k >= 9 ? 7 : 2) + (ability ? 6 : 0) + (quality > 1 && zoom > 2 ? 3 : 0);
  const winged = [5, 8, 12, 14].includes(k),
    spirit = [6, 9, 11, 12].includes(k);
  const heavy = [4, 10, 13].includes(k);
  if (quality === 0 && !impact && k < 9) return;
  for (let i = 0; i < count; i++) {
    let phase = (t * (heavy ? 0.51 : 1.03) + i * 0.618 + id * 0.313) % 1,
      side = i % 2 ? 1 : -1,
      angle = a + i * 2.4 + phase * (spirit ? 2.5 : 0.2),
      radius = r * ((winged ? 1.01 : heavy ? 0.67 : 0.48) + phase * 0.25),
      h = y + r * (0.22 + phase * (spirit ? 1.93 : heavy ? 0.95 : 1.46)),
      w =
        r * (0.029 + impact * 0.041 + (ability ? 0.033 : 0)) * sin(phase * PI);
    let X = x + cos(angle) * radius,
      Z = z + sin(angle) * radius;
    if (winged) {
      X = x + side * radius;
      h += 0.14 * sin(t * 6 + angle);
    }
    if (k === 13) leaf(0x92b656, X, h, Z, w * 2, w * 3, w, angle, t);
    else
      gem(shine + c, X, h, Z, w, (spirit ? 4 : 2.1) * w, w, angle, side * 0.38);
  }
  if (ability || k >= 9) {
    glow(
      c,
      x,
      y + r * 0.94,
      z,
      r * (0.65 + 0.15 * sin(t * 3) + Number(ability) * 0.61),
    );
    const q = (t * 0.77 + id * 0.13) % 1,
      d = (1.19 + q * 0.76) * r;
    if (q < 0.76)
      ring(shine + c, x, y + 0.041 + 0.08 * q, z, d, d, d, 0, PI / 2);
  }
}
function combat(s, t, dt, selectedUnit,seat=0,qualityDetail=quality,visualFinale=s.finale,selectedPlot=-1) {
  targets.length = 0;
  const curseMode=s.mode==="curse";
  update(s,t,seat,qualityDetail);
  let alpha = Math.min(1, (t - stamp) / blendTime);
  const built=Object.values(s.built),focused=s.built[selectedPlot]?.k===7?s.built[selectedPlot]:null
  const totalLights=built.filter(o=>o.k===7).length
  for (const o of built) {
    let [x,z]=o.pos
    const auraRadius=o.k===7?o.range*(1+(solarPerks(s.talents?.[o.i],s.mode).auraRange||0)/100):0
    const auraOpacity=solarAuraOpacity(o,focused)
    if(o.slots&&!o.chaos&&totalLights){
      const keys=combatStats(s,o).aura
      const h=[2.17,3.16,3.34,3.46,2.96,2.64,3.19][o.k]||2.84
      signals.mark(keys,x,h*(.761+.051*o.l),z,t)
    }
    shadow(x,builtTowerShadowY,z,2.15)
    const now = s.elapsed + (s.paused || s.sync ? 0 : alpha * blendTime);
    const detail = quality > 0 && zoom >= visual.closeZoom;
    // Preparation broadcasts sparse snapshots. Ambient motion is a local
    // rendering effect; shots still use the authoritative simulation clock.
    if (o.chaos) {
      hearts.draw(x,builtTowerY,z,.24,.91,t,o.charge,
        s.phase==="fight"&&o.firedAt!=null ? now-o.firedAt : 10,o.disabledUntil>s.elapsed,quality,false,o.yaw==null?undefined:o.yaw+.5*PI);
    }
    const imported = o.chaos || drawTower(o, x, builtTowerY, z, o.yaw == null ? 0 : o.yaw + .5 * PI, .91, o.uid, {
      time:t, auraRadius,auraOpacity, paidAge:o.k===8?t-(minePulses.get(o.uid)??-Infinity):Infinity, matchTime:now, frameOffset:now-s.elapsed, showShot:s.phase==="fight", detail, disabled:o.disabledUntil > s.elapsed,
    });
    const draw = () =>
      joint(x, builtTowerY, z, 0, 0, 0, 0.91, () =>
        tower(
          o,
          t,
          false,
          now,
          detail,
          imported,
        ),
      );
    if (o.disabledUntil > s.elapsed) {
      if (!imported) dim(draw);
      for (let i = 0; i < 3; i++) {
        let prev = [x, 0.29, z];
        for (let j = 0; j < 7; j++) {
          let a = t * 5 + i * 2.094 + j * 0.68,
            r = 0.84 + 0.23 * sin(j * 5 + t * 20);
          const next = [x + r * cos(a), 0.36 + j * 0.38, z + r * sin(a)];
          beam(shine + (j % 2 ? 0xeeccff : 0xa565ff), prev, next, 0.051);
          prev = next;
        }
      }
    } else if(!o.chaos) draw();
  }
  for (const e of s.effects)
    if(e.k===5&&!e.chaos)starHit(e.pos,e.y??.79,(e.age+alpha*.055)/.58,qualityDetail);
    else if(e.k===0&&!e.chaos)falconHit(e.pos,e.y??.79,(e.age+alpha*.055)/.58,qualityDetail);
    else if(e.k===6&&!e.chaos)cutters.hit(e.pos,e.y??.79,(e.age+alpha*.055)/.58,t,qualityDetail);
    else if(e.k===3&&!e.chaos)stormBolts.hit(e.pos,e.y??.79,(e.age+alpha*.055)/.58,t,qualityDetail);
    else if(e.k===2&&!e.chaos)iceStorm.hit(e.pos,e.radius,(e.age+alpha*.055)/.58,t,qualityDetail);
    else if(e.k===1&&!e.chaos)siege.hit(e.pos,e.y??.1,(e.age+alpha*.055)/.58,t,qualityDetail);
    else if(e.k===4)brews.hit(e.pos,e.y??.79,(e.age+alpha*.055)/.58,t,qualityDetail);
    else if(e.chaos)attacks.burst(e,Math.min(1,(e.age+alpha*.055)/.58),qualityDetail);
    else if (e.coins || e.k === 16)
      specialFX(e, Math.min(1, (e.age + alpha * 0.079) / 0.58));
  for (let u of s.units) {
    if (u.hidden) continue;
    let k = kind(u, s.w),
      skin = abyssAppearance(u),
      scale = skin?.scale ?? size[k],
      d0 = motionStart.get(u.id) ?? u.d;
    let d = soft ? u.d : d0 + (u.d - d0) * alpha,
      [x, z] = point(chosen[u.i], d, s.map) || u.pos;
    if(isHeartFamily(s.map)&&!u.summon&&d<2.1){const o=gateStage.offset(chosen[u.i],Math.max(0,d));x+=o[0];z+=o[1];}
    let angle = yaw(u),
      hit = Math.max(0, 1 - (t - (hitTimes.get(u.id) ?? -1)) * 6);
    let swinging = u.attack != null;
    if (swinging && k !== 15) {
      let side = ((u.id % 3) - 1) * 0.356;
      x += side * cos(angle);
      z -= side * sin(angle);
    }
    let y = 0.073 + flyHeight(k);
    if(isHeartFamily(s.map)){
      y+=heartFooting(fields[s.map],x,z,chosen[u.i]);
    }
    const footing=y-flyHeight(k)-.073;
    shadow(x,footing+.099,z, 1.63 * scale, 1.14 * scale);
    if (isSquad(s.map)) {
      const w = 1.07 * scale;
      ring(lanes[u.i], x, footing+.114, z, w, w, w, 0, PI / 2);
    }
    if (u.slow > 0 || u.dot > 0)
      ring(
        shine + (u.slow > 0 ? 0x82eaff : 0x9bff25),
        x,
        footing+.134,
        z,
        1,
        1,
        1,
        0,
        PI / 2,
      );
    const height = scale * (skin?.height ?? (k === 3 ? 1.37 : k >= 9 ? 2.43 : 1.92));
    if (u.slow > 0)
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257;
        gem(
          shine + 0x97eaff,
          x + sin(a) * 0.38,
          y + 0.16,
          z + cos(a) * 0.38,
          0.116,
          0.34 + sin(j + t * 5) * 0.115,
          0.135,
        );
      }
    if (u.stun > 0)
      for (let j = 0; j < 3; j++) {
        const a = t * 6 + j * 2.094;
        gem(
          shine + 0xffeb43,
          x + 0.33 * cos(a),
          y + height + 0.13,
          z + 0.33 * sin(a),
          0.18,
          0.27,
          0.155,
        );
      }
    targets.push({
      id: u.id,
      x,
      z,
      y,
      height,
      r: scale * (k >= 9 ? 0.86 : 0.61),
    });
    if (u.id === selectedUnit) {
      const w = scale * (k >= 9 ? 2.57 : 1.79);
      ring(shine + 0xffca63, x, 0.18, z, w, w, w, 0, PI / 2);
      gem(
        shine + 0xffe096,
        x,
        y + height + 0.34 + sin(t * 5) * 0.08,
        z,
        0.27,
        0.39,
        0.27,
      );
    }
    const bossCast=u.k===9 ? s.bossEvents?.find(e=>e.stage==="cast"&&e.uid===u.id&&s.elapsed-e.at<.83) : null;
    const castAge=bossCast ? Math.max(0,s.elapsed-bossCast.at) : undefined;
    const cast = Boolean(bossCast);
    drawBossStatus(u,x,y,z,scale,t);
    const hurtAt = t - (recoil.get(u.id) ?? -5);
    const mood =
      u.stun > 0
        ? "stun"
        : cast
          ? "cast"
          : swinging
            ? "attack"
            : hurtAt < 0.33
              ? "hit"
              : flyHeight(k)
                ? "fly"
                : k === 3 || u.speed > 3.6
                  ? "run"
                  : "walk";
    // The final Warden keeps its existing model, VFX, age and presentation entirely.
    const model = skin === abyssRoster.possessed && (quality===0 || zoom<2.45 || s.units.length>26) ? possessedLow.model : skin?.model;
    const abyssDrawn = skin && bossStage.draw(u.id, model, x, skin.y, z, angle, scale, bossMotion(model, {
      bornAge: u.k === 9 ? t - (bossBorn.get(u.id) ?? -Infinity) : Infinity,
      castAge,
      attackAge: swinging ? u.attack + (s.paused || s.sync ? 0 : alpha * blendTime) : null,
      hurtAge: hurtAt, stunned: u.stun > 0, slow: u.slow > 0, speed: u.speed,
    }));
    if (!abyssDrawn && u.boss === 6) {
      if(u.bossPhase>=2){
        const phaseColor=u.bossPhase===3?0xff6591:0xd27cff;
        ring(shine+phaseColor,x,.128,z,2.37*scale,2.37*scale,2.37*scale,0,PI/2,t*.42);
        glow(phaseColor,x,y+.74,z,1.70*scale);
      }
      warden(
        actors,
        s,
        bossCast?{...u,visualCastAge:castAge}:u,
        x,
        z,
        angle,
        t,
        dt,
        s.paused || s.sync ? 0 : alpha * blendTime,
        hit > 0,
      );
    } else if (!abyssDrawn) {
      const motion = bossMotion(k, {
        bornAge: t - (bossBorn.get(u.id) ?? -Infinity),
        castAge,
        attackAge: swinging ? u.attack + (s.paused || s.sync ? 0 : alpha * blendTime) : null,
        hurtAge: hurtAt,
        stunned: u.stun > 0,
        slow: u.slow > 0,
        speed: u.speed,
      });
      const revised = motion && bossStage.draw(u.id, k, x, bossPositionY(k, y), z, angle, scale, motion);
      if (k === 16) {
        if (revised) joint(x, y, z, angle, 0, 0, scale, () => sphinxAura(t, quality > 0 && zoom > 1.38));
      } else {
        motes(k, u.id, x, y, z, scale, t, hit, cast);
        // New bosses and marked Abyss enemies retain their own identity.
        // Their model prewarm normally completes before spawn; do not flash
        // an unrelated old sculpt during an asynchronous load.
        if (!revised && !motion && !skin)
          actor(
            u.id, k, x, y, z, angle, scale, mood,
            u.slow > 0 && mood === "walk" ? 0.62 : 1,
            mood === "attack" ? u.attack : mood === "hit" ? hurtAt : null,
          );
      }
    }
    if (u.goldFactor) attached(bossStage.matrix(u.id) ?? spineMatrix(u.id), satchel);
    if (u.hidden === false) {
      const h = y + height + 0.32 + 0.042 * sin(t * 4 + u.id);
      ring(shine + detector.color, x, h, z, 0.422, 0.25, 0.25, 0, -0.8);
      gem(shine + 0xd2fcff, x, h, z, 0.122, 0.16, 0.115);
    }
    if(curseMode&&combatHitFor(u.id))drawCombatUnitHit(s,u,x,y,z,scale,t,seat);
    else if(hit)glow(0xffba81,x,y+.85*scale,z+.2,hit*1.19);
    const healthY=abyssDrawn ? skin.y + (skin.height + .19)*scale : y + (k === 3 ? 1.82 : k >= 9 ? 2.78 : 2.41) * scale;
    if(u.abyss) abyssStage.unit({u,x,y,z,k,scale,yaw:angle,angle:cameraAngleForAbyss(),healthY,t,authored:abyssDrawn});
    if(s.mode==="curse")drawCurseUnit(s,u,x,y,z,healthY-y,t,quality);
    health(
      x,
      healthY,
      z,
      u.k === 9 ? 1.86 : 0.78,
      u.hp / u.max,
      u.k === 9 ? 0xffb638 : 0xff4d36,
    );
  }
  for (const v of s.fallenWardens ?? []) {
    const since = s.elapsed + visualFinale - v.at;
    if (since < finalTiming.death)
      warden(actors, s, v, v.pos[0], v.pos[1], yaw(v), t, dt, 0, false, since);
  }
  fallen = fallen.filter(({ u, born, k, angle, juice }) => {
    const skin = abyssAppearance(u);
    const mass = skin?.scale ?? size[k],
      age = t - born,
      heavy = k >= 9;
    const fall =
      (k === 3 || k === 11 ? visual.beastFall : visual.fall) * Math.sqrt(mass) +
      (heavy ? visual.heavyExtra : 0);
    const fade = heavy ? visual.heavyFade : visual.fade,
      hold = heavy ? visual.heavySettle : visual.settle;
    const f = age / (fall + hold + fade);
    if (f >= 1) return false;
    const opacity =
      1 - T.MathUtils.smoothstep(age, fall + hold, fall + hold + fade);
    const motion = Math.min(1, age / fall);
    const y =
      0.097 + flyHeight(k) * (1 - T.MathUtils.smoothstep(motion, 0.09, 0.67));
    const [x, z] = u.pos;
    const tint=curseMode&&juice&&juiceSettings().deaths?deathTint(juice,f):null;
    shadow(
      x,
      0.101,
      z,
      (1.6 + 0.35 * motion) * mass * opacity,
      1.36 * mass * opacity,
    );
    const revised = bossStage.draw(u.id, skin?.model ?? k, x, skin?.y ?? (k === 9 ? 0.097 : y), z, angle, mass,
      { clip: "death", rate: 0, phase: motion }, opacity,tint);
    if (!revised && !skin && !bossModelKinds.includes(k)) actor(u.id, k, x, y, z, angle, mass, "death", 0, motion, opacity,tint);
    if (u.goldFactor && opacity > 0.5)
      attached(bossStage.matrix(u.id) ?? spineMatrix(u.id), satchel);
    if (quality > 0 && f > 0.35 && !(curseMode&&juice&&juiceSettings().deaths)) {
      for (let j = 0; j < 3; j++) {
        const a = u.id * 0.71 + j * 2.094,
          d = (f - 0.33) * size[k];
        gem(
          shine + auraColors[k],
          u.pos[0] + d * Math.sin(a),
          d * (1.3 + 0.42 * j),
          u.pos[1] + d * Math.cos(a),
          0.105 * (1 - f),
          0.24 * (1 - f),
          0.115 * (1 - f),
        );
      }
    }
    return true;
  });
  s.walls.forEach((hp, i) => {
    if (hp > 0) {
      let [x, z] = wallPosition(s.map, s.gates[i]);
      health(x, 1.62, z, 1.17, hp / 120, lanes[i]);
    }
  });
  const shotTowers=curseMode?new Map(Object.values(s.built).map(o=>[o.uid,o])):null;
  for (let p of s.shots) {
    let c = towers[p.k][6],
      a = Math.min(1, (p.age + 0.09 * alpha) / p.duration);
    if (p.chaos){attacks.bolt(p,a,t,qualityDetail);continue;}
    if(p.k===0||p.k===5){
      const star=p.k===5,rank=Math.max(1,Math.min(5,1+Math.round((p.origin-(star?2.11:2.06))/.102)));
      const y=p.origin<1?p.origin:builtTowerY+.91*(star?eyeHeight:falconHeight)(rank);
      const path=f=>[p.from[0]+f*(p.to[0]-p.from[0]),flight(p.k,p.duration,f,y,p.end),p.from[1]+f*(p.to[1]-p.from[1])]
      if(star)starShot(path,a,t,qualityDetail);else falconShot(path,a)
      continue
    }
    if(p.k===6){
      const rank=Math.max(1,Math.min(5,1+Math.round((p.origin-1.65)/.102)));
      const y=p.origin<1?p.origin:builtTowerY+.91*wingHeight(rank);
      cutters.bolt([p.from[0],y,p.from[1]],[p.to[0],p.end,p.to[1]],a,t,qualityDetail,rank);
      continue;
    }
    if(p.k===2){
      const rank=Math.max(1,Math.min(5,1+Math.round((p.origin-2.08)/.102)));
      const y=p.origin<1?p.origin:builtTowerY+.91*winterHeight(rank);
      iceStorm.bolt(f=>[p.from[0]+f*(p.to[0]-p.from[0]),y+(p.end-y)*f+.62*f*(1-f),p.from[1]+f*(p.to[1]-p.from[1])],a,t,qualityDetail);
      continue;
    }
    if(p.k===1){
      const rank=Math.max(1,Math.min(5,1+Math.round((p.origin-1.46)/.102)));
      const [d,b]=muzzle(rank,.91),dx=p.to[0]-p.from[0],dz=p.to[1]-p.from[1],len=Math.hypot(dx,dz);
      const start=p.origin<1?0:Math.min(.95,d/Math.max(.001,len)),y=p.origin<1?p.origin:builtTowerY+b;
      siege.bolt(f=>[p.from[0]+dx*(start+(1-start)*f),y*(1-f)+p.end*f+(3.1+len*.36)*f*(1-f),p.from[1]+dz*(start+(1-start)*f)],a,t,qualityDetail);
      continue;
    }
    if(p.k===4){
      const rank=Math.max(1,Math.min(5,1+Math.round((p.origin-1.95)/.102)));
      const y=p.origin<1?p.origin:builtTowerY+.91*kettleHeight(rank);
      brews.bolt(f=>[p.from[0]+f*(p.to[0]-p.from[0]),y+(p.end-y)*f+3.38*f*(1-f),p.from[1]+f*(p.to[1]-p.from[1])],a,t,qualityDetail);
      continue;
    }
    let path = (f) => [
      p.from[0] + (p.to[0] - p.from[0]) * f,
      flight(p.k, p.duration, f, p.origin, p.end),
      p.from[1] + (p.to[1] - p.from[1]) * f,
    ];
    if (p.k === 3) {
      const rank=Math.max(1,Math.min(5,1+Math.round((p.origin-2.46)/.102)));
      const start=p.origin<1?p.origin:builtTowerY+.91*spireHeight(rank);
      stormBolts.bolt([p.from[0],start,p.from[1]],[p.to[0],p.end,p.to[1]],a,t,qualityDetail);
    } else {
      let v = path(a),
        b = path(Math.max(0, a - 0.115));
      if (p.k === 1) {
        orb(iron, ...v, 0.245);
        glow(0xff7326, ...v, 0.88);
        if (quality > 0)
          for (let j = 0; j < 5 && a > 0.035 * j; j++) {
            let tail = path(a - 0.035 * j),
              r = 0.135 - 0.021 * j;
            tail[2] += 0.056 * sin(j * 2 + t * 15);
            orb(shine + (j < 2 ? 0xffc463 : 0xee5216), ...tail, r);
          }
      } else if ([0, 5, 6].includes(p.k)) {
        beam(shine + c, b, v, 0.054);
        fang(shine + ivory, path(a - 0.038), v, 0.109);
      } else {
        if (p.k === 2) {
          fang(shine + 0xbdeaff, b, v, 0.175);
          if (quality > 0)
            for (let j = -1; j <= 1; j += 2)
              gem(
                shine + c,
                b[0] + j * 0.134,
                b[1] - 0.13,
                b[2] + j * 0.1,
                0.072,
                0.215,
                0.062,
                t * 3,
                j * 0.5,
              );
        } else orb(shine + c, ...v, 0.174);
        glow(c, ...v, 0.781);
        beam(shine + c, b, v, 0.079);
      }
    }
    if(curseMode)drawCombatShotFX(s,p,a,path,t,seat,qualityDetail,shotTowers.get(p.tid));
  }
  particlesAt(t, dt);
}
let atlasMotionKey="", atlasMotionTime=0, atlasWheel=1;
const validPreviewClips=new Set(["idle","walk","run","fly","attack","cast","hit","death","spawn","stun"]);
const oneShotPreview={attack:1.3,cast:1.7,hit:1.08,death:2.35,spawn:1.6,stun:1.16};
function showcase(book, time, aspect, dt) {
  let { tab, k, l } = book,
    skin = abyssRoster[book.abyss] ?? abyssRoster[[null,"possessed","brute","lord"][book.abyss]],
    j = skin?.model ?? (tab === 2 ? k + 9 : k),
    stand = tab === 0;
  let view = stand
    ? k === 0
      ? 2.68
      : 2.26
    : j === 15 ? 2.43 : skin ? (skin.model===19?2.58:2.22) : j === 16
      ? 1.73
      : j === 3
        ? 1.46
        : j === 12 || j === 14 || j === 8
          ? 2.28
          : 1.677;
  let h = stand
    ? (heights[k] + 0.1 * (l - 1)) * 0.48 + (k === 0 ? 0.237 : 0)
    : (j === 15 ? 1.59 : j === 3 ? .59 : skin ? 1.16 : 1.0) + flyHeight(j) * .6;
  if(book.chaos){h=2.02;view=2.65;}
  if(stand&&k===3&&!book.chaos){h=spireHeight(l)*.56;view=2.18;}
  if(stand&&(k===0||k===5)){h=k===0?falconHeight(l)*.61:eyeHeight(l)*.7;view=2.16;}
  if(stand&&k===7){h=1.49;view=2.19;}
  if(stand&&k===6){h=wingHeight(l)*.692;view=2.03;}
  if(stand&&k===2){h=winterHeight(l)*.61;view=2.17;}
  if(stand&&k===1){h=muzzle(l)[1]*.565;view=2.07;}
  if(stand&&k===4){h=.752*kettleHeight(l);view=1.99;}
  if(stand&&k===8){h=l===1?.87:1.15;view=1.98;}
  let small = innerWidth < 760;
  const pane=book.atlas ? document.querySelector("#atlas-preview-frame")?.getBoundingClientRect() : null;
  const framed=pane?.width>30 && pane.height>80;
  if(framed) {
    const fit=Math.max(1, (view===2.28?1.32:1.08)*pane.height/pane.width);
    const localZoom=T.MathUtils.clamp((Number(book.zoom)||1)*atlasWheel,.65,2.65);
    cam.top=view*innerHeight/pane.height*fit/localZoom;
  }else cam.top = view * Math.max(1, (small ? 1.25 : 1.52) / aspect);
  cam.bottom = -cam.top;
  cam.left = -cam.top * aspect;
  cam.right = -cam.left;
  cam.updateProjectionMatrix();
  let offset = small ? 0 : -cam.right * 0.328,
    center = h + (small ? view * 0.56 : 0);
  let depth=0;
  if(framed){
    offset=-(pane.x+pane.width*.5-innerWidth*.5)*2*cam.right/innerWidth;
    const rise=(pane.y+pane.height*.5-innerHeight*.5)*2*cam.top/innerHeight;
    center=h+rise*cos(tilt);
    depth=-rise*sin(tilt);
  }
  cam.position.set(offset, center + 36 * sin(tilt), depth+36 * cos(tilt));
  cam.lookAt(offset, center, depth);
  let radius = stand ? 1.59 : 1.327;
  bevel(ink, 0, -0.28, 0, 2.06 * radius, 0.388, 2.06 * radius);
  drum(brass, 0, -0.203, 0, 2.08 * radius, 0.079, 2.08 * radius);
  bevel(iron, 0, -0.088, 0, 2 * radius, 0.16, 2 * radius);
  ring(gold, 0, 0, 0, radius * 1.87, radius * 1.87, radius * 1.87, 0, PI / 2);
  radial(
    24,
    radius * 0.817,
    0.001,
    (i) => gem(i % 3 ? brass : shine + gold, 0, 0, 0, 0.083, 0.029, 0.153),
    time * 0.116,
  );
  shadow(0, 0.013, 0, 2.21);
  const facing = spin + (book.chaos?.244:.187) + (book.atlas ? 0 : 0.219 * sin(time * 0.6));
  const chosen=validPreviewClips.has(book.previewClip)?book.previewClip:"idle";
  const motionKey=[tab,k,l,book.branch,book.chaos,book.abyss,chosen,book.previewSeq].join(":");
  if(motionKey!==atlasMotionKey){atlasMotionKey=motionKey;atlasMotionTime=time;}
  const age=Math.max(0,time-atlasMotionTime), window=oneShotPreview[chosen];
  const selectedMotion={clip:chosen,rate:1,age,phase:window ? Math.min(.9998,(age%(window+.5))/window) : null};
  if(stand&&k===3&&!book.chaos){
    const attack=chosen==="attack",cycle=age%3.12,fire=cycle-.78;
    const charge=attack&&fire<0?cycle/.78:0;
    const modelReady=drawTower({k,l,branch:book.branch??1},0,.027,0,facing,1,"atlas",{time,preview:true,attackAge:attack&&fire>=0?fire:10,charge});
    if(attack&&fire>=0){
      const chain=[[0,spireHeight(l)+.027,0],[1.42,.57,.52],[1.16,.48,-.97],[-1.32,.52,-.69]]
      for(let j=1;j<chain.length;j++){
        const dt=fire-(j-1)*.19,target=chain[j]
        if(dt>=0&&dt<.32)stormBolts.bolt(chain[j-1],target,dt/.32,time,quality)
        if(dt>=.064)stormBolts.hit([target[0],target[2]],target[1],(dt-.064)/.94,time,quality)
      }
    }
    return modelReady;
  }
  if(stand&&(k===0||k===5)){
    const attack=chosen==="attack",cycle=age%2.91,fire=cycle-.78,duration=.51,star=k===5;
    const charge=attack&&fire<0?cycle/.78:0,aim=attack?1.18-facing-.16:0;
    const modelReady=drawTower({k,l,branch:book.branch??1},0,.027,0,facing,1,"atlas",{time,preview:true,attackAge:attack&&fire>=0?fire:10,charge,aim});
    if(attack&&fire>=0){
      const pos=[1.55,.64],path=f=>[pos[0]*f,flight(k,duration,f,.027+(star?eyeHeight:falconHeight)(l),.28),pos[1]*f]
      if(fire<duration)(star?starShot:falconShot)(path,fire/duration,time,quality)
      else (star?starHit:falconHit)(pos,.28,(fire-duration)/.87,quality)
    }
    return modelReady
  }
  if(stand&&k===7){
    const modelReady=drawTower({k,l,branch:book.branch??1,aura:book.aura??0},0,.027,0,facing,1,"atlas",{time,preview:true})
    return modelReady
  }
  if(stand&&k===6){
    const attack=chosen==="attack",cycle=age%2.86,fire=cycle-.78,duration=.61;
    const charge=attack&&fire<0?cycle/.78:0;
    const modelReady=drawTower({k,l,branch:book.branch??1},0,.027,0,facing,1,"atlas",{time,preview:true,attackAge:attack&&fire>=0?fire:10,charge});
    if(attack&&fire>=0){
      if(fire<duration)cutters.bolt([0,wingHeight(l)+.027,0],[1.61,.54,.86],fire/duration,time,quality,l);
      else cutters.hit([1.61,.86],.54,(fire-duration)/.81,time,quality);
    }
    return modelReady;
  }
  if(stand&&k===2){
    const attack=chosen==="attack",cycle=age%3.36,fire=cycle-.78,duration=.61;
    const charge=attack&&fire<0?cycle/.78:0;
    const modelReady=drawTower({k,l,branch:book.branch??1},0,.027,0,facing,1,"atlas",{time,preview:true,attackAge:attack&&fire>=0?fire:10,charge});
    if(attack&&fire>=0){
      const pos=[1.48,.74];
      if(fire<duration)iceStorm.bolt(f=>[pos[0]*f,(winterHeight(l)+.027)*(1-f)+.08*f+.62*f*(1-f),pos[1]*f],fire/duration,time,quality);
      else iceStorm.hit(pos,1.02,(fire-duration)/1.66,time,quality);
    }
    return modelReady;
  }
  if(stand&&k===1){
    const attack=chosen==="attack",cycle=age%3.36,fire=cycle-.78,duration=.76;
    const aim=attack?1.2-facing:0,charge=attack&&fire<0?cycle/.78:0;
    const modelReady=drawTower({k,l,branch:book.branch??1},0,.027,0,facing,1,"atlas",{time,preview:true,attackAge:attack&&fire>=0?fire:10,charge,aim});
    if(attack&&fire>=0){
      const [d,b]=muzzle(l),x=Math.sin(1.2),z=Math.cos(1.2);
      if(fire<duration)siege.bolt(f=>[x*(d+(1.72-d)*f),(b+.027)*(1-f)+.078*f+2.59*f*(1-f),z*(d+(1.72-d)*f)],fire/duration,time,quality);
      else siege.hit([x*1.72,z*1.72],.078,(fire-duration)/1.62,time,quality);
    }
    return modelReady;
  }
  if(stand&&k===4){
    const attack=chosen==="attack",cycle=age%3.3,fire=cycle-.78,duration=.55;
    const charge=attack&&fire<0?cycle/.78:0;
    const modelReady=drawTower({k,l,branch:book.branch??1},0,.027,0,facing,1,"atlas",{time,preview:true,attackAge:attack&&fire>=0?fire:10,charge});
    if(attack&&fire>=0){
      const pos=[1.39,.64];
      if(fire<duration)brews.bolt(f=>[pos[0]*f,(kettleHeight(l)+.027)*(1-f)+.17*f+4.22*f*(1-f),pos[1]*f],fire/duration,time,quality);
      else brews.hit(pos,.17,(fire-duration)/1.62,time,quality);
    }
    return modelReady;
  }
  if(book.chaos){
    const attack=chosen==="attack", {charge,since,heavy}=previewAttack(age);
    const modelReady=hearts.draw(0,.027,0,facing,1,time,attack?charge:0,attack?since:10,false,quality,true,attack?Math.atan2(1.635,.56):undefined);
    if(attack){
      const duration=heavy?.32:.22;
      const pos=[1.635,.56],p={from:[0,0],to:pos,preview:true,origin:2.736,end:.33,chaos:heavy?2:1};
      if(since<duration)attacks.bolt(p,since/duration,time,quality);
      else if(since<duration+.58)attacks.burst({pos,y:.33,radius:heavy?1.13:.76,chaos:p.chaos},(since-duration)/.58,quality);
    }
    return modelReady;
  }
  let modelReady=false;
  joint(0, 0.027, 0, facing, 0, 0, 1, () => {
    if (stand) {
      const o = { k, l, branch: book.branch ?? (l > 2 ? 1 : 0), aura:book.aura };
      modelReady=drawTower(o, 0, .027, 0, facing, 1, "atlas", {time, detail:true, preview:true});
      if(!modelReady&&!book.atlas)tower(o,time,true);
      return;
    }
    const moment = time % 8;
    const preview = book.atlas ? selectedMotion : moment > 6.7
      ? { clip: "cast", rate: 0, phase: (moment - 6.7) / 1.3 }
      : { clip: j === 12 || j === 14 ? "fly" : "idle", rate: 1, phase: null };
    if(tab===2&&j===15){modelReady=previewWarden(actors,facing,time,dt,selectedMotion);return;}
    if ((tab === 2 || skin) && bossStage.draw("book", j, 0, skin?.y??bossPositionY(j, 0.026 + flyHeight(j)), 0, facing, 1, preview)) {
      modelReady=true;
      if (j === 16) sphinxAura(time);
      return;
    }
    if(skin || tab===2)return;
    modelReady=actor("book", j, 0, 0.026 + flyHeight(j), 0, facing, 1,
      book.atlas ? (chosen==="spawn"?"idle":chosen) : flyHeight(j) ? "fly" : tab === 1 ? "idle" : moment > 6 ? "cast" : "idle",1,book.atlas?selectedMotion.phase:null);
  });
  let c = stand ? towers[k][6] : skin ? 0xb874ff : auraColors[j];
  for (let i = 0; i < 20; i++) {
    let a = i * 2.4 + time * 0.22,
      f = (i * 0.17 + time * 0.36) % 1;
    gem(
      shine + c,
      radius * sin(a),
      0.09 + f * 1.44,
      radius * cos(a),
      0.035 * (1 - f),
      0.082 * (1 - f),
      0.035,
    );
  }
  return modelReady;
}
export function navigate(p) {
  focus = p.map(clampView);
  zoom = Math.max(1.8, zoom);
}
const arrows = new Set();
addEventListener("keydown", (e) => {
  if (!document.querySelector("dialog[open]") && e.code.startsWith("Arrow"))
    arrows.add(e.code);
});
addEventListener("keyup", (e) => arrows.delete(e.code));
addEventListener("blur", () => arrows.clear());
import { relief, mapViewBox } from "./cartography.mjs";
let lastRadar = 0;
export function radar(s) {
  const t = performance.now() / 1000;
  let map = document.getElementById("map");
  if (!map || (map.childElementCount && t - lastRadar < 0.11)) return;
  lastRadar = t;
  const circle = ([x, z], r, c) =>
    '<circle cx="' + x + '" cy="' + z + '" r="' + r + '" fill="' + c + '"/>';
  map.innerHTML =
    `<svg viewBox="${mapViewBox(s.map)}">${relief(s.map)}` +
    ((s.map === "demo" || s.map === "south-study") ? fields[s.map].roads : fields[s.map].paths)
      .map(
        (a, i) =>
          '<polyline fill="none" stroke="' +
          ((s.map === "demo" || s.map === "south-study") && i === 4 ? "#edcd88" : s.gates.includes(i) ? "#a18856" : "#425551") +
          '" stroke-width=".89" points="' +
          a.join(" ") +
          '"/>',
      )
      .join("") +
    plots
      .map((p, j) =>
        p ? circle(
          p,
          s.built[j] ? 0.64 : 0.312,
          ["#4fcded", "#ffb354", "#d683eb", "#7fffa4"][owner(s, j)] ||
            "#4a5559",
        ) : "",
      )
      .join("") +
    s.units
      .filter((u) => !u.hidden)
      .map((u) =>
        circle(
          u.pos,
          u.k === 9 ? 0.93 : 0.47,
          isSquad(s.map)
            ? ["#50cbff", "#ffae49", "#f898ff", "#7fffa4"][u.i]
            : "#ff5b3e",
        ),
      )
      .join("") +
    circle(fields[s.map].ogre, 0.93, "#db8dff") +
    (activeMerchant(s) ? circle(merchantSite(s.map), 1.02, "#eab462") + circle(merchantSite(s.map), .63, "#247f75") : "") +
    circle(fields[s.map].core, 1.25, "#65ffd7") +
    '<rect stroke="#dbefff" stroke-width=".23" fill="#ffffff09" x="' +
    (focus[0] - cam.right) +
    '" y="' +
    (focus[1] - cam.top / sin(angle)) +
    '" width="' +
    cam.right * 2 +
    '" height="' +
    (cam.top * 2) / sin(angle) +
    '"/></svg>';
}
let cinema = null;
const finaleClock = createFinaleClock();
export function setup(state, select) {
  let clock = 0;
  const canvas = r.domElement;
  canvas.addEventListener("webglcontextlost",()=>{
    document.dispatchEvent(new Event("vale-atlas-context-lost"));
  });
  canvas.addEventListener("webglcontextrestored", () => {
    // Rebuild the static depth/colour pass before drawing any actor.
    prevView = "";
    curseFxPool.warmed=false;
    r.shadowMap.needsUpdate = true;
  });

  function pick(e) {
    ray.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      cam,
    );
    const v = ray.ray.intersectPlane(plane, new T.Vector3());
    if (!v) return -1;
    const s = state().s;
    let best = 1,
      result = -1;
    function test(x, z, y, h, r, value) {
      // Project the model from feet to head along the orthographic camera axis.
      const top = z - (y + h - 0.26) / Math.tan(angle),
        bottom = z - (y - 0.26) / Math.tan(angle);
      const gap = Math.max(0, top - v.z, v.z - bottom);
      const score =
        ((x - v.x) ** 2 + (gap * sin(angle)) ** 2) / r ** 2 +
        0.04 * Math.abs(v.z - (top + bottom) / 2);
      if (score < best) {
        best = score;
        result = value;
      }
    }
    test(...fields[s.map].ogre, 0, 3.05, 1.52, -1000000);
    if (activeMerchant(s)) test(...merchantSite(s.map), 0, 2.98, 1.73, "merchant");
    for (const [id, o] of Object.entries(s.built))
      test(
        ...o.pos,
        0.26,
        (o.chaos ? 4.17 : heights[o.k] + 0.1 * (o.l - 1)) * 0.91,
        0.9,
        Number(id),
      );
    for (const u of targets) test(u.x, u.z, u.y, u.height, u.r, -u.id - 1);
    if (result !== -1) return result;
    return plots.findIndex((p) => p && distance(p, [v.x, v.z]) < 0.96);
  }
  canvas.onwheel = (e) => {
    const a=state();
    if(a.book?.atlas){atlasWheel=T.MathUtils.clamp(atlasWheel*Math.exp(-e.deltaY*.00085),.75,1.85);return;}
    if (a.s && !a.atlasOpen) {
      let before = zoom;
      zoom = T.MathUtils.clamp(zoom * Math.exp(-e.deltaY * 0.001), isHeartFamily(mapName)?1:.76, 6.2);
      let q = 1 - before / zoom;
      focus[0] += ((e.clientX / innerWidth) * 2 - 1) * cam.right * q;
      focus[1] +=
        (((e.clientY / innerHeight) * 2 - 1) * cam.top * q) / sin(angle);
      focus = focus.map(clampView);
    }
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if(state().atlasOpen&&!state().book)return;
    drag = [e.clientX, e.clientY, ...focus, spin, tilt, e.button, angle];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      let dx = e.clientX - drag[0],
        dy = e.clientY - drag[1];
      if (state().book) {
        spin = drag[4] + dx * 0.012;
        tilt = T.MathUtils.clamp(drag[5] + dy * 0.005, 0.035, 1.15);
      } else if (drag[6] === 2)
        angle = isHeartFamily(mapName)?T.MathUtils.clamp(drag[7]+dy*.0014,.72,.84):T.MathUtils.clamp(drag[7] + dy * 0.005, 0.43, 1.32);
      else
        focus = [
          drag[2] - (dx * cam.right * 2) / innerWidth,
          drag[3] - (dy * cam.top * 2) / innerHeight / sin(angle),
        ].map(clampView);
    } else if (state().s && !state().atlasOpen) {
      hover = pick(e);
      const ss = state().s,
        me = owner(ss, hover);
      canvas.title =
        hover === "merchant" ? "Лавка Странствующего алхимика" :
        hover >= 0 && me >= 0 && !isOpen(ss, hover)
          ? "Закрытая площадка P" +
            (me + 1) +
            " · " +
            landPrice(ss, me) +
            " золота или 1 токен"
          : "";

      canvas.style.cursor = hover === -1 ? "grab" : "pointer";
    }
  };
  canvas.onpointerleave = () => {
    hover = -1;
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerup = (e) => {
    if (!drag) return;
    let click = drag[6] === 0 && distance(drag, [e.clientX, e.clientY]) < 6;
    drag = null;
    if (click && state().s && !state().atlasOpen) select(pick(e));
  };
  let lastTime = 0,
    prevBook = false,
    w = 0,
    h = 0;
  const meter = document.createElement("output");
  meter.id = "perf";
  meter.hidden = true;
  document.body.append(meter);
  let windowStart = 0,
    frames = 0,
    lastDraw = 0,
    samples = [];
  addEventListener("keydown", (e) => {
    if (e.code === "F8" && !e.repeat && state().s) {
      meter.hidden = !meter.hidden;
      windowStart = lastDraw = 0;
      frames = 0;
      samples = [];
      meter.textContent = "FPS …";
    }
  });
  function stats(ms) {
    if (meter.hidden) return;
    if (!windowStart || ms - lastDraw > 4000) {
      windowStart = lastDraw = ms;
      frames = 0;
      samples = [];
      return;
    }
    samples.push(ms - lastDraw);
    lastDraw = ms;
    frames++;
    if (ms - windowStart < 1200) return;
    samples.sort((a, b) => a - b);
    meter.textContent =
      Math.round((1000 * frames) / (ms - windowStart)) +
      " FPS  ·  p95 " +
      samples[Math.floor(0.95 * frames)].toFixed(1) +
      " мс  ·  " +
      r.domElement.width +
      "×" +
      r.domElement.height + (soft ? " · SW" : " · GPU");
    meter.title=gpuName + (soft ? " · Software renderer" : " · Hardware renderer");
    samples = [];
    frames = 0;
    windowStart = ms;
  }
  addEventListener("keydown", (e) => {
    if (e.code === "Escape")
      document.documentElement.classList.remove("panorama");
    if (
      e.code === "F9" &&
      !e.repeat &&
      state().s &&
      !state().book &&
      !document.querySelector("dialog[open]")
    )
      document.documentElement.classList.toggle("panorama");
  });
  let redMoon;
  let onTitle = false,juiceInMatch=false;
  function frame(ms) {
    requestAnimationFrame(frame);
    const { s, id, book, selectedUnit, localPlayer, atlasOpen } = state();
    const f = finaleClock.frame(s,ms);
    const finishing = s?.phase === "lost" || s?.phase === "won";
    const activeFinale = finishing && f < finaleDuration;
    const presentation = finalePresentation(s,f);
    if(!atlasOpen){atlasWheel=1;atlasMotionKey="";}
    if (document.hidden) {
        return;
    }
    if(s?.mode==="curse")juiceInMatch=true;
    else if(juiceInMatch){resetCombatJuice();resetCombatJuiceVfx();resetCombatJuiceAudio();juiceInMatch=false;}
    // A pending Atlas selection never renders the battlefield or stale book.
    // The host/client simulation is independent of this local render loop.
    if(atlasOpen&&!book){
      if(!canvas.hidden)canvas.hidden=true;
      prevView="";lastTime=ms*.001;return;
    }
    if (!book && !s) {
      heartCollapse.value=0;
      // The title is CSS-only. Never toggle the WebGL canvas twice each
      // animation frame: doing so dirties the style tree and compositor even
      // when the visible UI has not changed. Clear battle layers only once
      // when moving into a title screen (including after Atlas inspection).
      if (!onTitle) {
        meter.hidden = true;
        labelBossEffects(null); labelCurseEffects(null);
        canvas.title = "";
        core.hidden = true;
        mapStatus.hidden=true;
      }
      const motion=localStorage.valeBackdrop ?? (matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "on");
      if(document.body.dataset.menuMotion!==motion)document.body.dataset.menuMotion=motion;
      if (!canvas.hidden) canvas.hidden=true;
      onTitle=true;
      return;
    }
    if (canvas.hidden) canvas.hidden=false;
    if (onTitle) {
      onTitle = false;
      w = 0;
      prevView = "";
      lastTime = ms * 0.001;
    }
    if (s && !atlasOpen && arrows.size) {
      let speed =
        (Math.min(0.1, ms * 0.001 - lastTime) *
          16 *
          (Number(localStorage.valePan) || 1)) /
        zoom;
      focus = [
        focus[0] + (arrows.has("ArrowRight") - arrows.has("ArrowLeft")) * speed,
        focus[1] + (arrows.has("ArrowDown") - arrows.has("ArrowUp")) * speed,
      ].map(clampView);
    }
    // Locate this player's entrance once. Camera controls remain available.
    if (!atlasOpen && s?.mode!=="curse" && s?.w === 40 && s.phase === "fight" && lastBoss !== 40) {
      const local = s.units.find((u) => u.i === localPlayer && u.boss === 6);
      if (local) {
        focus = [local.pos[0], local.pos[1] - 1.24];
        zoom = 2.3;
      }
    }
    if (finishing && !cinema) cinema = { from: [...focus], angle, zoom };
    if (!atlasOpen && finishing) {
      document.documentElement.classList.remove("panorama");
      if(s.mode!=="curse" || s.phase==="lost"){
        const last = s.fallenWardens?.at(-1);
        const slain = last?.at === s.elapsed && s.phase === "won";
        const a = Math.min(1, f / (slain ? 0.63 : 1.75)),
          e = a * a * (3 - 2 * a);
        const strike=f-THRONE_BREAK;
        const shake = s.phase==="lost" && !reduceMotion.matches && juiceSettings().shake && strike>=0
          ? .125*Math.exp(-strike*6.4) : 0;
        const fallingHeart=s.phase==="lost"&&isHeartFamily(s.map);
        const bearing=fallingHeart?abyssBearing(fields[s.map].bridgeAngles):0;
        const target=fallingHeart?[Math.cos(bearing)*1.15,Math.sin(bearing)*.72-.20]:slain?last.pos:fields[s.map].core;
        focus = target.map(
          (x, j) =>
            cinema.from[j] * (1 - e) + (x - j) * e + shake * sin(f * 61 + j * 3),
        );
        if(!isHeartFamily(mapName))angle = cinema.angle * (1 - e) + 0.73 * e;
        zoom =
          cinema.zoom * (1 - e) +
          (slain ? 4.16 : s.phase === "won" ? 3.2 + 0.35 * f : fallingHeart?2.63:4.22) * e;
      }
    }
    let aspect = innerWidth / innerHeight,
      t = ms * 0.001,
      view = book
        ? (book.atlas ? "album/"+book.requestId+"/"+book.previewSeq : "album")
        : [innerWidth, innerHeight, ...focus, zoom, angle].join();
    if (
      (soft || book?.atlas) &&
      view === prevView &&
      ms - viewTime < (book ? (soft?66:33) : activeFinale || s.phase === "fight" ||
        (s.phase==="prep" && !s.paused && !s.sync && Object.keys(s.built).length) ? 16 : isHeartFamily(s.map)&&!s.paused&&!s.sync&&weatherAt(s).rain>.008 ? 33 : 100) &&
      !drag
    ) {
      if (s&&!atlasOpen) radar(s, t);
      return;
    }
    viewTime = ms;
    let dt = Math.min(0.12, t - lastTime);
    lastTime = t;
    if (!book && (s?.paused || s?.sync || (s?.phase === "lost" && f >= finaleDuration))) dt = 0;
    if (!book) clock += dt;
    t = book ? ms * .001 : clock;
    if(s?.mode==="curse"){
      updateCombatJuiceVfx(s,clock,localPlayer);
      updateCombatJuiceAudio(s,localPlayer);
    }
    if (w !== innerWidth || h !== innerHeight) {
      w = innerWidth;
      h = innerHeight;
      r.setSize(w, h);
    }
    if (!!book !== prevBook || !prevView) {
      let d = book ? 3.4 : s?.map === "moonfall" ? 25 : 34;
      Object.assign(sun.shadow.camera, {
        left: -d,
        right: d,
        top: d,
        bottom: -d,
        far: 77,
      });
      if (!book && s?.map === "moonfall") sun.position.set(-21, 19, 13);
      else sun.position.set(-15, 24, 10);
      sun.shadow.camera.updateProjectionMatrix();
      back.intensity = book ? 2.8 : 0.57;
      sun.shadow.normalBias = book ? 0.004 : 0.03;
      prevBook = !!book;
    }
    if (s && !baked && !book) {
      // Pass-family maps need Veyron's casting. A failed load is safe: the
      // ward uses the existing low-detail sentinel instead of a null mesh.
      if (bakeFailed) { showMapStatus(true); return; }
      if (quality>0 && ["pass","demo","south-study"].includes(s.map) && wardenState==="pending") {
        showMapStatus();return;
      }
      showMapStatus();
      try {
        if(isHeartFamily(s.map)&&(!towerGeometryReady||!currentHeartVista(s.map).mount()))return;
        begin(atlas);
        landscape(base, quality, () => { prevView = ""; });
        end();
        baked = true;
        mapBakeCount++;
        r.domElement.dataset.mapBakes=String(mapBakeCount);
        r.domElement.dataset.staticChildren=String(base.children.length);
      }catch(error){
        // Do not retry a partial build every animation frame. The user can
        // still exit from the HUD; the next match performs a clean rebuild.
        baked=true;bakeFailed=true;console.error("VOIDWARD map bake failed",error);
        showMapStatus(true);return;
      }
    }
    if(s && bakeFailed&&!book){showMapStatus(true);return;}
    if (syncSouthThrone(base, s)) prevView = "";
    if(s&&!book){
      // Heart's empty-slot markers are a tiny dynamic batch, not terrain.
      // A purchase/sale should not invalidate the software static depth/color
      // map just to erase a ring. Existing maps retain their cached pedestals.
      const changed=plotArt.update(s,plots,isHeartFamily(s.map)?actors:base);
      if(changed&&!isHeartFamily(s.map))prevStatic=undefined;
      plotArt.show(true);
    }else plotArt.show(false);
    const heartState=!book&&s?{ogre:fields[s.map].ogre,phase:s.phase,countdown:s.countdown,merchant:activeMerchant(s),elapsed:s.elapsed,visit:s.merchant,state:presentation}:null;
    vista.tick(!book&&s?.map==="heart",t,isNewHeart(s?.map)?null:heartState,quality,focus,soft);
    familyVista.tick(!book&&isNewHeart(s?.map),t,isNewHeart(s?.map)?heartState:null,quality,focus,soft);
    merchantStage.update(book||isHeartFamily(s?.map)?null:s);
    gateStage.update(book?null:s,s?fields[s.map]:null,t,quality,soft);
    let skyKey = daylight(book ? null : presentation, scene, sun, back, hemi, mist);
    if(!book&&isHeartFamily(s?.map)){
      const current=currentHeartVista(s.map);
      skyKey += "/"+current.lightSky(presentation,sun,back,hemi,scene)+"/"+current.weather(presentation,quality,soft);
      if(s.phase==="lost")skyKey += "/fallen:"+Number(f>THRONE_BREAK+.35);
    }
    setHeartActorLighting(!book&&isHeartFamily(s?.map),lightState.value);
    if (!book && s?.map === "moonfall") {
      // Stronger, lower key light. Re-evaluate from the sky state each frame.
      sun.intensity *= 1.46;
      hemi.intensity *= .75;
      scene.environmentIntensity *= .77;
    }
    wind.value = t;
    if (!book && redMoon !== Math.round(lightState.value.z * 50)) {
      redMoon = Math.round(lightState.value.z * 50);
      document.body.style.setProperty("--redMoon", String(redMoon / 50));
    }
    curseAtmosphereVisual(book?null:s,scene,sun,hemi,mist);
    if(!book&&s?.mode==="curse"){
      const pulse=combatLightPulse(s,t,localPlayer);
      if(pulse>0){hemi.intensity*=1+pulse;back.intensity*=1+pulse;}
    }
    scene.fog = book ? null : mist;
    base.visible = !book;
    hideWardens();
    openStage(actors, t, dt, quality, book ? 7 : zoom);
    hearts.begin();
    attacks.begin();brews.begin();siege.begin();iceStorm.begin();stormBolts.begin();cutters.begin();signals.begin();
    openTowerStage(actors,!!book?.atlas);
    bossStage.begin(actors, dt);
    structures(book ? null : s);
    begin(moving);
    abyssStage.begin(book?null:s,t,quality);
    let atlasModelReady=false;
    if (book) { spellStage.reset(); curseFxPool.group.visible=false; labelBossEffects(null); labelCurseEffects(null); if(juiceInMatch)renderCombatJuice(s,clock,localPlayer,projectGround); atlasModelReady=showcase(book, t, aspect, dt); }
    else {
      const gateMap=isHeartFamily(s.map);
      const variantBounds=isNewHeart(s.map)?fields[s.map].bounds:null;
      cam.top = (variantBounds ? Math.max((variantBounds[1]+2)*sin(angle)+2.1,(variantBounds[0]+2)/aspect) : gateMap ? Math.max(16.85,28.15/aspect) : Math.max(19.35, 27.9 / aspect)) / zoom;
      if(gateMap){
        const dx=Math.max(0,(variantBounds?variantBounds[0]+2:30.85)-cam.top*aspect),dz=Math.max(0,(variantBounds?(variantBounds[1]+2)*sin(angle)+2.1:19.95)-cam.top)/sin(angle);
        const middle=-1.28/Math.tan(.777);
        focus[0]=T.MathUtils.clamp(focus[0],-dx,dx);
        focus[1]=T.MathUtils.clamp(focus[1],middle-dz,middle+dz);
      }
      cam.bottom = -cam.top;
      cam.left = -(cam.right = cam.top * aspect);
      listenAt(focus, cam.right, cam.top / sin(angle));
      cam.updateProjectionMatrix();
      if(s.mode==="curse" && !finishing){
        const [jx,jz]=combatShake(s,t,localPlayer);
        cam.position.set(focus[0]+jx,60*sin(angle),focus[1]+jz+60*cos(angle));
        cam.lookAt(focus[0]+jx,0,focus[1]+jz);
        cam.updateMatrixWorld(true);
      }else{
        cam.position.set(focus[0], 60 * sin(angle), focus[1] + 60 * cos(angle));
        cam.lookAt(focus[0], 0, focus[1]);
      }
      radar(s, t);
      ambience(t, s.hp / s.maxHp, coreFeedback(s, t), presentation);
      abyssStage.gates(t,quality);
      for (const drop of s.pickups)
        if (drop) {
          const a = s.elapsed - drop.at;
          if (a < 1.25) {
            const [x, z] = drop.pos,
              y = 0.6 + 2.7 * a - 1.12 * a * a;
            jewel(shine + 0xbc55ff, x, y, z, 0.36, 0.63, 0.36, 5 * t);
            glow(0xc878ff, x, y, z, 1.45);
            for (let j = 0; j < 7; j++)
              gem(
                shine + 0xfad1ff,
                x + 0.3 * cos(j * 3 + t),
                y - j * 0.12,
                z + 0.3 * sin(j * 3 + t),
                0.06,
                0.1,
                0.06,
              );
          }
        }
      renderOverlays(
        s,
        (pos, y) => {
          mark.set(pos[0], y, pos[1]).project(cam);
          return [
            (mark.x + 1) * innerWidth * 0.5,
            (1 - mark.y) * innerHeight * 0.5,
          ];
        },
        hover,
      );
      labelBossEffects(atlasOpen ? null : s,(p,y)=>{
        mark.set(p[0],y,p[1]).project(cam);
        return [(mark.x+1)*innerWidth*.5,(1-mark.y)*innerHeight*.5];
      });
      drawBossEffects(s,t,quality);
      const curseMode=s.mode==="curse";
      const spellState=s.curse?.spells;
      const casting=curseMode&&((spellState?.fx??[]).some(e=>e.until>s.elapsed&&e.kind!=="draft"&&e.kind!=="zone")||(spellState?.zones??[]).some(e=>e.until>s.elapsed)||s.shots.length>12||(s.curse?.combatEvents??[]).some(e=>s.elapsed-e.at<.55));
      const spellDetail=curseFrameBudget.sample(curseLastFrame?ms-curseLastFrame:16,casting,curseDetail(quality));
      curseLastFrame=ms;
      setCurseDetail(spellDetail);
      beginCurseFx(curseFxPool,curseMode,spellDetail,[focus[0]-cam.right-3,focus[0]+cam.right+3,focus[1]-cam.top/sin(angle)-4,focus[1]+cam.top/sin(angle)+4]);
      if(s.phase==="lost"){
        const opts=juiceSettings();
        spellStage.throne(fields[s.map].core,f,quality,reduceMotion.matches?{...opts,flash:false,particles:"low"}:opts);
      }else{
        const spellPass=spellStage.begin(curseMode,quality,curseMode?juiceSettings():null,spellDetail,t);
        drawCurseEffects(s,t,quality,localPlayer,spellPass);
      }
      spellStage.end();
      if(s.phase!=="lost")drawCombatJuiceVfx(s,t,localPlayer,spellDetail);
      objects(s);
      combat(s,t,dt,selectedUnit,localPlayer,spellDetail,finishing ? f : s.finale,id);
      endCurseFx();
      if(curseMode&&s.phase==="prep")prewarmCurseFx(curseFxPool);
      labelCurseEffects(atlasOpen?null:s,localPlayer,projectGround);
      if(curseMode)renderCombatJuice(s,t,localPlayer,projectGround);
      if (!finishing && (id >= 0 || hover >= 0)) {
        let j = id >= 0 ? id : hover,
          [x, z] = plots[j],
          range = s.built[j]?.slots
            ? combatStats(s, s.built[j]).range
            : s.built[j]?.range;
        ring(shine + 0xffe396, x, isHeartFamily(s.map)?.352:s.built[j] ? 0.053 : 0.316, z, 1.952, 1.952, 1.952, 0, PI / 2);
        if (id >= 0 && range && s.built[j]?.k!==7)
          for (let i = 0; i < 88; i++) {
            let a = (i * TAU) / 88 + t * 0.116;
            box(
              shine + (auras[s.built[j]?.aura]?.color || 0xf3d875),
              x + sin(a) * range,
              0.165,
              z + cos(a) * range,
              0.049 * range,
              0.029,
              0.038,
              a,
            );
          }
      }
    }
    end();
    endStage();
    closeTowerStage();
    attacks.setShadows(quality>=2 && (!soft || !!book));
    attacks.finish();brews.finish();siege.finish();iceStorm.finish();stormBolts.finish();cutters.finish();signals.finish();
    bossStage.end();
    paint(view + ((soft||isHeartFamily(mapName)) && !book ? skyKey : "")+
      (isHeartFamily(s?.map)&&!book?cam.position.x+","+cam.position.z:""),book);
    if(finishing&&!book&&f>=finaleDuration)document.body.removeAttribute("data-finale-playing");
    if(book?.atlas&&atlasModelReady&&!gl.isContextLost()&&document.querySelector("#worldAtlas[data-preview-pending]"))
      document.dispatchEvent(new CustomEvent("vale-atlas-painted",{detail:{requestId:book.requestId,previewSeq:book.previewSeq}}));
    if(s&&!book&&!towerProgramsReady&&!towerProgramsPending){
      towerProgramsPending=true;
      const epoch=towerWarmEpoch;
      // Let the first map frame reach the screen; compile outside the draw
      // callback, then signal map-painted. A slow/unsupported GPU cannot
      // hold the map loading overlay indefinitely.
      setTimeout(()=>{
        if(epoch!==towerWarmEpoch)return;
        const task=prepareTowerPrograms(r,cam,scene);
        let timer;
        Promise.race([task,new Promise(resolve=>{timer=setTimeout(resolve,4500);})]).finally(()=>{
          clearTimeout(timer);
          if(epoch===towerWarmEpoch){towerProgramsReady=true;towerProgramsPending=false;}
        });
      },0);
    }
    if(s&&!book&&!firstMapPaint&&towerProgramsReady){
      firstMapPaint=true;mapStatus.hidden=true;
      r.domElement.dataset.mapReady="true";
      window.dispatchEvent(new Event("vale-map-painted"));
      prepareActorsAfterMap();
    }
    stats(ms);
    prevView = view;
  }
  requestAnimationFrame(frame);
}
