import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const app=path.resolve(process.env.QA_APP??'build/VOIDWARD-TD-Demo/resources/app');
const {createSolar,solarAuraOpacity}=await import(pathToFileURL(path.join(app,'public/solar.mjs')));
const {auras}=await import(pathToFileURL(path.join(app,'public/auras.mjs')));
const towers=auras.map((a,uid)=>({k:7,uid,aura:a.id}));
const models=towers.map(t=>createSolar(0,false,t.aura));
let n=0;
for(const selected of [null,{k:0,uid:99},...towers,null]){
 for(let i=0;i<towers.length;i++){
  const t=towers[i],root=models[i],floor=root.getObjectByName('SolarRange');
  const gain=solarAuraOpacity(t,selected);
  root.userData.solar.animate(n/20,4,gain);
  assert.equal(floor.material.uniforms.u.value,t===selected?1:.3);
  assert.equal(floor.renderOrder,t===selected?2:1);
  assert.equal(floor.visible,true);
  assert.equal(floor.scale.x,8/.936);
  n++;
 }
}
for(const r of models)r.userData.solar.dispose();
console.log('PASS AURA FOCUS',n,'real model uniform, visibility, radius and draw-order checks;',towers.length,'aura types');
