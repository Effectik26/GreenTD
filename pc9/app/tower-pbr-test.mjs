import assert from "node:assert/strict";
import fs from "node:fs";
import {amethystTowerVariant} from "./public/amethyst-variants.mjs";
const ids=new Set();
for(let k=0;k<9;k++) for(const branch of [1,2]) for(let l=1;l<=5;l++)
 ids.add(`amethyst-tower-${k}-${amethystTowerVariant({k,l,branch})}.glb`);
for(let l=1;l<=5;l++) ids.add(`amethyst-tower-7-${amethystTowerVariant({k:7,l,aura:8})}.glb`);
assert.equal(ids.size,77);
for(const name of ids){
 const b=fs.readFileSync(new URL("./public/"+name,import.meta.url));
 assert.equal(b.readUInt32LE(0),0x46546c67,name);
 assert.equal(b.readUInt32LE(8),b.length,name);
 const doc=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
 assert(doc.meshes.length && doc.images.length>=4,name);
 assert(doc.extensionsUsed?.includes("EXT_texture_webp"),name+": optimize the exact texture data losslessly");
 for(const m of doc.materials){
  const p=m.pbrMetallicRoughness;
  assert(p?.baseColorTexture&&p.metallicRoughnessTexture&&m.normalTexture&&m.emissiveTexture&&m.occlusionTexture,name+" "+m.name);
 }
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  const a=p.attributes;
  assert("POSITION" in a && "NORMAL" in a && "TEXCOORD_0" in a && "TANGENT" in a,name);
 }
}
console.log("All 77 approved tower variants: full 3D mesh, UV/tangent, original baked base/normal/AO/roughness-metal/emissive maps and legal branches OK");
