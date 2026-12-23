// A client-side clock for visual transitions only. Authoritative events arrive
// every 100 ms (and occasionally later), but the render loop runs each frame.
// The stable event ID is the anchor, not the incoming snapshot object.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createCurseFxClock(){
 const starts=new Map();
 let server=-1,render=-1,frame=0,stopped=false,previousReal=-1,local=0;
 return {
  reset(){starts.clear();server=render=previousReal=-1;local=frame=0;stopped=false;},
  begin(serverTime,renderTime,paused=false){
   // New match, replay/reconnect rewind or a restarted render clock.
   if(serverTime+1e-6<server||renderTime+1e-6<render)this.reset();
   if(previousReal>=0&&!paused&&!stopped)local+=Math.max(0,renderTime-previousReal);
   previousReal=renderTime;server=serverTime;render=renderTime;stopped=paused;
   frame++;
   // Stale entries can never accumulate across successive waves.
   for(const [key,e] of starts)if(frame-e.seen>120)starts.delete(key);
  },
  // Continuous visual elapsed time freezes through pause and resumes without
  // replaying snapshots. Cosmetic status/zone fades share this clock.
  time(){return local;},
  age(event,kind="fx"){
   const span=Math.max(.01,event.until-event.at),key=kind+":"+event.id+":"+event.at;
   let anchor=starts.get(key);
   if(!anchor){
    const initial=clamp(server-event.at,0,span);
    anchor={born:local-initial,seen:frame,age:initial};starts.set(key,anchor);
   }
   anchor.seen=frame;
   // Never regress when a repeated or irregular network snapshot arrives.
   // Use local presentation time even during an extended snapshot gap. Game
   // damage, status expiry, visuals' authoritative membership stay on host.
   const a=clamp(local-anchor.born,0,span);
   anchor.age=Math.max(anchor.age,a);
   return anchor.age;
  },
  progress(event,kind="fx"){return clamp(this.age(event,kind)/Math.max(.01,event.until-event.at),0,1);}
 };
}
