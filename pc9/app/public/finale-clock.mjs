// Finale presentation advances at render cadence, not the 100 ms snapshot
// cadence. It never writes back to match state or changes the result timer.
export const finaleDuration = 5;
const clamp = v => Math.max(0,Math.min(finaleDuration,v));

export function createFinaleClock(){
 let key=null,lastMs=null,age=0,stopped=false;
 return {
  reset(){key=lastMs=null;age=0;stopped=false;},
  frame(s,ms){
   if(!s || (s.phase!=="lost"&&s.phase!=="won")){
    this.reset();return 0;
   }
   const nextKey=`${s.map}:${s.phase}:${s.elapsed}`;
   const paused=!!(s.sync||s.paused);
   if(nextKey!==key||lastMs===null||ms<lastMs){
    // Joining a match already in its finale starts at the host's current
    // position. Late or repeated snapshots within that finale do not rewind it.
    key=nextKey;age=clamp(Number(s.finale)||0);
   }else if(!paused&&!stopped){
    age=clamp(age+Math.max(0,ms-lastMs)*.001);
   }
   stopped=paused;lastMs=ms;
   return age;
  }
 };
}

// The original numerical timings are retained for camera, rubble and glow.
// This shallow render-only view is never passed to gameplay/event ingestion.
export function finalePresentation(s,age){
 return s&&(s.phase==="lost"||s.phase==="won")&&age!==s.finale?{...s,finale:age}:s;
}
