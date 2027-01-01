import { visual } from "./tuning.mjs";
import { prepareHeartActorLighting } from "./heart-actor-light.mjs";
import { shareSteel } from "./forge.mjs";
import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { clone } from "./SkeletonUtils.js";
import { finalTiming } from "./waves.mjs";
const { sin, cos, PI, abs, min, max, pow } = Math,
  TAU = PI * 2,
  V = (...p) => new T.Vector3(...p),
  smooth = T.MathUtils.smoothstep,
  clamp = T.MathUtils.clamp;
function glowMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const ctx = c.getContext("2d"),
    k = ctx.createRadialGradient(96, 96, 0, 96, 96, 96);
  for (let [r, a] of [
    [0, 1],
    [0.11, 0.71],
    [0.25, 0.33],
    [0.49, 0.112],
    [0.75, 0.036],
    [1, 0],
  ])
    k.addColorStop(r, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = k;
  ctx.fillRect(0, 0, 192, 192);
  return new T.CanvasTexture(c);
}
function inscriptions() {
  const c = document.createElement("canvas");
  c.width = c.height = 1536;
  let x = c.getContext("2d");
  x.translate(768, 768);
  x.strokeStyle = "white";
  x.lineWidth = 2;
  for (let r of [512, 534, 647, 659, 709]) {
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.stroke();
  }
  for (let j = 0; j < 60; j++) {
    x.rotate(TAU / 60);
    x.beginPath();
    x.moveTo(-11, 680);
    x.lineTo(0, j % 5 ? 694 : 736);
    x.lineTo(11, 680);
    x.lineTo(0, 668);
    x.closePath();
    x.stroke();
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(0, 555);
    x.lineTo(0, 623);
    x.moveTo(-17, 561);
    x.lineTo(14, 591);
    x.lineTo(0, 607);
    if (j % 3 !== 0) {
      x.moveTo(14, 559);
      x.lineTo(-16, 589);
      x.lineTo(-16, 612);
    }
    if (j % 2) {
      x.moveTo(-15, 625);
      x.lineTo(15, 600);
    }
    x.stroke();
    x.lineWidth = 2;
    if (j % 5 === 0) {
      x.beginPath();
      x.moveTo(-36, 534);
      x.lineTo(0, 423);
      x.lineTo(36, 534);
      x.stroke();
    }
  }
  return new T.CanvasTexture(c);
}

// The combat rig shares immutable geometry and PBR maps. Each lane needs its
// own mixer, skin, dissolve uniform, strike ribbon and particles.
const instances = new Map();
let asset, loading;
export function loadWarden() {
  return (loading ??= new GLTFLoader().loadAsync("./veyron.glb").then((g) => {
    asset = g;
    shareSteel(g.scene, glyphs);
  }));
}
const blob = glowMap(),
  glyphs = inscriptions(),
  plane = new T.PlaneGeometry(1, 1);
function create(glb) {
  const world = new T.Group(),
    model = clone(glb.scene);
  const add = (o, x = 0, y = 0, z = 0, parent = world) => {
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const mesh = (g, m, ...p) => add(new T.Mesh(g, m), ...p);
  const flare = (color, size, opacity = 1, ...p) => {
    const o = add(
      new T.Sprite(
        new T.SpriteMaterial({
          map: blob,
          color,
          blending: T.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity,
          toneMapped: false,
          fog: false,
        }),
      ),
      ...p,
    );
    o.scale.setScalar(size);
    return o;
  };
  const energy = (color, map = glyphs) =>
    new T.MeshBasicMaterial({
      map,
      color,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      toneMapped: false,
    });
  const wheel = (rad, y, col, parent = world) => {
    const ring = mesh(plane, energy(col), 0, y, 0, parent);
    ring.scale.setScalar(rad * 2);
    ring.rotation.x = -PI * 0.5;
    return ring;
  };

  const soul = { position: V() };
  const seal = wheel(4.46, 0.024, 0x3bf6ff),
    pulse = wheel(3, 0.05, 0x6affff);
  const ao = (x, z, w, h, o) => {
    const shadow = mesh(
      plane,
      new T.MeshBasicMaterial({
        color: 0x000000,
        map: blob,
        transparent: true,
        opacity: o,
        depthWrite: false,
      }),
      x,
      0.016,
      z,
    );
    shadow.rotation.x = -PI / 2;
    shadow.scale.set(w, h, 1);
    return shadow;
  };
  ao(0, 0, 5.8, 3.5, 1.16);
  const feet = [ao(-0.8, 0, 1.9, 2.49, 1.45), ao(0.8, 0, 1.9, 2.49, 1.45)];
  const mixer = new T.AnimationMixer(model);
  const clips = Object.fromEntries(
    glb.animations.map((a) => [a.name, mixer.clipAction(a)]),
  );
  const skeletons = new Set(),
    parts = {},
    luminous = [],
    dissolve = { value: 0 };
  model.traverse((o) => {
    if (o.isBone) parts[o.name] = o;
    if (o.skeleton) skeletons.add(o.skeleton);
    if (o.isSkinnedMesh) {
      o.material = o.material.clone();
      o.material.envMapIntensity = 2.15;
      o.frustumCulled = false;
      o.castShadow = o.receiveShadow = true;
      if (o.material.emissive.lengthSq?.() || o.material.emissive.getHex())
        luminous.push(o.material);
      o.material.onBeforeCompile = (sh) => {
        sh.uniforms.fade = dissolve;
        sh.vertexShader =
          "varying vec3 rest;\n" +
          sh.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n rest=position;",
          );
        sh.fragmentShader =
          "uniform float fade; varying vec3 rest;\n" +
          sh.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
 float q=rest.y*.159+.037*sin(rest.x*17.+rest.y*12.)*cos(rest.z*28.-rest.y*9.)+.034*sin(rest.x*82.+rest.z*46.);
 if(fade>0.){if(q<fade-.109)discard;outgoingLight+=vec3(.01,1.52,2.91)*(1.-smoothstep(.0,.022,abs(q-fade+.109)));}
 outgoingLight += vec3(.029,.102,.143)*pow(1.0-saturate(dot(normal,normalize(vViewPosition))),3.0);
 #include <opaque_fragment>`,
          );
      };
    }
  });
  // Keep the authored rig and its dissolve shader; lift only opaque body
  // materials during Heart night, never the Warden's spell or shadow sprites.
  prepareHeartActorLighting(model,false,false,.62);
  world.add(model);
  const pivot = (bone, x, y, z) => {
    let p = parts[bone];
    return add(new T.Group(), ...p.worldToLocal(V(x, y, z)), p);
  };
  const head = pivot("Crown", 0, 4.32, 0.85),
    hand = pivot("Hand-1", -1.77, 2.58, 1.35),
    heart = pivot("Chest", 0, 3.4, 1.16),
    blade = pivot("Eclipse", 2.19, 3.759, 1.46);
  for (let s of [-1, 1]) {
    let e = flare(0x03ffff, 0.565, 0.85, s * 0.141, 0, 0, head);
    e.scale.y = 0.262;
  }
  const core = flare(0x00f7ff, 1.46, 0.56, 0, 0, 0, heart),
    cut = flare(0x2dfaff, 1.57, 0.57, 0, 0, 0, blade);
  const fire = flare(0x00fcff, 1.53, 0.9, 0, 0, 0, hand),
    seed = mesh(
      new T.OctahedronGeometry(0.163),
      energy(0x44ffff, null),
      0,
      0,
      0,
      hand,
    );
  const orbit = [0, 1, 2].map((k) =>
    mesh(
      new T.TorusGeometry(0.25 + k * 0.05, 0.008, 6, 45),
      energy(k ? 0x0fa59f : 0xffe7a1, null),
      0,
      0,
      0,
      hand,
    ),
  );
  const corona = wheel(2.35, 3.65, 0x45d8ec);
  corona.position.z = -1.33;
  corona.rotation.x = 0;
  const haze = flare(0x08aed6, 9, 0.61, 0, 3.43, -2.6);
  const getWorld = (o) => world.worldToLocal(o.getWorldPosition(V()));

  // Sample the axe edge on the actual rig. Seeking and slow motion use the same sweep.
  const waypoints = [];
  const strike = clips.attack.play();
  for (let j = 0; j <= 96; j++) {
    strike.time = (j / 96) * strike.getClip().duration * 0.9;
    mixer.update(0);
    waypoints.push(
      [V(2.36, 3.03, 0.993), V(3.323, 3.819, 0.993), V(3.113, 4.414, 0.99)].map(
        (v) => parts.Eclipse.localToWorld(v.sub(V(1.76, 2.2, 0.95))),
      ),
    );
  }
  strike.stop();
  const ribbon = new T.BufferGeometry(),
    idx = [],
    rgb = [];
  for (let i = 0; i <= 24; i++)
    for (let j = 0; j < 9; j++) {
      let k = i * 9 + j,
        b =
          pow(1 - i / 24, 2.1) *
          [0, 0.021, 0.075, 0.12, 0.4, 0.084, 0.14, 0.81, 0][j];
      rgb.push(0.16 * b, b * 0.85, b);
      if (i && j) idx.push(k - 10, k - 1, k, k - 10, k, k - 9);
    }
  ribbon.setAttribute(
    "position",
    new T.Float32BufferAttribute(new Float32Array(rgb.length), 3),
  );
  ribbon.setIndex(idx);
  ribbon.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  const trail = mesh(ribbon, energy(0xffffff, null));
  trail.material.vertexColors = true;
  trail.frustumCulled = false;
  const count = 1050,
    buffer = new T.BufferGeometry(),
    position = new T.BufferAttribute(new Float32Array(count * 3), 3),
    color = position.clone();
  buffer.setAttribute("position", position);
  buffer.setAttribute("color", color);
  let salt = 9621;
  const random = () =>
    (salt = (Math.imul(1664525, salt) + 1013904223) >>> 0) / 4294967296;
  const particles = Array.from({ length: count }, () => [
    random() * TAU,
    random(),
    random(),
    random(),
  ]);
  const sparks = add(
    new T.Points(
      buffer,
      new T.PointsMaterial({
        map: blob,
        size: 3.2,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    ),
  );
  sparks.frustumCulled = false;
  const spell = wheel(1.4, 0, 0x57ffff, hand),
    explosion = flare(0xb0ffff, 2, 1);
  const mist = Array.from({ length: 24 }, (_, i) => flare(0x45cde2, 3, 0.16));
  function effects(t, u, mode) {
    const dead =
        mode === "death" ? smooth(u, visual.wardenFadeStart, 0.998) : 0,
      born = mode === "intro" ? smooth(u, 0, 0.385) : 1,
      alive = born * (1 - dead);
    const cast =
      mode === "cast" ? smooth(u, 0.07, 0.55) * (1 - smooth(u, 0.64, 0.95)) : 0;
    const impact = {
      attack: 0.512,
      hit: 0.113,
      cast: 0.598,
      death: 0.51,
      intro: 0.312,
    }[mode];
    const stage = (u - impact) * clips[mode].getClip().duration,
      shock = stage >= 0 && stage < 1.04 ? stage / 1.04 : -1;
    let blast = shock >= 0 ? pow(1 - shock, 3) : 0;
    const center =
      mode === "hit"
        ? getWorld(heart)
        : mode === "attack"
          ? waypoints[55][1].clone()
          : mode === "cast"
            ? getWorld(hand)
            : V(0, 1.3, 0);
    const hot = mode === "hit" || mode === "attack";
    explosion.position.copy(center);
    explosion.material.color.set(hot ? 0xff7d22 : 0x29faff);
    explosion.material.opacity = blast * 1.91;
    explosion.scale.setScalar(4 + blast);
    dissolve.value = 1.13 * dead;
    model.visible = dead < 1;
    model.traverse((o) => {
      if (o.isSkinnedMesh) o.castShadow = dead < 0.28;
    });
    pulse.visible = shock >= 0;
    if (pulse.visible) {
      pulse.position.set(center.x, 0.051, center.z);
      pulse.material.color.copy(explosion.material.color);
      pulse.scale.setScalar(0.55 + shock * 9);
      pulse.material.opacity = 1.24 * (1 - shock);
    }
    seal.rotation.z = t * 0.066;
    seal.material.opacity = 0.65 + sin(t * 2) * 0.126 + 0.23 * cast;
    corona.rotation.z = -t * 0.129;
    corona.material.opacity = 0.29 * alive + 0.57 * cast + 0.23 * blast;
    haze.material.opacity = 0.16 + 0.17 * cast + 0.23 * blast;
    for (let [i, m] of feet.entries()) {
      let pos = getWorld(parts["Foot" + (i ? 1 : -1)]);
      m.position.set(pos.x, 0.018, pos.z + 0.17);
      m.material.opacity = 1.5 * alive * clamp(1.4 - pos.y, 0, 1);
    }
    luminous.forEach(
      (m) =>
        (m.emissiveIntensity =
          (m.name === "Soul glass" ? 0.89 : 2.49) +
          0.23 * sin(t * 4) +
          cast * 1.5),
    );
    core.material.opacity = alive * (0.58 + 0.13 * cos(t * 2.4) + 0.64 * cast);
    cut.material.opacity = alive * (0.53 + 0.16 * cos(t * 3));
    head.visible = alive > 0.29;
    heart.visible = blade.visible = alive > 0.48;
    hand.visible = alive > 0.62;
    seed.rotation.set(t * 0.5, t * 2, 0.33);
    seed.scale.setScalar(1 + cast * 0.95);
    fire.scale.setScalar(1.61 + cast * 2.231 + 0.124 * sin(5 * t));
    spell.scale.setScalar(2.84 * cast + 0.02);
    spell.rotation.set(0.1, t * 0.21, t);
    spell.material.opacity = cast;
    orbit.forEach((o, i) => {
      o.rotation.set(t * (i + 1), i + t, 1.23 * i);
      o.scale.setScalar(1 + cast * 1.55);
    });
    soul.position.copy(getWorld(hand));
    soul.intensity = (1.857 + cast * 9 + 0.3 * sin(6 * t)) * alive;
    trail.visible = mode === "attack" && u > 0.353 && u < 0.679;
    if (trail.visible) {
      let a = ribbon.attributes.position;
      for (let i = 0; i <= 24; i++) {
        let k = (max(0, u - i * 0.005) * 96) / 0.9,
          j = Math.floor(k);
        for (let h = 0; h < 9; h++) {
          const b = h < 4 ? 0 : 1,
            w = (h - b * 4) / 4;
          const at = (n) =>
            waypoints[n][b].clone().lerp(waypoints[n][b + 1], w);
          a.setXYZ(i * 9 + h, ...at(j).lerp(at(j + 1), k - j));
        }
      }
      a.needsUpdate = true;
      trail.material.opacity =
        smooth(u, 0.353, 0.426) * (1 - smooth(u, 0.508, 0.679));
    }
    for (let i = 0; i < count; i++) {
      let [a, b, c, q] = particles[i],
        p = (b + t * (0.102 + 0.094 * c)) % 1,
        w = sin(PI * p),
        r = 2.04 + c * 2.45,
        x,
        y,
        z,
        h = 0,
        intensity = w;
      if (i < 365) {
        x = sin(a + t * 0.174) * r;
        y = p * p * 5.58;
        z = cos(a + t * 0.174) * r;
        h = q > 0.47;
      } else if (i < 555) {
        r = (0.35 * q + 0.17) * (1 + cast);
        x = soul.position.x + r * cos(a + t * 3);
        y = soul.position.y + (p - 0.3) * 1.35;
        z = soul.position.z + r * sin(a + t * 3);
        intensity *= alive;
      } else if (i < 800 && shock >= 0) {
        let d = shock * (1.1 + c * 4.8);
        x = center.x + d * sin(a);
        y = center.y + (2 + 5 * q) * shock - 6 * shock ** 2;
        z = center.z + d * cos(a);
        h = hot;
        intensity = max(0, 1 - shock) * 2.7;
      } else if (mode === "death" && dead > 0) {
        x = sin(a + dead * 4) * (b + dead * 2);
        y = dead * 5.94 + c * 2 - 1;
        z = cos(a + dead * 4) * (1.27 + q * dead);
        intensity = 3 * sin(dead * PI);
      } else {
        intensity = x = y = z = 0;
      }
      position.setXYZ(i, x, y, z);
      color.setXYZ(
        i,
        intensity * (h ? 2 : 0.115),
        intensity * (h ? 0.5 : 1.24),
        intensity * (h ? 0.09 : 1.82),
      );
    }
    position.needsUpdate = color.needsUpdate = true;
    mist.forEach((o, i) => {
      let a = t * 0.25 + i * 3.68,
        d = 2.63 + sin(t * 0.6 + i);
      o.position.set(d * sin(a), 0.26 + 0.31 * cos(t * 0.68 + i), d * cos(a));
      o.scale.set(3.48, 1.06 + 0.36 * sin(i + t), 1);
      o.material.opacity = 0.097 + blast * 0.152;
    });
  }

  let current,
    heading,
    afterStrike = -10,
    hitAt = -10,
    walk = 0;
  function draw(x, y, z, yaw, age, u, dt, t, deathTime, now, preview) {
    world.visible = true;
    world.position.set(x, y, z);
    world.scale.setScalar(preview ? .73 : .89);
    if (heading == null || preview) heading = yaw;
    if (deathTime == null)
      heading +=
        Math.atan2(sin(yaw - heading), cos(yaw - heading)) *
        (1 - Math.exp(-dt * 14));
    world.rotation.y = heading;
    let mode = "walk",
      phase = walk;
    if (preview) {
      mode = preview.clip==="spawn"?"intro":/^(?:fly|run)$/.test(preview.clip)?"walk":preview.clip;
      if(!clips[mode])mode="idle";
      const duration=clips[mode].getClip().duration;
      phase=preview.phase==null?preview.age % duration:preview.phase*duration;
    } else if (deathTime != null) {
      mode = "death";
      phase = deathTime;
    } else if (age < finalTiming.intro) {
      mode = "intro";
      phase = age;
    } else if (age < finalTiming.intro + finalTiming.cast) {
      mode = "cast";
      phase = age - finalTiming.intro;
    } else if (u.visualCastAge != null) {
      mode = "cast";
      phase = u.visualCastAge * clips.cast.getClip().duration / .83;
    } else if (u.attack != null || now - afterStrike < 1.82) {
      if (u.attack != null) afterStrike = now - u.attack;
      mode = "attack";
      phase = now - afterStrike;
    } else if (u.stun > 0 || now - hitAt < 0.73) {
      mode = "hit";
      phase = u.stun > 0 ? 0.21 : now - hitAt;
    } else {
      walk += dt * (u.slow > 0 ? 0.65 : 1.19);
      phase = walk % clips.walk.getClip().duration;
    }
    const action = clips[mode],
      duration = action.getClip().duration;
    if (current !== action) {
      action.reset().play();
      if (current) {
        current.fadeOut(0.13);
        action.fadeIn(0.13);
      }
      current = action;
    }
    action.timeScale = 0;
    action.time = clamp(phase, 0, duration - 0.0001);
    mixer.update(dt);
    world.updateMatrixWorld(true);
    for (const skin of skeletons) skin.update();
    effects(t, clamp(phase / duration, 0, 1), mode);
  }
  return {
    world,
    draw,
    hit(now) {
      if (now - hitAt > 2.2) hitAt = now;
    },
    reset() {
      world.visible = false;
      current = null;
      heading = null;
      hitAt = afterStrike = -10;
      walk = 0;
      mixer.stopAllAction();
    },
  };
}
export function previewWarden(parent,yaw,t,dt,preview) {
  if (!asset) { loadWarden(); return false; }
  let w=instances.get("atlas");
  if(!w){ w=create(asset);w.world.name="Atlas · Veyron";parent.add(w.world);instances.set("atlas",w); }
  w.draw(0,.09,0,yaw,0,{},dt,t,null,0,preview);
  return true;
}
export function resetWardens() {
  for (let w of instances.values()) w.reset();
}
export function hideWardens() {
  for (let w of instances.values()) w.world.visible = false;
}
export function warden(
  parent,
  s,
  u,
  x,
  z,
  yaw,
  t,
  dt,
  alpha,
  hurt = false,
  death = null,
) {
  if (!asset) {
    loadWarden();
    return;
  }
  let w = instances.get(u.i);
  if (!w) {
    w = create(asset);
    parent.add(w.world);
    instances.set(u.i, w);
  }
  const now = s.elapsed + alpha;
  if (hurt) w.hit(now);
  w.draw(x, 0.102, z, yaw, now - (u.spawnAt ?? 0), u, dt, t, death, now);
}

// The same sigil appears above the Southern Gates.
export { glyphs as wardenRunes };
