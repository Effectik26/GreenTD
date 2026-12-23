import assert from "node:assert/strict";
import {game,command,tick} from "./game.mjs";
import {profile} from "./public/waves.mjs";
import {layouts,capacity,point} from "./public/data.mjs";
import {encode} from "./public/protocol.mjs";
import {decorateEnemy,prepareMutations} from "./public/hardcore-enemies.mjs";
const s=game(4,{map:"south-study",mode:"curse"});
s.random=()=>.13;
for(let i=0;i<4;i++){
 s.gold[i]=500000;
 for(let slot=0;slot<15;slot++){
  const id=i*capacity+slot;
  if(!command(s,i,{op:"build",id,k:slot%7}))continue;
  for(let j=0;j<4;j++)command(s,i,{op:"up",id,branch:1});
 }
}
tick(s,30.1);s.phase="fight";s.w=32;s.units=[];s.left=0;
prepareMutations(s,32);
for(let i=0;i<4;i++)for(let j=0;j<54;j++){
 const k=j%9,p=profile(s,s.w,k),d=.2+j*.32;
 const u={id:++s.uid,i,k,originOwner:i,originGate:s.gates[i],d,pos:point(s.gates[i],d,s.map),max:p.max,baseMax:p.baseMax,hp:p.max,armor:p.armor,res:p.res,speed:p.speed,slow:0,dot:0};
 decorateEnemy(s,u);s.units.push(u);
}
const initial=s.units.length, towers=Object.keys(s.built).length;
// Multiple concurrent real casts with validated state, never client-supplied strength.
for(let i=0;i<s.n;i++){
 const p=s.curse.spells.players[i];p.normal=[{id:"hole",level:3,upgrades:["radius","duration"],readyAt:s.elapsed},{id:"ash",level:3,upgrades:["damage","duration"],readyAt:s.elapsed},{id:"overload",level:3,upgrades:["duration","haste"],readyAt:s.elapsed}];
 const pos=s.units.find(u=>u.i===i&&u.d>4).pos;
 for(let j=0;j<3;j++)assert(command(s,i,{op:"curseCast",slot:j,pos}));
}
const times=[];
let largest=0;
for(let i=0;i<160&&s.phase==="fight";i++){
 const t=performance.now();tick(s,.05);times.push(performance.now()-t);
 largest=Math.max(largest,Buffer.byteLength(encode({s})));
 for(const u of s.units)assert(u.pos.every(Number.isFinite));
}
times.sort((a,b)=>a-b);assert(initial===216);assert(towers>=40);
assert(largest<1024*1024);
console.log("Curse stress (synthetic crowd, simulated seconds):",JSON.stringify({initial,towers,ticks:times.length,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],max:times.at(-1),maxSnapshotBytes:largest}));
