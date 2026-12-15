import * as T from "./three.js";
import { GLTFLoader } from "./GLTFLoader.js";
import { illuminate } from "./dusk.mjs";
import { demo } from "./map-catalog.mjs";
import { segmentDistance } from "./data.mjs";

let library;
export function prepareDemo() {
  return (library ??= load().catch((error) => {
    library = null;
    console.error("Демо — 4 игрока", error);
    return null;
  }));
}
async function load() {
  const loader = new T.TextureLoader();
  async function texture(name, srgb = false) {
    const map = await loader.loadAsync(
      (name.startsWith("cliff") ? "./vale-" : "./bend-") + name + ".webp",
    );
    if (srgb) map.colorSpace = T.SRGBColorSpace;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.anisotropy = 4;
    return map;
  }
  const [soil, relief, map, normalMap, arm, model] = await Promise.all([
    texture("soil", true),
    texture("relief"),
    texture("cliff", true),
    texture("cliff-normal"),
    texture("cliff-arm"),
    new GLTFLoader().loadAsync("./understory.glb"),
  ]);
  const stone = new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    vertexColors: true,
    color: new T.Color(2.55, 2.64, 2.76),
    normalScale: new T.Vector2(0.62, 0.62),
  });
  const plant = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    side: T.DoubleSide,
  });
  const shapes = new Map();
  model.scene.traverse((node) => {
    if (!node.isMesh) return;
    shapes.set(node.name, node.geometry);
    node.material.dispose();
  });
  return { soil, relief, stone, plant, shapes };
}
function surface(mesh, { soil, relief }) {
  // Keep the original coastline, river cutout, canopy and contact shade.
  const mat = mesh.material;
  mat.customProgramCacheKey = () => "vale-understory-v1";
  mat.onBeforeCompile = (s) => {
    s.uniforms.demoSoil = { value: soil };
    s.uniforms.demoBump = { value: relief };
    s.fragmentShader =
      "uniform sampler2D demoSoil, demoBump;\n" +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
   vec4 cover=texture2D(map,vMapUv);
   vec3 relief=texture2D(demoBump,vMapUv).rgb;
   float shade=mix(.44,1.,smoothstep(.009,.16,cover.g));
   vec3 pigment=texture2D(demoSoil,vMapUv).rgb;
   diffuseColor=vec4(pigment*shade*vec3(.89,.87,.91),cover.a);`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=clamp(relief.b,.68,.99);",
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
   vec2 tilt=relief.rg*2.-1.;
   normal=normalize(normal+mat3(viewMatrix)*vec3(tilt.x,0.,-tilt.y)*.88);`,
        );
    illuminate(s);
  };
  mat.needsUpdate = true;
}
// Independent deterministic decoration stream. Never consume the game's RNG.
function scatter(layer, assets, mesh, rocks, clear, land, quality) {
  let seed = 6124;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sets = new Map(),
    o = new T.Object3D();
  function instance(key, x, y, z, s, h = s, w = s, angle = 0) {
    o.position.set(x, y, z);
    o.rotation.set(0, angle, 0);
    o.scale.set(s, h, w);
    o.updateMatrix();
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(o.matrix.clone());
  }
  const pos = mesh.geometry.attributes.position;
  const {
    width,
    height: depth,
    widthSegments: nx,
    heightSegments: nz,
  } = mesh.geometry.parameters;
  const height = (x, z) =>
    pos.getZ(
      Math.round((z / depth + 0.5) * nz) * (nx + 1) +
        Math.round((x / width + 0.5) * nx),
    );
  const pads = demo.pads.flat();
  for (const [x, y, z, w, h, d, angle] of rocks) {
    // Keep the bridge completely free of the taller bank rocks.
    if (Math.abs(x) < 2.07 && z > 5.25 && z < 8.3) continue;
    const bluff = w > 1.4 || h > 1.4;
    const large = y < 0 || bluff;
    const bank = y < 0 && w < 0.6;
    // The original river uses a 0..1 turn. Vary the profile of the exposed
    // slate as well as its orientation, without moving the shore or water.
    const k = bluff ? 1 + Math.floor(rnd() * 2) : bank && angle > 0.76 ? 1 : 0;
    const size = bank ? 0.92 + 0.23 * Math.sin(27 * x + z) : large ? 1 : 0.81;
    if (
      !large &&
      (nearRoad(x, z, w * 0.52) ||
        pads.some(([u, v]) => Math.hypot(u - x, v - z) < 1.03 + w * 0.5))
    )
      continue;
    instance(
      "Slate" + k,
      x,
      large ? y : height(x, z) - 0.015,
      z,
      w * size,
      h *
        (bank
          ? 0.77 + 0.23 * Math.cos(16 * x + z * 3)
          : bluff
            ? 0.76
            : large
              ? 1.02
              : 0.85),
      d * size,
      bank ? angle * Math.PI * 2 : angle,
    );
  }
  const limit = [1050, 2200, 3550, 4050][quality];
  for (let i = 0; i < limit; i++) {
    const x = rnd() * 56 - 28,
      z = rnd() * 44 - 22;
    if (
      !land(x, z) ||
      !clear(x, z) ||
      nearRoad(x, z, 0.24) ||
      pads.some(([u, v]) => Math.hypot(u - x, v - z) < 1.33)
    )
      continue;
    const y = height(x, z),
      angle = rnd() * 6.283;
    const pick = rnd(),
      size = 0.64 + 0.55 * rnd();
    const key =
      pick < 0.39
        ? "Reed"
        : pick < 0.57
          ? "Sorrel"
          : pick < 0.69
            ? "Aster"
            : pick < 0.86
              ? "Leaves"
              : "Fern";
    instance(key, x, y + 0.009, z, size, size, size, angle);
    if (i % 3 === 0)
      instance("Slate0", x + 0.12, y - 0.018, z, 0.24, 0.12, 0.22, angle);
  }
  for (const [name, matrices] of sets) {
    const rock = name.startsWith("Slate");
    const batch = new T.InstancedMesh(
      assets.shapes.get(name),
      rock ? assets.stone : assets.plant,
      matrices.length,
    );
    matrices.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
    batch.receiveShadow = true;
    batch.castShadow = rock && quality > 0;
    batch.name = name;
    batch.raycast = () => {};
    layer.add(batch);
  }
}
export async function installDemo(
  group,
  mesh,
  rocks,
  clear,
  land,
  quality,
  refresh,
) {
  const assets = await prepareDemo();
  if (!assets || mesh.parent !== group) return;
  surface(mesh, assets);
  const layer = new T.Group();
  layer.name = "Understory";
  scatter(layer, assets, mesh, rocks, clear, land, quality);
  layer.addEventListener("removed", () =>
    layer.children.forEach((b) => b.dispose()),
  );
  group.add(layer);
  refresh();
}

// Broad-phase rejection avoids projecting every grass clump onto every span.
const spans = demo.roads.flatMap((line, i) =>
  line.slice(1).map((b, j) => {
    const a = line[j];
    return {
      a,
      b,
      x0: Math.min(a[0], b[0]),
      x1: Math.max(a[0], b[0]),
      z0: Math.min(a[1], b[1]),
      z1: Math.max(a[1], b[1]),
      width: demo.widths[i],
    };
  }),
);
export function nearRoad(x, z, gap) {
  for (const s of spans) {
    const r = s.width + gap;
    if (x < s.x0 - r || x > s.x1 + r || z < s.z0 - r || z > s.z1 + r) continue;
    if (segmentDistance(x, z, s.a, s.b) < r) return true;
  }
  return false;
}
