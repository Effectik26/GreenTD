import assert from "node:assert/strict";
import fs from "node:fs";
import { amethystTowerPortrait } from "./public/amethyst-variants.mjs";
import { amethyst } from "./public/amethyst-layout.mjs";
import { attachTowerEffects, animateTowerEffects, removeTowerEffects } from "./public/tower-presentation.mjs";
import * as T from "./public/three.js";
const read=(name)=>fs.readFileSync(new URL("./public/"+name,import.meta.url));
const clips=["idle","walk","run","fly","attack","hit","cast","stun","death"];
for(let i=0;i<9;i++) for(const suffix of ["","b"]){
  const glb=read(`npc-${i}${suffix}.glb`);
  assert.equal(glb.readUInt32LE(0),0x46546c67);
  assert.equal(glb.readUInt32LE(8),glb.length);
  const js=glb.readUInt32LE(12);
  const doc=JSON.parse(glb.toString("utf8",20,20+js));
  const anim=new Set(doc.animations.map(a=>a.name));
  for(const clip of clips)assert(anim.has(clip),`NPC ${i}${suffix}: ${clip}`);
  const data=20+js+8;
  const accessor=doc.accessors[doc.meshes[0].primitives[0].attributes.WEIGHTS_0];
  assert.equal(accessor.type,"VEC4");
  assert.equal(accessor.componentType,5126);
  const view=doc.bufferViews[accessor.bufferView];
  const pos=data+(accessor.byteOffset??0)+(view.byteOffset??0);
  let smooth=0;
  for(let j=0;j<accessor.count;j++){
    const base=pos+j*(view.byteStride??16);
    const w=[0,4,8,12].map(k=>glb.readFloatLE(base+k));
    assert(w.every(x=>x>=0&&x<=1));
    assert(Math.abs(w.reduce((a,b)=>a+b,0)-1)<.0001);
    if(w.filter(x=>x>.01).length>1)smooth++;
  }
  assert(smooth>0);
}
const portraits=new Set();
for(let k=0;k<9;k++) for(const branch of [1,2]) for(let l=1;l<=5;l++)
  portraits.add(amethystTowerPortrait({k,l,branch}));
for(let l=1;l<=5;l++) portraits.add(amethystTowerPortrait({k:7,l,aura:8}));
assert.equal(portraits.size,77);
for(const url of portraits){
  const path=url.slice(1);
  assert.equal(read(path).toString("ascii",8,12),"WEBP");
  assert.equal(read(path.replace("portrait","tower").replace(/\.webp$/,".glb")).readUInt32LE(0),0x46546c67);
}
assert.deepEqual(amethyst.pads.map(p=>p.length),[15,15,15,15]);
const spire=new T.Group(), material=new T.MeshStandardMaterial();
material.name="Разряд · test fixture";
const legacyArc=new T.Mesh(new T.BoxGeometry(),material);spire.add(legacyArc);
const fx=attachTowerEffects(spire,3,"test");
assert.equal(fx.hidden,1);
assert.equal(legacyArc.visible,false);
animateTowerEffects(spire,1,1,true,false);
const a=fx.core.geometry.getAttribute("position").array.slice();
assert(fx.core.visible && a.some(x=>x!==0) && a.every(Number.isFinite));
animateTowerEffects(spire,1.23,1,true,false);
assert(fx.core.geometry.getAttribute("position").array.some((x,i)=>x!==a[i]));
animateTowerEffects(spire,1.28,1,true,true);
assert(!fx.core.visible);
removeTowerEffects(spire);
console.log("Amethyst: 18 NPC rigs and weight sums, 77 exact tower variant icons, 60 unchanged pad slots and Thunder render motion OK");
