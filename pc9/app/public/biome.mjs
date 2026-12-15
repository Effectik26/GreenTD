import * as T from "./three.js";
import { illuminate } from "./dusk.mjs";
const sources = [
  "aerial_grass_rock",
  "cobblestone_floor_08",
  "forest_ground_04",
  "mossy_rock",
];
const cache = new Map(),
  loader = new T.TextureLoader();
let invalidate = () => {};
export function terrainCache(refresh) {
  invalidate = refresh;
  for (let i = 0; i < 4; i++) {
    tile(i);
    if (i < 2) {
      tile(i, "nor_gl");
      tile(i, "arm");
    }
  }
}
export function tile(n, suffix = "Diffuse") {
  const name = sources[n] + "-" + suffix + ".webp";
  if (!cache.has(name)) {
    const t = loader.load("./" + name, () => invalidate());
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    if (suffix === "Diffuse") t.colorSpace = T.SRGBColorSpace;
    cache.set(name, t);
  }
  return cache.get(name);
}
export function ground(overlay, roads, plots, pass, clear) {
  const can = document.createElement("canvas");
  can.width = can.height = 1536;
  const g = can.getContext("2d");
  g.translate(768, 768);
  g.scale(24, 24);
  g.fillStyle = "#000";
  g.fillRect(-32, -32, 64, 64);
  g.lineJoin = "round";
  g.lineCap = "round";
  for (const path of roads) {
    g.beginPath();
    for (const [x, z] of path) g.lineTo(x, z);
    for (const [w, c] of [
      [3.1, "#222"],
      [2.58, "#444"],
      [2.21, "#777"],
      [1.97, "#bbb"],
      [1.78, "#fff"],
    ]) {
      g.lineWidth = w * (pass && path === roads.at(-1) ? 1.81 : 1);
      g.strokeStyle = c;
      g.stroke();
    }
  }
  const mask = new T.CanvasTexture(can);
  const mat = new T.MeshStandardMaterial({
    map: overlay,
    alphaTest: 0.46,
    roughness: 0.91,
  });
  const uniforms = {
    roadMask: mask,
    grassA: tile(0),
    roadA: tile(1),
    dirtA: tile(2),
    rockA: tile(3),
    roadN: tile(1, "nor_gl"),
    grassN: tile(0, "nor_gl"),
    roadAO: tile(1, "arm"),
    grassAO: tile(0, "arm"),
  };
  mat.onBeforeCompile = (s) => {
    for (const [key, value] of Object.entries(uniforms))
      s.uniforms[key] = { value };
    s.fragmentShader =
      Object.keys(uniforms)
        .map((k) => "uniform sampler2D " + k + "; ")
        .join("\n") +
      String.fromCharCode(10) +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
 vec4 biome=texture2D(map,vMapUv);
 vec2 at=vMapUv*64.-32.;
 vec2 field=at*.178;
 vec3 gr=texture2D(grassA,field).rgb;
 vec3 dirt=texture2D(dirtA,at*.274).rgb;
 vec3 rr=texture2D(rockA,at*.091).rgb;
 float verge=texture2D(roadMask,vMapUv).r;
 float mixRoad=smoothstep(.52,.98,verge+(gr.r-.155)*.65);
 vec3 stone=texture2D(roadA,at*.31).rgb;
 float cavity=texture2D(roadAO,at*.31).r;
 float aoG=texture2D(grassAO,field).r;
 float bed=clamp(biome.g*3.6,.13,1.);
 vec3 turf=(vec3(.24,.39,.175)+gr*vec3(1.27,2.57,1.87)+rr*.49)*biome.rgb*1.52;
 vec3 margin=mix(turf,dirt*vec3(1.21,1.29,1.06),smoothstep(.07,.6,verge));
 vec3 cobble=stone*vec3(.89,.835,.706)*(.43+.57*cavity);
 float gval=dot(margin,vec3(.31,.46,.23));
 margin=mix(margin,vec3(gval*.8,gval*.81,gval*.86),.38)*vec3(.86,.674,.77);
 cobble*=vec3(.86,.79,.78);
 vec3 roadstone=mix(cobble,biome.rgb*.54,.15)*bed;
 float rim=smoothstep(.45,.6,verge)*(1.-smoothstep(.61,.8,verge));
 diffuseColor=vec4(mix(margin*(.32+.68*aoG),roadstone,mixRoad)+rim*vec3(.116,.065,.032),biome.a);
 `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
 vec3 m=mix(texture2D(grassN,field).xyz,texture2D(roadN,at*.31).xyz,mixRoad)*2.-1.;
 normal=normalize(normal+mat3(viewMatrix)*vec3(m.x,0.,-m.y)*.7);
 `,
        );
    illuminate(s);
  };
  mat.addEventListener("dispose", () => mask.dispose());
  const mesh = new T.PlaneGeometry(64, 64, 230, 230),
    a = mesh.attributes.position;
  for (let j = 0; j < a.count; j++) {
    const x = a.getX(j),
      z = -a.getY(j);
    if (!clear(x, z)) continue;
    let dist = 1.9;
    for (const [px, pz] of plots)
      dist = Math.min(dist, (x - px) ** 2 + (z - pz) ** 2);
    a.setZ(
      j,
      Math.min(1, Math.max(0, (dist - 1.3) * 1.6)) *
        (0.075 + 0.045 * Math.sin(x * 2 + z) + 0.035 * Math.cos(z * 3 - x)) *
        (Math.hypot(x / 28, z / 23) ** 3 * 2 + 0.58),
    );
  }
  mesh.computeVertexNormals();
  return new T.Mesh(mesh, mat);
}

// Folded boughs and sprays of leaves in a shared mesh.
function canopy(pine, res) {
  let seed = pine ? 3819 : 3098;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pos = [],
    color = [],
    texcoords = [],
    indices = [];
  function leaf(x, y, z, a, len, w, dy, br) {
    const u = Math.sin(a),
      v = Math.cos(a),
      n = pos.length / 3;
    for (const [p, q, d, t] of [
      [0, 0, 0, 0.44],
      [0.49, -1, -w * 0.23, 0.83],
      [0.54, 0, w * 0.26, 1.14],
      [0.49, 1, -w * 0.23, 0.94],
      [1, 0, 0, 1.11],
    ]) {
      pos.push(
        x + u * p * len + v * w * q,
        y + dy * p + d,
        z + v * p * len - u * w * q,
      );
      texcoords.push(0.5 + q * 0.5, p);
      const value = br * t * (pine ? 1.98 : 1.37);
      color.push(value * (0.48 + y * 0.46), value, value * (1.16 - y * 0.33));
    }
    indices.push(
      n,
      n + 1,
      n + 2,
      n + 1,
      n + 4,
      n + 2,
      n + 4,
      n + 3,
      n + 2,
      n + 3,
      n,
      n + 2,
    );
  }
  if (pine) {
    for (let j = 0; j < 9; j++) {
      let h = 0.56 + j * 0.123,
        w = 0.52 - j * 0.05;
      for (let i = 0; i < (res ? 10 : 6); i++) {
        let a = i * 2.4 + j * 0.87,
          l = w * (0.89 + random() * 0.3),
          dy = -0.237 + random() * 0.087,
          br = 0.29 + j * 0.082 + random() * 0.21;
        leaf(0, h, 0, a, l, l * 0.49, dy, br);
        if (res)
          for (let d of [-1, 1])
            leaf(
              Math.sin(a) * l * 0.31,
              h + dy * 0.27,
              Math.cos(a) * l * 0.31,
              a + d * 0.48,
              l * 0.79,
              l * 0.22,
              dy * 0.85,
              br * 1.32,
            );
      }
    }
  } else
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        r = j < 7 ? 0.345 : 0.098,
        x = r * Math.sin(a),
        z = r * Math.cos(a),
        h = 0.665 + j * 0.072;
      for (let i = 0; i < 24; i += res ? 1 : 3) {
        const b = i * 2.4 + 0.244 * j,
          t = i / 24;
        leaf(
          x,
          h + t * 0.26,
          z,
          b,
          0.33 - 0.139 * t,
          0.141 - 0.057 * t,
          0.27 * t - 0.16 + random() * 0.15,
          (0.32 + 0.44 * t + j * 0.046) * (0.72 + 0.5 * random()),
        );
      }
    }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geom.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geom.setIndex(indices);
  geom.setAttribute("uv", new T.Float32BufferAttribute(texcoords, 2));
  geom.computeVertexNormals();
  const normals = geom.attributes.normal;
  for (let i = 0; i < normals.count; i++)
    normals.setXYZ(
      i,
      normals.getX(i) * 0.55,
      Math.abs(normals.getY(i)) + 0.53,
      normals.getZ(i) * 0.55,
    );
  geom.normalizeNormals();
  return geom;
}
export function woodlands(group, trees, quality) {
  for (const pine of [true, false]) {
    const cells = new Map();
    for (const t of trees)
      if (t.pine === pine) {
        const id = Math.floor(t.x / 13) * 12 + Math.floor(t.z / 12);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(t);
      }
    const geom = canopy(pine, quality >= 2),
      bark = new T.MeshLambertMaterial({
        side: T.DoubleSide,
        vertexColors: true,
      });
    bark.map = bough(pine);
    bark.alphaTest = 0.35;
    bark.onBeforeCompile = (shader) => illuminate(shader, true);
    for (const units of cells.values()) {
      const m = new T.InstancedMesh(geom, bark, units.length);
      const obj = new T.Object3D();
      units.forEach(({ x, z, h, yaw, c }, i) => {
        obj.position.set(x, 0, z);
        obj.rotation.y = yaw;
        obj.scale.setScalar(h);
        obj.updateMatrix();
        m.setMatrixAt(i, obj.matrix);
        m.setColorAt(i, new T.Color(c));
      });
      m.castShadow = m.receiveShadow = true;
      m.userData.forest = true;
      group.add(m);
    }
  }
}

// One cutout per species for the instanced sprays of leaves.
function bough(pine) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  let seed = 331;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = canvas.getContext("2d");
  g.fillStyle = "#81765d";
  g.fillRect(61, 5, 6, 123);
  for (let j = 0; j < 40; j++) {
    const f = j / 41,
      y = f * 123,
      w = (1 - Math.abs(f - 0.5) * 1.67) * 55;
    for (let d of [-1, 1]) {
      const p = 64 + d * w * (0.6 + 0.59 * rng()),
        h = y - 19 * rng();
      const val = Math.round(107 + 94 * rng() + 47 * f);
      g.strokeStyle = g.fillStyle =
        "rgb(" + val + "," + val + "," + (val - 11) + ")";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(64, y + 4);
      g.lineTo(p, h);
      g.stroke();
      for (let i = 0; i < 6; i++) {
        const u = i / 6;
        g.beginPath();
        g.ellipse(
          p * (1 - u) + 64 * u,
          h * (1 - u) + y * u,
          pine ? 2 : 4,
          pine ? 9 : 6,
          d * (0.4 + rng()),
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.flipY = false;
  return tex;
}
