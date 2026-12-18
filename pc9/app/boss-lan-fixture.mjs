import {registerHooks} from "node:module";
const authority=new URL("./authority.mjs",import.meta.url).href;
registerHooks({load(url,context,next){
 const out=next(url,context);
 if(url!==authority)return out;
 const original=String(out.source), marker="r.s.sync = true;";
 if(!original.includes(marker))throw Error("LAN fixture could not locate match entry");
 return {...out,source:original.replace(marker,`
 // Start at the real wave-24 boss, near the first telegraph, only in test workers.
 r.s.w=23; command(r.s,0,{op:"wave"}); r.s.left=1; tick(r.s);
 r.s.units.forEach((u,i)=>{
  const id=r.s.gates[i]*20;
  command(r.s,i,{op:"build",id,k:0});
  r.s.built[id].pos=[...u.pos];
 });
 r.s.elapsed=15;
 `+marker)};
}});
