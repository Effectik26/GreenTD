import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { layouts,capacity } from "./public/data.mjs";
import { amethystTowerVariant } from "./public/amethyst-variants.mjs";
const immutable = {
  "authority.mjs": "276177da3fc0fc6190e2b5b6da59b1a28f622971e9d15d433a50aac288872292",
  "client.mjs": "5f42090b9fbe7e2ba4b7d21d701c2afba891519877cd007c6a4ac685a3cb8d46",
  "balance.mjs": "9f5f302e64f39e791cbbc32f5afc3058226414f6ef28e96742a8ef497a483972",
  "special.json": "ba1696568faeb7fa115220020db4e898bcd2fd5aa8d9626df45fdc07cd8fa3d1",
  "public/biome.mjs": "dc96676d9dca1bb4c533684f9b1fa06e560b3502f4b016c06c6a3a21fd16cd1a",
  "public/ward.mjs": "765bcad2372d5c5cb8ba7a0a614a4cbc810346bccf03fa34ee1b8ec93165ed14",
  "public/citadel.mjs": "99c661e623e87d16f80f8a4e135e0ee58569ad06e30d952b7cf1dbb98ad1e4b9",
  "public/dusk.mjs": "80545a753237dfa91b2f3e45a7890e13357bd0932ef661d69a3334f740e31d2a",
  "public/surfaces.mjs": "4728764b1c263f61bd5fac485643c255ddb5c93b245d97f5ae596305e532d4cc",
  "public/ogre.mjs": "badf5e0732985dc41c98d418ae31d93d369232296498445c322c7b19624eda68",
  "public/dealer-motion.mjs": "aede9927f33fbba1f631c7164dd3ce141dc02eae3eb520ed91d0d88fefb32b53",
  "public/gear-ui.mjs": "c2b472641f411266c4b0b24a1cb9967caf33474717fff000836896f59aae4b2c",
  "public/front.mjs": "5496d8ba4fbafa179b31071c009de49390a6114be6a64fba666f53cd97f0faaf",
  "public/index.html": "38818b777d24fb7b17310ae0150c6f5ef60e2cf138b4b53092507000a8c7f564",
  "public/pass.webp": "f7325880d57e1dc68bef30f84b70c0fcb2fc840f315f45b8734b522ee3a89db2",
  "public/demo.webp": "281a628ebf2476c121270524872d88fa7aecb83145c88bb58330c341792e8196",
  "public/valefortune.glb": "13a522b8374b23c3f921c9390d4ef11a85361292bc06f6a857a5bb36fa69ebac",
  "public/veyron.glb": "97859729af41d13e39efc28f9cafdd2737f93977a2027cdebc63bb408a298d2c",
  "public/eclipse.mjs": "07754e1997250bb3ff6df394818dfc442edc93dd393c534e959cb7a029f6596e"
};
const read=(n)=>fs.readFileSync(new URL("./"+n,import.meta.url));
for(const [name,sha] of Object.entries(immutable)){
 let b=read(name);
 if(!/\.(glb|webp)$/.test(name))b=Buffer.from(b.toString("utf8").replace(/\r\n/g,"\n"));
 assert.equal(crypto.createHash("sha256").update(b).digest("hex"),sha,name);
}
assert(!("amethyst" in layouts));
assert.deepEqual(layouts["south-study"].pads.map(p=>p.length),[15,15,15,15]);
assert.equal(layouts.pass.pads.length,4);assert.equal(capacity,20);
for(const row of layouts.pass.pads)assert.equal(row.length,20);
function model(n){
 const b=read("public/"+n);
 assert.equal(b.readUInt32LE(0),0x46546c67);
 assert.equal(b.readUInt32LE(8),b.length);
 return JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12)));
}
for(let k=0;k<9;k++) for(const lod of ["","b"]){
 const names=model(`npc-${k}${lod}.glb`).animations.map(a=>a.name);
 for(const n of ["idle","walk","run","fly","attack","hit","cast","stun","death"])assert(names.includes(n),`${k}${lod} ${n}`);
}
for(const k of [0,1,2,3,4,5,7])assert(model(`boss-models/boss-${k}.glb`).animations.length>=7);
const ids=new Set();
for(let k=0;k<9;k++)for(const branch of [1,2])for(let l=1;l<=5;l++)
 ids.add(`amethyst-tower-${k}-${amethystTowerVariant({k,l,branch})}.glb`);
for(let l=1;l<=5;l++)ids.add(`amethyst-tower-7-${amethystTowerVariant({k:7,l,aura:8})}.glb`);
assert.equal(ids.size,77);
for(const name of ids)assert(model(name).meshes.length>0);
for(const k of [0,4])assert(model(`amethyst-tower-3-${k}.glb`).materials.some(m=>m.normalTexture&&m.pbrMetallicRoughness?.baseColorTexture));
console.log("Classic source safeguards, casino, UI artwork and Veyron protected; 18 NPCs, 7 bosses, 77 imported tower models and classic pads verified");
