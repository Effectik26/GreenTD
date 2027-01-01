import path from 'node:path';import fs from 'node:fs/promises';import {pathToFileURL} from 'node:url';
const pub=path.join(process.env.QA_APP??path.resolve('build/VOIDWARD-TD-Demo/resources/app'),'public'),mod=n=>import(pathToFileURL(path.join(pub,n)));
const T=await mod('three.js');const specs=[['falcon','createFalcon'],['mortar','createMortar'],['winter','createWinter'],['thunder','createSpire'],['cauldron','createKettle'],['star-eye','createStarEye'],['wing','createWing'],['solar','createSolar']];
const qa=[];for(let k=0;k<specs.length;k++){
 const [file,fn]=specs[k],build=(await mod(file+'.mjs'))[fn];
 for(const hi of [false,true])for(let v=0;v<8;v++) {
  const variants=k===7?(v===0?[0,1,2,3,4,5,6,7,8]:[0]):[0];
  for(const aura of variants){
   const t=performance.now();const root=build(v,hi,aura);const create=performance.now()-t;
   const animation=root.userData[Object.keys(root.userData)[0]];const t2=performance.now();
   if(k===0||k===5)animation.animate(2,.4,.1,.7,false);
   else if(k===7)animation.animate(2,1.76,.5);
   else if(k===1)animation.animate(2,.1,.7,false,.4);
   else animation.animate(2,.1,.7,false);
   const anim=performance.now()-t2;root.updateMatrixWorld(true);
   let triangles=0,meshes=0;root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;meshes++;triangles+=(g.index?.count??g.getAttribute('position')?.count??0)/3;if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(`invalid transform ${k}:${v}:${hi}`);g.computeBoundingBox();if(![...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()].every(Number.isFinite))throw Error(`invalid bounds ${k}:${v}:${hi}`);});
   if(!triangles||!meshes)throw Error('empty model');qa.push({k,v,hi,aura,triangles,meshes,create,anim});animation.dispose();
  }
 }
 console.log(file,'PASS',qa.filter(x=>x.k===k).length,'max creation ms',Math.round(Math.max(...qa.filter(x=>x.k===k).map(x=>x.create))));
}
// Detection variants 8–12 represent the five ranks; exact counterpart valid.
const solar=(await mod('solar.mjs')).createSolar;for(const hi of [false,true])for(let v=8;v<=12;v++){const g=solar(v,hi,8);g.userData.solar.animate(2,1.76,.5);if(!g.children.length)throw Error('empty detection');g.userData.solar.dispose();qa.push({k:7,v,hi,aura:8});}
const {amethystTowerPortrait}=await mod('amethyst-variants.mjs');const {buildAtlas}=await mod('atlas-registry.mjs');const ts=buildAtlas().find(s=>s.id==='towers').entries,portraits=[];for(const t of ts)for(const v of t.variants??[t]){if(!v.portrait)throw Error('missing portrait '+t.id);await fs.access(path.join(pub,v.portrait));portraits.push(v.portrait);}
await fs.mkdir('qa/map-results',{recursive:true});await fs.writeFile('qa/map-results/tower-model-summary.json',JSON.stringify({qa,portraits},null,2));console.log('PASS procedural models and effects',qa.length,'Atlas variant portraits',portraits.length,'unique',new Set(portraits).size);
