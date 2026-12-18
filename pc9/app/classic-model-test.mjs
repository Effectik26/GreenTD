import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { layouts,capacity } from "./public/data.mjs";
import { amethystTowerVariant } from "./public/amethyst-variants.mjs";
const immutable = {
  "authority.mjs": "f3338a1ad45b5347a1ae64ea8a15d1d3abf5b43365ceeecd1261032cb7338843",
  "client.mjs": "7716fbe5b19ed87d4b625ad48668993152a9a22a9357c4ec0247a8baf908b9f5",
  "balance.mjs": "9f5f302e64f39e791cbbc32f5afc3058226414f6ef28e96742a8ef497a483972",
  "special.json": "ba1696568faeb7fa115220020db4e898bcd2fd5aa8d9626df45fdc07cd8fa3d1",
  "public/biome.mjs": "dc96676d9dca1bb4c533684f9b1fa06e560b3502f4b016c06c6a3a21fd16cd1a",
  "public/ward.mjs": "8d8e9ced0079d0a1a6e44574c71609bb5e3a4cd89318f361050ddbe8b85c57a3",
  "public/citadel.mjs": "99c661e623e87d16f80f8a4e135e0ee58569ad06e30d952b7cf1dbb98ad1e4b9",
  "public/dusk.mjs": "1afc9f6034d274545b04d28e37c7525e7d1a1dbe29a7898cd6d68c92d7d5713d",
  "public/surfaces.mjs": "4728764b1c263f61bd5fac485643c255ddb5c93b245d97f5ae596305e532d4cc",
  "public/ogre.mjs": "badf5e0732985dc41c98d418ae31d93d369232296498445c322c7b19624eda68",
  "public/dealer-motion.mjs": "aede9927f33fbba1f631c7164dd3ce141dc02eae3eb520ed91d0d88fefb32b53",
  "public/gear-ui.mjs": "228b1d2a928fce12f3efa21ac1d37851c4d7d502a4da7593f821dff5de6582d6",
  "public/front.mjs": "b8e8342218f94d7fce983a2c8d2d9010b6acaef1f7803da43b619d7c64d1f407",
  "public/index.html": "68a3695d774b7605f9d0c44d059f24e2f4596ead7c313ec421cbeff14dcc8ff0",
  "public/pass.webp": "f7325880d57e1dc68bef30f84b70c0fcb2fc840f315f45b8734b522ee3a89db2",
  "public/demo.webp": "281a628ebf2476c121270524872d88fa7aecb83145c88bb58330c341792e8196",
  "public/valefortune.glb": "13a522b8374b23c3f921c9390d4ef11a85361292bc06f6a857a5bb36fa69ebac",
  "public/veyron.glb": "97859729af41d13e39efc28f9cafdd2737f93977a2027cdebc63bb408a298d2c",
  "public/eclipse.mjs": "e89541fe689979fc1200ca58067f808ffa15ca85f03871e82067f38513213acc"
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
