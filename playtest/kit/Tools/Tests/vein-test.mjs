import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {amethystTowerVariant,amethystTowerPortrait} from './public/amethyst-variants.mjs';
import {veinRanks,visibleMinePart,minePaid,createMine} from './public/gold-vein.mjs';
import {buildAtlas} from './public/atlas-registry.mjs';
import {Group,Mesh,MeshStandardMaterial,BoxGeometry} from './public/three.js';
const variants=buildAtlas()[0].entries.find(row=>row.preview?.j===8&&!row.preview.chaos).variants;
assert.deepEqual(variants.map(v=>amethystTowerVariant({...v.preview,k:8})),[0,1,2,5,3,6,4,7]);
const asset=new Group(),mat=new MeshStandardMaterial(),geo=new BoxGeometry();
for(const file of ['vein','vein-field']){
 const b=readFileSync(new URL('./public/'+file+'.glb',import.meta.url));
 assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
 const doc=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 assert.equal(doc.images.length,file==='vein'?8:4);
 const parts=doc.nodes.filter(n=>n.mesh==null).map(n=>n.name);
 for(const name of ['Bedrock','Cottage','LowLoft','HighLoft','Crane','Cable','Cart','Basket','Rich','Buyback','Yield']){
  assert(parts.includes(name));
  if(file==='vein'){const g=new Group();g.name=name;g.add(new Mesh(geo,mat));asset.add(g)}
 }
 const tris=doc.meshes.reduce((n,m)=>n+doc.accessors[m.primitives[0].indices].count/3,0);
 assert(tris<(file==='vein'?60000:15000));
}
for(const [v,l] of veinRanks.entries()){
 const tower={k:8,l,branch:v>=5?2:1};
 assert.equal(amethystTowerVariant(tower),v);
 const icon=readFileSync(new URL('./public'+amethystTowerPortrait(tower),import.meta.url));
 assert.equal(icon.toString('ascii',8,12),'WEBP');
 assert.equal(visibleMinePart('Cottage',v),l===1);
 assert.equal(visibleMinePart('Buyback',v),v>=5);
 assert.equal(visibleMinePart('Yield',v),v>=2&&v<5);
 const root=createMine(asset,v,false);
 const cart=root.getObjectByName('Cart'),bucket=root.getObjectByName('Basket');
 assert.equal(!!cart,l>=2);assert.equal(!!bucket,l>=4);
 root.userData.mine.animate(2.1,Infinity,true,false);
 const coins=root.children.find(m=>m.isInstancedMesh);
 assert(!coins.visible);
 const z=cart?.position.z;
 root.userData.mine.animate(2.35,.5,true,false);assert(coins.visible);
 if(cart)assert(cart.position.z>z);
 root.userData.mine.animate(4,2,false,false);assert(!coins.visible);
 root.userData.mine.dispose();
}
const a={phase:'fight',w:6},z={phase:'prep',w:6};
assert(minePaid(a,z)&&minePaid(a,{...z,phase:'won'}));
assert(!minePaid(z,z)&&!minePaid(a,a)&&!minePaid({...a,abyss:{status:'active'}},z));
console.log('Gold Vein: both assets, eight variants, payout, movement and cleanup PASS');
