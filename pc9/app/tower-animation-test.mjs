import assert from "node:assert/strict";
import * as T from "./public/three.js";
import { attachTowerEffects, animateTowerEffects, removeTowerEffects } from "./public/tower-presentation.mjs";

const spire=new T.Group();
const v=attachTowerEffects(spire,3,"prep-test");
animateTowerEffects(spire,1,undefined,true,false,20);
const a=v.core.geometry.attributes.position.array.slice();
animateTowerEffects(spire,1.16,undefined,true,false,20);
const b=v.core.geometry.attributes.position.array;
assert(v.core.visible&&b.some((x,i)=>x!==a[i]),
  "lightning advances before the host sends another preparation snapshot");
const cauldron=new T.Group();
const c=attachTowerEffects(cauldron,4,"prep-test");
animateTowerEffects(cauldron,3,20,true,false,20.1);
assert(c.solution.surge.value>0,"a server shot is timed by the match clock, not the browser clock");
const time=c.solution.clock.value;
animateTowerEffects(cauldron,3.5,20,true,false,20.8);
assert(c.solution.clock.value>time && c.solution.surge.value===0,
 "visual time advances independently and recoil expires on match time");
const paused=c.solution.clock.value;
animateTowerEffects(cauldron,3.5,undefined,true,true,20.8);
assert(c.solution.clock.value===paused&&!c.particles.visible,"disabled effects stay disabled");
removeTowerEffects(spire);
removeTowerEffects(cauldron);
console.log("Tower idle FX advances across sparse snapshots; shot age remains authoritative");
