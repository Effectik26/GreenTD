import { visual } from "./tuning.mjs";
import * as T from "./three.js";
import { skyTime, bossWave, preparingBoss } from "./sky.mjs";
import { durations } from "./economy.mjs";
const sat = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => {
  x = sat(x);
  return x * x * (3 - 2 * x);
};
export const lightState = { value: new T.Vector3() },
  wind = { value: 0 };
export function cycle(s) {
  if(s.lab?.sky)return [0,Number(s.lab.sky!=="day"),Number(s.lab.sky==="blood")];
  const { pos, c, day, left, name } = skyTime(s);
  // Each twilight straddles its mechanical boundary. The normal clock continues under the eclipse.
  const half = c.blend * 0.5;
  const sunset = ease((pos - c.day + half) / c.blend);
  const dawn =
    (s.elapsed || 0) < half ? 1 : ease(((day ? pos : -left) + half) / c.blend);
  const night = day ? 1 - dawn + sunset : sunset - dawn;
  const dusk = 4 * night * (1 - night);
  let red = Number(name === "blood");
  if (s.phase === "prep") {
    const fade = Math.min(4, c.warning, durations.between / 2);
    if (bossWave(s.w)) red = 1 - ease((durations.between - s.countdown) / fade);
    if (preparingBoss(s)) red = Math.max(red, ease(1 - s.countdown / fade));
  } else if (s.phase === "won" || s.phase === "lost")
    red = bossWave(s.w) ? 1 - ease(s.finale / 2) : 0;
  if(s.mode==="curse"&&s.weather?.forcedNight)return [0,1,red];
  return [dusk, night, red];
}
const curseFog=new T.Color(0x26103d),curseBack=new T.Color(0x8d49ef);
const pal = [
  0xfbe2bf, 0xff8c4b, 0x92b3ed, 0xe4474a, 0x9bbee2, 0xb5a0d6, 0x7091cb,
  0xb19cb8, 0x142437, 0x472634, 0x0c1b36, 0x501d30,
].map((c) => new T.Color(c));
let last = -1;
export function daylight(s, scene, sun, back, hemi, fog) {
  const V = lightState.value;
  if (!s) {
    last = -1;
    V.set(0, 0, 0);
    sun.color.setHex(0xffeac5);
    sun.intensity = 2.1;
    hemi.color.setHex(0xbad3f2);
    hemi.groundColor.setHex(0x8b777e);
    hemi.intensity = 1.1;
    back.intensity = 2.6;
    back.color.setHex(0x85dfff);
    scene.environmentIntensity = 0.22;
    return "atlas";
  }
  const [d, n, b] = cycle(s);
  const dt = last < 0 || s.elapsed < last ? 10 : s.elapsed - last;
  last = s.elapsed;
  const k = 1 - Math.exp(-dt * 2);
  V.x += (d - V.x) * k;
  V.y += (n - V.y) * k;
  V.z += (b - V.z) * (s.phase === "won" || s.phase === "lost" ? 1 : k);
  const { x: D, y: N, z: R } = V;
  function set(out, i) {
    out
      .copy(pal[i])
      .lerp(pal[i + 1], D)
      .lerp(pal[i + 2], N)
      .lerp(pal[i + 3], R * 0.91);
  }
  set(sun.color, 0);
  set(hemi.color, 4);
  set(fog.color, 8);
  fog.near = 58.9 - visual.bloodFog * R - 1.1 * N;
  fog.far = 88 - 1.9 * R;
  sun.intensity = visual.sun - 0.3 * N + 0.13 * D + 0.2 * R;
  hemi.groundColor.setRGB(0.18 + 0.12 * D + 0.12 * R, 0.14, 0.19);
  hemi.intensity = 1.07 - 0.09 * N + 0.03 * R;
  back.intensity = 0.55 + 0.3 * N + 0.14 * R;
  back.color.setRGB(0.22, 0.51, 0.94);
  scene.environmentIntensity = 0.17 - 0.038 * N;
  if(s.mode==="curse"){
    fog.color.lerp(curseFog,.22+.12*N+.16*R);
    back.color.lerp(curseBack,.4+.15*R);
  }
  return [D, N, R].map((v) => Math.round(v * 4)).join("-");
}
// Baked irradiance field shared by the terrain, masonry, character and water shaders.
export const radiance = { value: null };
export function lamps(sources) {
  const size = 512,
    c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.scale(8, 8);
  g.globalCompositeOperation = "lighter";
  for (const [x, z, r, c] of sources) {
    const gradient = g.createRadialGradient(x, z, 0, x, z, r);
    gradient.addColorStop(0, c);
    gradient.addColorStop(0.31, c + "9f");
    gradient.addColorStop(0.66, c + "2f");
    gradient.addColorStop(1, c + "00");
    g.fillStyle = gradient;
    g.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  if (!radiance.value) {
    const t = new T.CanvasTexture(c);
    t.flipY = false;
    radiance.value = t;
  } else {
    radiance.value.image = c;
    radiance.value.needsUpdate = true;
  }
}
export function illuminate(shader, windy = false) {
  Object.assign(shader.uniforms, {
    valeLights: radiance,
    sunCycle: lightState,
    wind,
  });
  shader.vertexShader =
    "varying vec3 keepPos; uniform float wind;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `
 vec4 vp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 vp=instanceMatrix*vp;
 #endif
 keepPos=(modelMatrix*vp).xyz;
 ${windy ? "transformed.x+=sin(wind*1.87+keepPos.x*.76+keepPos.z)*.026*position.y*position.y; transformed.z+=.014*cos(wind*2.43+keepPos.z+position.x*6.)*position.y;" : ""}
 #include <project_vertex>`,
    );
  shader.fragmentShader =
    "uniform sampler2D valeLights;uniform vec3 sunCycle;varying vec3 keepPos;uniform float wind;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec3 ember=texture2D(valeLights,keepPos.xz/64.+.5).rgb;
 ember*=ember*vec3(1.42,1.04,1.32);
 float jitter=.92+.08*sin(9.1*wind+keepPos.x*1.45+sin(14.*wind));
 outgoingLight+=ember*(diffuseColor.rgb+.034)*(1.87+.41*sunCycle.y)*jitter;
 outgoingLight+=vec3(.009,.012,.019)*(.87+.37*sunCycle.y);
 #include <opaque_fragment>`,
    );
}
