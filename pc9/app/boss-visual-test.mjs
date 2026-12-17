import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import * as T from "./public/three.js";
import {
  bossAssetPath, bossModelKinds, bossMotion, bossPositionY, createBossStage, resolveBossClip,
} from "./public/boss-cast.mjs";

const registration = [
  [9, "walk", "ash_burst"],
  [10, "walk", "eruption"],
  [11, "walk", "attack"],
  [12, "float", "storm"],
  [13, "walk", "cast"],
  [14, "float", "eclipse"],
  [16, "walk", "gold_aura"],
];
assert.deepEqual(bossModelKinds, registration.map(([kind]) => kind));
assert.equal(bossAssetPath(15), null);
assert.equal(bossMotion(15), null);
assert(Math.abs(bossPositionY(9, .316) - .026) < 1e-9);
assert.equal(bossPositionY(12, .706), .706);
assert.equal(resolveBossClip(15, "death", new Set(["death"])), null);

for (const [kind, walk, cast] of registration) {
  const asset = readFileSync(new URL(bossAssetPath(kind), new URL("./public/", import.meta.url)));
  assert.equal(asset.subarray(0, 4).toString(), "glTF");
  assert.equal(asset.readUInt32LE(4), 2);
  assert.equal(asset.readUInt32LE(8), asset.length);
  const doc = JSON.parse(asset.subarray(20, 20 + asset.readUInt32LE(12)).toString());
  const clips = new Set(doc.animations.map((x) => x.name));
  for (const name of ["idle", "attack", "hit", "spawn", "death"])
    assert(clips.has(name), `boss ${kind - 9}: missing ${name}`);
  for (const name of ["idle", "attack", "hit", "spawn", "death"])
    assert(doc.animations.find((x) => x.name === name).channels.length > 0,
      `boss ${kind - 9}: empty ${name}`);
  assert.equal(resolveBossClip(kind, bossMotion(kind).clip, clips), walk);
  assert.equal(resolveBossClip(kind, "cast", clips), cast);
  assert.equal(resolveBossClip(kind, "idle", clips), "idle");
  assert.equal(resolveBossClip(kind, "death", clips), "death");
  assert.equal(resolveBossClip(kind, "spawn", clips), "spawn");
  assert(doc.meshes.length > 0);
  assert(!doc.cameras?.length);
  for (const node of doc.nodes) assert(node.name?.match(/coin|preview|studio|camera/i) == null);
}
const veyron = readFileSync(new URL("./public/veyron.glb", import.meta.url));
assert.equal(createHash("sha256").update(veyron).digest("hex"),
  "97859729af41d13e39efc28f9cafdd2737f93977a2027cdebc63bb408a298d2c");

assert.deepEqual(bossMotion(11, { speed: 4, slow: true }), { clip: "run", phase: null, rate: 0.62 });
assert.equal(bossMotion(12, { stunned: true, attackAge: .25 }).clip, "stun");
assert.equal(bossMotion(16, { bornAge: .395 }).phase, .5);
assert.equal(bossMotion(10, { attackAge: .325 }).phase, .5);
assert.equal(bossMotion(16, { castAge: .41 }).phase, .5);
assert.equal(bossMotion(16, { hurtAge: .385 }).clip, "walk");
assert.equal(bossMotion(16, { hurtAge: .165 }).phase, .5);

function sampleScene() {
  const scene = new T.Group();
  const o = new T.Mesh(new T.BoxGeometry(), [new T.MeshStandardMaterial(), new T.MeshBasicMaterial()]);
  o.name = "Mesh";
  scene.add(o);
  const make = (name) => new T.AnimationClip(name, 1, [
    new T.NumberKeyframeTrack("Mesh.position[y]", [0, 1], [0, 1]),
  ]);
  return { scene, animations: ["idle", "walk", "attack", "hit", "spawn", "death", "gold_aura"].map(make) };
}
const requests = [], warnings = [];
let model = sampleScene();
const stage = createBossStage((url) => {
  requests.push(url);
  return url.endsWith("boss-0.glb") ? Promise.reject(Error("test missing file")) : Promise.resolve(model);
}, (...args) => warnings.push(args));
const root = new T.Group();
stage.begin(root, .035);
const death = { clip: "death", phase: .4, rate: 0 };
assert.equal(stage.draw(1, 16, 0, 0, 0, 0, 1, death), false); // no prior model
const pending = stage.request(16);
assert.equal(stage.request(16), pending); // concurrent requests deduplicated
assert.equal(await pending, true);
assert.equal(await stage.request(15), false);
assert.deepEqual(requests, ["./boss-models/boss-7.glb"]);
assert.equal(await stage.request(9), false);
assert.equal(await stage.request(9), false);
assert.equal(warnings.length, 1);
assert.equal(stage.draw(2, 9, 0, 0, 0, 0, 1, bossMotion(9)), false);
const attack = bossMotion(16, { attackAge: .325 });
assert(stage.draw(1, 16, 2, .1, 4, .4, 1.52, attack));
assert.equal(root.children.length, 1);
assert.deepEqual(root.children[0].position.toArray(), [2, .1, 4]);
assert.equal(root.getObjectByName("Mesh").position.y, .5);
assert(stage.matrix(1)?.isMatrix4);
stage.end();
stage.begin(root, .12);
assert(stage.draw(1, 16, 2, .1, 4, .4, 1.52, death, .4));
assert.equal(root.getObjectByName("Mesh").material[0].opacity, .4);
assert.equal(root.getObjectByName("Mesh").material[1].opacity, .4);
assert.equal(model.scene.getObjectByName("Mesh").material[0].opacity, 1);
assert.equal(root.getObjectByName("Mesh").castShadow, false);
stage.end();
stage.begin(root, .12);
stage.end();
assert.equal(root.children.length, 0);
assert.equal(stage.matrix(1), undefined);
assert(stage.draw("book", 16, 0, 0, 0, 1.7, 1, { clip: "idle" }));
assert.equal(root.children[0].rotation.y, 1.7);
assert.equal(root.getObjectByName("Mesh").material[0].opacity, 1);
assert.equal(root.getObjectByName("Mesh").castShadow, true);
stage.reset();
assert.equal(root.children.length, 0);

console.log("7 boss exports, clip routes, fallback, shared materials, live/death/Atlas lifecycle and unchanged Veyron OK");
