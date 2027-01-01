// Rune-gates are the authored, static ornate portals. Light their actual
// threshold and route rune; do not replace the architecture or host paths.
import * as T from './three.js';
import {isHeartFamily} from './heart-family-maps.mjs';
import {abyssLevel} from './abyss-config.mjs';
const palette=[0x6cc8ff,0xff8069,0x77f6b6,0xcda0ff];
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const depth=1.48,exitLength=2.1;
export function entranceFrame(path){
 const [x,z]=path[0],p=path.find(p=>Math.hypot(p[0]-x,p[1]-z)>.75)??path[1],dx=p[0]-x,dz=p[1]-z,len=Math.hypot(dx,dz)||1;
 return {x,z,dx:dx/len,dz:dz/len,yaw:Math.atan2(dx,dz)};
}
export function entranceOffset(frame,d){
 // Presentation only: start at the luminous doorway behind the path's
 // rune. Ease into the real authoritative path before the descending stairs.
 const k=depth*(1-smooth(d/exitLength));
 return [-frame.dx*k,-frame.dz*k];
}
export function gateActivity(s,g){
 if(!s||!s.gates?.includes(g)||!['prep','fight'].includes(s.phase))return 0;
 if(s.phase==='prep')return .44*smooth((2.8-s.countdown)/2.8);
 let strength=0;
 const owner=s.gates.indexOf(g);
 if(s.abyss?.status==='active'){
  const eligible=s.abyss.eligible??[],tier=abyssLevel(s.abyss.level);
  if(tier&&eligible.includes(owner)&&s.abyss.spawned<tier.count*eligible.length)strength=.65;
 }else if(s.left>0)strength=.72;
 for(const u of s.units??[]){
  if((u.originGate??s.gates[u.i])!==g||u.d>3.5||u.summon)continue;
  strength=Math.max(strength,.96*(1-smooth((u.d-.15)/3.35)));
 }
 return strength;
}
const vert=`varying vec2 uvp;void main(){uvp=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const portalFrag=`
 varying vec2 uvp;
 uniform vec3 hue;uniform float clock,energy;
 float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
 void main(){
  vec2 p=(uvp-.5)*2.;float a=atan(p.y,p.x);
  // Gothic arch fits directly within the authored double door.
  float arch=max(abs(p.x),max(-p.y,(p.y+abs(p.x)*.76)/1.17));
  float mask=1.-smoothstep(.87,1.,arch);
  float edge=smoothstep(.69,.88,arch)*mask;
  float cloud=.5+.5*sin(p.x*6.+p.y*9.+clock*2.+sin(p.y*8.-clock*1.4)*1.2);
  float filament=pow(.5+.5*sin(p.x*15.+sin(p.y*7.-clock*2.)*1.9-clock*2.4),15.);
  float flow=.5+.5*sin(p.y*15.-clock*4.6+sin(p.x*5.+clock));
  vec3 col=mix(hue*.48,hue*.95,cloud*.7+flow*.3);
  col+=hue*(.56*filament+1.0*edge);
  float alpha=mask*energy*(.36+.15*cloud+.25*edge+.14*filament);
  gl_FragColor=vec4(col,alpha);
 }`;
const runeFrag=`
 varying vec2 uvp;
 uniform vec3 hue;uniform float clock,energy;
 void main(){
  vec2 p=(uvp-.5)*2.;float r=length(p),a=atan(p.y,p.x);
  float ring=exp(-pow((r-.76)*23.,2.));
  float ticks=pow(max(0.,cos(a*12.-clock*.8)),11.)*exp(-pow((r-.86)*17.,2.));
  float inner=exp(-pow((r-.54)*39.,2.))*.5;
  float rip=exp(-pow((r-fract(clock*.64))*19.,2.))*(1.-r)*.48;
  float glow=exp(-r*r*3.7)*.27;
  gl_FragColor=vec4(hue*(.9+.24*ring),energy*(ring*.66+ticks*.77+inner+rip+glow)*(1.-smoothstep(.9,1.,r)));
 }`;
const sparkVert=`
 attribute float seed;uniform float clock,energy;
 varying float fade;
 void main(){
  float l=fract(seed+clock*.54);float b=seed*53.7;
  vec3 p=vec3(sin(b)*(.18+.53*l),.11+l*1.55,-1.16+l*1.44+cos(b)*.30);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  fade=sin(l*3.14159)*energy;
  gl_Position=projectionMatrix*mv;gl_PointSize=2.6+2.4*fade;
 }`;
const sparkFrag=`uniform vec3 hue;varying float fade;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(hue,vec3(1.),.44),fade*(1.-smoothstep(.12,1.,r)));}`;
export function createHeartGateStage(parent){
 const stage=new T.Group();stage.name='Live Heart entrance portals';parent.add(stage);
 let current=null,items=[];
 const portalGeo=new T.PlaneGeometry(1.68,2.15),runeGeo=new T.PlaneGeometry(2.94,2.94),sparkGeo=new T.BufferGeometry();
 sparkGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(18*3),3));
 sparkGeo.setAttribute('seed',new T.BufferAttribute(Float32Array.from({length:18},(_,i)=>((i*0.618033989)%1)),1));
 function create(map,id){
  for(const item of items){item.root.removeFromParent();for(const m of item.materials)m.dispose();}
  items=map.paths.map((path,g)=>{
   const frame=entranceFrame(path),root=new T.Group();
   root.name='Gate '+(g+1)+' threshold and rune';root.position.set(frame.x,.642,frame.z);root.rotation.y=frame.yaw;stage.add(root);
   const uniforms={clock:{value:0},energy:{value:0},hue:{value:new T.Color(palette[g%4])}};
   const shader=(fragmentShader,vertexShader=vert,add=true)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:false});
   const face=new T.Mesh(portalGeo,shader(portalFrag,vert,false));face.position.set(0,1.08,-depth+.17);root.add(face);
   const rune=new T.Mesh(runeGeo,shader(runeFrag));rune.rotation.x=-Math.PI/2;rune.position.y=.032;root.add(rune);
   const sparks=new T.Points(sparkGeo,shader(sparkFrag,sparkVert));sparks.frustumCulled=false;root.add(sparks);
   root.visible=false;
   return {root,uniforms,frame,sparks,materials:[face.material,rune.material,sparks.material]};
  });
  current=id;
 }
 return {
  update(s,map,t,quality,soft){
   stage.visible=!!s&&isHeartFamily(s.map);
   if(!stage.visible)return;
   if(current!==s.map)create(map,s.map);
   for(let g=0;g<items.length;g++){
    const item=items[g],e=gateActivity(s,g);
    item.root.visible=e>.005;item.uniforms.energy.value=e;
    item.uniforms.clock.value=s.elapsed??t;
    item.sparks.visible=quality>0&&!soft;
   }
  },
  offset(g,d){return items[g]?entranceOffset(items[g].frame,d):[0,0];}
 };
}
