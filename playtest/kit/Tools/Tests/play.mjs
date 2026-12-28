import { play } from "./instrument.mjs";
import { strict as assert } from "node:assert";
import { fields } from "./public/data.mjs";
// Replay the same host weather rolls in this test process. Combat uses its own stream.
import crypto from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import { mock } from "node:test";
import { initRng } from "./random-test.mjs";
function replay(args) {
  const random = initRng(args.seed ?? 73);
  const roll = mock.method(crypto, "randomInt", (min, max) => {
    if (max === undefined) {
      max = min;
      min = 0;
    }
    return min + Math.floor(random() * (max - min));
  });
  syncBuiltinESMExports();
  try {
    return play(args);
  } finally {
    roll.mock.restore();
    syncBuiltinESMExports();
  }
}
import {command,tick} from './game.mjs'
import {createProfile,applyReceipt} from './public/progression.mjs'
import {randomUUID} from 'node:crypto'
for(const [map,n,difficulty,seed] of [['solo',1,'normal',73],['pass',1,'normal',73],['pass',2,'normal',73],['pass',3,'normal',73],['pass',4,'normal',73],['solo',1,'easy',73]]){
 const {s}=replay({map,n,difficulty,seed})
 console.log(map,n,difficulty,seed,s.phase,s.w,s.hp)
 assert.equal(s.phase,'won');assert.equal(s.w,18);assert(s.hp>0)
 for(let i=0;i<n;i++){
  const p=createProfile(randomUUID(),'Player')
  const r={id:randomUUID(),map,d:difficulty,n:s.talents[i],party:n,c:s.career[i]}
  applyReceipt(p,r)
  assert(p.last?.end && p.xp>0 && p.stats.wins===1)
  let xp=p.xp;applyReceipt(p,r);assert.equal(p.xp,xp)
  for(const patch of [{map:'demo'},{mode:'curse'},{c:{...r.c,reach:40}},{c:{...r.c,reach:17}}]){
   applyReceipt(p,{...r,id:randomUUID(),...patch});assert.equal(p.xp,xp)
  }
 }
 assert(!command(s,0,{op:'wave'}));for(let i=0;i<500;i++)tick(s)
 assert.equal(s.w,18);assert.equal(s.phase,"won")
}
