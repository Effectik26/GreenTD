import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { abyssAppearance, abyssRoster, possessedLow } from "./public/abyss-roster.mjs";
import { abyssConfig } from "./public/abyss-config.mjs";
import { bossAssetPath, resolveBossClip } from "./public/boss-cast.mjs";
import { arrivals } from "./public/battle-announcements.mjs";
import { game, command, tick } from "./game.mjs";
const pub = new URL("./public/",import.meta.url);
const hash=(url)=>createHash("sha256").update(readFileSync(url)).digest("hex");
const original=new Map([
  ["npc-1.glb","9adf227da9794a56ad8aaa452983fe36fd9ad6cd7c83f867631e3b23a3f93cac"],
  ["npc-1b.glb","dfba3ce762b98c62e9201e89b6390b6e0432770d79c24832b6770dff45723e56"],
  ["npc-4.glb","75d6716dfd7b853e8d522ebaf150a208e2aa817c6bc728e13112127d327451bc"],
  ["boss-models/boss-0.glb","ac8662cede6a894bb2210b26e4cc0becb418e9a574a30cb99b68e3e0c9c69201"],
  ["veyron.glb","97859729af41d13e39efc28f9cafdd2737f93977a2027cdebc63bb408a298d2c"],
]);
for(const [name,sha] of original)assert.equal(hash(new URL(name,pub)),sha);
assert.equal(abyssAppearance({k:1}),null);
assert.equal(abyssAppearance({k:8,abyss:0}),null);
assert.equal(abyssAppearance({k:9,abyss:1.5}),null);
assert.equal(abyssAppearance({k:9,boss:6}),null);
assert.equal(abyssAppearance({k:1,abyss:1}),abyssRoster.possessed);
assert.equal(abyssAppearance({k:8,abyss:2}),abyssRoster.brute);
assert.equal(abyssAppearance({k:9,abyss:3}),abyssRoster.lord);
const triCount=[];
for(const skin of [...Object.values(abyssRoster),possessedLow]){
 assert.equal(bossAssetPath(skin.model),skin.path);
 const b=readFileSync(new URL(skin.path,pub));
 assert.equal(b.subarray(0,4).toString(),"glTF");
 assert.equal(b.readUInt32LE(4),2);
 assert.equal(b.readUInt32LE(8),b.length);
 const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 const tracks=new Map(doc.animations.map(x=>[x.name,x]));
 for(const clip of ["idle","walk","hit","attack","death"]){
  const target=resolveBossClip(skin.model,clip,tracks);
  assert.equal(target,clip);
  assert(tracks.get(clip).channels.length>0);
 }
 assert(doc.materials.some(m=>m.emissiveFactor?.some(x=>x>0)));
 const primitives=doc.meshes.flatMap(x=>x.primitives);
 triCount.push(primitives.reduce((n,p)=>n+doc.accessors[p.indices].count/3,0));
 assert.equal(doc.cameras?.length??0,0);
}
assert(triCount[3]<.35*triCount[0],"mass infantry must have a smaller LOD");
assert(triCount[1]<8000);
assert(triCount[2]<22000);

for(const tier of abyssConfig.levels){
 const s=game(1);
 Object.assign(s,{phase:"fight",w:10,left:0});tick(s);
 assert(command(s,0,{op:"abyssPropose",level:tier.id,wave:10}));
 const kinds=[];
 while(s.abyss.status==="active"){
  tick(s);
  for(const u of s.units){
   const skin=abyssAppearance(u);
   assert(skin);
   if(u.k===9)assert(arrivals(s).some(card=>card[2].includes(abyssRoster.lord.name)));
   kinds.push(skin);
   u.hp=0;
  }
 }
 assert.equal(kinds.length,tier.count);
 assert(kinds.slice(0,-1).every(skin=>skin===abyssRoster.possessed));
 assert.equal(kinds.at(-1),[abyssRoster.possessed,abyssRoster.brute,abyssRoster.lord][tier.id-1]);
 assert(command(s,0,{op:"wave"}));assert.equal(s.w,11);
 tick(s);assert(s.units.length>0);assert(s.units.every(u=>!abyssAppearance(u)));
}
console.log("Three independent Abyss GLBs + infantry LOD, animated bindings, boss announcements and stock-model isolation verified",triCount);
