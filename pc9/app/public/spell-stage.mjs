// Map replicated spell data to the bounded render pool. This adapter never writes to a snapshot.
import {createSpellLight} from "./spell-light.mjs";
const allowed=(owner,seat,opt)=>opt.allies||owner==null||owner===seat;
export function createSpellStage(parent){
 let layer=null;
 const handled=new Set();
 function begin(on,graphics,prefs,detail,t){
  handled.clear();
  if(!on||graphics<2||prefs.quality<2){
   if(layer)layer.group.visible=false;
   return null;
  }
  layer??=createSpellLight(parent);
  // Keep the two lights in the same shader variant when adaptive detail drops.
  layer.begin(t,Math.min(graphics,Math.max(2,detail)),prefs);
  return detail>=2?render:null;
 }
 function render(events,zones,jobs,sp,core,seat,opt,clock,serverTime){
  const own=v=>allowed(v.owner,seat,opt);
  const put=(source,spell,kind,pos,r,id,age,p)=>{
   if(!pos||!own(source))return;
   if(layer.draw(spell,kind,pos[0],pos[1],Math.min(10,Math.max(.25,r||2.2)),age,p,id,source))
    handled.add(source);
  };
  // Jobs are the authoritative scheduled impacts, including upgraded rain and extra meteors.
  for(const job of jobs){
   if(!allowed(job.i,seat,opt))continue;
   const key={id:job.i+":"+job.pos.join(","),at:job.at-1,until:job.at};
   const age=clock.age(key,"flight");
   put(job,"meteor","fall",job.pos,job.d?.radius,job.i,age,age);
  }
  const ward=events.find(e=>e.spell==="ward"&&e.kind==="cast");
  if(sp?.throneUntil>serverTime&&core){
   if(ward)owner=ward.owner;
   if(allowed(owner,seat,opt)){
    const duration=Math.max(.02,sp.throneUntil-serverTime);
    const age=ward?clock.age(ward):1;
    if(layer.draw("ward","zone",...core,2.85,age,Math.max(0,1-duration/2),0)){
     handled.add("throne");if(ward)handled.add(ward);
    }
   }
  }else owner=null;
  // Local actions first. Exact warning rings and uncovered effects remain in the original renderer.
  for(const local of [true,false]){
   for(let j=events.length-1;j>=0;j--){
    const e=events[j];if((e.owner===seat)!==local||!own(e)||handled.has(e))continue;
    if(!["cast","beam","impact"].includes(e.kind))continue;
    if(e.kind==="cast"&&(e.spell==="meteor"||zones.some(z=>z.kind===e.spell&&Math.hypot(z.pos[0]-e.position[0],z.pos[1]-e.position[1])<.25)))continue;
    if(e.kind==="cast"&&e.spell==="rift"&&events.some(v=>v.kind==="impact"&&v.spell==="rift"&&e.owner===v.owner&&Math.abs(v.at-e.at)<.01))continue;
    put(e,e.spell,e.kind,e.position,e.radius,e.id,clock.age(e),clock.progress(e));
   }
   for(const z of zones)if((z.owner===seat)===local&&own(z)&&z.kind!=="ward"){
    put(z,z.kind,"zone",z.pos,z.radius,z.id,clock.age(z,"zone"),clock.progress(z,"zone"));
   }
  }
  return handled;
 }
 let owner=null;
 function reset(){handled.clear();owner=null;if(layer)layer.group.visible=false;}
 function throne(pos,age,graphics,prefs){
  if(graphics<2||prefs.quality<2){reset();return;}
  layer??=createSpellLight(parent);
  layer.begin(age,Math.min(graphics,prefs.quality),prefs);
  layer.throne(pos[0],pos[1],age);
 }
 return {begin,throne,end(){if(layer?.group.visible)layer.end();},reset,dispose(){layer?.dispose();layer=null;reset();}};
}
