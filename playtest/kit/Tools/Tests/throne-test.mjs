import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {createSpellStage} from './public/spell-stage.mjs';
import {Group} from './public/three.js';
import {fragment,fallPose,THRONE_BREAK} from './public/throne-motion.mjs';
import {createFinaleClock} from './public/finale-clock.mjs';
const bank=readFileSync('./public/throne-fall.ogg'), header=bank.indexOf('vorbis');
assert(header>0);assert.equal(bank[header+10],2);assert.equal(bank.readUInt32LE(header+11),48000);
assert.equal(bank.readBigUInt64LE(bank.lastIndexOf('OggS')+6),240000n);
const parent=new Group(),stage=createSpellStage(parent);
for(const map of ['solo','pass'])for(const mode of ['classic','curse']){
  const prefs={quality:3,particles:'high',flash:false}, pos=[3,4];
  const c=createFinaleClock(),s=Object.freeze({phase:'lost',map,mode,elapsed:124,finale:0});
  stage.throne(pos,1,1,prefs);stage.end();
  assert(!parent.children[0]?.visible);
  for(let i=0;i<=150;i++){
    const t=c.frame(s,1000+i*1000/30);
    stage.throne(pos,t,3,prefs);stage.end();
    const group=parent.children[0];assert(group.visible);
    for(const obj of group.children)if(obj.isInstancedMesh){
      assert(obj.count<=obj.instanceMatrix.count);
      assert(obj.instanceMatrix.array.subarray(0,obj.count*16).every(Number.isFinite));
      assert(obj.geometry.attributes.params.array.subarray(0,obj.count*4).every(Number.isFinite));
      if(i===150)assert.equal(obj.count,0);
    }
    if(i===69)assert(group.children.some(o=>o.isPointLight&&o.intensity>0));
    for(let j=0;j<78;j++){
      const part=fragment(j,t-THRONE_BREAK);
      if(part)assert(part.y>=part.floor-1e-6);
    }
  }
  assert.equal(s.finale,0);assert.equal(fallPose(5).fall,1);
  stage.reset();assert(!parent.children[0].visible);
}
stage.dispose();assert.equal(parent.children.length,0);
console.log('Throne geometry and stereo asset PASS');
