// Presentation only. All poses can be evaluated directly from the finale clock.
import { finaleDuration } from "./finale-clock.mjs";
export const FINALE_END=finaleDuration;
export const THRONE_BREAK=2.18;
export const clamp01=x=>Math.max(0,Math.min(1,x));
export function smooth(x){const a=clamp01(x);return a*a*(3-2*a);}
export const seed=i=>{const n=Math.sin(i*53.782+3.1)*32768.591;return n-Math.floor(n);};
export function fallPose(f){
  const time=f-THRONE_BREAK;
  const charge=smooth((f-.24)/1.92);
  const crush=smooth((f-1.84)/.34);
  const fall=clamp01((time+.05)/.74)**2;
  const settle=Math.max(0,time-.69);
  return {time,charge,crush,fall,drop:fall*1.08-.09*Math.sin(Math.min(Math.PI,settle*16))*Math.exp(-settle*4)};
}
// Closed-form parabolic flight, small inelastic bounce and ground friction.
// Objects have a deterministic resting pose even on a late join or low-FPS client.
export function fragment(i,time){
  const a=i*2.399963, age=time-.19*seed(i+1);
  if(age<0)return null;
  const size=.085+.26*seed(i+2), speed=1.18+3.71*seed(i+3);
  const vy=1.65+5.85*seed(i+4), g=17.5, height=1.67+.64*seed(i+5);
  const hit=Math.sqrt(vy*vy+2*g*height), land=(vy+hit)/g;
  const after=Math.max(0,age-land), rebound=hit*(.12+.13*seed(i+6));
  const hop=Math.min(after,2*rebound/g), spin=Math.min(age,land)+hop*.47;
  const d=.29+speed*(Math.min(age,land)+.128*(1-Math.exp(-after*4.3)));
  const y=age<land?height+vy*age-.5*g*age*age:Math.max(0,rebound*hop-.5*g*hop*hop);
  const floor=.06+size*.48+.75*(1-smooth((d-1.32)/.96));
  return {x:Math.sin(a)*d,z:Math.cos(a)*d,y:y+floor,floor,size,spin,angle:a};
}
