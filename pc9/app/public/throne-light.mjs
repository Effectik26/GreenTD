// Uses the same four bounded instanced batches as the spells. There is no
// particle state to integrate, so missing a frame cannot duplicate a burst.
import {Color} from "./three.js";
import {fallPose,seed,smooth,clamp01} from "./throne-motion.mjs";
const {sin,cos,PI,exp}=Math;
const violet=new Color(0x9436ff), ice=new Color(0x63e5ff), gold=new Color(0xffad45);
const core=new Color(1,.91,1), dust=new Color(.20,.115,.27);
export function drawThroneLight(pool,x,z,age,detail,amount,flash){
  const {line,glow,decal,fog,lamp,crystal,orbit,shower}=pool;
  const {time:u,charge:q,crush}=fallPose(age);
  if(u<0){
    const h=2.84+.55*q-.62*crush, r=2.64+q*.61;
    decal(x,z,r+.82,violet,3,q*.93,1-q);
    lamp(x,h,z,violet,23*q,8);
    glow(x,h,z,1.85+q,ice,q*.84);
    fog(x,h,z,1.14,1.7,violet,2,q*.58,1-q);
    // Two interlocking seals spin in opposite directions and implode.
    for(let i=0;i<2;i++)
      orbit(x,h,z,(1.48+.31*i)*(1-.93*crush),i?ice:violet,age*.81+i*1.7,
        i?-.85:.85,age*(i?-3:3),q*1.42);
    for(let j=0;j<Math.floor(68*amount);j++){
      const v=(age*.63+seed(j))%1, a=j*2.39996+v*1.8;
      const d=(1-v)*(1-crush)*(2.86+seed(j+4)*1.55);
      const X=x+d*cos(a),Z=z+d*sin(a),Y=.28+v*(h-.24)+.19*sin(j+v*6);
      const k=q*sin(v*PI)*(1-crush);
      line(X,Y,Z,X+.24*cos(a),Y-.23,Z+.24*sin(a),.085,j%4?ice:gold,2.9*k);
    }
    return;
  }
  const fade=1-smooth((u-1.84)/.92), impulse=exp(-u*5.4),front=1-(1-clamp01(u/1.07))**3;
  const energy=flash?1:.64;
  if(fade<=0)return;
  lamp(x,2.45,z,ice,energy*45*impulse,10);
  lamp(x,.91,z,violet,(29*exp(-u*1.72)+3)*fade,9);
  glow(x,2.55,z,3.3,core,energy*impulse*1.72);
  glow(x,1.42,z,2.7,violet,1.7*fade*exp(-u*1.5));
  decal(x,z,6.75,violet,1,.96*(1-smooth((u-.31)/1.07)),front);
  decal(x,z,4.4,gold,1,.74*fade*exp(-u*1.46),Math.min(1,front*1.26));
  decal(x,z,3.35,dust,0,.92*fade,0);
  // Narrow white-hot seams in the dark stone. Branches cool from gold to violet.
  for(let j=0;j<11;j++){
    const theta=j*2.4, d=3.68+1.72*seed(j), k=fade*(.19+exp(-u*1.95));
    let X=x,Z=z;
    for(let n=1;n<8;n++){
      const a=theta+(seed(j*43+n)-.5)*.134, dist=n*d*front/7;
      const A=x+cos(a)*dist,B=z+sin(a)*dist;
      line(X,.174,Z,A,.174,B,.124,violet,k*1.5);
      line(X,.185,Z,A,.185,B,.038,gold,k*(1-n*.089));
      X=A;Z=B;
    }
  }
  const drift=clamp01(u/2.78);
  for(let j=0;j<(detail>2?7:5);j++){
    const a=j*2.4, d=.76+front*(1.29+seed(j+17))+drift;
    const k=fade*(1-.34*drift)*smooth(u/.35);
    fog(x+cos(a)*d,.41+drift*(.78+seed(j+13)),z+sin(a)*d,1.14+.63*drift,
      .68+drift*1.3,dust,2,k,drift);
  }
  fog(x,1.98+drift,z,1.45+front*.87,1.86+drift*1.9,violet,2,fade*exp(-u*1.6),drift);
  if(u<1.35)shower(x,2.04,z,5.15,ice,u/1.35,energy*1.5,57,64);
  // Breaking facets trace the blown-out edge of the crown.
  for(let j=0;j<18;j++){
    const a=j*2.4, v=clamp01((u-.16*seed(j))/(1.47+seed(j+22)));
    if(v===0||v>=1)continue;
    const d=1.35+(1-(1-v)**3)*(1.84+seed(j+4)*2.37);
    const X=x+cos(a)*d,Z=z+sin(a)*d;
    const h=(1-v)*(2.18+v*(3+seed(j+9)*6)), b=.066+seed(j+71)*.109;
    const c=j%3?violet:ice, k=1-smooth((v-.58)/.42);
    crystal(X,.17+h,Z,b*k,b*k*2.68,b*k,c,.82,2.5,0,0,0,a+v*5,j,v*8);
    decal(X,Z,b*3,c,0,.75*k,0);
    line(X,.17+h,Z,X-.24*cos(a),.22+h+v*.29,Z-.24*sin(a),.127,c,k*2.3);
  }
  for(let j=0;j<Math.floor(55*amount);j++){
    const v=(u-.43*seed(j+77))/(1.72+seed(j+1)),a=j*2.4+v;
    if(v<=0||v>=1)continue;
    const d=(1.25+seed(j+7)*3.4)*(1-.27*v);
    const X=x+cos(a)*d,Z=z+sin(a)*d,h=.4+v*(2.8+seed(j)*2.15);
    line(X,h,Z,X+.022,h+.092,Z,.1,j%3?gold:violet,fade*sin(v*PI)*2.37);
  }
}
