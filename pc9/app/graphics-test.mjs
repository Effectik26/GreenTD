import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
const clips = [
  "idle",
  "walk",
  "run",
  "attack",
  "cast",
  "stun",
  "death",
  "fly",
  "hit",
];
for (let i = 0; i < 16; i++) {
  let high;
  for (const suffix of ["", "b"]) {
    const file = new URL(
      "./public/vale" + i + suffix + ".glb",
      import.meta.url,
    );
    const b = readFileSync(file);
    assert.equal(b.subarray(0, 4).toString(), "glTF");
    assert.equal(b.readUInt32LE(4), 2);
    assert.equal(b.readUInt32LE(8), b.length);
    const gltf = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    const primitive = gltf.meshes[0].primitives[0];
    for (const label of [
      "POSITION",
      "TANGENT",
      "NORMAL",
      "TEXCOORD_0",
      "WEIGHTS_0",
      "JOINTS_0",
    ]) {
      assert.equal(
        gltf.accessors[primitive.attributes[label]].count,
        gltf.accessors[primitive.attributes.POSITION].count,
      );
    }
    assert(gltf.skins[0].joints.length >= 12);
    assert(gltf.images.length >= 4);
    assert.deepEqual(
      gltf.animations.map((a) => a.name),
      clips,
    );
    for (const clip of gltf.animations) assert(clip.channels.length > 1);
    const count = gltf.accessors[primitive.indices].count / 3;
    if (suffix) assert(count < high * 0.7);
    else high = count;
  }
}
console.log(
  "16 skinned assets × 2 LOD, 9 clips per model, PBR maps and vertex attributes OK",
);
const model = readFileSync(new URL("./public/veyron.glb", import.meta.url));
const v = JSON.parse(
  model.subarray(20, 20 + model.readUInt32LE(12)).toString(),
);
assert.equal(
  v.meshes[0].primitives.reduce(
    (sum, p) => sum + v.accessors[p.indices].count / 3,
    0,
  ),
  111238,
);
assert.equal(v.skins[0].joints.length, 22);
assert.deepEqual(
  v.animations.map((a) => a.name),
  ["idle", "walk", "attack", "cast", "hit", "death", "intro"],
);
assert(v.skins[0].joints.some((i) => v.nodes[i].name === "Eclipse"));
console.log("Veyron rig, mesh and seven animations OK");
