import * as T from "./three.js";
import * as E from "./curse-effects.mjs";
import * as P from "./curse-fx-pool.mjs";
import { layouts } from "./data.mjs";
import { SPELLS,ULTIMATES } from "./curse-spell-defs.mjs";
// Render a small offscreen WebGL scene in the packaged client, independent
// of gameplay state. This tests actual shaders, geometry, and GPU uploads;
// it is not a hardware FPS benchmark or a replacement for real match QA.
export function verifyCurseGpu(){
 const renderer=new T.WebGLRenderer({antialias:false});
 renderer.setSize(320,240,false);
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-12,12,9,-9,.1,100);
 const site=layouts.solo.paths[0][0];
 cam.position.set(site[0],20,site[1]+13);cam.lookAt(site[0],0,site[1]);
 scene.fog=new T.Fog(0x24123a,30,80);
 const pool=P.createCurseFxPool(scene);
 const spells=[...Object.keys(SPELLS),...Object.keys(ULTIMATES)];
 const fx=spells.map((spell,id)=>({id,spell,position:site,radius:2.2,at:0,until:3,kind:id<12?"cast":"ultimate",legendary:id%2===0}));
 const units=Array.from({length:216},(_,id)=>({id,k:1,elite:"berserker",hp:10,pos:[site[0]+id%10*.5,site[1]+Math.floor(id/10)*.3],spellFrozenUntil:3}));
 const s={mode:"curse",curse:{spells:{fx,zones:[{kind:"hole",pos:site,radius:2.2,at:0,until:3}]},alerts:[]},map:"solo",hp:16,maxHp:16,elapsed:1,w:3,phase:"fight",gates:[0],units,built:{}};
 let draws=0,triangles=0,maxInstances=0;
 const quality=[];
 try{
  for(const d of [0,1,2,3]){
   let peak=0,ms=[];
   for(let i=0;i<5;i++){
    const begin=performance.now();
    E.setCurseDetail(d);P.beginCurseFx(pool,true,d);
    E.drawCurseEffects(s,i/60,d);
    for(const u of units)E.drawCurseUnit(s,u,u.pos[0],0,u.pos[1],2,i/60,d);
    P.endCurseFx();renderer.render(scene,cam);
    const gl=renderer.getContext();gl.finish();
    if(gl.getError()!==gl.NO_ERROR)throw Error("Curse GPU error");
    if(pool.used>pool.limit||pool.alpha>pool.alphaLimit||pool.alphaArea>pool.areaLimit)throw Error("Curse GPU pool overflow");
    peak=Math.max(peak,pool.used);
    draws=Math.max(draws,renderer.info.render.calls);triangles=Math.max(triangles,renderer.info.render.triangles);
    maxInstances=Math.max(maxInstances,pool.used);if(i)ms.push(performance.now()-begin);
   }
   quality.push({detail:d,peak,isolatedRenderMs:ms.sort((a,b)=>a-b).at(-1)});
  }
  // Render six actual WebGL frames from one frozen simulation snapshot.
  // The meteor must advance smoothly even though host elapsed is unchanged.
  E.drawCurseEffects({mode:"classic"},0,2);
  const frozen={...s,elapsed:0,gates:[],units:[],curse:{...s.curse,spells:{zones:[],fx:[{id:555,spell:"meteor",kind:"cast",position:site,radius:2,at:0,until:1.2}]}}};
  const mat=new T.Matrix4(),heights=[];
  for(let i=0;i<6;i++){
   E.setCurseDetail(2);P.beginCurseFx(pool,true,2);E.drawCurseEffects(frozen,i/60,2);P.endCurseFx();
   renderer.render(scene,cam);
   pool.items.rock.mesh.getMatrixAt(0,mat);heights.push(mat.elements[13]);
  }
  if(!heights.every((h,i)=>!i||h<heights[i-1]))throw Error("Spell animation locked to simulation snapshot "+heights);
  return {draws,triangles,maxInstances,shaderPrograms:renderer.info.programs.length,smoothFrames:heights.length,quality};
 }finally{renderer.dispose();renderer.forceContextLoss();}
}
