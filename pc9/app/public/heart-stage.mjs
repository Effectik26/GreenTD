// Heart of the Abyss: original Astra meshes, split into stationary geometry,
// live foliage, solid crystalline facets and locally animated flame meshes.
import * as T from "./three.js";
import {lightState} from "./dusk.mjs";
import {skyTime} from "./sky.mjs";
import lights from "./lamps.mjs";
import {casino} from "./casino.mjs";
import {atmosphere,weatherClock,cloudGLSL,heartAtmosphere,weatherAt} from "./heart-weather.mjs";
import {createHeartFinale,heartCollapse} from "./heart-finale.mjs";
import {heartStress,marketProgress,createHeartCoreStress} from "./heart-core-v9.mjs";
import {createHeartMerchantMotion} from "./heart-merchant-v9.mjs";
import {heartWildlife} from "./heart-wildlife.mjs";
import {prepareHeartActorLighting} from "./heart-actor-light.mjs";
const torches=lights.filter(a=>a[3]>.99&&a[4]>.26&&a[4]<.30&&a[5]<.02&&a[6]>3&&a[6]<35&&a[2]>0&&!(Math.abs(Math.abs(a[0])-2.68)<.10&&Math.abs(a[1]+2.48)<.10)&&!(Math.abs(a[0])<.01&&Math.abs(Math.abs(a[1])-19.63)<.02));
const time={value:0},liveQuality={value:2},skyDirection={value:new T.Vector3(-.60,.82,-.32).normalize()};
const sunDir=new T.Vector3(),moonDir=new T.Vector3();
function arc(out,f,moon=false){
 const a=(moon?1:-1)*(1.30-2.60*f);
 const h=(moon?.40:.32)+(moon?.38:.91)*Math.sin(Math.PI*f);
 return out.set(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h)*(moon?-1:1)).normalize();
}
function skyLight(s,sun,back,hemi,scene){
 // The server's existing sky clock controls both local 3-D shading and
 // the real directional light used by actors/towers. No gameplay timer
 // or weather modifier has been changed.
 const {c,pos}=skyTime(s);
 const f=s.lab?.sky==="day"?.50:T.MathUtils.clamp(pos/c.day,0,1);
 const m=s.lab?.sky==="night"||s.lab?.sky==="blood"?.50:T.MathUtils.clamp((pos-c.day)/c.night,0,1);
 arc(sunDir,f,false);arc(moonDir,m,true);
 const n=Math.max(lightState.value.y,lightState.value.z*.62);
 const w=weatherAt(s),cover=w.rain;
 if(n>.35&&lightState.value.z<.25){sun.color.lerp(new T.Color(0xa7c6ff),n*.55);hemi.color.lerp(new T.Color(0x749bdc),n*.35);}
 sun.color.lerp(new T.Color(0xc5d4e0),cover*.48);
 skyDirection.value.lerpVectors(sunDir,moonDir,n).normalize();
 sun.position.copy(skyDirection.value).multiplyScalar(34);
 sun.intensity=T.MathUtils.lerp(2.40,.49,n)*(1-.45*cover)*(1-.15*heartStress.value);
 hemi.intensity=T.MathUtils.lerp(1.03,.30,n)*(1-.17*cover);
 back.intensity=T.MathUtils.lerp(.60,.18,n);
 scene.environmentIntensity=T.MathUtils.lerp(.17,.047,n);
 return [Math.round(f*12),Math.round(m*8),Math.round(n*8),Math.round(heartStress.value*12)].join(":");
}
const common=`
 vec3 normalFor(vec3 p){vec3 n=normalize(cross(dFdx(p),dFdy(p)));return n;}
 vec2 projection(vec3 p){return .5+vec2(p.x/63.,((p.y-1.28)*cos(.777)-p.z*sin(.777))/41.);}
 float hash(float n){return fract(sin(n*127.1)*43758.5453);}
`;
const vert=`
 attribute vec3 color;
 attribute vec3 windPivot;attribute vec3 windRoot;
 varying vec2 st;varying vec3 p;varying vec3 pigment;varying vec3 vOriginal;
 uniform float clock;uniform float mode;uniform float detail;uniform float marketProgress;uniform float collapsePiece;
 void main(){
  vec3 q=position;vec3 o=collapsePiece>.5?q:(modelMatrix*vec4(q,1.)).xyz;
  st=.5+vec2(o.x/63.,((o.y-1.28)*cos(.777)-o.z*sin(.777))/41.);
  vOriginal=o;pigment=color;
  if(mode>7.5&&mode<9.5){
    float f=clamp(marketProgress,0.,1.);
    // Fold the tent into a carried bundle around its authored site, then
    // expand from the ground. UV remains bound to the original vertices.
    q.x=-17.+(q.x+17.)*mix(.38,1.,f);
    q.z*=mix(.38,1.,f);
    q.y=.10+(q.y-.10)*mix(.04,1.,f);
  }
  if(mode>3.5&&mode<4.5){
    // Independent foliage elements, each bound to its own petiole/branch
    // anchor. Trees lean gently as a unit; needles/leaves rotate locally.
    vec3 anchor=windPivot/512., root=windRoot/512.;
    float h=abs(root.y);
    float seed=fract(sin(dot(root.xz,vec2(127.1,311.7)))*43758.5453);
    float leafSeed=fract(sin(dot(anchor,vec3(53.8,97.6,19.4)))*17381.513);
    float gust=.53+.31*sin(clock*.69+seed*6.28)+.16*sin(clock*.28+seed*2.8);
    vec2 wind=normalize(vec2(.82+.13*sin(clock*.21),.43+.20*cos(clock*.19)));
    vec3 axis=normalize(vec3(-wind.y,.15,wind.x));
    vec3 d=q-anchor;
    if(h>.1){
      float height=clamp(anchor.y/h,0.,1.35);
      vec2 rel=anchor.xz-root.xz;
      float bearing=atan(rel.y,rel.x);
      float branchPhase=floor((bearing+3.14159)*1.27)+floor(height*8.)*1.79+seed*9.;
      float bend=(.030+.094*gust)*height*height;
      float branch=sin(clock*1.95+branchPhase)*.055+sin(clock*3.13+branchPhase*1.32)*.021;
      float broad=step(root.y,0.);
      float strength=mix(.76,1.,broad);
      vec2 sway=wind*bend+normalize(rel+vec2(.001))*(height*branch*strength);
      // Keep the original shape of the leaf instead of distorting it by
      // sampling a wave at each vertex. Adjacent leaves have unique phases.
      float flutter=(.075+.145*gust)*sin(clock*(3.8+leafSeed*2.8)+leafSeed*6.28);
      float theta=flutter+branch*1.4;
      vec3 rotAxis=normalize(axis+vec3(.1,.32*leafSeed,.17));
      d=d*cos(theta)+cross(rotAxis,d)*sin(theta)+rotAxis*dot(rotAxis,d)*(1.-cos(theta));
      q=anchor+d+vec3(sway.x,.012*height*sin(clock*1.62+branchPhase),sway.y);
    }else{
      // Ground stems pivot at the root; tips flex, bases stay in the soil.
      float len=max(0.,d.y);
      float theta=(.14+.19*gust)*sin(clock*2.1+leafSeed*6.28);
      q=anchor+d*cos(theta)+cross(axis,d)*sin(theta)+axis*dot(axis,d)*(1.-cos(theta));
      q.xz+=wind*len*.045*gust;
    }
  }
  p=(modelMatrix*vec4(q,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const frag=`
 varying vec2 st;varying vec3 p;varying vec3 pigment;varying vec3 vOriginal;
 uniform sampler2D plate;uniform sampler2D fallbackPlate;uniform sampler2D jewelBase;uniform sampler2D rock;uniform sampler2D ground;uniform sampler2D pavement;
 uniform float heartCollapse;uniform float collapsePiece;uniform sampler2D collapseMask;
 uniform sampler2D laneCrop;uniform sampler2D pools;uniform sampler2D marketCrop;uniform sampler2D gladeCrop;uniform sampler2D throneCrop;uniform sampler2D torchGrid;uniform sampler2D torchHeight;
 uniform vec4 torchData[70];uniform vec3 cycle;uniform vec3 skyDirection;uniform float clock;uniform float mode;
 uniform float detail;uniform vec4 atmosphere;uniform float weatherClock;uniform float heartStress;
 ${common}
 ${cloudGLSL}
 vec3 trip(sampler2D tex,vec3 q,vec3 n,float s){
  vec3 w=pow(abs(n),vec3(4.));w/=max(w.x+w.y+w.z,.001);
  return texture2D(tex,q.yz*s).rgb*w.x+texture2D(tex,q.xz*s).rgb*w.y+texture2D(tex,q.xy*s).rgb*w.z;
 }
 // Real world-space location and normal-sensitive falloff for every
 // authored torch. Three closest sources are looked up in a tiny grid.
 // The static height proxy gives soft local blocked-light shadows without
 // allocating six shadow-map faces for each of the 74 point sources.
 vec2 torchUV(vec3 q){return clamp(.5+q.xz/vec2(63.,50.),0.,1.);}
 float visibilityFrom(vec3 q,vec3 l,vec3 n){
  if(detail<.5)return 1.;
  vec3 start=q+n*.13+vec3(0.,.08,0.);
  float vis=1.;
  for(int j=1;j<=5;j++){
   float u=float(j)*.15+.06;
   vec3 c=mix(start,l,u);
   float h=texture2D(torchHeight,torchUV(c)).r*9.;
   float block=smoothstep(c.y+.14,c.y+.55,h)*smoothstep(.12,.38,h);
   vis=min(vis,1.-.77*block);
  }
  return vis;
 }
 // Directional occlusion changes as the sun or moon travels. Height
 // silhouettes of original rocks, walls and trunks block the light.
 // The base irradiance plate remains texture detail rather than the
 // sole source of lighting on the terrain.
 float skyOcclusion(vec3 q,vec3 n,vec3 L){
  if(detail<.5)return 1.;
  vec3 start=q+n*.16+vec3(0.,.10,0.);
  float vis=1.;
  for(int k=0;k<5;k++){
   float d= .55*pow(1.82,float(k));
   vec3 v=start+L*d;
   float h=texture2D(torchHeight,torchUV(v)).r*9.;
   float block=smoothstep(v.y+.12,v.y+.68,h)*smoothstep(.16,.42,h);
   vis=min(vis,1.-.58*block);
  }
  return vis;
 }
 vec3 dynamicSky(vec3 rgb,vec3 n,vec3 p){
  float N=clamp(max(cycle.y,cycle.z*.62),0.,1.),D=clamp(cycle.x,0.,1.),R=cycle.z;
  vec3 L=normalize(skyDirection);
  float d=max(dot(n,L),0.);
  float shade=skyOcclusion(p,n,L);
  vec3 dayColor=mix(vec3(1.02,1.01,.98),vec3(1.11,.71,.48),D*.72);
  vec3 nightColor=mix(vec3(.112,.205,.38),vec3(.35,.075,.13),R*.76);
  float movingShade=cloudShadow(p.xz,weatherClock);
  float sunlight=(.72+.44*d*shade+.055*max(n.y,0.))*(1.-movingShade*(.22+.07*atmosphere.x))*(1.-atmosphere.y*.24);
  float moonlight=.65+.45*d*shade+.055*max(n.y,0.);
  vec3 illum=mix(dayColor*sunlight,nightColor*moonlight,N);
  // Ordinary bright stone must darken as well: only actual emissive mesh
  // categories retain light, not everything with a high baked pixel value.
  float emissive=mode>.5&&mode<1.5?.58:((mode>2.5&&mode<3.5)||(mode>4.5&&mode<5.5)?.43:0.);
  vec3 lit=rgb*illum*mix(vec3(1.),vec3(.93,.83,.90),heartStress*.57);
  return mix(lit,rgb*(.94+.06*N),emissive);
 }
 vec3 torchIllum(vec3 q,vec3 n,vec3 eye,vec3 pigment){
  vec3 ids=floor(texture2D(torchGrid,torchUV(q)).rgb*255.+.5);
  vec3 sum=vec3(0.);
  for(int j=0;j<3;j++){
   int id=int(j==0?ids.r:j==1?ids.g:ids.b);
   vec4 source=torchData[id];
   vec3 d=source.xyz-q;
   float dist=length(d);if(dist>6.2)continue;
   vec3 L=d/max(dist,.001);
   float flick=.78+.16*sin(clock*6.7+source.x*2.13-source.z)+.075*sin(clock*10.3-source.z*2.54);
   float direct=max(dot(n,L),0.);
   float power=sqrt(source.w/19.)*flick;
   float falloff=pow(max(0.,1.-dist/6.2),1.9)/(1.+dist*dist*.23);
   float shade=visibilityFrom(q,source.xyz,n);
   float scatter=(.19+.81*direct)*shade;
   float spec=pow(max(0.,dot(normalize(L+eye),n)),22.)*.31*shade;
   sum+=vec3(1.,.46,.135)*power*falloff*(scatter*(vec3(.34)+pigment*.66)+spec);
  }
  return sum*(.36+max(cycle.y,cycle.z*.62)*2.24+cycle.x*.27);
 }
 void main(){
  vec3 n=normalFor(p);
  vec3 eye=normalize(cameraPosition-p);
  if(dot(n,eye)<0.)n=-n;
  vec3 sun=normalize(skyDirection);
  float direct=max(0.,dot(n,sun));
  float hemi=.64+.36*max(n.y,0.);
  vec3 baked=texture2D(plate,clamp(st,0.,1.),.17).rgb;
  if(mode>2.5&&mode<3.5){vec2 juv=.5+vec2(vOriginal.x/4.,((vOriginal.y-3.87)*cos(.777)-(vOriginal.z+.59)*sin(.777))/4.);baked=texture2D(jewelBase,clamp(juv,0.,1.),.1).rgb;}
  if(mode<2.5&&detail<.5)baked=mix(baked,texture2D(fallbackPlate,clamp(st,0.,1.),.17).rgb,.72);
  // This aligned Cycles crop is a real empty market plaza, not an inpaint.
  // The removed merchant is rendered separately with its original atlas.
  if(mode<7.5 || mode>8.5){
   vec2 uvMarket=(st-vec2(420./3780.,860./2460.))/vec2(864./3780.,760./2460.);
   vec2 border=min(uvMarket,1.-uvMarket);
   float m=smoothstep(.0,.13,min(border.x,border.y));
   if(m>0.)baked=mix(baked,mode>8.5?texture2D(marketCrop,clamp(uvMarket,0.,1.)).rgb:texture2D(gladeCrop,clamp(uvMarket,0.,1.)).rgb,m);
  }
  // Fresh Cycles surface pass after removing the two front torch stands,
  // including their baked shadows and reflected light.
  if(mode<7.5 && (mode<2.5 || mode>3.5)){
   vec2 uvThrone=(st-vec2(1460./3780.,870./2460.))/vec2(860./3780.,740./2460.);
   vec2 marginThrone=min(uvThrone,1.-uvThrone);
   float m=smoothstep(0.,.14,min(marginThrone.x,marginThrone.y));
   if(m>0.)baked=mix(baked,texture2D(throneCrop,clamp(uvThrone,0.,1.)).rgb,m);
  }
  // Remove the two disused axial lanes from the actual terrain and replace
  // their baked stone/lighting with a matching rerender of the original scene.
  if(mode<7.5 && (mode<2.5||mode>3.5)){
   vec2 uvLane=(st-vec2(1670./3780.,260./2460.))/vec2(440./3780.,1940./2460.);
   float m=(1.-smoothstep(1.42,2.95,abs(p.x)))*smoothstep(7.22,7.50,abs(p.z))*(1.-smoothstep(20.48,21.56,abs(p.z)))*(1.-smoothstep(1.3,2.6,p.y));
   if(m>0.)baked=mix(baked,texture2D(laneCrop,clamp(uvLane,0.,1.)).rgb,m);
  }
  if(heartCollapse>.005&&collapsePiece<.5&&(mode<2.5||(mode>4.5&&mode<5.5))){
   float w=smoothstep(.035,.88,texture2D(collapseMask,clamp(st,0.,1.)).r);
   if(w>.001){
    float rad=length(p.xz);
    float inner=smoothstep(3.85,4.65,rad)*(1.-smoothstep(7.5,8.9,rad));
    float top=smoothstep(.38,.86,abs(n.y))*smoothstep(-.20,.22,p.y)*(1.-inner);
    vec3 roughStone=trip(rock,p,n,.50);
    vec3 slab=trip(pavement,p,n,.22);
    // World-aligned textured stone only inside the original occlusion
    // silhouette. The dark violet chasm retains warm reflected light and
    // vertical ribs, while the plinth has broad weathered warm flagstones.
    float ribs=pow(.5+.5*sin(atan(p.z,p.x)*39.+.16*sin(p.y*2.)),9.);
    vec3 cliff=roughStone*vec3(.48,.15,.43)+pigment*vec3(.10,.045,.08);
    cliff+=vec3(.22,.004,.17)*(.50+.50*(1.-smoothstep(-1.1,3.5,p.y)));
    cliff*=1.-.32*ribs*(1.-abs(n.y));
    vec3 warmStone=roughStone*vec3(.62,.48,.39)+pigment*.10;
    vec3 floorTex=mix(roughStone,slab,.47)*vec3(.67,.54,.43)+pigment*.085;
    vec3 uncovered=mix(mix(warmStone,cliff,inner),floorTex,top);
    if(mode>4.5)uncovered=pigment*.80;
    baked=mix(baked,uncovered,heartCollapse*w);
   }
  }
  vec3 rgb=baked;
  float nearView=1.-smoothstep(22.,47.,length(cameraPosition-p));
  if(mode<2.5){
    // Real surface normals, tri-planar texture detail and specular highlights
    // on the existing geometry; preserve the artist's diffuse irradiance plate.
    vec3 tex=trip(rock,p,n,.47);
    if(mode>1.5){
      float road=step(pigment.g+.18,pigment.r);
      tex=mix(trip(ground,p,n,.17),trip(pavement,p,n,.29),road);
    }
    float contrast=clamp(dot(tex,vec3(.27,.57,.16))*2.8,.64,1.22);
    rgb*=mix(1.,contrast,.16+.11*nearView);
    rgb*=.90+.17*direct+.06*hemi;
    float shine=pow(max(0.,dot(reflect(-sun,n),eye)),24.)*.037;
    rgb+=vec3(1.,.76,.49)*shine*(1.-cycle.y*.5);
    
    // Soft violet bounced light from the energy under the central bridges.
    float rad=length(p.xz);
    float abyssMask=smoothstep(3.5,4.5,rad)*(1.-smoothstep(7.4,8.1,rad))*(1.-smoothstep(-2.1,.65,p.y));
    rgb+=vec3(.11,.005,.18)*abyssMask*(.76+.24*sin(clock*1.4+p.x*.67+p.z*.82));
  }else if(mode>3.5&&mode<4.5){
    // Live volume of the original canopy; base colour from the source mesh,
    // facing, undersides, rim light and leaf transmission instead of a painted tree.
    float rim=pow(1.-max(dot(n,eye),0.),2.);
    vec3 leaf=pigment*(.66+1.17*direct+.13*hemi);
    leaf+=pigment*vec3(.51,.48,.18)*rim*.31;
    float red=step(pigment.g+.035,pigment.r);
    leaf*=mix(vec3(.86,1.10,.72),vec3(1.05,.82,.91),red);
    float newGrove=(1.-smoothstep(1.15,1.55,abs(p.x)))*smoothstep(7.4,8.,abs(p.z))*(1.-smoothstep(20.3,21.,abs(p.z)))*smoothstep(.15,.44,p.y);
    rgb=mix(baked,leaf,mix(.47,.94,newGrove));
    // No travelling brightness wave across the whole canopy. Lighting changes
    // naturally with the individual moving facets.
    rgb*=.99;
  }else if(mode>4.5&&mode<5.5||mode>2.5&&mode<3.5){
    // Faceted mineral, animated inner energy and view-dependent reflections.
    float f=pow(1.-max(dot(n,eye),0.),2.2);
    float spec=pow(max(0.,dot(reflect(-sun,n),eye)),34.);
    float phase=sin(clock*2.8+p.y*2.1+p.x*.31+p.z*.48);
    vec3 jewel=min(vec3(1.),pigment*.65)*(.45+.47*direct);
    if(mode<3.5)jewel=mix(jewel,vec3(.74,.09,.36),.20);
    jewel+=pigment*(.16+.11*phase)+vec3(.65,.46,1.)*f*.25+vec3(1.,.80,.97)*spec*.63;
    rgb=mix(baked,jewel,mode<3.5?.75:.68);
  }
  if(mode>1.5&&mode<2.5&&abs(p.x)<2.4&&abs(p.z)>7.4){
    // Contact shadows for the six new living trees, strongest under the roots.
    float g=0.;
    g+=exp(-dot(p.xz-vec2(-.56,-17.6),p.xz-vec2(-.56,-17.6))*2.6);
    g+=exp(-dot(p.xz-vec2(.51,-19.21),p.xz-vec2(.51,-19.21))*3.2);
    g+=exp(-dot(p.xz-vec2(.43,-10.4),p.xz-vec2(.43,-10.4))*3.3);
    g+=exp(-dot(p.xz-vec2(.53,17.4),p.xz-vec2(.53,17.4))*2.6);
    g+=exp(-dot(p.xz-vec2(-.53,19.15),p.xz-vec2(-.53,19.15))*3.2);
    g+=exp(-dot(p.xz-vec2(-.30,10.15),p.xz-vec2(-.30,10.15))*3.3);
    rgb*=1.-.40*min(g,1.);
  }
  // A light shower darkens porous stone and adds restrained wet specular.
  if(mode<2.5&&!(mode>.5&&mode<1.5)){
   float wet=atmosphere.z*max(0.,n.y);
   rgb*=1.-.19*wet;
   float sheen=pow(max(0.,dot(n,normalize(eye+sun))),18.)*.095*wet;
   rgb+=vec3(.75,.87,1.)*sheen;
  }
  rgb=dynamicSky(rgb,n,p);
  // The visiting market canvas and wooden fittings must remain legible at
  // night too. Only the actual deployable stall (mode 8), not ground,
  // vegetation, platform, cliffs or shadow, receives the gentle bounce.
  if(mode>7.5&&mode<8.5){
   float N=clamp(max(cycle.y,cycle.z*.56),0.,1.);
   vec3 key=normalize(vec3(-.39,.63,.66));
   vec3 moon=normalize(vec3(.78,.46,-.43));
   vec3 paint=sqrt(clamp(baked,0.,1.));
   vec3 bounce=vec3(1.,.82,.63)*(.032+.10*max(0.,dot(n,key)))+vec3(.53,.69,1.)*.07*max(0.,dot(n,moon));
   rgb+=N*paint*bounce*(1.-smoothstep(.30,.70,dot(rgb,vec3(.2126,.7152,.0722))));
  }
  if(heartStress>.014){
   float pulse=.78+.22*sin(clock*(2.1+heartStress*2.3));
   if(mode>2.5&&mode<3.5){
    // Branching fractures stay glued to the local crystal surface despite
    // hovering and rotation. Smooth antialiased edges survive zoom changes.
    float y=vOriginal.y-1.83;
    float z=vOriginal.x+.62*(vOriginal.z+.59);
    float wav=.13*sin(y*3.3)+.065*sin(y*11.1);
    float main=abs(z-wav);
    float branch1=abs(z-(-.04+.37*(y-1.20)+.052*sin(y*14.)));
    float branch2=abs(z-(.11-.48*(y-2.45)+.048*sin(y*17.)));
    float branch3=abs(z-(.10+.24*(y-3.04)+.06*sin(y*13.)));
    float a=main;
    if(y>1.14)a=min(a,branch1);
    if(y>2.39)a=min(a,branch2);
    if(y>3.03)a=min(a,branch3);
    float width=.015+.023*heartStress;
    float crack=1.-smoothstep(width,width+max(fwidth(a),.015),a);
    float halo=1.-smoothstep(width,.17,a);
    float growth=smoothstep(0.,.24,heartStress)*smoothstep(y-.42,y+.12,heartStress*4.8);
    rgb*=1.-crack*growth*.68;
    rgb+=vec3(1.0,.08,.25)*halo*growth*(.20+.43*pulse);
    rgb+=vec3(.37,.025,.12)*growth*pulse*.29;
   }else if((mode<1.5||mode>4.5&&mode<5.5)&&length(p.xz)<8.){
    float edge=1.-smoothstep(2.4,8.0,length(p.xz));
    rgb+=vec3(.18,.017,.057)*heartStress*pulse*edge;
   }
  }
  // A thin near-ground veil follows the terrain; it never washes out HUD,
  // high towers or units, and avoids the abyss.
  float borderFog=smoothstep(13.,21.,max(abs(p.x)*.83,abs(p.z)));
  float lowFog=(1.-smoothstep(.12,1.5,p.y))*smoothstep(7.7,10.,length(p.xz));
  float ripple=.35+.65*cloudShadow(p.xz*2.2,weatherClock*1.4);
  float haze=atmosphere.x*borderFog*lowFog*ripple*.20;
  if(mode<2.5&&!(mode>.5&&mode<1.5))rgb=mix(rgb,vec3(.57,.63,.60),haze);
  // Apply warm point-light after the day/night tint so fire remains warm
  // during the blue night. Stone, foliage, crystal and market all receive it.
  if(mode<.5||mode>1.5)rgb+=torchIllum(p,n,eye,pigment);
  vec2 margin=min(st,1.-st);float falloff=smoothstep(.001,.061,min(margin.x,margin.y));
  gl_FragColor=vec4(mix(vec3(.004,.003,.009),max(rgb,vec3(0.)),falloff),1.);
  #include <colorspace_fragment>
 }`;
function flameLayer(count,core){
 // 3-D curved tapered gas volume, not a camera-facing sprite. Each torch
 // has independent phases; the shell is transparent and the core is hot.
 const g=new T.CylinderGeometry(.018,1,1,10,7,true);
 g.translate(0,.5,0);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending,
  uniforms:{clock:time,core:{value:core?1.:0.}},vertexShader:`
   uniform float clock;uniform float core;varying vec2 vUv;varying float phase;varying vec3 world;
   void main(){vUv=uv;vec3 q=position;phase=instanceMatrix[3].x*.99+instanceMatrix[3].z*.81;
    float h=q.y;float a=clock*6.5+phase+h*8.;
    float pulse=1.+.16*sin(a)+.10*sin(clock*10.1+phase);
    q.xz*=pulse*(.97+.11*sin(h*15.+a));q.x+=h*h*(.25*sin(a)+.18*sin(clock*2.+phase));q.z+=h*h*.22*cos(a*.72);
    q.y*=1.+.17*sin(clock*7.+phase)+.11*sin(clock*12.6+phase);
    world=(modelMatrix*instanceMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   uniform float clock;uniform float core;varying vec2 vUv;varying float phase;varying vec3 world;
   void main(){float h=vUv.y;vec3 n=normalize(cross(dFdx(world),dFdy(world)));vec3 eye=normalize(cameraPosition-world);
    float facing=abs(dot(n,eye));float v=.60+.40*sin(vUv.x*31.4+clock*8.+phase+h*13.);
    float fade=smoothstep(0.,.13,h)*(1.-smoothstep(.63,1.,h));
    vec3 rgb=mix(vec3(1.,.91,.43),vec3(1.,.115,.008),smoothstep(.15,1.,h));
    if(core>0.5)rgb=mix(vec3(1.,1.,.92),vec3(1.,.57,.08),h);
    gl_FragColor=vec4(rgb,fade*mix(.22,.52,facing)*v*(core>.5?1.10:.87));
    #include <colorspace_fragment>
   }`});
 const mesh=new T.InstancedMesh(g,mat,count),o=new T.Object3D();
 torches.forEach(([x,z,h,r,g,b,e],i)=>{
  const w=Math.sqrt(e/19);
  o.position.set(x,h-.29*w,-z);o.scale.set(w*(core?.16:.29),w*(core?.55:.91),w*(core?.16:.29));
  o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
 });
 mesh.frustumCulled=false;return mesh;
}
function glowTexture(){
 const c=document.createElement("canvas");c.width=c.height=128;
 const ctx=c.getContext("2d"),g=ctx.createRadialGradient(64,64,0,64,64,64);
 [[0,1],[.18,.56],[.48,.15],[1,0]].forEach(([p,a])=>g.addColorStop(p,"rgba(255,255,255,"+a+")"));
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
// A real recessed animated ring of arcane lava/energy; stone, paths,
// bridge and crystals keep their original depth and occlude it normally.
function abyssSurge(){
 const g=new T.RingGeometry(4.165,7.43,144,14);g.rotateX(-Math.PI/2);g.translate(0,-3.12,0);
 const mat=new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,uniforms:{clock:time,heartStress},vertexShader:`
 uniform float clock;uniform float heartStress;varying vec3 world;varying vec3 local;
 void main(){vec3 q=position;float a=atan(q.z,q.x);float r=length(q.xz);
 q.y+=(1.+heartStress*1.15)*(.095*sin(r*4.5-a*5.+clock*(1.65+heartStress*.9))+.063*sin(q.x*4.+q.z*3.-clock*2.1));
 world=(modelMatrix*vec4(q,1.)).xyz;local=q;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
 `,fragmentShader:`
 uniform float clock;uniform float heartStress;varying vec3 world;varying vec3 local;
 float rand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
 float fb(vec2 p){return noise(p)*.58+noise(p*2.04+7.2)*.27+noise(p*4.27-3.)*.15;}
 void main(){
 vec2 x=local.xz;float t=clock*(.47+heartStress*.31),r=length(x);vec2 n=x/max(r,.01);
 // Counter-rotating eddies with local turbulent displacement, not a flat
 // scrolling picture. Fine glowing fissures and bursting cell rims.
 float curl=.42*sin(r*1.8-t*.9)+.28*sin(t*.56+atan(x.y,x.x)*3.);
 mat2 m=mat2(cos(curl),-sin(curl),sin(curl),cos(curl));vec2 u=m*x*1.03;
 vec2 flow=vec2(fb(u+vec2(t*.27,-t*.23)),fb(u+vec2(-t*.31,t*.18)+21.));
 vec2 p=u*1.8+(flow-.5)*2.5+vec2(t*.09,-t*.12);
 float f=fb(p),cloud=fb(u*.72+flow*2.-vec2(t*.12,t*.14));
 float ridge=1.-smoothstep(.025,.145+fwidth(f)*.65,abs(f-.51));
 float veins=pow(ridge,2.8)*smoothstep(.29,.68,cloud);
 vec2 cell=floor(p),st=fract(p);float d=10.,age=0.;
 for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
 vec2 b=vec2(float(i),float(j));float seed=rand(cell+b);
 vec2 o=.5+.32*sin(vec2(5.2,8.3)*seed+t*.9+vec2(0.,1.4));
 float dd=length(b+o-st);
 if(dd<d){d=dd;age=fract(seed+t*.47);}
 }}
 float rad=.06+age*.32;float ripple=(1.-smoothstep(.017,.055+fwidth(d)*.45,abs(d-rad)))*sin(age*3.14159)*smoothstep(.29,.57,cloud);
 float hot=clamp(veins*.58+ripple*.55+smoothstep(.51,.84,cloud)*.34,0.,1.);
 vec3 color=mix(vec3(.045,.001,.092),vec3(.35,.009,.34),cloud);
 color=mix(color,vec3(.78,.060,.63),hot);
 color+=vec3(.42,.20,.76)*ripple*.47;
 vec3 N=normalize(cross(dFdx(world),dFdy(world))),E=normalize(cameraPosition-world);
 float sheen=pow(1.-abs(dot(N,E)),3.)*.14;
 color+=vec3(.31,.12,.63)*sheen;
 color=mix(color,color*vec3(1.25,.63,.81)+vec3(.15,.006,.024)*hot,heartStress);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }
 `});
 const mesh=new T.Mesh(g,mat);mesh.name="Abyss: turbulent arcane lava";mesh.frustumCulled=false;
 const mistG=new T.RingGeometry(4.22,7.38,100,5);mistG.rotateX(-Math.PI/2);mistG.translate(0,-2.2,0);
 const mistM=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{clock:time},vertexShader:`
 varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 uniform float clock;varying vec3 pos;
 float h(vec2 x){return fract(sin(dot(x,vec2(129.1,311.7)))*43758.5453);}
 float n(vec2 x){vec2 a=floor(x),b=fract(x);b=b*b*(3.-2.*b);return mix(mix(h(a),h(a+vec2(1,0)),b.x),mix(h(a+vec2(0,1)),h(a+1.),b.x),b.y);}
 void main(){vec2 x=pos.xz;float r=length(x),t=clock*.21;float edge=smoothstep(4.24,4.83,r)*(1.-smoothstep(6.78,7.36,r));
 float f=n(x*.72+vec2(t,-t*.37))*.65+n(x*1.34-vec2(t*.58,t*.22))*.35;
 gl_FragColor=vec4(.53,.12,.86,edge*smoothstep(.39,.80,f)*.16);
 #include <colorspace_fragment>
 }
 `});
 const mist=new T.Mesh(mistG,mistM);mist.name="Abyss: low luminous mist";mist.renderOrder=2;
 // Individual bubbles rise and pop. Shape is geometry and fade is local;
 // nothing is drawn over the solid bridge or surrounding ground.
 const bubbleG=new T.SphereGeometry(1,10,6);
 const bubbleM=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{clock:time},vertexShader:`
 uniform float clock;varying float age;varying vec3 nv;varying vec3 w;
 void main(){float seed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
 age=fract(clock*(.31+seed*.20)+seed*4.);float s=sin(age*3.14159);
 vec3 p=position*(.34+.66*s);p.y*=.75;
 w=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;w.y+=age*.95;
 nv=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
 `,fragmentShader:`
 varying float age;varying vec3 nv;varying vec3 w;
 void main(){float rim=pow(1.-abs(dot(normalize(nv),normalize(cameraPosition-w))),1.6);
 float fade=smoothstep(.03,.21,age)*(1.-smoothstep(.72,.99,age));
 gl_FragColor=vec4(.94,.18,.86,fade*(.055+.65*rim));
 #include <colorspace_fragment>
 }`});
 const bubbles=new T.InstancedMesh(bubbleG,bubbleM,52),o=new T.Object3D();
 for(let i=0;i<bubbles.count;i++){const a=i*2.399963,r=4.53+2.45*((i*.6180339)%1),sz=.10+.16*((i*.47391)%1);
 o.position.set(Math.cos(a)*r,-3.03,Math.sin(a)*r);o.scale.setScalar(sz);o.updateMatrix();bubbles.setMatrixAt(i,o.matrix);}
 bubbles.name="Abyss: rising arcane bubbles";bubbles.frustumCulled=false;bubbles.renderOrder=3;
 return [mesh,mist,bubbles];
}
function bakePools(canvas,t){
 const g=canvas.getContext("2d");g.globalCompositeOperation="source-over";g.fillStyle="#000";g.fillRect(0,0,canvas.width,canvas.height);g.globalCompositeOperation="lighter";
 for(const [x,y,h,r,b,c,e] of torches){
  const u=(.5+x/63)*canvas.width,v=(.5+y/50)*canvas.height;
  let radius=(.98+Math.sqrt(e)*.3)*canvas.width/63;
  const flick=.56+.26*Math.sin(t*6.7+x*2.13+y)+.13*Math.sin(t*10.3+y*2.54);
  const grad=g.createRadialGradient(u,v,0,u,v,radius);
  grad.addColorStop(0,"rgba(255,147,51,"+(.73*flick)+")");grad.addColorStop(.40,"rgba(255,92,18,"+(.30*flick)+")");grad.addColorStop(1,"rgba(255,70,5,0)");
  g.fillStyle=grad;g.fillRect(u-radius,v-radius,radius*2,radius*2);
 }
}
// Small, world-space ambient life. Nothing here is interactive, blocks roads,
// casts combat shadows or alters game RNG. The day/night clock drives its tint.
function ambientLife(){
 const root=new T.Group();root.name="Living forest · drifting pollen, fireflies and butterflies";
 let seed=527183;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const pos=[],phase=[],kind=[];
 // Scatter in groves around the border, not in the middle of battles.
 for(let i=0;i<240;i++){
  let x,z;if(i<56){x=(rand()-.5)*4;z=(i%2?1:-1)*(8.0+rand()*12.4)}
  else if(i%2){x=(rand()-.5)*51;z=(i%4<2?1:-1)*(18.3+rand()*3.4)}
  else{x=(i%4<2?1:-1)*(23.6+rand()*4);z=(rand()-.5)*37}
  pos.push(x,.35+rand()*2.0,z);phase.push(rand()*6.283185);kind.push(rand());
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("seed",new T.Float32BufferAttribute(phase,1));g.setAttribute("kind",new T.Float32BufferAttribute(kind,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{clock:time,cycle:lightState},vertexShader:`
 uniform float clock;uniform vec3 cycle;attribute float seed;attribute float kind;varying float alpha;varying float shade;
 void main(){float F=seed;float night=max(cycle.y,cycle.z*.6);vec3 q=position;
 q.x+=sin(clock*.36+F)*.64+sin(clock*.17+F*1.72)*.47;
 q.z+=cos(clock*.29+F*2.13)*.48;
 q.y+=sin(clock*.57+F*1.39)*.27;
 float blink=pow(.5+.5*sin(clock*(1.23+kind*.46)+F*3.1),3.);
 alpha=mix(.18+.32*blink,.15+.82*blink,night);
 shade=night;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 gl_PointSize=mix(2.7,5.6,night)*(0.68+kind*.58);
 }`,fragmentShader:`
 varying float alpha;varying float shade;
 void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.);
 vec3 c=mix(vec3(1.,.76,.32),vec3(.69,1.,.30),shade);gl_FragColor=vec4(c,alpha*a);
 #include <colorspace_fragment>
 }`});
 const points=new T.Points(g,m);points.frustumCulled=false;points.renderOrder=4;root.add(points);
 // Thin, animated patches of low mist in the woods, with soft transparent
 // edges and depth testing. No full-screen haze or obstruction of the HUD.
 const mg=new T.PlaneGeometry(1,1);mg.rotateX(-Math.PI/2);
 const mm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,uniforms:{clock:time,cycle:lightState},vertexShader:`
 varying vec2 v;varying vec3 pos;void main(){v=uv;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}
 `,fragmentShader:`
 uniform float clock;uniform vec3 cycle;varying vec2 v;varying vec3 pos;
 float h(vec2 q){return fract(sin(dot(q,vec2(27.619,91.17)))*43758.54);}
 float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
 void main(){float r=length((v-.5)*2.);float edge=1.-smoothstep(.21,1.,r);
 float mist=n(pos.xz*.53+vec2(clock*.062,-clock*.037))*.7+n(pos.xz*1.6+vec2(-clock*.09,clock*.053))*.3;
 float night=max(cycle.y,cycle.z*.62);
 vec3 c=mix(vec3(.53,.60,.61),vec3(.29,.28,.53),night);
 gl_FragColor=vec4(c,edge*smoothstep(.26,.75,mist)*(.075+.20*night));
 #include <colorspace_fragment>
 }`});
 const fog=new T.InstancedMesh(mg,mm,18),o=new T.Object3D();
 for(let i=0;i<fog.count;i++){const side=i%4;let x,z;if(side<2){x=-22+(i/4|0)*10.8;z=(side?1:-1)*20.2}else{x=(side===2?1:-1)*25.1;z=-15+(i/4|0)*9.5}o.position.set(x,.35+(i%3)*.12,z);o.rotation.y=rand()*.4-.2;o.scale.set(5.6+rand()*3,1,2.2+rand()*2);o.updateMatrix();fog.setMatrixAt(i,o.matrix);}
 fog.frustumCulled=false;fog.renderOrder=3;root.add(fog);
 // Tiny butterflies with independent wing joints, over grassy glades only.
 const wings=new T.BufferGeometry();wings.setAttribute("position",new T.Float32BufferAttribute([0,0,0,.15,0,.065,.075,0,-.10,0,0,0,-.15,0,.065,-.075,0,-.10],3));
 const wm=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,uniforms:{clock:time,cycle:lightState},vertexShader:`
 uniform float clock;uniform vec3 cycle;varying float a;varying float color;void main(){
 float seed=instanceMatrix[3].x*.91+instanceMatrix[3].z*.37;vec3 q=position;
 q.y=abs(q.x)*sin(clock*12.+seed)*1.3;vec4 p=modelMatrix*instanceMatrix*vec4(q,1.);
 p.x+=sin(clock*.63+seed)*.85;p.z+=cos(clock*.47+seed)*.68;p.y+=sin(clock*1.1+seed)*.18;
 a=1.-smoothstep(.35,.9,max(cycle.y,cycle.z));color=abs(sin(seed));
 gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`
 varying float a;varying float color;void main(){gl_FragColor=vec4(mix(vec3(.90,.43,.055),vec3(.72,.23,.74),color),.85*a);
 #include <colorspace_fragment>
 }`});
 const insects=new T.InstancedMesh(wings,wm,18);
 const centers=[[0,-10],[0,10],[-17,-2],[-17,2],[0,-18],[0,18],[-24,-3],[24,3]];
 for(let i=0;i<insects.count;i++){const [x,z]=centers[i%centers.length];o.position.set(x+(rand()-.5)*1.5,.55+rand()*.56,z+(rand()-.5)*1.7);o.rotation.y=rand()*6.28;o.scale.setScalar(.76+rand()*.55);o.updateMatrix();insects.setMatrixAt(i,o.matrix);}
 insects.frustumCulled=false;root.add(insects);
 return root;
}

export function heartScene(base,actors){
 const bazaar=new T.Group(),terrain=new T.Group(),live=new T.Group(),merchant=new T.Group(),glade=new T.Group();
 glade.name="Temporary wildflower meadow";
 merchant.name="Travelling merchant · visible only during visit";
 actors.add(bazaar,live,merchant,glade);bazaar.visible=false;live.visible=false;merchant.visible=false;glade.visible=false;
 let wildlife,weather,coreStress,merchantMotion;const finale=createHeartFinale(live);
 let loaded=false,request,shop,crystal,sparks,fail,localLights=[],halos=[],pools,lastPool=-1,foliageMesh,highIndex,lowIndex,tipMesh,tipHigh,tipLow,lastLOD=null;
 function build([buf,windBuf,repair,tipBuf,plate,foliage,jewelBase,rock,ground,pavement,marketCrop,torchGrid,torchHeight,gladeCrop,throneCrop,laneCrop]){
  for(const tex of [plate,foliage,jewelBase,rock,ground,pavement,marketCrop,gladeCrop,throneCrop,laneCrop]){tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=12;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;}
  for(const tex of [rock,ground,pavement])tex.wrapS=tex.wrapT=T.RepeatWrapping;
  for(const tex of [torchGrid,torchHeight]){tex.colorSpace=T.NoColorSpace;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.NearestFilter;tex.anisotropy=1;}
  torchHeight.minFilter=torchHeight.magFilter=T.LinearFilter;
  finale.configureAtlas(63,41);finale.textures(rock);
  const torchData=torches.map(([x,z,y,r,g,b,e])=>new T.Vector4(x,y,-z,e));
  const field=document.createElement("canvas");field.width=field.height=256;
  pools=new T.CanvasTexture(field);pools.colorSpace=T.SRGBColorSpace;bakePools(field,0);
  const material=(mode,map)=>new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,
   uniforms:{plate:{value:map},fallbackPlate:{value:foliage},jewelBase:{value:jewelBase},rock:{value:rock},ground:{value:ground},pavement:{value:pavement},pools:{value:pools},marketCrop:{value:marketCrop},gladeCrop:{value:gladeCrop},throneCrop:{value:throneCrop},laneCrop:{value:laneCrop},torchGrid:{value:torchGrid},torchHeight:{value:torchHeight},torchData:{value:torchData},cycle:lightState,skyDirection:skyDirection,clock:time,mode:{value:mode},detail:liveQuality,atmosphere,weatherClock,heartStress,marketProgress,heartCollapse,collapseMask:finale.mask,collapsePiece:{value:0}},
   vertexShader:vert,fragmentShader:frag,defaultAttributeValues:{color:[1,1,1],uv:[0,0],uv1:[0,0],windPivot:[0,0,0],windRoot:[0,0,0]}});
  let offset=0;
  while(offset<buf.byteLength){
   const [k,n,c]=new Uint32Array(buf,offset,3);offset+=12;
   const v=new Float32Array(buf,offset,n*6);offset+=n*24;
   const idx=new Uint32Array(buf,offset,c);offset+=4*c;
   if(k===6)continue; // replaced by independently animated, shaped flames
   const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(v,6);
   for(const [name,start] of [["position",0],["color",3]])g.setAttribute(name,new T.InterleavedBufferAttribute(b,3,start));
   let drawIndex=idx;
   const marketFaces=repair.merchant[String(k)]||[],platformFaces=repair.platform[String(k)]||[],removeFaces=[...(repair.removeTorch[String(k)]||[]),...(repair.lanes[String(k)]||[])];
   if(marketFaces.length||platformFaces.length||removeFaces.length){
    const marketSet=new Set(marketFaces),platformSet=new Set(platformFaces),removed=new Set(removeFaces),remain=[],selected=[],platform=[];
    for(let a=0;a<idx.length;a+=3){
     const f=a/3;if(removed.has(f))continue;
     const dst=marketSet.has(f)?selected:platformSet.has(f)?platform:remain;dst.push(idx[a],idx[a+1],idx[a+2]);
    }
    drawIndex=new Uint32Array(remain);
    for(const [faces,mode,label] of [[selected,8,"Original portable market mesh "],[platform,9,"Stone platform during merchant visit "]]){
     if(!faces.length)continue;
     const mg=new T.BufferGeometry();
     mg.setAttribute("position",g.getAttribute("position"));mg.setAttribute("color",g.getAttribute("color"));
     mg.setIndex(new T.BufferAttribute(new Uint32Array(faces),1));mg.computeBoundingSphere();
     const mo=new T.Mesh(mg,material(mode,plate));mo.name=label+k;mo.castShadow=mode===8;merchant.add(mo);
    }
   }
   if(k===4){const capSet=new Set(repair.caps),remaining=[];for(let a=0;a<idx.length;a+=3)if(!capSet.has(a/3))remaining.push(idx[a],idx[a+1],idx[a+2]);drawIndex=new Uint32Array(remaining);}
   g.setIndex(new T.BufferAttribute(drawIndex,1));g.computeBoundingSphere();
   if(k===4){if(windBuf.byteLength!==n*12)throw Error("heart-wind vertex count mismatch");
    const wb=new T.InterleavedBuffer(new Int16Array(windBuf),6);
    g.setAttribute("windPivot",new T.InterleavedBufferAttribute(wb,3,0));
    g.setAttribute("windRoot",new T.InterleavedBufferAttribute(wb,3,3));
   }
   const m=material(k===7?0:k,k===3||k===4||k===5||k===7?foliage:plate),o=new T.Mesh(g,m);
   o.name=["Static stone","Gilded architecture","Ground and lanes","Heart crystal","Living vegetation","Living mineral","Old flame","Wood and trunks"][k];
   if(k===3){crystal=o;live.add(o);finale.attachCrystal(o)}
   else if(k===0||k===1){g.setIndex(new T.BufferAttribute(finale.split(v,drawIndex,m),1));terrain.add(o)}
   else if(k===4||k===5){live.add(o);if(k===4){
      foliageMesh=o;highIndex=g.index;
      // Small leaves are redundant at overview scale. Retain coherent groups
      // of four neighboring triangles with deterministic spacing on low/SW.
      const reduced=[];
      for(let a=0;a<drawIndex.length;a+=12){
        const i=drawIndex[a]*6, h=v[i+1];
        const keep=h>0.8 ? ((a/12)%5===0) : ((a/12)%7===0);
        if(keep)for(let j=a;j<Math.min(a+12,drawIndex.length);j++)reduced.push(drawIndex[j]);
      }
      lowIndex=new T.BufferAttribute(new Uint32Array(reduced),1);
    }}else terrain.add(o);
  }
  finale.finishMask();
  // Spruce tips made from hundreds of thousands of separate narrow
  // leaf facets anchored to true original leader positions.
  {
   const [n,c]=new Uint32Array(tipBuf,0,2);const pos=new Float32Array(tipBuf,8,n*6);
   const wind=new Int16Array(tipBuf,8+n*24,n*6);const ix=new Uint32Array(tipBuf,8+n*36,c);
   const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(pos,6),w=new T.InterleavedBuffer(wind,6);
   g.setAttribute("position",new T.InterleavedBufferAttribute(b,3,0));g.setAttribute("color",new T.InterleavedBufferAttribute(b,3,3));
   g.setAttribute("windPivot",new T.InterleavedBufferAttribute(w,3,0));g.setAttribute("windRoot",new T.InterleavedBufferAttribute(w,3,3));
   tipHigh=new T.BufferAttribute(ix,1);const subset=[];
   for(let a=0;a<ix.length;a+=12)if((a/12)%2===0)for(let j=a;j<a+12;j++)subset.push(ix[j]);
   tipLow=new T.BufferAttribute(new Uint32Array(subset),1);g.setIndex(tipHigh);g.computeBoundingSphere();
   tipMesh=new T.Mesh(g,material(4,foliage));tipMesh.name="Feathered spruce leader tips";live.add(tipMesh);
  }
  // Real low vegetation on the natural ground. It appears only between
  // merchant visits, together with the grass atlas. Wind is shared with
  // the rest of the map, individual roots are anchored to the earth.
  {
   let seed=917281;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
   const pos=[],wind=[],ix=[];
   const palette=[[.038,.096,.011],[.067,.145,.018],[.111,.209,.024],[.187,.289,.040],[.27,.35,.056]];
   function tri(a,b,c,col,root){
    const i=pos.length/6;
    for(const v of [a,b,c]){pos.push(...v,...col);wind.push(...root.map(x=>Math.round(x*512)),Math.round(root[0]*512),0,Math.round(root[2]*512))}
    ix.push(i,i+1,i+2);
   }
   for(let k=0;k<1340;k++){
    const r=Math.sqrt(rand())*3.57,a=rand()*Math.PI*2;
    const x=-17+r*Math.cos(a),z=r*Math.sin(a),y=.012;
    const lush=.65+.35*Math.sin(x*2.3+z*1.6);
    if(rand()>.8+lush*.12)continue;
    const root=[x,y,z],col=palette[Math.floor(rand()*palette.length)];
    const n=3+Math.floor(rand()*4);
    for(let j=0;j<n;j++){
     const u=rand()*6.283185,h=(.075+rand()*.16)*(r>2.3?1.10:.85),w=.018+rand()*.018,dx=Math.cos(u),dz=Math.sin(u),sx=-dz*w,sz=dx*w;
     const a=[x+sx,y,z+sz],b=[x-sx,y,z-sz],c=[x+dx*h*.24+sx*.54,y+h*.58,z+dz*h*.24+sz*.54],d=[x+dx*h*.24-sx*.54,y+h*.58,z+dz*h*.24-sz*.54],e=[x+dx*h*.61,y+h,z+dz*h*.61];
     tri(a,b,c,col,root);tri(b,d,c,col,root);tri(c,d,e,col.map(q=>q*1.13),root);
    }
    if(k%37===0&&r>.6){
     const h=.16+rand()*.075,top=[x,y+h,z],leaf=[.14,.24,.035],flower=k%3===0?[.74,.58,.12]:[.86,.75,.36];
     tri([x-.011,y,z],[x+.011,y,z],top,leaf,root);
     for(let j=0;j<5;j++){
      const a=j*6.283185/5,b=a+.48;
      tri(top,[x+.048*Math.cos(a),y+h+.011,z+.048*Math.sin(a)],[x+.049*Math.cos(b),y+h+.009,z+.049*Math.sin(b)],flower,root);
     }
    }
   }
   const n=pos.length/6,g=new T.BufferGeometry(),b=new T.InterleavedBuffer(new Float32Array(pos),6),w=new T.InterleavedBuffer(new Int16Array(wind),6);
   g.setAttribute("position",new T.InterleavedBufferAttribute(b,3,0));g.setAttribute("color",new T.InterleavedBufferAttribute(b,3,3));
   g.setAttribute("windPivot",new T.InterleavedBufferAttribute(w,3,0));g.setAttribute("windRoot",new T.InterleavedBufferAttribute(w,3,3));
   g.setIndex(new T.BufferAttribute(new Uint32Array(ix),1));g.computeBoundingSphere();
   const meadow=new T.Mesh(g,material(4,foliage));meadow.name="Wind-animated grass and wildflowers";glade.add(meadow);
  }
  // A contact shadow appears only with the visiting merchant.
  {
   const m=new T.MeshBasicMaterial({map:glowTexture(),color:0x15101b,opacity:.38,transparent:true,depthWrite:false});
   const shadow=new T.Mesh(new T.PlaneGeometry(6.5,5.6),m);
   shadow.rotation.x=-Math.PI/2;shadow.position.set(-17,.114,0);shadow.name="Temporary merchant contact shadow";merchant.add(shadow);
  }
 // Restore living ground on the removed north/south lanes. Roots are
 // concentrated within the former paved strip and do not cover crossroads.
 {
  let seed=615773;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  const pos=[],wind=[],ix=[];
  const palette=[[.045,.103,.017],[.078,.155,.024],[.13,.218,.035],[.22,.31,.065],[.31,.38,.09]];
  function tri(a,b,c,col,root){
   const i=pos.length/6;for(const v of [a,b,c]){pos.push(...v,...col);wind.push(...root.map(x=>Math.round(x*512)),Math.round(root[0]*512),0,Math.round(root[2]*512));}ix.push(i,i+1,i+2);
  }
  for(let k=0;k<1450;k++){
   const x=(rand()-.5)*2.75,z=(k%2?1:-1)*(7.62+rand()*12.9);
   if(Math.abs(Math.abs(z)-13.8)<1.20)continue;
   const y=-.012,root=[x,y,z],col=palette[Math.floor(rand()*palette.length)];
   for(let j=0;j<3+Math.floor(rand()*4);j++){
    const a=rand()*6.283185,h=.085+rand()*.20,w=.019+rand()*.021,dx=Math.cos(a),dz=Math.sin(a),sx=-dz*w,sz=dx*w;
    const A=[x+sx,y,z+sz],B=[x-sx,y,z-sz],C=[x+dx*h*.24+sx*.5,y+h*.62,z+dz*h*.24+sz*.5],D=[x+dx*h*.24-sx*.5,y+h*.62,z+dz*h*.24-sz*.5],E=[x+dx*h*.65,y+h,z+dz*h*.65];
    tri(A,B,C,col,root);tri(B,D,C,col,root);tri(C,D,E,col.map(q=>q*1.12),root);
   }
   if(k%18===0){
    const h=.18+rand()*.12,top=[x,y+h,z],flower=k%3===0?[.74,.52,.12]:k%3===1?[.61,.26,.63]:[.80,.78,.43];
    tri([x-.012,y,z],[x+.012,y,z],top,[.14,.24,.035],root);
    for(let j=0;j<5;j++){const a=j*6.283185/5;tri(top,[x+.065*Math.cos(a),y+h+.016,z+.065*Math.sin(a)],[x+.065*Math.cos(a+.5),y+h+.01,z+.065*Math.sin(a+.5)],flower,root);}
   }
  }
  const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(new Float32Array(pos),6),w=new T.InterleavedBuffer(new Int16Array(wind),6);
  g.setAttribute("position",new T.InterleavedBufferAttribute(b,3,0));g.setAttribute("color",new T.InterleavedBufferAttribute(b,3,3));g.setAttribute("windPivot",new T.InterleavedBufferAttribute(w,3,0));g.setAttribute("windRoot",new T.InterleavedBufferAttribute(w,3,3));g.setIndex(new T.BufferAttribute(new Uint32Array(ix),1));g.computeBoundingSphere();
  const meadow=new T.Mesh(g,material(4,foliage));meadow.name="North and south wildflower strips";live.add(meadow);
 }

  {
   const trunks=new T.InstancedMesh(new T.CylinderGeometry(.043,.075,1,8),new T.MeshStandardMaterial({color:0x503c29,roughness:.96}),6);
   const o=new T.Object3D(),places=[[-.56,-17.6,.74],[.51,-19.21,.60],[.43,-10.4,.61],[.53,17.4,.76],[-.53,19.15,.6],[-.30,10.15,.60]];
   places.forEach(([x,z,h],i)=>{o.position.set(x,h*.56,z);o.scale.set(h,h*1.17,h);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);});
   trunks.name="Living grove trunks";prepareHeartActorLighting(trunks);live.add(trunks);
  }
  live.add(ambientLife());
  coreStress=createHeartCoreStress(time);live.add(coreStress.root);merchantMotion=createHeartMerchantMotion();live.add(merchantMotion.root);
  weather=heartAtmosphere(lightState,skyDirection,torchHeight);live.add(weather.root);
  wildlife=heartWildlife(lightState);live.add(wildlife.root);
  live.add(flameLayer(torches.length,false),flameLayer(torches.length,true),...abyssSurge());
  const glow=glowTexture(),pos=[],col=[];
  torches.forEach(([x,y,h,r,g,b,e],i)=>{
    const mat=new T.SpriteMaterial({map:glow,color:new T.Color(1,.48,.12),transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    const sprite=new T.Sprite(mat);sprite.position.set(x,h,-y);sprite.scale.setScalar(.78+Math.sqrt(e)*.10);live.add(sprite);halos.push(sprite);
    for(let j=0;j<5;j++){pos.push(x,h,-y);col.push(1,.34+.13*(j%3),.033)}
  });
  const dust=new T.BufferGeometry();dust.setAttribute("position",new T.Float32BufferAttribute(pos,3));dust.setAttribute("color",new T.Float32BufferAttribute(col,3));
  sparks=new T.Points(dust,new T.PointsMaterial({vertexColors:true,size:.085,map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));sparks.frustumCulled=false;live.add(sparks);
  // Eight physical point lights nearest the camera, no expensive point shadows.
  for(let j=0;j<8;j++){const l=new T.PointLight(0xffa14f,2.1,4.6,2.);l.castShadow=false;live.add(l);localLights.push(l)}
  loaded=true;
 }
 return {
  lightSky:skyLight,
  weather(s,quality,soft){return weather?.update(s,!!s&&live.visible,quality,soft)??""},
  load(){request??=Promise.all([fetch("./heart.bin").then(r=>{if(!r.ok)throw Error("heart.bin "+r.status);return r.arrayBuffer()}),fetch("./heart-wind.bin").then(r=>{if(!r.ok)throw Error("heart-wind.bin "+r.status);return r.arrayBuffer()}),
   fetch("./heart-repair.json").then(r=>{if(!r.ok)throw Error("heart-repair.json "+r.status);return r.json()}),
   fetch("./heart-tips.bin").then(r=>{if(!r.ok)throw Error("heart-tips.bin "+r.status);return r.arrayBuffer()}),...["heart-cycles.webp","heart-foliage.webp","heart-jewel.png","mossy_rock-Diffuse.webp","aerial_grass_rock-Diffuse.webp","cobblestone_floor_08-Diffuse.webp","heart-market-clean.webp","heart-torch-grid.png","heart-torch-height.png","heart-glade.webp","heart-throne-clean.webp","heart-lane-clean.webp"].map(n=>new T.TextureLoader().loadAsync("./"+n))]).then(build).catch(e=>{fail=e;console.error(e)})},
  detach(){terrain.removeFromParent();live.visible=false;bazaar.visible=false;merchant.visible=false;glade.visible=false;wildlife?.update(0,null,false);weather?.update(null,false);coreStress?.update(0,null,false);merchantMotion?.update(0,null,false);marketProgress.value=1;finale.reset()},
  mount(){if(fail)throw fail;if(!loaded)return false;base.add(terrain);return true},
  tick(on,t,s,quality=2,focus=[0,0],soft=false){
   bazaar.visible=!!s;if(s){if(!shop){shop=casino();bazaar.add(shop.root)}const [x,z]=s.ogre;bazaar.position.set(x,.055,z);bazaar.rotation.y=-Math.sign(x)*.34;bazaar.scale.setScalar(on?1.09:.82);shop.update(t,on?s.state:null,quality)}
   live.visible=!!on&&loaded;
   const progress=merchantMotion?.update(t,s,live.visible)??Number(!!s?.merchant);
   marketProgress.value=progress;
   merchant.visible=live.visible&&progress>.02;
   glade.visible=live.visible&&progress<.76;
   if(merchant.visible)for(const child of merchant.children){if(child.name.startsWith("Stone platform")||child.name==="Temporary merchant contact shadow")child.visible=progress>.64;}
   coreStress?.update(t,s?.state,live.visible,quality,soft);
   if(!live.visible){wildlife?.update(t,s,false);return;}
   time.value=t;liveQuality.value=soft?0:quality;wildlife?.update(t,s,true,quality,soft);
   const reduced=soft||quality===0;
   if(foliageMesh&&lastLOD!==reduced){foliageMesh.geometry.setIndex(reduced?lowIndex:highIndex);tipMesh.geometry.setIndex(reduced?tipLow:tipHigh);lastLOD=reduced;}
   
   if(crystal&&s.phase!=="lost"){crystal.visible=true;crystal.position.y=(.11+.069*heartStress.value)*Math.sin((2.4+heartStress.value*1.4)*t);crystal.rotation.y=.027*Math.sin(t*.83)+.035*heartStress.value*Math.sin(t*3.1)}
   finale.update(s.state,quality,soft);
   if(Math.floor(t*12)!==lastPool){lastPool=Math.floor(t*12);bakePools(pools.image,t);pools.needsUpdate=true}
   for(let i=0;i<halos.length;i++){const w=torches[i][6],f=.63+.25*Math.sin(t*7.1+i*2.13)+.10*Math.sin(t*11.6+i);halos[i].material.opacity=.12*f;halos[i].scale.setScalar((.78+Math.sqrt(w)*.10)*(.90+.18*f))}
   const p=sparks.geometry.attributes.position;
   for(let i=0;i<p.count;i++){const [x,y,h]=torches[Math.floor(i/5)],a=(t*.65+i*.173)%1.5; p.setXYZ(i,x+(.07+.29*a)*Math.sin(i*1.7+t*1.3),h+a,-y+(.08+.25*a)*Math.cos(i*2.2+t*1.13))}p.needsUpdate=true
   const nearest=torches.map((a,i)=>[(a[0]-focus[0])**2+(-a[1]-focus[1])**2,i]).sort((a,b)=>a[0]-b[0]);
   localLights.forEach((l,j)=>{const i=nearest[j][1],[x,y,h]=torches[i];l.position.set(x,h,-y);l.visible=quality>0&&!soft;l.intensity=(quality>0?(1.3+Math.max(lightState.value.y,lightState.value.z*.62)*3.2):0.)*(.79+.20*Math.sin(t*7.1+i*2.13)+.09*Math.sin(t*11.6+i));});
  }
 }
}
