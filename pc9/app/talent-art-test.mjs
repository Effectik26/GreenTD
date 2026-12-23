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

const redesign={"button.webp":[507,158,true],"capstone-frame.webp":[448,448,true],"column-left.webp":[192,498,true],"column-right.webp":[192,501,true],"crystal.webp":[332,491,true],"divider.webp":[508,142,true],"header-control.webp":[480,200,true],"header-power.webp":[488,194,true],"header-resilience.webp":[501,183,true],"medal-bronze.webp":[320,320,true],"medal-epic.webp":[320,320,true],"medal-gold.webp":[320,320,true],"medal-legendary.webp":[320,320,true],"medal-silver.webp":[320,320,true],"progress.webp":[501,105,true],"purple-crystals.webp":[339,338,true],"rank-crystal.webp":[96,96,true],"rune.webp":[381,346,true],"sanctuary.webp":[1672,941,false],"talent-frame.webp":[320,320,true],"tooltip.webp":[356,377,true]};
let newBytes=0;
for(const [name,[w,h,alpha]] of Object.entries(redesign)){
 const path="talent-ui-art/"+name, buf=readFileSync(new URL("./public/"+path,import.meta.url));
 assert.equal(buf.toString("ascii",0,4),"RIFF");assert.equal(buf.toString("ascii",8,12),"WEBP");
 assert.deepEqual(dimensions(buf),[w,h],path);
 if(alpha)assert(buf.toString("ascii",12,16)==="VP8X"&&(buf[20]&0x10)!==0,path+" requires alpha");
 const sha=createHash("sha256").update(buf).digest("hex");
 assert(!hashes.has(sha),"duplicate "+path);hashes.add(sha);
 assert(buf.length>1000);newBytes+=buf.length;
}
assert.equal(readdirSync(new URL("./public/talent-ui-art/",import.meta.url)).filter(x=>x.endsWith(".webp")).length,Object.keys(redesign).length);
assert(newBytes<1000000);
console.log("TEST09: 21 individually loaded sanctuary ornaments, five rarity medals, alpha and exact sizes, unique hashes, <1MB.");

const cleanArt={"button.webp":[440,133,true],"divider.webp":[446,41,true],"herald-control.webp":[192,192,true],"herald-power.webp":[192,192,true],"herald-resilience.webp":[192,192,true],"node-capstone.webp":[320,320,true],"node-important.webp":[256,256,true],"node.webp":[256,256,true],"progress.webp":[440,49,true],"rank.webp":[64,64,true],"tab-active.webp":[440,132,true],"tab.webp":[439,128,true],"texture.webp":[1672,941,false]};
let cleanBytes=0;
for(const [name,[w,h,alpha]] of Object.entries(cleanArt)){
 const path="talent-ui-clean/"+name, buf=readFileSync(new URL("./public/"+path,import.meta.url));
 assert.equal(buf.toString("ascii",0,4),"RIFF");assert.equal(buf.toString("ascii",8,12),"WEBP");
 assert.deepEqual(dimensions(buf),[w,h],path);
 if(alpha)assert(buf.toString("ascii",12,16)==="VP8X"&&(buf[20]&0x10)!==0,path+" requires alpha");
 const sha=createHash("sha256").update(buf).digest("hex");assert(!hashes.has(sha),"duplicate "+path);hashes.add(sha);
 cleanBytes+=buf.length;
}
assert.equal(readdirSync(new URL("./public/talent-ui-clean/",import.meta.url)).filter(x=>x.endsWith(".webp")).length,Object.keys(cleanArt).length);
assert(cleanBytes<300000);
console.log("TEST10: 13 original MMO assets, alpha and sizes verified, unique hashes, <300KB.");
