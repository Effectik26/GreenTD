import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { layouts, owner, position, capacity, point } from "./public/data.mjs";
import { heights } from "./public/amethyst-pad-heights.mjs";
const map = layouts.amethyst;
assert.equal(capacity,20);
assert.equal(heights.length,80);
assert.equal(new Set(map.pads.flat().map(String)).size,60);
const gates = [3,1,0,2], s={map:"amethyst",gates};
for(let gate=0;gate<4;gate++) {
 assert.deepEqual(point(gate,0,s.map),map.paths[gate][0]);
 assert.deepEqual(map.paths[gate].at(-1),map.core);
 assert.equal(map.pads[gate].length,15);
 for(let j=0;j<20;j++) {
  const id=gate*20+j;
  assert.equal(owner(s,id),j<15 ? gates.indexOf(gate) : -1);
  if(j<15) {
   assert.deepEqual(position(s,id),map.pads[gate][j]);
   assert.ok(heights[id]>.09 && heights[id]<.38,"Pad recess "+id);
  } else assert.equal(heights[id],null);
 }
}
function glb(file) {
 const b=readFileSync(new URL("./public/"+file,import.meta.url));
 assert.equal(b.toString("ascii",0,4),"glTF");
 assert.equal(b.readUInt32LE(8),b.length);
 return JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
}
const terrain=glb("amethyst-map.glb"), pads=glb("amethyst-pads.glb");
assert.ok(terrain.images?.length>0,"Shipping the old untextured export is prohibited");
assert.ok(terrain.materials.some(m=>m.pbrMetallicRoughness?.baseColorTexture));
assert.ok(terrain.materials.some(m=>m.normalTexture));
assert.ok(terrain.meshes.some(m=>m.primitives.some(p=>p.attributes.TEXCOORD_0 !== undefined)));
assert.ok(pads.materials.length>=12 && pads.meshes.length>0);
assert.ok(pads.materials.every(m=>m.pbrMetallicRoughness?.baseColorTexture !== undefined || m.pbrMetallicRoughness?.baseColorFactor), "Imported pads must never default to white");
console.log("Amethyst: 4 exact routes, 60 seated pad positions, slot bounds and baked terrain assets verified");
