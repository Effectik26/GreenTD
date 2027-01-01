import { drawThroneLight } from "./throne-light.mjs";
// VOIDWARD TD. Presentation-only geometry for Curse spell effects, in world coordinates.
// CPU buffers / GPU resources are independent of the number of units in a match.
import * as T from './three.js';
import * as shader from './spell-shaders.mjs';
const {sin,cos,PI,pow,abs,max,min,sqrt}=Math,tau=PI*2;
const sat=x=>max(0,min(1,x)),frac=x=>x-Math.floor(x),hash=i=>frac(sin(i*41.917+14.1)*2719.87);
const hues={meteor:0xff5516,ash:0xff3a0e,freeze:0x298dff,overload:0xffab2a,rift:0x7449ff,
 ward:0x4fafff,death:0xdf247f,cleanse:0x37ffc4,greed:0xffac1c,distortion:0x696bff,
 chain:0x609bff,hole:0x912cff,armageddon:0xff5718,permafrost:0x67eaff,
 intervention:0xffc962,fury:0xff782c,loop:0x727bff,seal:0xf353ff};
const palette=Object.fromEntries(Object.entries(hues).map(([k,v])=>[k,new T.Color(v)]));
function lattice(){
 const data=new Uint8Array(256*256*2);
 for(let i=0;i<65536;i++)data[i*2]=hash(i)*256;
 for(let i=0;i<65536;i++)data[i*2+1]=data[2*(((i+37)&255)+(((i>>8)+17)&255)*256)];
 const tex=new T.DataTexture(data,256,256,T.RGFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}
function quartz(){
 const xyz=[];
 for(let i=0;i<6;i++){
  const v=(j,r,y)=>[cos(j*tau/6)*r,y,sin(j*tau/6)*r];
  const a=v(i,1,0),b=v(i+1,1,0),c=v(i,.68,.69),d=v(i+1,.68,.69);
  xyz.push(...a,...c,...b,...b,...c,...d,...c,.16,1,-.08,...d,...a,...b,0,-.12,0);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeVertexNormals();return g;
}
export function createSpellLight(parent){
 const group=new T.Group();group.name='Abyss spell light';parent.add(group);
 const turbulence=lattice(),levels={value:12},matrix=new T.Matrix4(),rot=new T.Quaternion(),axis=new T.Euler(),
  pos=new T.Vector3(),size=new T.Vector3(),col=new T.Color(),white=new T.Color(1,.95,.89);
 const batches=[];
 function batch(name,g,n,vs,fs,order,opaque=false,add=false){
  const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,transparent:!opaque,depthWrite:opaque,
    uniforms:{turbulence:{value:turbulence},slices:levels},blending:add?T.AdditiveBlending:T.NormalBlending});
  const m=new T.InstancedMesh(g,mat,n);
  m.name=name;m.renderOrder=order;m.frustumCulled=false;m.castShadow=opaque;
  const extra=new T.InstancedBufferAttribute(new Float32Array(4*n),4);
  g.setAttribute('params',extra);m.setColorAt(0,white);m.count=0;
  for(const a of [extra,m.instanceColor,m.instanceMatrix])a.setUsage(T.DynamicDrawUsage);
  group.add(m);batches.push(m);
  return (x,y,z,sx,sy,sz,c,k,a,b,d,e,rx=0,ry=0,rz=0)=>{
   if(m.count>=n||sx<=0||sy<=0||sz<=0||k<=0)return;
   const i=m.count++;
   rot.setFromEuler(axis.set(rx,ry,rz,'YXZ'));
   m.setMatrixAt(i,matrix.compose(pos.set(x,y,z),rot,size.set(sx,sy,sz)));
   m.setColorAt(i,col.copy(c).multiplyScalar(k));extra.setXYZW(i,a,b,d,e);
  };
 }
 const field=batch('Sigils & occlusion',new T.PlaneGeometry(2,2).rotateX(-PI/2),48,shader.planeVertex,shader.groundFragment,3);
 const volume=batch('Plasma & atmosphere',new T.BoxGeometry(2,2,2),12,shader.planeVertex,shader.volumeFragment,4);
 const crystal=batch('Obsidian & ice',quartz(),144,shader.shardVertex,shader.shardFragment,0,true);
 const streak=batch('Arcs & particles',new T.PlaneGeometry(2,2),1024,shader.rayVertex,shader.rayFragment,5,false,true);
 const lights=[new T.PointLight(0,0,8,2),new T.PointLight(0,0,8,2)];
 group.add(...lights);
 let t=0,detail=2,factor=1,flash=false,used=0,limit=5;
 function lamp(x,y,z,c,power,range){
  const l=lights[0].intensity<lights[1].intensity?lights[0]:lights[1];
  if(l.intensity>=power)return;
  l.position.set(x,y,z);l.color.copy(c);l.intensity=power;l.distance=range;
 }
 function line(x,y,z,u,v,w,width,c,k){streak(x,y,z,1,1,1,c,k,u,v,w,width);}
 function glow(x,y,z,r,c,k){line(x,y,z,x,y,z,r,c,k);}
 function decal(x,z,r,c,style,f,p){if(f>.001)field(x,.157,z,r,1,r,c,1,t,style,f,p);}
 function fog(x,y,z,r,h,c,style,f,p,tilt=0){
  if(f>.001)volume(x,y,z,r,h,r,c,1,t,style,f,p,-tilt*.54,0,-tilt);
 }
 function arc(x,y,z,u,v,w,seed,c,k,thin=.14){
  let a=x,b=y,d=z;
  const seg=detail>2?14:10;
  for(let j=1;j<=seg;j++){
   const q=j/seg,s=sin(q*PI),l=seed+j*3+Math.floor(t*14)*17;
   const X=x+(u-x)*q+(hash(l)-.5)*.61*s,Y=y+(v-y)*q+(.62+hash(l+1)*.77)*s,
    Z=z+(w-z)*q+(hash(l+2)-.5)*.64*s;
   line(a,b,d,X,Y,Z,thin*1.65,c,k*1.55);line(a,b,d,X,Y,Z,thin*.47,white,k*3.4);
   if(j%4===2&&detail>=2){
    const xx=X+.63*(hash(l)-.5),zz=Z+.46*(hash(l+1)-.5);
    line(X,Y,Z,xx,Y-.23,zz,thin*.59,c,k*2.);
    line(xx,Y-.23,zz,xx+.32,Y-.68,zz-.12,thin*.34,c,k*1.7);
   }
   a=X;b=Y;d=Z;
  }
 }
 function orbit(x,y,z,r,c,theta,tilt,spin,k,start=0,end=tau){
  const n=Math.ceil((end-start)*6),cs=cos(theta),sn=sin(theta);
  let X,Y,Z;
  for(let j=0;j<=n;j++){
   const q=start+(end-start)*j/n+spin,l=cos(q)*r,v=sin(q)*r;
   const a=x+cs*l-sn*v*cos(tilt),b=y+v*sin(tilt),d=z+sn*l+cs*v*cos(tilt);
   if(j)line(X,Y,Z,a,b,d,.092,c,k*(.25+.75*j/n));
   X=a;Y=b;Z=d;
  }
 }
 function shower(x,y,z,r,c,u,k,seed,n=42){
  for(let i=0;i<n*factor;i++){
   const id=i*9+seed,a=id*2.39996,h=hash(id+2),life=sat(u*(.91+hash(id)*.86)),f=1-life;
   if(!f)continue;
   const gap=.3+.71*h,dist=r*gap*(1-f*f),height=(.5+hash(id+3)*3.4);
   const dx=cos(a),dz=sin(a),X=x+dist*dx,Z=z+dist*dz,Y=y+4*height*life*f;
   line(X,Y,Z,X-.16*dx*f,Y-.09*height*(1-2*life),Z-.16*dz*f,.04+.102*h,i%5?c:white,k*f*4.6);
   if(i%5===0){
    crystal(X,Y,Z,f*.135,f*.23,f*.12,c,.20,.09,0,0,0,a+life*4,a*2,life*7);
    decal(X,Z,.22+f*.22,c,0,.52*f,0);
   }
  }
 }
 function draw(id,kind,x,z,r,age,p,seed,extra){
  if(!palette[id]||used>=limit||!Number.isFinite(x+z+r+p+age))return false;
  const c=palette[id],a=age,s=seed%997,fade=sat((1-p)*4.6),hit=kind==='impact',zone=kind==='zone';
  const f=fade*sat(.15+age*6),b=1-p;
  if(id==='chain'&&kind==='beam'){
   if(!extra?.from||!extra?.to)return false;
   const [x0,z0]=extra.from,[x1,z1]=extra.to;
   arc(x0,1.05,z0,x1,1.02,z1,s,c,b,.16);
   glow(x1,1.,z1,1.15,c,2.25*b);
   lamp(x1,1.38,z1,c,b*9,4);used+=.35;return true;
  }
  used++;
  if(id==='meteor'&&kind==='fall'){
   // Constant acceleration over the server's one-second lead time.
   const y=.57+10.6*(1-p*p),X=x+(y-.57)*.44,Z=z-(y-.57)*.25;
   decal(x,z,r,c,3,.52+.42*p,p);decal(X,Z,.7+1.5*b,c,0,.88,.2);
   fog(X,y,Z,.86,1.03,c,1,1,.06);
   fog(X+.64,y+1.51,Z-.36,.96,2.45,c,0,.96,.18,.423);
   fog(X+1.46,y+3.43,Z-.85,1.21,2.62,c,0,.66,.83,.423);
   glow(X,y,Z,2.21,c,1.35);
   for(let i=0;i<43*factor;i++){
    const q=frac(hash(i+3)+t*(1.2+.72*hash(i))),a=i*2.4+q*3.,l=q*5.,R=.43+q*.97;
    const xx=X+.44*l+R*cos(a),zz=Z-.25*l+R*sin(a);
    line(xx,y+l,zz,xx+.17,y+l+.48,zz-.10,.064+hash(i+4)*.12,i%6?c:white,(1-q)*3.5);
   }
   lamp(X,y+.32,Z,c,39,9);return true;
  }
  if(id==='meteor'&&kind==='cast'){used--;return true;}
  if((id==='meteor'&&hit)||id==='armageddon'||(id==='ash'&&hit)){
   const k=1-b**3,R=r*(.32+.65*k);
   decal(x,z,r,c,1,fade,k);
   fog(x,.73+k*1.22,z,R*.85,R*.74,c,1,fade,p*1.12);
   for(let i=0;i<4;i++){
    const l=s+i*1.571,rr=R*(.38+.13*hash(i));
    fog(x+cos(l)*rr,.5+k*(.9+hash(i)*1.4),z+sin(l)*rr,R*.51,R*(.41+.26*hash(i)),c,1,b,p+.15);
   }
   glow(x,1,z,r*1.4,white,(flash?2.:.66)*b**5);
   shower(x,.32,z,r*1.12,c,p,1.5,s,83);lamp(x,1.9,z,c,(flash?76:42)*b*b,11);return true;
  }
  if(id==='hole'){
   if(hit){shower(x,.33,z,r,c,p,1,s);decal(x,z,r,c,1,b,1-b**3);return true;}
   const l=sat(age*3.6)*sat((1-p)*8.),h=1.45+.13*sin(t*2.);
   decal(x,z,r,c,2,.95*l,p);fog(x,h,z,r*.78*l,r*.78*l,c,3,l,p);
   lamp(x,1.64,z,c,l*19,8);
   for(let i=0;i<50*factor;i++){
    const q=frac(hash(i)+t*(.24+hash(i+1)*.17)),R=r*(.94-q*.69);
    const u=i*2.4-(q*q*4.+t*.68),y=.29+q*.91+.28*sin(i+u);
    line(x+R*cos(u),y,z+R*sin(u),x+R*cos(u+.14),y+.045,z+R*sin(u+.14),.041+q*.071,i%6?c:white,l*3.4*sin(q*PI));
   }
   return true;
  }
  if(id==='freeze'||id==='permafrost'){
   const k=1-b**4;decal(x,z,r,c,1,fade,k);
   fog(x,.45,z,r*.94*k,.52,c,2,fade*.79,p);
   const N=Math.ceil(23*factor);
   for(let i=0;i<N;i++){
    const u=i*2.3999+s,h=hash(i+s+2),rr=r*(.26+.60*h);
    const q=sat((p-.28*h)*6.),lift=(1-(1-q)**3)*sat(b*(3.+2.*h));
    const X=x+rr*cos(u),Z=z+rr*sin(u),H=(.58+hash(i+17)*2.76)*lift,D=(.21+.31*hash(i+4))*lift;
    if(lift<.01)continue;
    decal(X,Z,D*2.25,c,0,.82,.11);
    crystal(X,.12,Z,D,H,D*.81,c,.86,1.08,0,0,0,.16+h*.33,PI/2-u,.08*sin(i));
    line(X,.24,Z,X+.39*H*cos(u),H,Z+.39*H*sin(u),.26,c,.72*lift);
   }
   for(let j=0;j<50*factor;j++){
    const u=j*2.4+t*.54,X=x+r*k*hash(j)*cos(u),Z=z+r*k*hash(j)*sin(u),Y=.36+hash(j+4)*2.8*k;
    glow(X,Y,Z,.05+.22*hash(j+8),white,fade*2.);
   }
   lamp(x,2.,z,c,27*f,9);return true;
  }
  if(id==='ward'){
   const R=min(r,2.85)*(.38+.62*sat(a*4));
   fog(x,.18,z,R,R*1.18,c,4,fade,p);decal(x,z,R,c,3,fade,.9);
   orbit(x,.48,z,R,c,t,.09,t,fade*2.2);lamp(x,2,z,c,fade*18,7);return true;
  }
  if(id==='chain'||id==='overload'){
   const n=id==='chain'?1:4;
   for(let i=0;i<n;i++){
    const u=t*1.85+i*tau/n;
    arc(x+.28*cos(u),id==='chain'?7.2:3.4,z+.28*sin(u),x+(n===1?0:r*.67)*cos(u),.36,z+(n===1?0:r*.67)*sin(u),s+71*i,c,fade*.94,.19);
   }
   if(n>1)decal(x,z,r,c,3,f,1-b**3);
   lamp(x,1.6,z,c,20*fade,8);glow(x,1,z,1.5,c,fade);return true;
  }
  // Sustained ash, golden motes, time magic, purifying shafts and curse brands.
  if(id==='ash'||id==='fury'){
   decal(x,z,r,c,1,f,frac(t*.51));
   for(let i=0;i<5;i++){
    const u=i*2.4+s,R=hash(i+6)*r*.72;
    fog(x+cos(u)*R,.64,z+sin(u)*R,r*.39,1.12+.38*sin(4.*t+u),c,1,f*.92,.58);
   }
   lamp(x,1.42,z,c,f*(20+2*sin(t*6)),8);
  }else{
   decal(x,z,r,c,["death","seal","cleanse","intervention","greed"].includes(id)?4:3,f,1-b**3);lamp(x,1.8,z,c,18*f,8);
   const time=['distortion','loop','rift'].includes(id);
   if(time){
    const R=r*.62*(.42+.58*sin(p*PI));
    if(id==="distortion"||id==="loop")for(let j=0;j<12;j++){const u=j*tau/12;const X=cos(u),Z=sin(u);line(x+X*r*.7,.4,z+Z*r*.7,x+X*r*.84,.4,z+Z*r*.84,.13,white,f*2);if(j<2)line(x,.4,z,x+cos(-4*t+j*2)*r*(.55-.22*j),.41,z+sin(-4*t+j*2)*r*(.55-.22*j),.18,white,f*2.3);}
    for(let j=0;j<3;j++)orbit(x,1.6,z,R,c,t*1.35+j*2.09,.48+j*.83,t*2+j,f*2.65,.1,5.9);
    fog(x,1.6,z,R*.50,R*.50,c,2,f,p);
   }else if(id==='cleanse'||id==='intervention'){
    fog(x,2.2,z,r*.54,4.8,c,2,f,p);glow(x,1,z,r,c,f*1.3);
    for(let i=0;i<9;i++){
     const q=i*2.4+s,R=r*(.12+.58*hash(i));
     line(x+R*cos(q),.21,z+R*sin(q),x+R*cos(q),3.+3.*hash(i+1),z+R*sin(q),.31,c,.98*f);
    }
   }else if(id==='death'||id==='seal'){
    for(let i=0;i<6;i++){
     const u=i*tau/6-t*.44,R=r*.73,X=x+R*cos(u),Z=z+R*sin(u);
     crystal(X,.32+2*b*b,Z,.18*f,1.47*f,.18*f,c,.69,.87,0,0,0,PI+.28,PI/2-u,0);
     line(X,.22,Z,X,2.2+2*b*b,Z,.32,c,f);
    }
    fog(x,.53,z,r*.59,1.82,c,2,.78*f,p);
   }else if(id==='greed'){
    orbit(x,1.21,z,r*.6,c,t,.47,t,f*2.1);
    orbit(x,1.21,z,r*.6,c,t,-.47,t,f*2.1);
    for(let i=0;i<10;i++){
     const u=i*tau/10+t*.67,R=r*.69,Y=.71+.33*sin(t*2.+i);
     crystal(x+R*cos(u),Y,z+R*sin(u),.15*f,.50*f,.15*f,c,1.5,1.28,0,0,0,.18,t*2.,0);
    }
   }
  }
  for(let i=0;i<48*factor;i++){
   const q=frac(hash(s+i)+a*(.35+.67*hash(i+1))),u=i*2.4+t*(.8+q),R=(.25+.67*hash(i+7))*r;
   const X=x+R*cos(u),Z=z+R*sin(u),Y=.26+q*(1.24+hash(i+2)*2.78);
   line(X,Y,Z,X-.046*sin(u),Y+.03+.26*hash(i),Z+.046*cos(u),.068+.10*hash(i+8),i%4?c:white,sin(q*PI)*f*2.4);
  }
  return true;
 }
 function begin(time,quality,prefs={}){
  t=time;detail=quality;used=0;limit=detail>2?6:4;
  group.visible=quality>=2;
  factor=(detail>2?1:.71)*(prefs.particles==='low'?.52:prefs.particles==='high'?1.18:1);
  flash=!!prefs.flash;
  for(const m of batches){m.count=0;m.visible=false;}
  for(const l of lights)l.intensity=0;
 }
 function end(){
  for(const m of batches)if(m.count){
   m.visible=true;
   for(const a of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.params]){
    a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;
   }
  }
 }
 function dispose(){
  group.removeFromParent();turbulence.dispose();
  for(const m of batches){m.geometry.dispose();m.material.dispose();m.dispose();}
 }
 begin(0,0);
 const pool={line,glow,decal,fog,lamp,crystal,orbit,shower};
 function throne(x,z,age){drawThroneLight(pool,x,z,age,detail,factor,flash);}
 return {begin,draw,throne,end,dispose,group};
}
