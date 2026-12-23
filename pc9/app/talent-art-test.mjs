import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {TREE,treeTalents} from "./public/talent-tree.mjs";
import {achievementCategories,achievementDefinitions} from "./public/achievements.mjs";
function dimensions(data){
 const kind=data.toString("ascii",12,16);
 if(kind==="VP8X")return [1+data.readUIntLE(24,3),1+data.readUIntLE(27,3)];
 if(kind==="VP8 "){
  assert.equal(data.toString("hex",23,26),"9d012a");
  return [data.readUInt16LE(26)&0x3fff,data.readUInt16LE(28)&0x3fff];
 }
 if(kind==="VP8L"){
  assert.equal(data[20],0x2f);
  const bits=data.readUInt32LE(21);return [1+(bits&0x3fff),1+((bits>>14)&0x3fff)];
 }
 throw Error("Unsupported WebP header: "+kind);
}
const hashes=new Set(),assets=[];
function check(path,width=256,height=256){
 const buf=readFileSync(new URL("./public/"+path,import.meta.url));
 assert.equal(buf.toString("ascii",0,4),"RIFF");assert.equal(buf.toString("ascii",8,12),"WEBP");
 assert.deepEqual(dimensions(buf),[width,height]);
 assert(buf.length>4000&&buf.length<100000,path);
 const sha=createHash("sha256").update(buf).digest("hex");assert(!hashes.has(sha),"duplicate "+path);hashes.add(sha);
 assets.push(path);
}
assert.equal(TREE.length,3);assert.equal(treeTalents.length,30);
for(const branch of TREE){assert.equal(branch.talents.length,10);for(const t of branch.talents){assert.equal(t.icon,"talent-icons/"+t.id+".webp");check(t.icon);}}
const categories=new Set(achievementCategories.map(c=>c.id));assert.equal(categories.size,12);
for(const cat of categories)check("achievement-icons/"+cat+".webp");
for(const a of achievementDefinitions)assert(categories.has(a.icon??a.category),"unmapped achievement art: "+a.id);
for(const [dir,count] of [["talent-icons",30],["achievement-icons",12]])assert.equal(readdirSync(new URL("./public/"+dir,import.meta.url)).filter(x=>x.endsWith(".webp")).length,count);
for(const branch of TREE)check("talent-backdrops/"+branch.id+".webp",480,960);
console.log("Original talent and achievement art: 42 distinct 256x256 WebP icons and 3 480x960 branch backdrops, every talent and achievement icon mapping validated.");
