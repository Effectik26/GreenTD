// Portable test for Heart's intentional actor replacement; set QA_APP or
// place next to public/ in the repository. No browser/GPU required.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.env.QA_APP??process.env.APP_ROOT??(fs.existsSync(path.join(here,'public'))?here:'build/VOIDWARD-TD-Demo/resources/app')),pub=path.join(root,'public');
const json=file=>{const b=fs.readFileSync(path.join(pub,file));assert.equal(b.subarray(0,4).toString(),'glTF',file);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.subarray(16,20).toString(),'JSON');return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());};
const required=['idle','walk','run','fly','attack','hit','cast','stun','death'];
const valid=(file,clips,skin=false)=>{
 const j=json(file);assert(j.meshes.length>0,file);assert(j.animations.length>0,file);
 const names=new Set(j.animations.map(a=>a.name));for(const name of clips)assert(names.has(name),file+' missing '+name);
 for(const a of j.animations){
  assert(a.channels.length>0&&a.samplers.length>0,file+' empty '+a.name);
  assert(a.samplers.some(s=>{const k=j.accessors[s.input];return k.count>1&&(k.max?.[0]??0)>(k.min?.[0]??0);}),file+' zero duration '+a.name);
  for(const ch of a.channels)assert(ch.sampler>=0&&ch.sampler<a.samplers.length,file+' bad animation channel');
 }
 if(skin){
  assert(j.skins?.length>0,file+' missing skin');
  for(const mesh of j.meshes)for(const primitive of mesh.primitives){
   const p=primitive.attributes;for(const k of ['NORMAL','WEIGHTS_0','JOINTS_0'])assert.equal(j.accessors[p[k]].count,j.accessors[p.POSITION].count,file+' bad '+k);
  }
 }
 return j;
};
for(let k=0;k<9;k++)for(const lod of ['', 'b'])valid('npc-'+k+lod+'.glb',required,true);
const {bossAssetPath,bossModelKinds,resolveBossClip,bossMotion}=await import(pathToFileURL(path.join(pub,'boss-cast.mjs')));
assert.deepEqual(bossModelKinds,[9,10,11,12,13,14,16]);
for(const k of bossModelKinds){
 const j=valid(bossAssetPath(k),['idle','attack','hit','spawn','death']);
 const set=new Set(j.animations.map(a=>a.name));assert(resolveBossClip(k,bossMotion(k).clip,set));assert(resolveBossClip(k,'cast',set));
}
for(const name of ['possessed','possessed-low','brute','lord'])valid('abyss-models/'+name+'.glb',['idle','attack','death']);
valid('veyron.glb',['idle','walk','attack','cast','hit','death','intro']);
assert.equal(createHash('sha256').update(fs.readFileSync(path.join(pub,'veyron.glb'))).digest('hex'),'97859729af41d13e39efc28f9cafdd2737f93977a2027cdebc63bb408a298d2c');
for(let k=0;k<16;k++)for(const lod of ['','b'])assert(!fs.existsSync(path.join(pub,'vale'+k+lod+'.glb')),'legacy NPC present');
for(const name of ['valefortune.glb','ogre.mjs','ogre.svg'])assert(!fs.existsSync(path.join(pub,name)),'legacy dealer present');
assert(fs.readFileSync(path.join(pub,'ogre-heart.webp')).subarray(8,12).toString()==='WEBP');
const {heartDealerPose}=await import(pathToFileURL(path.join(pub,'heart-casino-v9.mjs'))),{greetDealer}=await import(pathToFileURL(path.join(pub,'dealer-motion.mjs'))),{prizes}=await import(pathToFileURL(path.join(pub,'luck.mjs')));
const s=(elapsed,history=[],curseEconomy)=>({map:'heart-solo',mode:curseEconomy?'curse':'classic',elapsed,history,curseEconomy});
assert.equal(heartDealerPose(s(1),1).clip,'idle');assert.equal(heartDealerPose(s(8),8).clip,'coins');assert.equal(heartDealerPose(s(18),18).clip,'stretch');
greetDealer();assert.equal(heartDealerPose(s(1),1).clip,'greet');
const roll=(type,done)=>[[{pid:prizes.find(x=>x.type===type).id,rollId:1,duration:2,at:10,done}]];
assert.equal(heartDealerPose(s(11,roll('loss',false)),11).clip,'cast');
assert.equal(heartDealerPose(s(12.5,roll('loss',true)),12.5).clip,'loss');
assert.equal(heartDealerPose(s(12.5,roll('jackpot',true)),12.5).clip,'jackpot');
assert.equal(heartDealerPose(s(12.5,[],{players:[{lastSpin:{at:10,revealAt:12,order:1,id:'jackpot',done:true}}]}),12.5).clip,'jackpot');
console.log('PASS Heart actor inventory: 18 NPC LODs, 7 renewed bosses, 4 Abyss, exact Veyron, legacy actors retired, current dealer gesture routing.');
