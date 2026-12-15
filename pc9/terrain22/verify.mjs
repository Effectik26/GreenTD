import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
const pub = resolve(process.argv[2], "public");
const load = (file) => import(pathToFileURL(resolve(pub, file)));
const { fields } = await load("data.mjs");
const { catalog, layoutOf, available } = await load("map-catalog.mjs");
const clone = catalog.demo;
assert.equal(clone.name, "Демо — 4 игрока");
assert.equal(layoutOf("demo"), "pass");
assert.equal(Object.keys(catalog)[3], "pass");
assert.deepEqual(
  [1, 2, 3, 4].map((n) => available("demo", n)),
  [false, false, false, true],
);
for (const k of [
  "pads",
  "paths",
  "walls",
  "core",
  "props",
  "sectors",
  "views",
  "roads",
  "lengths",
  "joinAt",
]) {
  assert.notEqual(clone[k], fields.pass[k]);
  assert.deepEqual(clone[k], fields.pass[k]);
}
assert.deepEqual(
  JSON.parse(JSON.stringify(clone)),
  JSON.parse(read(new URL("routes.json", import.meta.url))),
);
const { name, ...original } = fields.pass;
assert.equal(
  createHash("sha256").update(JSON.stringify(original)).digest("hex"),
  "c287d9957d957f582abd5b4326acab4c8593003773d66bd669db4a112bbc1f6b",
);
const b = read(resolve(pub, "understory.glb")),
  model = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
assert.equal(model.meshes.length, 8);
for (const m of model.meshes) {
  const p = m.primitives[0];
  for (const a of ["POSITION", "NORMAL", "TEXCOORD_0", "COLOR_0"])
    assert(Object.hasOwn(p.attributes, a));
  assert(model.accessors[p.indices].count <= 900);
}
console.log(
  "4-player demo OK. Baseline hash, routes, plots, gate assignment, material UVs, vertex AO channels and mesh budgets verified.",
);
