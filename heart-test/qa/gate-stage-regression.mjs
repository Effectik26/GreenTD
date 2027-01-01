import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app','public');
const load=f=>import(pathToFileURL(path.join(root,f)));
const {heart}=await load('heart-map.mjs'),{newHeartMaps}=await load('heart-family-maps.mjs');
const {entranceFrame,entranceOffset,gateActivity,createHeartGateStage}=await load('heart-gates.mjs');
const T=await load('three.js');
const group=new T.Group(),stage=createHeartGateStage(group);
for(const [map,spec] of Object.entries({'heart':heart,...newHeartMaps})){
 const gates=spec.paths.map((_,g)=>g);
 const s={map,gates,phase:'prep',countdown:16,left:0,units:[],elapsed:1};
 stage.update(s,spec,1,2,false);
 assert.equal(group.children[0].children.length,gates.length);
 assert.ok(group.children[0].children.every(g=>!g.visible));
 s.countdown=1;stage.update(s,spec,1,2,false);
 assert.ok(group.children[0].children.every(g=>g.visible));
 s.phase='fight';s.left=12;stage.update(s,spec,1,2,false);
 assert.ok(gates.every(g=>gateActivity(s,g)>.6));
 for(const g of gates){
  const f=entranceFrame(spec.paths[g]),[x,z]=entranceOffset(f,0),[x1,z1]=entranceOffset(f,2.1);
  assert.ok(Math.abs(Math.hypot(x,z)-1.48)<1e-9);
  assert.ok(x*f.dx+z*f.dz<0);
  assert.equal(Math.hypot(x1,z1),0);
  assert.ok(Math.hypot(...entranceOffset(f,.9))<1.48);
 }
 s.left=0;s.units=[{originGate:gates.at(-1),d:.1}];stage.update(s,spec,2,0,true);
 assert.ok(group.children[0].children.at(-1).visible);
 assert.ok(group.children[0].children.slice(0,-1).every(g=>!g.visible));
 assert.equal(group.children[0].children.at(-1).children[2].visible,false);
 s.units[0].d=4;stage.update(s,spec,3,2,false);
 assert.ok(group.children[0].children.every(g=>!g.visible));
 s.abyss={status:'active',eligible:[0],spawned:0,level:1};stage.update(s,spec,3,2,false);
 assert.equal(group.children[0].children[0].visible,true);
 s.abyss.spawned=12;stage.update(s,spec,3,2,false);
 assert.ok(group.children[0].children.every(g=>!g.visible));
 s.abyss=null;s.gates=[0];s.left=12;stage.update(s,spec,3,2,false);
 assert.ok(group.children[0].children.slice(1).every(g=>!g.visible));
 s.phase='won';stage.update(s,spec,3,2,false);
 assert.ok(group.children[0].children.every(g=>!g.visible));
 stage.update(null,null,3,2,false);
 assert.equal(group.children[0].visible,false);
 console.log('PASS',map,gates.length,'gates: prep, fight, spawn, LOD, Abyss, inactive sectors, finished');
}
