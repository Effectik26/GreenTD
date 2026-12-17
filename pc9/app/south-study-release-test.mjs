import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { layouts, owner, point } from "./public/data.mjs";
import { game, command, tick } from "./game.mjs";
import { amethystTowerPortrait } from "./public/amethyst-variants.mjs";
import { skyCards,bossNames } from "./public/battle-announcements.mjs";
import { buildAdvice } from "./public/build-advice.mjs";

const baseline={
  "solo": "7d60f86e02d22b008cda83e4cf169fc72d4e93991b4edacc5da0879ca102601c",
  "duo": "07d599887f6b9d4356def32ede8a8e135cc710ea7f80fd994a32c9efc3ec729e",
  "trio": "9cf40d0236fc8bf93618564edd32a6a7b68d300db37ddcd89f6fbf6de00ea0c8",
  "pass": "98fd5adc2d4fc80c320af37ae5f222aef7a14ae949e801095fd5eb8ff6656a7e",
  "demo": "adf337df1e151b272a6cef9d80b938e578bac502cc9f92c0c5793f760f5d38e1"
};
for (const [key,digest] of Object.entries(baseline)) assert.equal(createHash("sha256").update(JSON.stringify(layouts[key])).digest("hex"),digest,key);
const map="south-study", gates=[2,1,0,3], a=layouts[map];
assert.deepEqual(a.walls,[]);
assert.deepEqual(layouts.pass.walls,[13,13,13,13]);
assert.deepEqual(a.pads.map(p=>p.length),[15,15,15,15]);
assert.equal(new Set(a.pads.flat().map(String)).size,60);
assert.equal(a.props.length,16);
const s=game(4,{map,gates});
assert.deepEqual(s.walls,[]);
for(let i=0;i<4;i++){
 for(let k=0;k<20;k++) assert.equal(owner(s,gates[i]*20+k),k<15?i:-1);
 assert.deepEqual(point(i,0,map),layouts.pass.paths[i][0]);
}
assert(command(s,0,{op:"wave"}));
const crossed=new Set();
for(let i=0;i<1000&&s.phase==="fight"&&crossed.size<4;i++){
 tick(s);
 for(const u of s.units) if(u.d>14) crossed.add(u.originGate);
}
assert.equal(crossed.size,4);
const images=new Set();
for(let k=0;k<9;k++)for(let l=1;l<=5;l++)for(const branch of [1,2])images.add(amethystTowerPortrait({k,l,branch}));
for(let l=1;l<=5;l++)images.add(amethystTowerPortrait({k:7,l,aura:8}));
const read=f=>fs.readFileSync(new URL("./public"+f,import.meta.url));
assert.equal(images.size,77);
for(const f of [...images,"/south-study.webp"])assert.equal(read(f).toString("ascii",8,12),"WEBP",f);
assert.equal(buildAdvice.length,9);
assert.equal(bossNames(40),"Вейрон");
assert.match(skyCards({phase:"fight",w:4,elapsed:241,weather:{speed:.95}},0).cards[0][2],/ночь/i);
console.log("New South Gates: five old layouts unchanged; 60 pads, four unobstructed routes, 77 portraits and battle UI verified");
