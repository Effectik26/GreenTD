import {game,tick,command} from './game.mjs'
import {initRng} from './random-test.mjs'
import crypto from 'node:crypto'
import {syncBuiltinESMExports} from 'node:module'
import {mock} from 'node:test'
import {recipe} from './public/chaos.mjs'
function replay(mode,difficulty,seed,order){
 const random=initRng(seed),dr=mock.method(Math,"random",initRng(seed)),roll=mock.method(crypto,'randomInt',(min,max)=>max===undefined?Math.floor(random()*min):min+Math.floor(random()*(max-min)));
 syncBuiltinESMExports()
 try{
 let s=game(1,{map:'solo',mode,difficulty,gates:[0]});s.random=initRng(seed);
 let q=order.split('').map(Number),buy=0,shots=new Set(),r=recipe(s);
 for(let step=0;step<30000&&!['won','lost'].includes(s.phase);step++){
   if(s.phase==='prep'&&step%10===0){
     if(s.w>=6&&!s.built[8]&&s.w<7)command(s,0,{op:'build',k:7,id:8,aura:8});
     while(q.length){let id=q[0],k=id===6?0:id===7?3:8,op=s.built[id]?'up':'build';if(!command(s,0,{op,id,k,branch:1}))break;q.shift()}
   }
     if(!buy&&s.w>=r.cleared&&s.crystals[0]>=r.shards){
      let refund=Object.values(s.built).reduce((v,t)=>v+(t.k!==3?Math.floor(.5*t.spent):0),0);
      if(mode==='curse'&&s.w>=8&&s.gold[0]+refund>=r.gold)for(let id of [8,0,2,6])if(s.gold[0]<r.gold&&s.built[id])command(s,0,{op:'sell',id});
      if(command(s,0,{op:"ascend",id:7,uid:s.built[7]?.uid}))buy=[s.w+Number(s.phase==='prep'),s.gold[0],s.crystals[0],s.hp]
     }
   if(s.phase==='prep'&&step%10===0)command(s,0,{op:'wave'})
   if(mode==='curse'&&step%8===0){
     const {draft,players}=s.curse.spells
     if(draft){
       const cards=draft.players[0].cards
       const c=['meteor','chain','ash','overload','greed','freeze'].map(id=>cards.find(c=>c.spell===id)).find(Boolean)??cards[0]
       if(c)command(s,0,{op:'cursePick',wave:draft.wave,card:c.id})
     }
     const target=s.units.find(u=>u.k===9)??s.units[Math.floor(s.units.length/2)]
     if(target&&(target.k===9||s.units.length>=4)){
       players[0].normal.forEach(({id},slot)=>command(s,0,{op:'curseCast',slot,target:target.id,pos:['overload','cleanse'].includes(id)?s.built[7].pos:target.pos}))
     }
   }
   tick(s)
   if(s.built[7]?.chaos&&s.built[7].firedAt!=null)shots.add(s.built[7].firedAt)
 }
 return {phase:s.phase,buy,shots:shots.size,hp:s.hp}
 }finally{dr.mock.restore();roll.mock.restore();syncBuiltinESMExports()}
}
import assert from 'node:assert/strict'
import {stats,towers,point} from './public/data.mjs'
import {combatStats} from './public/modifiers.mjs'
import {heart} from './public/chaos.mjs'
import {renderRift} from './public/chaos-audio.mjs'
import {encode,decode} from './public/protocol.mjs'
import {battleAudio} from './public/battle-audio.mjs'
import {buildAtlas} from './public/atlas-registry.mjs'
import {readFileSync} from 'node:fs'

const snapshot=s=>decode(JSON.parse(encode({s}))).s;
function build(s,i,id,l=5,k=3,branch=1){
  assert(command(s,i,{op:'build',id,k,chaos:true}));
  assert(!s.built[id].chaos);
  for(let n=1;n<l;n++)assert(command(s,i,{op:'up',id,branch}));
  return s.built[id];
}
const awaken=(s,i,id,uid=s.built[id]?.uid)=>command(s,i,{op:'ascend',id,uid,cost:0});
for(const mode of ['classic','curse']){
  const s=game(2,{mode,map:'pass',gates:[0,1]}),r=recipe(s);
  s.gold.fill(20000);s.crystals.fill(36);
  build(s,0,1,r.rank-1);
  build(s,0,2,5,0);
  build(s,0,3,r.rank,3,2);
  build(s,1,20,r.rank);
  assert(!awaken(s,0,3)); // wave gate
  s.w=r.cleared;
  assert(!awaken(s,0,2)); // wrong type
  assert(!awaken(s,0,1)); // too low
  assert(!awaken(s,1,3)); // ownership
  assert(!awaken(s,0,3,999)); // stale
  s.gold[0]=r.gold-1;s.crystals[0]=r.shards;
  assert(!awaken(s,0,3));assert.equal(s.crystals[0],r.shards);
  s.gold[0]++;s.crystals[0]--;
  assert(!awaken(s,0,3));assert.equal(s.gold[0],r.gold);
  s.crystals[0]++;
  const original=s.built[3], before=snapshot(s);
  assert(awaken(s,0,3));assert.equal(s.gold[0],0);assert.equal(s.crystals[0],0);
  const h=s.built[3];
  assert.equal(h.slots,original.slots);assert.equal(h.uid,original.uid);
  assert.equal(h.spent,original.spent+r.gold);
  assert.deepEqual(snapshot(s).built[3],JSON.parse(JSON.stringify(h)));
  const frame=(state,seq)=>({seq,matchId:"demo",players:[{level:1},{level:1}],s:state}),sounds=[];
  battleAudio(frame(before,1),frame(snapshot(s),2),0,key=>sounds.push(key),()=>{});
  assert.deepEqual(sounds,['rift3']);
  s.gold[0]=10000;s.crystals[0]=10;
  assert(command(s,0,{op:"up",id:1,branch:1}));
  assert(!awaken(s,0,3));assert(!awaken(s,0,1));
  assert(!command(s,0,{op:"up",id:3,branch:1}));
  assert(awaken(s,1,20));
  assert(command(s,0,{op:'sell',id:3}));
  assert.equal(s.crystals[0],10);
  assert(awaken(s,0,1));
  for(let k=0;k<towers.length;k++)for(const branch of [1,2]){
    let spent=towers[k][1];
    for(let l=1;l<5;l++)spent+=stats({k,l,branch,aura:0}).cost;
    const z=stats({k,l:5,branch,aura:0});
    assert(h.spent>spent && h.power>z.power);
    if(z.power)assert(h.power/h.delay*4/3>z.power/z.delay*(k===6?4:1));
  }
}
// An isolated live-fire lane. Stationary, unarmoured targets make the damage
// ratio measurable independently of the current sky multiplier.
{
 const s=game(1,{map:'solo',difficulty:'normal',gates:[0]});
 s.gold[0]=10000;s.crystals[0]=20;s.w=12;
 build(s,0,0);assert(awaken(s,0,0));assert(command(s,0,{op:'wave'}));
 tick(s);s.left=0;
 let template=s.units[0];const h=s.built[0];h.charge=0;h.cd=0;s.shots=[];
 function enemy(id,d,props={}){
  return {...template,k:0,id,d,pos:point(0,d,'solo'),hp:1e5,max:1e5,baseMax:1e5,speed:0,armor:0,res:0,hidden:false,...props}
 }
 const boss=enemy(1,3,{k:9,boss:0,hp:90000}),close=enemy(2,3.7,{k:5}),far=enemy(3,5.2),hidden=enemy(4,3.5,{hidden:true,bossSkill:{id:"veil",until:100}}),immune=enemy(5,3.25,{res:1});
 s.units=[close,far,hidden,boss,immune];
 h.disabledUntil=s.elapsed+.5;
 tick(s);assert(!s.shots.length);delete h.disabledUntil;
 for(let i=1;i<=3;i++){
  const hp=s.units.map(u=>u.hp);
  for(let j=0;j<35&&!s.shots.length;j++)tick(s);
  assert.equal(s.shots.length,1);assert.equal(s.shots[0].target,boss.id);
  const p=snapshot(s).shots[0],z=combatStats(s,h);
  assert.equal(p.chaos,i===3?2:1);
  assert.equal(h.charge,i%3);
  for(let j=0;j<10&&s.shots.length;j++)tick(s);
  const impact=snapshot(s).effects.find(e=>e.chaos);
  assert.equal(impact.chaos,p.chaos);
  const d=(z.phys+z.magic)*(i===3?2:1),expect=[i===3?d:d*.6,i===3?d:0,0,d,z.phys*(i===3?2:.6)];
  s.units.forEach((u,j)=>assert(Math.abs(hp[j]-u.hp-expect[j])<1e-5,JSON.stringify([i,j,hp[j]-u.hp,expect[j]])));
 }
}
const atlas=buildAtlas()[0].entries.find(e=>e.preview?.chaos);
assert.equal(atlas.name,heart.name);
const citadelStats=[];
for(const [name,limit,textures] of [['field',23000,3],['citadel',70000,6]]){
 const buf=readFileSync(new URL('./public/chaos-'+name+'.glb',import.meta.url));
 assert.equal(buf.toString('ascii',0,4),'glTF');
 assert.equal(buf.readUInt32LE(8),buf.length);
 const end=20+buf.readUInt32LE(12),doc=JSON.parse(buf.toString('utf8',20,end));
 assert.equal(doc.images.length,textures);
 assert(doc.images.every(im=>im.bufferView!=null));
 for(const k of ['Fortress','Turret','Runestones','Iris','Meridian','Equator','Stream','Pole'])assert(doc.nodes.some(n=>n.name===k));
 let tris=0,draws=0;
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
   draws++;tris+=doc.accessors[p.indices].count/3;
   const pos=doc.accessors[p.attributes.POSITION],v=doc.bufferViews[pos.bufferView];
   assert.equal(pos.componentType,5126);
   const ptr=end+8+(v.byteOffset||0)+(pos.byteOffset||0);
   for(let j=0;j<pos.count*3;j++)assert(Number.isFinite(buf.readFloatLE(ptr+4*j)));
   if(doc.materials[p.material].pbrMetallicRoughness.baseColorTexture)assert(p.attributes.COLOR_0!=null);
 }
 assert(draws<=25&&tris>10000&&tris<=limit);
 citadelStats.push({name,tris,draws});
}
const ctx={createBuffer:(n,size,hz)=>{
 const channels=Array.from({length:n},()=>new Float32Array(size));
 return {channels,hz,getChannelData:i=>channels[i]};
}};
for(const name of ['rift1','rift2','rift3']){
 const {channels,hz}=renderRift(ctx,name);
 assert.equal(hz,48000);assert.equal(channels.length,2);
 assert(channels[0].some((x,i)=>Math.abs(x-channels[1][i])>.01));
 for(const c of channels)assert(c.every(x=>Math.abs(x)<1)&&Math.abs(c.at(-1))<1e-5&&c[0]===0);
}
console.log('Chaos gates, co-op, sale, damage, charge, stealth, immunity, wire and stereo passed.',citadelStats);
for(const [mode,order] of [['classic','7067766007766'],['curse','70077666']]){
 const run=replay(mode,'normal',73,order);
 assert.equal(run.phase,'won');
 assert(run.buy && run.shots>5);
 console.log('Earned through play on normal',mode,run);
}

// Validate the visual cycle and pooled geometry under four simultaneous attacks.
import {chaosEffects,previewAttack} from './public/chaos-fx.mjs'
import {Group} from './public/three.js'
assert.deepEqual([0,1.5,3,4.5].map(age=>previewAttack(age).heavy),[false,false,true,false])
const scene=new Group(),fx=chaosEffects(scene);
for(const q of [0,1,2,3])for(const kind of [1,2])for(const u of [0,.15,.32,.74,1]){
 fx.begin()
 for(let j=0;j<4;j++){
  const pos=[j+2,1]
  fx.bolt({from:[j,0],to:pos,origin:2.7846,end:.79,chaos:kind},u,u,q)
  fx.burst({pos,y:.79,radius:kind===2?2.5:1.3,chaos:kind},u,q)
 }
 fx.finish()
 const group=scene.children[0]
 assert.equal(group.children.filter(m=>m.isInstancedMesh&&m.material.isMeshBasicMaterial&&!m.material.transparent&&m.visible).length,kind===2?1:0)
 for(const m of group.children.filter(m=>m.isInstancedMesh)){
  assert(m.count<m.instanceMatrix.count)
  assert(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite))
 }
}
fx.begin();fx.finish()
assert(scene.children[0].children.every(m=>!m.isInstancedMesh||!m.visible))
console.log('Abyss Ray / Singularity sequence, quality tiers, four-seat geometry and cleanup PASS')
