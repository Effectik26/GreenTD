import { beam, orb, glow, gem, ring, shine } from "./forge.mjs";

const {sin,cos,PI}=Math, ember=0xff702e, arc=0xbc45ff, hot=0xffe8b4;

// Two filaments spiral around the ray. The contact point tracks the server's
// target instead of recomputing range or acquiring hidden enemies locally.
export function chaosBolt(p,u,time,quality){
  const heavy=p.chaos===2, turns=quality ? (heavy?14:10) : 5;
  let dx=p.to[0]-p.from[0],dz=p.to[1]-p.from[1],length=Math.hypot(dx,dz)||1;
  const w=heavy?.232:.123, peak=Math.sin(PI*u), color=heavy?ember:arc;
  const reach=(p.preview?1:.91*.756)*1.126*(1-.055*Math.exp(-u*(heavy?.32:.22)*5));
  const y0=p.preview?p.origin:p.origin+(2.709-3.06)*.91;
  const a=[p.from[0]+reach*dx/length,y0,p.from[1]+reach*dz/length], b=[p.to[0],p.end,p.to[1]];
  dx=b[0]-a[0];dz=b[2]-a[2];length=Math.hypot(dx,dz)||1;
  beam(shine+hot,a,b,w*(1+peak*.5));
  if(quality>0){
    const q=[...a],prev=[...a];
    for(let side of [-1,1]){
      prev[0]=a[0];prev[1]=a[1];prev[2]=a[2];
      for(let i=1;i<=turns;i++){
        const f=i/turns,phase=f*13-time*19,r=side*w*1.9*sin(PI*f);
        q[0]=a[0]+dx*f+dz/length*r*cos(phase);
        q[1]=a[1]+(p.end-y0)*f+r*sin(phase);
        q[2]=a[2]+dz*f-dx/length*r*cos(phase);
        beam(shine+(side<0?color:0xff369c),prev,q,w*.42);
        prev[0]=q[0];prev[1]=q[1];prev[2]=q[2];
      }
    }
  }
  const x=a[0]+dx*u, y=a[1]+(p.end-y0)*u, z=a[2]+dz*u;
  orb(shine+hot,x,y,z,w*3.2);
  glow(color,x,y,z,w*14);
  glow(color,...a,1.53+peak);
  if(quality>0){
    const points=heavy?8:4;
    for(let j=1;j<points;j++){
      const f=j/points;
      glow(color,a[0]+dx*f,a[1]+(p.end-y0)*f,a[2]+dz*f,w*5.2);
    }
  }
}
export function chaosBurst(e,u,quality){
  const [x,z]=e.pos,heavy=e.chaos===2,r=e.radius*(1-(1-u)**3);
  const color=heavy?ember:arc,fade=1-u;
  if(u<.46) {
    const w=e.radius*(.46-u);
    orb(shine+hot,x,e.y,z,w);
    glow(color,x,e.y,z,w*5);
  }
  const n=quality===0 ? 5 : heavy ? 16 : 9;
  for(let i=0;i<n;i++){
    const a=i*2*PI/n, d=r*(.71+.28*sin(i*31));
    const h=.15+fade*(e.y*.6+(i%3+.5)*u*e.radius);
    const size=.094*fade*(heavy?1.42:1);
    gem(shine+(i%3?color:hot),x+d*sin(a),h,z+d*cos(a),size,size*3.6,size,a,u*2,0);
  }
  if(u<.72)ring(shine+color,x,.085,z,2*r,2*r,.22,0,PI/2);
  if(heavy&&quality>0&&u<.53){
    const a=[x,5.8*fade,z],b=[x,.12,z];
    beam(shine+arc,a,b,.19*fade);
    beam(shine+hot,[x,.15,z],[x,3.1*fade,z],.315*fade);
    glow(ember,x,1,z,3.2*fade);
  }
}
