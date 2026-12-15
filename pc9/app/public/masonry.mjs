// Stonework uses the resident quarry maps, with UVs laid per course and per voussoir.
import * as T from "./three.js";
import { tile } from "./biome.mjs";
import { illuminate, wind } from "./dusk.mjs";
import {
  part,
  casting,
  PI,
  TAU,
  sin,
  cos,
  joint,
  radial,
  drum,
  gem,
  bevel,
  bar,
  box,
  shine,
  ink,
  iron,
  brass,
  gold,
  lathe,
  repousse,
} from "./forge.mjs";

const ashlar = new T.MeshStandardMaterial({
  roughness: 0.85,
  metalness: 0.075,
  normalScale: new T.Vector2(0.46, 0.46),
});
ashlar.userData.cast = true;
ashlar.onBeforeCompile = (shader) => illuminate(shader);
let ready = false;
export function quarry() {
  if (ready) return;
  ready = true;
  ashlar.map = tile(3);
  ashlar.normalMap = tile(3, "nor_gl");
  ashlar.roughnessMap = tile(3, "arm");
  ashlar.needsUpdate = true;
}
function shell() {
  const p = [],
    uv = [],
    colors = [];
  function vertex(pt, u, v, light) {
    p.push(...pt);
    uv.push(u, v);
    colors.push(light, light, light);
  }
  function panel(a, b, c, d, u, v, w, h, lit = 1, top = lit) {
    vertex(a, u, v, lit);
    vertex(b, u + w, v, lit);
    vertex(c, u + w, v + h, top);
    vertex(c, u + w, v + h, top);
    vertex(d, u, v + h, top);
    vertex(a, u, v, lit);
  }
  function build(mat) {
    const geom = new T.BufferGeometry();
    for (const [name, array, size] of [
      ["position", p, 3],
      ["color", colors, 3],
      ["uv", uv, 2],
    ])
      geom.setAttribute(name, new T.Float32BufferAttribute(array, size));
    geom.computeVertexNormals();
    return part(geom, mat);
  }
  return { panel, build };
}
ashlar.vertexColors = true;
// Slightly battered octagonal blocks with a recessed mortar bed and a sunlit bevel.
function courses(rows, count, taper) {
  const { panel, build } = shell();
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < count; i++) {
      const phase = (row % 2) * 0.5,
        phi = (TAU * (i + phase)) / count;
      const l = phi - PI / count,
        r = phi + PI / count;
      const random = 0.5 + 0.5 * sin(16.33 * i + row * 44.8),
        tone = 0.76 + 0.48 * random;
      const u = i * 0.317 + row * 0.162,
        v = random * 0.73;
      const rings = [
        [0.0, 0.008, 0.945],
        [0.074, 0.018, 0.989],
        [0.909, 0.015, 1],
        [0.987, 0.047, 0.955],
      ];
      const pos = (k, d) => {
        const [f, g, rr] = rings[k],
          y = (row + f) / rows;
        const a = d === 0 ? l + (r - l) * g : r - (r - l) * g;
        const rad = 0.5 * (1 - y * taper) * rr * (0.993 + 0.014 * random);
        return [rad * sin(a), y, rad * cos(a)];
      };
      const h = [0.42, 0.82, 1.0, 1.36];
      for (let j = 0; j < 3; j++) {
        panel(
          pos(j, 0),
          pos(j, 1),
          pos(j + 1, 1),
          pos(j + 1, 0),
          u,
          v + j * 0.08,
          0.29,
          j === 1 ? 0.141 : 0.024,
          h[j] * tone,
          h[j + 1] * tone,
        );
        for (const d of [0, 1]) {
          const a = pos(j + d, d),
            b = pos(j + 1 - d, d);
          const inner = ([x, y, z]) => [x * 0.91, y, z * 0.91];
          panel(a, b, inner(b), inner(a), u, v, 0.08, 0.14, tone * 0.63);
        }
      }
      const a = pos(3, 0),
        b = pos(3, 1);
      panel(
        a,
        b,
        [b[0] * 0.87, b[1], b[2] * 0.87],
        [a[0] * 0.87, a[1], a[2] * 0.87],
        u,
        v,
        0.26,
        0.06,
        tone,
      );
    }
  return build(ashlar);
}
const masonry = courses(6, 12, 0.15),
  mortar = courses(3, 10, 0.095);
export function shaft(x, y, z, d, h, tall = true) {
  quarry();
  const b = tall ? masonry : mortar;
  drum(
    0x1c2029,
    x,
    y + 0.5 * h,
    z,
    d * (tall ? 0.81 : 0.86),
    h,
    d * (tall ? 0.81 : 0.86),
  );
  b(tall ? 0xadaeba : 0xbebcc8, x, y, z, d, h, d);
}
// A continuous pointed vault. Each side is cut from separate wedge stones.
function archivolt() {
  const { panel, build } = shell();
  const point = (t, r, z) => [
    Math.sin(t) * r,
    0.55 + r * Math.cos(t) + 0.32 * (1 - Math.abs(t) / (PI / 2)),
    z,
  ];
  for (let i = -8; i < 8; i++) {
    const a = ((i + 0.018) * PI) / 16,
      b = ((i + 0.982) * PI) / 16;
    const color = 0.86 + 0.26 * cos(i * 2.64),
      z = 0.16 + 0.012 * sin(i * 13);
    const corners = [
      [a, 0.91],
      [a, 1.15],
      [b, 1.15],
      [b, 0.91],
    ];
    const face = corners.map(([t, r]) => point(t, r, z)),
      back = corners.map(([t, r]) => point(t, r, -0.21));
    panel(
      ...[face[3], face[2], face[1], face[0]],
      0.18 * i,
      0.21,
      0.21,
      0.2,
      color,
    );
    panel(...back, 0.18 * i, 0.41, 0.23, 0.17, color);
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4;
      panel(
        face[j],
        face[n],
        back[n],
        back[j],
        0.19 * i,
        0.21,
        0.24,
        0.12,
        0.75,
      );
    }
  }
  return build(ashlar);
}
export const vault = archivolt();
// Dark slate sloped roofs with overlapping bevelled eaves and raised seams.
const roof = lathe(
  [
    [0, 0],
    [0.5, 0],
    [0.496, 0.064],
    [0.39, 0.195],
    [0.421, 0.198],
    [0.316, 0.347],
    [0.343, 0.347],
    [0.242, 0.501],
    [0.273, 0.501],
    [0.173, 0.66],
    [0.198, 0.66],
    [0.107, 0.815],
    [0.126, 0.815],
    [0.026, 1],
    [0, 1],
  ],
  12,
);
export const cornice = lathe(
  [
    [0, -0.5],
    [0.419, -0.5],
    [0.49, -0.29],
    [0.464, -0.1],
    [0.5, 0.16],
    [0.5, 0.38],
    [0.472, 0.5],
    [0, 0.5],
  ],
  12,
);
export const thorn = repousse([
  [0, 0.07, 0, 0.12],
  [0.09, 0.42, 0, 0.26],
  [0.28, 0.49, 0.15, 0.43],
  [0.54, 0.32, 0.245, 0.32],
  [0.76, 0.176, 0.206, 0.25],
  [0.923, 0.082, 0.089, 0.11],
  [1, 0.002, -0.095, 0.002],
]);
export const plate = repousse([
  [0, 0.003, 0, 0.002],
  [0.16, 0.245, 0.043, 0.24],
  [0.51, 0.5, 0.046, 0.49],
  [0.73, 0.417, 0.029, 0.31],
  [0.86, 0.263, 0.014, 0.27],
  [1, 0.001, 0, 0.003],
]);
export function finial(x, y, z, h) {
  joint(x, y, z, 0, 0, 0, h, () => {
    cornice(brass, 0, 0.035, 0, 0.294, 0.1, 0.294);
    gem(gold, 0, 0.252, 0, 0.192, 0.531, 0.192);
    gem(shine + 0xffbf54, 0, 0.208, 0.071, 0.061, 0.123, 0.045);
  });
}
export function steeple(x, y, z, w, h, c = 0x253349, high = true) {
  joint(x, y, z, 0, 0, 0, 1, () => {
    cornice(ink, 0, -0.036, 0, w * 1.025, 0.147, w * 1.025);
    drum(brass, 0, 0.029, 0, w * 1.029, 0.047, w * 1.029);
    roof(c, 0, 0.031, 0, w, h, w);
    radial(high ? 6 : 4, w * 0.501, 0.02, () => {
      bar(brass, [0, 0, 0], [0, h * 0.34, -w * 0.158], 0.039, 0.047);
      bar(
        gold,
        [0, h * 0.34, -w * 0.158],
        [0, h * 0.678, -w * 0.303],
        0.031,
        0.042,
      );
      bar(brass, [0, h * 0.678, -w * 0.303], [0, h, -w * 0.473], 0.029);
      if (high) thorn(iron, 0, 0, 0, 0.124, 0.295, 0.09);
    });
    if (high) drum(brass, 0, h * 0.672, 0, w * 0.406, 0.037, w * 0.406);
    finial(0, h, 0, w * 0.65);
  });
}
export function lancet(x, y, z, w, h, c = 0xffa84a, rich = false) {
  joint(x, y, z, 0, 0, 0, 1, () => {
    const cap = h * 0.7;
    box(0x090e18, 0, cap * 0.5, 0, w, cap, 0.08);
    gem(0x090e18, 0, cap, 0, w, h * 0.61, 0.113);
    for (const side of [-1, 1]) {
      const a = side * w;
      box(shine + c, a * 0.167, h * 0.36, 0.047, w * 0.192, h * 0.57, 0.026);
      bar(iron, [a * 0.49, 0, 0.021], [a * 0.49, cap, 0.021], 0.057, 0.113);
      bar(brass, [a * 0.5, cap, 0.05], [0, h, 0.05], 0.044, 0.077);
      if (rich)
        bar(gold, [a * 0.24, cap * 0.69, 0.07], [0, cap, 0.07], 0.021, 0.026);
    }
    gem(shine + c, 0, h * 0.765, 0.048, w * 0.26, h * 0.233, 0.047);
    box(iron, 0, 0.014, 0.05, w * 1.36, 0.072, 0.16);
    if (rich) box(brass, 0, cap * 0.51, 0.066, w, 0.031, 0.026);
  });
}
export function crest(x, y, z, w, h, c = 0x36eaff) {
  joint(x, y, z, 0, 0, 0, 1, () => {
    plate(ink, 0, -h * 0.48, 0, w * 1.1, h, 0.214);
    plate(gold, 0, -h * 0.426, 0.065, w * 0.92, h * 0.91, 0.164);
    plate(0x1d2a40, 0, -h * 0.357, 0.102, w * 0.735, h * 0.78, 0.139);
    for (const d of [-1, 1]) {
      bar(brass, [0, -h * 0.22, 0.17], [w * d * 0.31, 0.047, 0.168], 0.048);
      bar(
        gold,
        [w * d * 0.31, 0.047, 0.168],
        [w * d * 0.38, h * 0.23, 0.132],
        0.038,
      );
    }
    gem(brass, 0, 0.02, 0.18, w * 0.47, h * 0.482, 0.111);
    gem(shine + c, 0, 0.02, 0.226, w * 0.281, h * 0.306, 0.082);
  });
}
// One cloth mesh and the boss's woven material for all the hanging standards.
let pennon;
export function standard(x, y, z, w, h, c = 0x991c32) {
  if (!pennon) {
    const cloth = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.84,
    });
    casting.source?.traverse((o) => {
      const m = o.material;
      if (m?.name === "Oxblood brocade") {
        cloth.map = m.map;
        cloth.normalMap = m.normalMap;
      }
    });
    cloth.onBeforeCompile = (sh) => {
      illuminate(sh);
      sh.vertexShader =
        "varying vec2 clothUV;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
    clothUV=uv; float a=1.-uv.y;
    transformed.y-=a*a*(.19-.54*abs(uv.x-.5));
    transformed.z+=(.25+.75*a)*(.06*sin(uv.x*17.+a*3.+wind*1.7)+a*.19*sin(wind*2.1+a*3.3));`,
        );
      sh.fragmentShader =
        "varying vec2 clothUV;\n" +
        sh.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
   vec2 p=vec2(abs(clothUV.x-.5),clothUV.y-.59);
   float g=abs(p.x+.92*abs(p.y)-.21);
   float horn=abs(p.y-.42*p.x-.02);
   float line=min(abs(p.x-.43),min(g,min(abs(p.x+.79*abs(p.y)-.085),max(horn,abs(p.x-.238)-.117))));
   float aa=max(.005,fwidth(line)*.56);
   diffuseColor.rgb=mix(diffuseColor.rgb*1.35,vec3(.88,.48,.126),1.-smoothstep(.013,.013+aa,line));`,
        );
    };
    const g = new T.PlaneGeometry(1, 1, 18, 9);
    g.translate(0, -0.5, 0);
    pennon = part(g, cloth);
  }
  bar(brass, [x - w * 0.65, y, z], [x + w * 0.65, y, z], 0.083);
  for (const d of [-1, 1])
    gem(gold, x + d * w * 0.656, y, z, 0.118, 0.156, 0.125);
  pennon(c, x, y, z + 0.039, w, h, 0.64);
}
// Weld detail below the silhouette scale of the gate statues. The static bronze
// casting has no skeleton, no mixer and one draw call for the pair.
let effigy;
export function guardian(x, z, d) {
  if (!effigy) {
    const mesh = new T.BufferGeometry(),
      coords = [],
      face = [],
      colors = [];
    const patina = [
      0x687981, 0xd7ad79, 0xe3a755, 0x9a6748, 0x343448, 0x443231, 0xddad72,
      0x766353, 0x731e31, 0x039eaa, 0xb7ffff, 0x71e3db, 0x14151e,
    ];
    let seq = 0;
    casting.source.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const col = new T.Color(patina[seq++] ?? 0x686560);
      const g = o.geometry,
        a = g.attributes.position,
        table = new Map(),
        id = [];
      for (let j = 0; j < a.count; j++) {
        const x = a.getX(j),
          y = a.getY(j),
          z = a.getZ(j),
          h = seq > 9 ? 32 : 15;
        const key =
          Math.round(x * h) +
          512 * Math.round(y * h) +
          262144 * Math.round(z * h);
        if (!table.has(key)) {
          table.set(key, coords.length / 3);
          coords.push(x, y, z);
          const shade =
            (0.76 + (0.36 * y) / 5) * (0.9 + 0.1 * sin(x * 58 + y * 46));
          colors.push(col.r * shade, col.g * shade, col.b * shade);
        }
        id.push(table.get(key));
      }
      const idx = g.index.array;
      for (let j = 0; j < idx.length; j += 3) {
        const a = id[idx[j]],
          b = id[idx[j + 1]],
          c = id[idx[j + 2]];
        if (a !== b && b !== c && a !== c) face.push(a, b, c);
      }
    });
    mesh.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    mesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    mesh.setIndex(face);
    mesh.computeVertexNormals();
    const cast = new T.MeshStandardMaterial({
      metalness: 0.47,
      roughness: 0.58,
      vertexColors: true,
      envMapIntensity: 1.86,
      side: T.DoubleSide,
    });
    cast.userData.cast = true;
    cast.onBeforeCompile = (shader) => {
      illuminate(shader);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    vec3 p=keepPos*vec3(9.1,7.8,8.7);
    outgoingLight*=.9+.135*sin(p.y+p.z)*sin(p.x+p.z);
    outgoingLight+=smoothstep(.49,.79,diffuseColor.b)*vec3(.06,.76,.92);
    #include <opaque_fragment>`,
      );
    };
    effigy = part(mesh, cast);
  }
  joint(x, 2.57, z, -0.19 * d, 0, 0, 1, () => {
    cornice(iron, 0, 0.02, 0, 1.77, 0.21, 1.77);
    drum(gold, 0, 0.121, 0, 1.61, 0.048, 1.61);
    effigy(0xffffff, 0, 0.142, 0, d * 0.495, 0.537, 0.495);
  });
}
