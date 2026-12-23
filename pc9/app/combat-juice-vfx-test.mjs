import assert from "node:assert/strict";
import * as T from "./public/three.js";
import { createCurseFxPool,beginCurseFx,endCurseFx,remainingCurseFx } from "./public/curse-fx-pool.mjs";
import { createCombatJuiceVfx,updateCombatJuiceVfx,resetCombatJuiceVfx,drawCombatJuiceVfx,
 drawCombatUnitHit,drawCombatShotFX,combatShake,combatLightPulse,deathTint,damageColor,
 pruneCombatCorpses,COMBAT_VFX_LIMITS,BOSS_DEATH_STYLES,DAMAGE_PALETTE } from "./public/combat-juice-vfx.mjs";
import { applyDeathMaterial } from "./public/combat-death-tint.mjs";
import { resetJuiceSettings,setJuiceSetting } from "./public/combat-juice-settings.mjs";
const pos=[0,0];
const row=(id,kind="hit",damageType="physical",meta={})=>({id,at:0,kind,owner:0,target:id,pos:[...pos],amount:20,damageType,unitKind:0,...meta});
const state=(events,meta={})=>({mode:"curse",map:"solo",gates:[0],w:21,elapsed:0,phase:"fight",
 curse:{combatEvents:events},built:{},shots:[],...meta});
resetJuiceSettings();
{
 const v=createCombatJuiceVfx(),e=row(1,"kill","fire"),s=state([e]);
 const before=JSON.stringify(s);
 v.update(s,0,0);
 assert.equal(v.snapshot().kills,1);assert.equal(v.events(0).length,1);
 v.update(s,.1,0);v.update({...s},.2,0);
 assert.equal(v.events(.2).length,1,"repeat frame must not duplicate event");
 assert.equal(v.killFor(1).id,1);assert.equal(JSON.stringify(s),before);
 assert.equal(v.events(.5).length,1);v.update({...s},5,0);
 assert.equal(v.snapshot().active,0);assert.equal(v.snapshot().kills,0);
 v.update(state([row(2,"kill")],{elapsed:2}),5.1,0);assert.equal(v.snapshot().active,0);
 v.update(state([row(1,"hit","ice")],{elapsed:0}),0,0);assert.equal(v.snapshot().active,1,"new clock resets dedupe");
 v.update({mode:"classic"},.05,0);assert.deepEqual(v.snapshot(),{active:0,hits:0,kills:0,muzzles:0,lastId:-1});
 v.update(state([row(3,"kill","ice",{at:50})],{elapsed:50}),5,0);assert.equal(v.snapshot().active,0,"reconnect baseline must not replay");
}
{
 const v=createCombatJuiceVfx(),events=Array.from({length:300},(_,j)=>row(j+1,"kill","poison"));
 events.push(row(301,"kill","abyss",{unitKind:9,boss:6}));
 const s=state(events);v.update(s,0,0);
 assert.ok(v.events(0).some(e=>e.boss===6),"boss should survive stress budget");
 assert.ok(v.snapshot().active<=COMBAT_VFX_LIMITS.active);
 assert.ok(v.snapshot().kills<=COMBAT_VFX_LIMITS.killMemory);
}
{
 const v=createCombatJuiceVfx(),s=state([row(1,"hit","ice",{target:1}),row(2,"kill","ice",{target:1})]);
 v.update(s,0,0);assert.equal(v.events(0).length,1,"terminal impact must not duplicate death fragments");
 setJuiceSetting("allies",false);
 const v2=createCombatJuiceVfx();v2.update(state([row(1,"hit","fire",{owner:1}),row(2,"kill","fire",{owner:1,boss:0,unitKind:9})]),0,0);
 assert.equal(v2.events(0).length,1,"ally ordinary effects can be hidden; bosses remain");
 resetJuiceSettings();
}
// Every actual death category and all eight normal bosses and the Abyss lord
// are distinct pure descriptors using the original shared geometry pool.
assert.equal(BOSS_DEATH_STYLES.length,9);
assert.equal(new Set(BOSS_DEATH_STYLES.map(s=>s.name)).size,9);
assert.equal(damageColor(row(1,"hit","physical",{critical:true})),0xffcf55);
assert.equal(damageColor(row(1,"shield","fire")),DAMAGE_PALETTE.shield);
assert.equal(damageColor(row(1,"heal","magic")),DAMAGE_PALETTE.heal);
assert.equal(deathTint(row(1,"kill","physical"),.5),null);
const mat=new T.MeshStandardMaterial({color:0x927d4d,emissive:0x211309,emissiveIntensity:.2});
const fading=mat.clone(),baseColor=mat.color.getHex(),baseEm=mat.emissive.getHex();
for(const damageType of ["fire","ice","electric","magic","abyss","poison"]){
 const tint=deathTint(row(1,"kill",damageType),.27);
 applyDeathMaterial(mat,fading,tint);
 assert.notEqual(fading.color.getHex(),baseColor);
 assert.equal(mat.color.getHex(),baseColor);assert.equal(mat.emissive.getHex(),baseEm);
}
applyDeathMaterial(mat,fading,null);assert.equal(fading.color.getHex(),baseColor);assert.equal(fading.emissive.getHex(),baseEm);
const parent=new T.Group(),pool=createCurseFxPool(parent);
const count=()=>Object.values(pool.items).reduce((a,b)=>a+b.n,0);
function draw(s,t,q){
 beginCurseFx(pool,true,q,[-20,20,-20,20]);drawCombatJuiceVfx(s,t,0,q);endCurseFx();
 assert.ok(pool.used<=pool.limit);
 for(const x of Object.values(pool.items)){
  assert.ok(x.n<=x.cap);
  for(let j=0;j<x.n*16;j++)assert.ok(Number.isFinite(x.mesh.instanceMatrix.array[j]),"nonfinite particle transform");
 }
 return count();
}
for(let q=0;q<4;q++){
 for(const damageType of ["physical","fire","ice","electric","magic","abyss","poison"]){
  for(const kind of ["hit","kill"]){
   resetCombatJuiceVfx();const s=state([row(1,kind,damageType)]),before=JSON.stringify(s);
   updateCombatJuiceVfx(s,0,0);
   assert.ok(draw(s,.22,q)>0,`${damageType}/${kind}/${q}`);
   assert.equal(JSON.stringify(s),before,"renderer cannot mutate host state");
  }
 }
 for(let boss=0;boss<9;boss++){
  resetCombatJuiceVfx();const s=state([row(1,"kill","physical",{boss,unitKind:9})]);
  updateCombatJuiceVfx(s,0,0);assert.ok(draw(s,.5,q)>0,`boss ${boss}/${q}`);
 }
 resetCombatJuiceVfx();const s=state([row(1,"kill","magic",{elite:"armored"})]);
 updateCombatJuiceVfx(s,0,0);assert.ok(draw(s,.4,q)>0);
}
{
 resetCombatJuiceVfx();const s=state([row(1,"kill","ice")]);updateCombatJuiceVfx(s,0,0);
 draw(s,.36,3);const one=Array.from(pool.items.gem.mesh.instanceMatrix.array.slice(0,16));
 // No authority update, yet local pose has moved on the next rendered frame.
 draw(s,.57,3);const two=Array.from(pool.items.gem.mesh.instanceMatrix.array.slice(0,16));
 assert.notDeepEqual(one,two);
 updateCombatJuiceVfx(s,4,0);assert.equal(draw(s,4,3),0,"expired effects are removed");
}
{
 resetCombatJuiceVfx();const rows=Array.from({length:72},(_,j)=>row(j+1,"kill","abyss",{elite:"magicShield"}));
 const s=state(rows,{w:40});updateCombatJuiceVfx(s,0,0);
 for(let q=0;q<4;q++)assert.ok(draw(s,.5,q)>0);
 const cor=rows.map((e,j)=>({u:{k:j===0?9:0,elite:j===1?"armored":null},born:j,juice:e}));
 const compact=pruneCombatCorpses(cor,0,0);assert.ok(compact.length<=COMBAT_VFX_LIMITS.corpses[0]);assert.ok(compact.includes(cor[0]));
}
{
 resetCombatJuiceVfx();const s=state([row(1,"kill","abyss",{boss:6,unitKind:9})]);updateCombatJuiceVfx(s,0,0);
 assert.deepEqual(combatShake(s,.2,0),[0,0]);assert.equal(combatLightPulse(s,.1,0),0);
 setJuiceSetting("shake",true);setJuiceSetting("flash",true);
 const jitter=combatShake(s,.2,0);assert.ok(Math.hypot(...jitter)>0&&Math.hypot(...jitter)<.18);
 assert.ok(combatLightPulse(s,.1,0)>0);assert.deepEqual(combatShake(s,1,0),[0,0]);
 resetJuiceSettings();
}
console.log("Curse combat VFX: 7 elements × 4 qualities, 9 boss styles, elite effects, material restoration, pool bounds, frame-only animation, dedupe/reconnect and optional shake OK");
