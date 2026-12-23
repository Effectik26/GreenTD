import assert from "node:assert/strict";
import { createFinaleClock, finaleDuration, finalePresentation } from "./public/finale-clock.mjs";

const nearly=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} vs ${b}`);
for(const mode of ["classic","curse"]){
 const c=createFinaleClock();
 const s=Object.freeze({map:"solo",mode,elapsed:40,phase:"lost",finale:2.2});
 const fall=[],shock=[],f=[];
 // Exactly one authoritative snapshot across these six render frames.
 for(let i=0;i<6;i++){
  const age=c.frame(s,1000+i*1000/60),view=finalePresentation(s,age);
  f.push(view.finale);
  // Actual formulas in world.mjs altar(): masonry settles while the
  // blast expands. The view passed to ambience uses this same local age.
  fall.push(Math.min(1,Math.max(0,(view.finale-2.15)/.83))**2);
  shock.push((view.finale-2.18)*10);
  assert.equal(s.finale,2.2);assert.equal(view.phase,s.phase);
 }
 assert.equal(new Set(f).size,6);
 assert.equal(new Set(fall).size,6);
 assert.equal(new Set(shock).size,6);
 nearly(f.at(-1)-f[0],5/60);
 // Slow, repeated, or out-of-order snapshots never rewind the visual arc.
 const lag={...s,finale:2.05};
 nearly(c.frame(lag,1100),2.3);
 nearly(c.frame({...s,finale:2.4},1116),2.316);
 // Pause and connection resync freeze both visual and host timelines.
 nearly(c.frame({...s,sync:true},1132),2.316);
 nearly(c.frame({...s,sync:true},2000),2.316);
 nearly(c.frame(s,2016),2.316);
 nearly(c.frame(s,2032),2.332);
 nearly(c.frame({...s,paused:true},2048),2.332);
 nearly(c.frame({...s,paused:true},4000),2.332);
 nearly(c.frame(s,4016),2.332);
 nearly(c.frame(s,9000),finaleDuration);
 nearly(c.frame(s,10000),finaleDuration);
 // Reconnect midway and begin a new phase/match from the actual host time.
 c.reset();nearly(c.frame({...s,finale:3.8},1),3.8);
 nearly(c.frame({...s,phase:"fight",finale:0},2),0);
 nearly(c.frame({...s,phase:"won",finale:.04},3),.04);
 nearly(c.frame({...s,phase:"won",finale:.04},19),.056);
 nearly(c.frame({...s,phase:"lost",elapsed:12,finale:.05},20),.05);
 const fight={...s,phase:"fight",finale:0};assert.equal(finalePresentation(fight,0),fight);
}
console.log("Finale: classic and Curse, six distinct 60Hz masonry/shockwave poses on one unchanged snapshot, no rewind, pause/resync, reconnect and match reset passed.");
