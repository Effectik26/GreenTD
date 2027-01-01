import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const pub=pathToFileURL(path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app')+'/public/');
const {Group}=await import(new URL('three.js',pub));
const {openTowerStage,closeTowerStage,resetTowerStage,drawTower}=await import(new URL('imported-towers.mjs',pub));
const stage=new Group(),buildings=[{k:0,l:1},{k:2,l:1},{k:5,l:1}];
function field(){openTowerStage(stage,false);for(let i=0;i<buildings.length;i++)assert(drawTower(buildings[i],i*3,0,0,0,1,i,{time:1}));closeTowerStage()}
field();const roots=[...stage.children];assert.equal(roots.length,3);assert(roots.every(o=>o.visible));
openTowerStage(stage,true);assert(drawTower({k:3,l:1},0,0,0,0,1,'atlas',{preview:true,time:1}));closeTowerStage();
assert.equal(stage.children.length,4);assert(roots.every(o=>stage.children.includes(o)&&!o.visible));
openTowerStage(stage,true);assert(drawTower({k:5,l:1},0,0,0,0,1,'atlas',{preview:true,time:2}));closeTowerStage();
assert(roots.every(o=>stage.children.includes(o)&&!o.visible));
field();assert.equal(stage.children.length,3);assert(roots.every(o=>stage.children.includes(o)&&o.visible));
resetTowerStage();assert.equal(stage.children.length,0);
console.log('PASS 3 genuine procedural field tower roots remain same object/UUID, hidden during 2 Atlas models, restored after close and removed on reset');
