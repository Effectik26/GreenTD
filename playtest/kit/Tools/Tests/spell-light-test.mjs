import {strict as assert} from 'node:assert';
import {Group} from './public/three.js';
import {createSpellStage} from './public/spell-stage.mjs';
import {createCurseFxClock} from './public/curse-fx-clock.mjs';
import {SPELLS} from './public/curse-spell-defs.mjs';
const parent=new Group(),stage=createSpellStage(parent),clock=createCurseFxClock();
const prefs={quality:3,allies:true,particles:"high",flash:false};
assert.equal(stage.begin(false,3,null,3,1),null);
assert.equal(stage.begin(true,1,prefs,3,1),null);
assert.equal(parent.children.length,0);
let tick=0,eventID=0;
function test(events=[],zones=[],jobs=[],state={},options=prefs,detail=3){
 const t=(tick+=.1);
 const snapshot=JSON.stringify([events,zones,jobs,state]);
 clock.begin(10,t,false);
 const pass=stage.begin(true,3,options,detail,t);
 const drawn=pass?.(events,zones,jobs,state,[1,1],0,options,clock,10);
 stage.end();
 assert.equal(JSON.stringify([events,zones,jobs,state]),snapshot);
 const children=parent.children[0].children;
 assert.equal(children.filter(v=>v.isPointLight).length,2);
 let count=0;
 for(const m of children.filter(v=>v.isInstancedMesh)){
   assert(m.count<=m.instanceMatrix.count);count+=m.count;
   for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.params])
    assert(a.array.subarray(0,m.count*a.itemSize).every(Number.isFinite),m.name);
 }
 return {drawn,count};
}
for(const [spell,def] of Object.entries(SPELLS)){
 const event={id:++eventID,at:9.6,until:10.8,owner:0,kind:"cast",spell,position:[1,1],radius:def.radius};
 let result;
 if(spell==="meteor"){
  const job={i:0,kind:spell,at:10.7,pos:[1,1],d:{radius:3.7}};
  assert(test([event],[],[job]).drawn.has(job));
  result=test([{...event,kind:"impact"}]);
 }else if(["ash","hole","greed"].includes(spell)){
  result=test([],[{...event,kind:spell,pos:[1,1]}]);
 }else if(spell==="ward"){
  result=test([event],[],[],{throneUntil:13});
 }else{
  result=test([event]);
 }
 assert(result.count>0,spell);assert(result.drawn.size>0);
}
const beam={spell:"chain",kind:"beam",id:71,position:[2,1],from:[0,0],to:[2,1],at:9.8,until:10.35,owner:1};
assert(!test([beam],[],[],{},{...prefs,allies:false}).count);
assert(test([beam]).count>0);
assert.equal(test([beam],[],[],{},prefs,1).count,0);
const mixed=Array.from({length:48},(_,i)=>({...beam,id:100+i,owner:i%4,kind:"cast",spell:["freeze","overload","rift","death"][i%4],radius:4}));
for(let j=0;j<120;j++)test(mixed);
assert.equal(test().count,0);
stage.reset();assert.equal(parent.children[0].visible,false);
stage.dispose();assert.equal(parent.children.length,0);
console.log("Spell light PASS: 12 spells, scheduled impact, beams, ally visibility, saturation, cleanup, no snapshot mutations");
