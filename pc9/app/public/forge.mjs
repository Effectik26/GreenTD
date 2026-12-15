// Compact instanced mesh writer. Joint rotations are local to their parent.
import * as T from "./three.js";
import { illuminate } from "./dusk.mjs";
import { enamel } from "./surfaces.mjs";
export const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos } = Math,
  shine = 0x1000000;
export const brass = 0xa76733,
  gold = 0xe8b267,
  ink = 0x172036,
  iron = 0x404d64,
  silver = 0x9cb2bd,
  ivory = 0xf5e2b0,
  wood = 0x693c28,
  bark = 0x47283a,
  teal = 0x147785;
export const lanes = [0x40e0ff, 0xffa53b, 0xee83ff, 0x6eff95];
const stone = new T.MeshStandardMaterial({
  flatShading: true,
  roughness: 0.81,
});
enamel(stone);
// The tower fittings use the Warden's existing scratched steel and enamel maps.
const steel = new T.MeshStandardMaterial({
  color: 0xffffff,
  metalness: 0.69,
  roughness: 0.69,
  envMapIntensity: 2.3,
  normalScale: new T.Vector2(0.48, 0.48),
});
steel.onBeforeCompile = (shader) => illuminate(shader);
// Enamelled ice, luminous quartz and cut gemstones. The glow follows
// the facet normals instead of washing the whole stone out to a solid disc.
const crystal = new T.MeshStandardMaterial({
  roughness: 0.23,
  metalness: 0.29,
  envMapIntensity: 2.7,
  flatShading: true,
});
crystal.onBeforeCompile = (sh) => {
  sh.vertexShader =
    "varying vec3 vein;\n" +
    sh.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n vein=position;",
    );
  sh.fragmentShader =
    "varying vec3 vein;\n" +
    sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
 float fault=abs(fract(dot(vein,vec3(2.73,1.4,2.05))+.095*sin(vein.y*20.+vein.x*11.))-.5);
 float spark=1.-smoothstep(.0,.021+fwidth(fault)*.4,fault);
 vec3 jewel=pow(diffuseColor.rgb,vec3(1.6));
 outgoingLight=outgoingLight*(.20+.35*smoothstep(-.5,.5,vein.y))+jewel*(.32+.84*fres+.26*spark)+vec3(.34,.56,.68)*(fres+.18*spark);
 #include <opaque_fragment>`,
    );
};
const seal = new T.MeshBasicMaterial({
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
  opacity: 0.72,
});
let workshop = 0;
const fittings = new Set([
  brass,
  gold,
  iron,
  ink,
  silver,
  teal,
  0x12304a,
  0x1c4d77,
  0x443356,
  0x32738b,
  0x986333,
]);
export const casting = {};
export function shareSteel(scene, glyphs) {
  casting.source = scene;
  scene.traverse((o) => {
    const m = o.material;
    if (!m || m.name !== "Midnight steel") return;
    for (const key of ["map", "normalMap", "metalnessMap", "roughnessMap"])
      steel[key] = m[key];
    steel.needsUpdate = true;
  });
  seal.map = glyphs;
  seal.needsUpdate = true;
}
export function forged(fn) {
  workshop++;
  try {
    fn();
  } finally {
    workshop--;
  }
}
export function inscription(color, y, r, a = 0, tilt = PI / 2) {
  if (!seal.map) return;
  vec.position.set(0, y, 0);
  vec.rotation.set(tilt, 0, a, "XYZ");
  vec.scale.setScalar(2 * r);
  put(plane, color, seal);
}
const luminous = new T.MeshBasicMaterial({
  color: new T.Color(1.35, 1.18, 1.18),
});

const small = new T.BoxGeometry(),
  round = new T.DodecahedronGeometry(0.55),
  ball = new T.IcosahedronGeometry(0.5, 1),
  diamond = new T.OctahedronGeometry(0.5);
const prism = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  pointed = new T.CylinderGeometry(0.001, 0.5, 1, 8);
const hoop = new T.TorusGeometry(0.486, 0.014, 5, 32),
  band = new T.TorusGeometry(0.44, 0.06, 6, 28);
const vec = new T.Object3D(),
  color = new T.Color(),
  up = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  stack = Array.from({ length: 32 }, () => new T.Matrix4());
let current,
  index = 0;
export function batch(parent) {
  return { parent, items: new Map() };
}
let dark = 0;
export function dim(fn) {
  dark++;
  try {
    fn();
  } finally {
    dark--;
  }
}
export function begin(b) {
  current = b;
  index = 0;
  for (let p of b.items.values()) p.n = 0;
}
function allocate(p, size) {
  let m = new T.InstancedMesh(p.g, p.mat, size);
  m.frustumCulled = false;
  m.castShadow = m.receiveShadow =
    p.mat === stone ||
    p.mat === steel ||
    p.mat === crystal ||
    p.mat.userData.cast === true;
  if (p.mesh) {
    m.instanceMatrix.array.set(p.mesh.instanceMatrix.array);
    m.setColorAt(0, color);
    m.instanceColor.array.set(p.mesh.instanceColor.array);
    p.mesh.removeFromParent();
    p.mesh.dispose();
  }
  current.parent.add(m);
  p.mesh = m;
}
function put(g, c, mat = c >= shine ? luminous : stone) {
  if (
    workshop &&
    ((mat === luminous &&
      vec.scale.x >= 0.275 &&
      (g === diamond || g === ball)) ||
      c === 0x69dfff ||
      c === 0xa6faff ||
      c === 0x327cc0)
  )
    mat = crystal;
  if (workshop && mat === stone && fittings.has(c) && g.attributes.uv)
    mat = steel;
  let key = g.id * 10000 + mat.id,
    p = current.items.get(key);
  if (!p) {
    p = { g, mat, n: 0 };
    current.items.set(key, p);
    allocate(p, 128);
  }
  if (p.n >= p.mesh.instanceMatrix.count) allocate(p, p.n * 2);
  vec.updateMatrix();
  p.mesh.setMatrixAt(p.n, vec.matrix.premultiply(stack[index]));
  color.setHex(c & 0xffffff);
  if (mat === steel) color.multiplyScalar(1.65);
  if (dark) color.multiplyScalar(0.145);
  p.mesh.setColorAt(p.n++, color);
}
export function end() {
  for (let { n, mesh } of current.items.values()) {
    mesh.count = n;
    mesh.visible = !!n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
}
export function joint(x, y, z, yaw, tilt, roll, scale, fn) {
  vec.position.set(x, y, z);
  vec.rotation.set(tilt, yaw, roll, "YXZ");
  vec.scale.setScalar(scale);
  vec.updateMatrix();
  stack[index + 1].multiplyMatrices(stack[index], vec.matrix);
  index++;
  fn();
  index--;
}
export function attached(matrix, draw) {
  if (!matrix) return;
  stack[++index].copy(matrix);
  draw();
  index--;
}
export function radial(n, r, y, fn, offset = 0) {
  for (let j = 0; j < n; j++) {
    let a = offset + (j * TAU) / n;
    joint(sin(a) * r, y, cos(a) * r, a, 0, 0, 1, () => fn(j));
  }
}
export function part(g, material) {
  return (c, x, y, z, w, h = w, d = w, yaw = 0, tilt = 0, roll = 0) => {
    vec.position.set(x, y, z);
    vec.scale.set(w, h, d);
    vec.rotation.set(tilt, yaw, roll, "YXZ");
    put(g, c, material);
  };
}
export const contour = part(new T.TorusGeometry(1, 0.0036, 4, 96));
export const box = part(small),
  rock = part(round),
  orb = part(ball),
  gem = part(diamond),
  drum = part(prism),
  spike = part(pointed),
  ring = part(hoop),
  rim = part(band);
export function beam(c, a, b, r, r2 = r, shape = prism) {
  v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  let h = v.length();
  if (h < 1e-4) return;
  vec.position.set(a[0] + v.x / 2, a[1] + v.y / 2, a[2] + v.z / 2);
  vec.quaternion.setFromUnitVectors(up, v.normalize());
  vec.scale.set(r, h, r2);
  put(shape, c);
}
export function fang(c, a, b, w) {
  beam(c, a, b, w, w, pointed);
}
export function bar(c, a, b, w, d = w) {
  beam(c, a, b, w, d, small);
}
// Lathed profiles with sharp ridgelines, used for shingled roofs, crystal facets and armour.
export function lathe(points, n = 10, material) {
  let vertices = [],
    uv = [];
  for (let j = 0; j < n; j++)
    for (let k = 1; k < points.length; k++) {
      const at = (i, t) => [
        sin((i * TAU) / n) * t[0],
        t[1],
        cos((i * TAU) / n) * t[0],
      ];
      let a = at(j, points[k - 1]),
        b = at(j + 1, points[k - 1]),
        c = at(j + 1, points[k]),
        d = at(j, points[k]);
      vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
      const u = j / n,
        v = (j + 1) / n,
        y = (k - 1) / (points.length - 1),
        z = k / (points.length - 1);
      uv.push(u, y, v, y, v, z, u, y, v, z, u, z);
    }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return part(g, material);
}
export const bevel = lathe(
  [
    [0, -0.5],
    [0.44, -0.5],
    [0.5, -0.28],
    [0.5, 0.28],
    [0.44, 0.5],
    [0, 0.5],
  ],
  10,
);
export const taper = lathe(
  [
    [0, -0.5],
    [0.5, -0.5],
    [0.35, 0.5],
    [0, 0.5],
  ],
  10,
);
const cutQuartz = [
  [0, -0.5],
  [0.48, -0.03],
  [0.42, 0.26],
  [0, 0.5],
];
export const jewel = lathe(cutQuartz, 6);
export const heart = lathe(cutQuartz, 8, crystal);
export const leaf = lathe(
  [
    [0, -0.5],
    [0.38, -0.37],
    [0.5, -0.17],
    [0.4, 0.1],
    [0, 0.5],
  ],
  5,
);
function texture(stops) {
  let sheet = document.createElement("canvas");
  sheet.width = sheet.height = 96;
  let ctx = sheet.getContext("2d"),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  stops.forEach(([a, c]) => g.addColorStop(a, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(sheet);
}
const plane = new T.PlaneGeometry();
const halo = new T.MeshBasicMaterial({
  map: texture([
    [0, "#ffffffff"],
    [0.25, "#ffffff80"],
    [0.7, "#ffffff14"],
    [1, "#ffffff00"],
  ]),
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
});
const contact = new T.MeshBasicMaterial({
  map: texture([
    [0, "#000000c0"],
    [0.5, "#00000091"],
    [1, "#00000000"],
  ]),
  transparent: true,
  depthWrite: false,
});
export function shadow(x, y, z, w, d = w) {
  vec.position.set(x, y, z);
  vec.scale.set(w, d, 1);
  vec.rotation.set(-PI / 2, 0, 0);
  put(plane, 0xffffff, contact);
}
export function glow(c, x, y, z, size) {
  vec.position.set(x, y, z);
  vec.scale.setScalar(size);
  vec.rotation.set(-0.63, 0, 0);
  put(plane, c, halo);
}

const fume = new T.MeshBasicMaterial({
  map: texture([
    [0, "#aec1d066"],
    [0.33, "#9daaba34"],
    [1, "#58566b00"],
  ]),
  transparent: true,
  side: T.DoubleSide,
  depthWrite: false,
});
export function smoke(x, y, z, w, age, t) {
  vec.position.set(x, y, z);
  vec.rotation.set(-0.68, 0, t * 0.39 + age);
  vec.scale.set(w * (1 - age * 0.76), w * (1 - age * 0.56), 1);
  put(plane, 0x91929a, fume);
}

// Hollow-ground armour with a raised centre rib. Profile rows describe
// height, half-width, sweep and depth. One immutable mesh per profile.
export function repousse(rows) {
  const g = new T.BufferGeometry(),
    verts = [],
    uv = [];
  const contour = [
    [-1, 0],
    [-0.82, 0.41],
    [-0.28, 0.62],
    [0, 1],
    [0.28, 0.62],
    [0.82, 0.41],
    [1, 0],
    [0.71, -0.51],
    [0, -0.76],
    [-0.71, -0.51],
    [-1, 0],
  ];
  function vertex(i, j) {
    const [h, r, z, d] = rows[i],
      [a, b] = contour[j];
    verts.push(r * a, h, z + b * d);
    uv.push(j / 10, i / (rows.length - 1));
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < contour.length; j++) {
      vertex(i - 1, j - 1);
      vertex(i - 1, j);
      vertex(i, j);
      vertex(i - 1, j - 1);
      vertex(i, j);
      vertex(i, j - 1);
    }
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return part(g);
}
