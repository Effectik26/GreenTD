// Depth-correct Cycles atlas for authored Heart family scenes. Project from
// the exact Blender camera in world space; the atlas is irradiance detail,
// not a plane. Static architecture and moving actors share the same depth.
import * as T from "./three.js";
import {lightState} from "./dusk.mjs";
import {atmosphere,weatherClock,cloudGLSL} from "./heart-weather.mjs";
import {heartCollapse,emptyCollapseMask} from "./heart-finale.mjs";
import {heartStress} from "./heart-core-v9.mjs";
const cache=new Map(),GRID=128,BX=31.5,BZ=25;
const qa=(...v)=>{if(globalThis.__qaCapture)console.log("HFQA",...v);};
async function binary(url){const r=await fetch(url);if(!r.ok)throw Error("Missing "+url+" ("+r.status+")");return r.arrayBuffer();}
const assetName=spec=>"./heart-v13-"+spec.id.replace(/^heart-/,"");
export function releaseProjectionSource(spec){cache.delete(assetName(spec));}
export function loadProjection(spec){
 const name=assetName(spec);
 if(cache.has(name))return cache.get(name);
 const loader=new T.TextureLoader(),tex=url=>loader.loadAsync(url).then(t=>{
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=12;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;return t;
 });
 const task=Promise.all([import(name+"-meta.mjs").then(m=>m.default),binary(name+".bin"),binary(name+"-wind.bin"),tex(name+".webp"),tex(name+"-clean.webp")]).then(data=>{qa("loaded",name,data[1].byteLength,data[2].byteLength);return data;});
 cache.set(name,task);task.catch(()=>cache.delete(name));return task;
}
const vert=`
 attribute vec3 color,windPivot,windRoot;attribute vec2 padAtlasOffset;
 varying vec2 st;varying vec3 p,pigment,vOriginal;uniform float clock,mode,detail,ortho,centerY,tilt,ratio,collapsePiece;
 void main(){
  vec3 q=position,o=collapsePiece>.5?q:(modelMatrix*vec4(q,1.)).xyz;
  st=.5+vec2((o.x+padAtlasOffset.x)/ortho,((o.y-centerY)*cos(tilt)-(o.z+padAtlasOffset.y)*sin(tilt))/(ortho*ratio));
  pigment=color;vOriginal=q;
  // Portable original Heart assets retain UV in source-local space
  // during travel, deployment and hovering. Lighting stays destination-local.
  if(mode>7.5)st=.5+vec2((q.x-17.)/63.,((q.y-1.28)*cos(.777)-q.z*sin(.777))/41.);
  if(mode>2.5&&mode<3.5)st=.5+vec2(q.x/4.,((q.y-3.87)*cos(.777)-(q.z+.59)*sin(.777))/4.);
  if(mode>3.5&&mode<4.5){
   // Move an entire needle or branch about its actual shared pivot. Small
   // independent rotations avoid the previous wave-like canopy distortion.
   vec3 anchor=windPivot/512.,root=windRoot/512.;
   float seed=fract(sin(dot(root.xz,vec2(127.1,311.7)))*43758.5453);
   float leaf=fract(sin(dot(anchor,vec3(53.8,97.6,19.4)))*17381.513);
   float gust=.55+.30*sin(clock*.72+seed*6.28)+.15*sin(clock*.24+seed*2.8);
   vec2 wind=normalize(vec2(.82+.13*sin(clock*.21),.43+.2*cos(clock*.19)));
   vec3 axis=normalize(vec3(-wind.y,.12,wind.x));
   vec3 d=q-anchor;
   float treeHeight=abs(root.y);
   float bend=treeHeight>.1?clamp(anchor.y/treeHeight,0.,1.2):0.;
   float phase=clock*(2.0+leaf*.7)+seed*6.28+leaf*3.14;
   float theta=(.035+.075*gust)*sin(phase);
   vec3 rotAxis=normalize(axis+vec3(.1,.22*leaf,.12));
   q=anchor+d*cos(theta)+cross(rotAxis,d)*sin(theta)+rotAxis*dot(rotAxis,d)*(1.-cos(theta));
   q.xz+=wind*(.012+.046*gust)*bend*bend;
  }
  p=(modelMatrix*vec4(q,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const frag=`
 varying vec2 st;varying vec3 p,pigment,vOriginal;
 uniform sampler2D plate,softwarePlate,rock,ground,pavement,torchGrid,torchHeight;
 uniform vec4 torchData[96];uniform vec3 cycle,skyDirection;
 uniform float clock,mode,detail,weatherClock,heartStress,softwareBlend,heartCollapse,collapsePiece;uniform sampler2D collapseMask;
 uniform vec4 atmosphere;
 ${cloudGLSL}
 vec3 trip(sampler2D tex,vec3 q,vec3 n,float s){
  vec3 w=pow(abs(n),vec3(4.));w/=max(w.x+w.y+w.z,.001);
  return texture2D(tex,q.yz*s).rgb*w.x+texture2D(tex,q.xz*s).rgb*w.y+texture2D(tex,q.xy*s).rgb*w.z;
 }
 vec2 torchUV(vec3 q){return clamp(.5+q.xz/vec2(63.,50.),0.,1.);}
 float visibilityFrom(vec3 q,vec3 l,vec3 n){
  if(detail<.5)return 1.;
  vec3 start=q+n*.13+vec3(0.,.08,0.);float vis=1.;
  for(int j=1;j<=3;j++){
   vec3 c=mix(start,l,float(j)*.21+.07);
   float h=texture2D(torchHeight,torchUV(c)).r*9.;
   float block=smoothstep(c.y+.14,c.y+.55,h)*smoothstep(.12,.38,h);
   vis=min(vis,1.-.77*block);
  }return vis;
 }
 float skyOcclusion(vec3 q,vec3 n,vec3 L){
  if(detail<.5)return 1.;
  vec3 start=q+n*.16+vec3(0.,.10,0.);float vis=1.;
  for(int k=0;k<4;k++){
   float d=.55*pow(1.82,float(k));
   vec3 v=start+L*d;
   float h=texture2D(torchHeight,torchUV(v)).r*9.;
   float block=smoothstep(v.y+.12,v.y+.68,h)*smoothstep(.16,.42,h);
   vis=min(vis,1.-.58*block);
  }return vis;
 }
 vec3 dynamicSky(vec3 rgb,vec3 n,vec3 p){
  float N=clamp(max(cycle.y,cycle.z*.62),0.,1.),D=clamp(cycle.x,0.,1.),R=cycle.z;
  vec3 L=normalize(skyDirection);float d=max(dot(n,L),0.);
  float shade=skyOcclusion(p,n,L);
  vec3 dayColor=mix(vec3(1.02,1.01,.98),vec3(1.11,.71,.48),D*.72);
  vec3 nightColor=mix(vec3(.112,.205,.38),vec3(.35,.075,.13),R*.76);
  float movingShade=cloudShadow(p.xz,weatherClock);
  float sunlight=(.72+.44*d*shade+.055*max(n.y,0.))*(1.-movingShade*(.22+.07*atmosphere.x))*(1.-atmosphere.y*.24);
  float moonlight=.65+.45*d*shade+.055*max(n.y,0.);
  vec3 illum=mix(dayColor*sunlight,nightColor*moonlight,N);
  // Atlas buckets combine metal trims with stone architecture. Preserve
  // rich gold/magical filigree selectively, not bright limestone/paving.
  float gold=smoothstep(.18,.47,pigment.r-pigment.b)*smoothstep(.10,.36,pigment.g-pigment.b);
  float emissive=(mode>4.5&&mode<5.5)||(mode>2.5&&mode<3.5)?.43:(mode<.5?gold*.46:0.);
  vec3 lit=rgb*illum*mix(vec3(1.),vec3(.93,.83,.90),heartStress*.57);
  return mix(lit,rgb*(.94+.06*N),emissive);
 }
 vec3 torchIllum(vec3 q,vec3 n,vec3 eye){
  vec3 ids=floor(texture2D(torchGrid,torchUV(q)).rgb*255.+.5);vec3 sum=vec3(0.);
  for(int j=0;j<3;j++){
   int id=int(j==0?ids.r:j==1?ids.g:ids.b);vec4 source=torchData[id];
   vec3 d=source.xyz-q;float dist=length(d);if(dist>6.2||source.w<.01)continue;
   vec3 L=d/max(dist,.001);
   float flick=.78+.16*sin(clock*6.7+source.x*2.13-source.z)+.075*sin(clock*10.3-source.z*2.54);
   float direct=max(dot(n,L),0.),power=sqrt(source.w/19.)*flick;
   float falloff=pow(max(0.,1.-dist/6.2),1.9)/(1.+dist*dist*.23),shade=visibilityFrom(q,source.xyz,n);
   float scatter=(.19+.81*direct)*shade;
   float spec=pow(max(0.,dot(normalize(L+eye),n)),22.)*.31*shade;
   sum+=vec3(1.,.46,.135)*power*falloff*(scatter*(vec3(.34)+pigment*.66)+spec);
  }
  return sum*(.36+max(cycle.y,cycle.z*.62)*2.24+cycle.x*.27);
 }
 void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p))),eye=normalize(cameraPosition-p);
  if(dot(n,eye)<0.)n=-n;
  vec3 sun=normalize(skyDirection);float direct=max(0.,dot(n,sun)),hemi=.64+.36*max(n.y,0.);
  vec3 baked=texture2D(plate,clamp(st,0.,1.),.10).rgb;
  // Original Heart uses the full atlas to retain distant leaf density
  // when coherent SW foliage LOD is active. Native always uses clean.
  if(mode<2.5&&softwareBlend>.001)baked=mix(baked,texture2D(softwarePlate,clamp(st,0.,1.),.10).rgb,softwareBlend);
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
  if(mode<2.5){
   vec3 tex=trip(rock,p,n,.47);
   if(mode>1.5){float road=step(pigment.g+.18,pigment.r);tex=mix(trip(ground,p,n,.17),trip(pavement,p,n,.29),road);}
   float contrast=clamp(dot(tex,vec3(.27,.57,.16))*2.8,.64,1.22);
   rgb*=mix(1.,contrast,.16);
   rgb*=.90+.17*direct+.06*hemi;
   float shine=pow(max(0.,dot(reflect(-sun,n),eye)),24.)*.037;
   rgb+=vec3(1.,.76,.49)*shine*(1.-cycle.y*.5);
   float rad=length(p.xz),abyssMask=smoothstep(3.5,4.5,rad)*(1.-smoothstep(7.4,8.1,rad))*(1.-smoothstep(-2.1,.65,p.y));
   rgb+=vec3(.11,.005,.18)*abyssMask*(.76+.24*sin(clock*1.4+p.x*.67+p.z*.82));
   float wet=atmosphere.z*max(0.,n.y);rgb*=1.-.19*wet;
   rgb+=vec3(.75,.87,1.)*pow(max(0.,dot(n,normalize(eye+sun))),18.)*.095*wet;
  }else if(mode>3.5&&mode<4.5){
   float rim=pow(1.-max(dot(n,eye),0.),2.);
   vec3 leaf=pigment*(.66+1.17*direct+.13*hemi)+pigment*vec3(.51,.48,.18)*rim*.31;
   leaf*=mix(vec3(.86,1.10,.72),vec3(1.05,.82,.91),step(pigment.g+.035,pigment.r));
   // Baked light and shadows at each original canopy coordinate, coupled
   // with actual animated facet normals and source pigment.
   rgb=mix(baked,leaf,mode>4.05?.73:.38);
  }else if(mode<5.5){
   float f=pow(1.-max(dot(n,eye),0.),2.2),spec=pow(max(0.,dot(reflect(-sun,n),eye)),34.);
   float phase=sin(clock*2.8+p.y*2.1+p.x*.31+p.z*.48);
   vec3 jewel=min(vec3(1.),pigment*.65)*(.45+.47*direct);
   jewel+=pigment*(.16+.11*phase)+vec3(.65,.46,1.)*f*.25+vec3(1.,.80,.97)*spec*.63;
   if(mode<3.5)jewel=mix(jewel,vec3(.74,.09,.36),.20);
   rgb=mix(baked,jewel,mode<3.5?.60:.40);
  }
  rgb=dynamicSky(rgb,n,p);
  if(mode>7.5){
   float N=clamp(max(cycle.y,cycle.z*.56),0.,1.);
   vec3 key=normalize(vec3(-.39,.63,.66)),moon=normalize(vec3(.78,.46,-.43));
   vec3 paint=sqrt(clamp(baked,0.,1.));
   vec3 bounce=vec3(1.,.82,.63)*(.032+.10*max(0.,dot(n,key)))+vec3(.53,.69,1.)*.07*max(0.,dot(n,moon));
   rgb+=N*paint*bounce*(1.-smoothstep(.30,.70,dot(rgb,vec3(.2126,.7152,.0722))));
  }
  if(mode>2.5&&mode<3.5&&heartStress>.014){
   float y=vOriginal.y-1.83,z=vOriginal.x+.62*(vOriginal.z+.59);
   float wav=.13*sin(y*3.3)+.065*sin(y*11.1),a=abs(z-wav);
   if(y>1.14)a=min(a,abs(z-(-.04+.37*(y-1.20)+.052*sin(y*14.))));
   if(y>2.39)a=min(a,abs(z-(.11-.48*(y-2.45)+.048*sin(y*17.))));
   if(y>3.03)a=min(a,abs(z-(.10+.24*(y-3.04)+.06*sin(y*13.))));
   float width=.015+.023*heartStress,crack=1.-smoothstep(width,width+max(fwidth(a),.015),a),halo=1.-smoothstep(width,.17,a);
   float growth=smoothstep(0.,.24,heartStress)*smoothstep(y-.42,y+.12,heartStress*4.8);
   rgb*=1.-crack*growth*.68;
   rgb+=vec3(1.,.08,.25)*halo*growth*(.20+.43*(.78+.22*sin(clock*(2.1+heartStress*2.3))));
  }
  if(heartStress>.014&&length(p.xz)<8.){
   float edge=1.-smoothstep(2.4,8.0,length(p.xz));
   rgb+=vec3(.18,.017,.057)*heartStress*(.78+.22*sin(clock*(2.1+heartStress*2.3)))*edge;
  }
  float fog=atmosphere.x*smoothstep(13.,21.,max(abs(p.x)*.83,abs(p.z)))*(1.-smoothstep(.12,1.5,p.y))*smoothstep(7.7,10.,length(p.xz))*(.35+.65*cloudShadow(p.xz*2.2,weatherClock*1.4))*.20;
  if(mode<2.5)rgb=mix(rgb,vec3(.57,.63,.60),fog);
  rgb+=torchIllum(p,n,eye);
  vec2 margin=min(st,1.-st);float falloff=mode>2.5&&mode<3.5?1.:smoothstep(.001,.05,min(margin.x,margin.y));
  gl_FragColor=vec4(mix(vec3(.004,.003,.009),max(rgb,vec3(0.)),falloff),1.);
  #include <colorspace_fragment>
 }`;
function dataTexture(data,w,h,filter=T.NearestFilter){const tex=new T.DataTexture(data,w,h,T.RGBAFormat);tex.minFilter=tex.magFilter=filter;tex.generateMipmaps=false;tex.needsUpdate=true;return tex;}
function grids(torchPoints,parts){
 const size=GRID*GRID, heights=new Uint8Array(size),rgba=new Uint8Array(size*4),grid=new Uint8Array(size*4);
 // Dense geometry contributes a single CPU-built height proxy, sampled
 // both by local light occlusion and rain. Bounds match original Heart.
 for(const part of parts){
  const v=part.v;
  for(let i=0;i<v.length;i+=6){
   const [x,y,z]=[v[i],v[i+1],v[i+2]];if(y<.01||Math.abs(x)>=BX||Math.abs(z)>=BZ)continue;
   const X=Math.floor((x/BX*.5+.5)*GRID),Z=Math.floor((z/BZ*.5+.5)*GRID),idx=Z*GRID+X;
   heights[idx]=Math.max(heights[idx],Math.min(255,Math.round(y/9*255)));
  }
 }
 for(let z=0;z<GRID;z++)for(let x=0;x<GRID;x++){
  const i=z*GRID+x,wx=((x+.5)/GRID-.5)*BX*2,wz=((z+.5)/GRID-.5)*BZ*2;
  const near=[95,95,95],dist=[Infinity,Infinity,Infinity];
  for(let j=0;j<torchPoints.length;j++){
   const t=torchPoints[j],d=(t[0]-wx)**2+(t[1]-wz)**2;
   for(let k=0;k<3;k++)if(d<dist[k]){for(let a=2;a>k;a--){near[a]=near[a-1];dist[a]=dist[a-1];}near[k]=j;dist[k]=d;break;}
  }
  grid.set([...near,255],i*4);
  // Close one-cell holes in sampled dense triangles; terrain silhouettes
  // do not spill out to block a whole lane.
  let h=heights[i];
  if(x>0&&x<GRID-1&&z>0&&z<GRID-1)h=Math.max(h,Math.round(Math.min(heights[i-1],heights[i+1],heights[i-GRID],heights[i+GRID])*.94));
  rgba.set([h,h,h,255],i*4);
 }
 return [dataTexture(grid,GRID,GRID),dataTexture(rgba,GRID,GRID,T.LinearFilter)];
}
// Lossless delta/byte-plane packing is a storage optimization only. The
// decoded values are identical to HF13 including modulo signed positions.
function decodeI16(buf,off,count,channels){
 const bytes=new Uint8Array(buf,off,count*2),out=new Int16Array(count),prev=new Int16Array(channels);
 for(let i=0;i<count;i++){const ch=i%channels,u=bytes[i]|bytes[count+i]<<8,d=(u>>>1)^-(u&1);out[i]=prev[ch]=prev[ch]+d;}
 return out;
}
function decodeU32(buf,off,count){
 const bytes=new Uint8Array(buf,off,count*4),out=new Uint32Array(count);let prev=0;
 for(let i=0;i<count;i++){const u=(bytes[i]|bytes[count+i]<<8|bytes[2*count+i]<<16|bytes[3*count+i]<<24)>>>0,d=(u>>>1)^-(u&1);out[i]=prev=(prev+d)>>>0;}
 return out;
}
// Replace only the original closed, six-sided tapered fir cone. Its
// two exact authored Y levels (.88h and 1.10h) distinguish its 20
// triangles from every needle, branch and trunk. New open feather tips
// use tiny individual 3-D facets and the same local wind pivots.
function featherTips(tips,selected,mat,stat,live,foliage){
 const tipMat=mat.clone();tipMat.uniforms={...mat.uniforms,mode:{value:4.1}};
 for(const near of [true,false]){
  const p=[],wind=[],indices=[];
  for(const [key,[x,z,h,r,g,b]] of tips){
   if(selected.has(key)!==near)continue;
   const phase=(Math.sin(x*127.1+z*31.7)*43758.54)%1*Math.PI*2;
   for(let ring=0;ring<6;ring++){
    const yy=h*(.865+ring*.037),w=h*(.081-ring*.0108),rise=h*(.044-ring*.0035);
    const n=ring<3?8:6;
    for(let j=0;j<n;j++){
     const a=j*Math.PI*2/n+ring*2.399+phase,dx=Math.cos(a),dz=Math.sin(a);
     for(let k=0;k<3;k++){
      const t=.18+k*.24,cx=x+dx*w*t,cz=z+dz*w*t,cy=yy+rise*t;
      const l=w*(.62-k*.12),lateral=l*.13,base=p.length/6;
      const v=[
       [cx,cy,cz],[cx+dx*l*.50-dz*lateral,cy+rise*.22,cz+dz*l*.50+dx*lateral],
       [cx+dx*l,cy+rise*.52,cz+dz*l],[cx+dx*l*.50+dz*lateral,cy+rise*.17,cz+dz*l*.50-dx*lateral]
      ];
      const tone=.48+.16*((ring+j+k)%5)/4;
      for(const [vx,vy,vz] of v){
       p.push(vx,vy,vz,r*tone,g*tone,b*tone);
       wind.push(Math.round(cx*512),Math.round(cy*512),Math.round(cz*512),Math.round(x*512),Math.round(h*512),Math.round(z*512));
      }
      indices.push(base,base+1,base+2,base,base+2,base+3);
     }
    }
   }
  }
  if(!indices.length)continue;
  const geo=new T.BufferGeometry(),v=new T.InterleavedBuffer(new Float32Array(p),6),w=new T.InterleavedBuffer(new Int16Array(wind),6);
  geo.setAttribute("position",new T.InterleavedBufferAttribute(v,3,0));geo.setAttribute("color",new T.InterleavedBufferAttribute(v,3,3));
  geo.setAttribute("windPivot",new T.InterleavedBufferAttribute(w,3,0));geo.setAttribute("windRoot",new T.InterleavedBufferAttribute(w,3,3));
  geo.setIndex(new T.BufferAttribute(new Uint32Array(indices),1));geo.computeBoundingSphere();
  const o=new T.Mesh(geo,tipMat);o.name="Feathered spruce leaders";live.add(o);if(!near)foliage.push(o);
 }
}
function makeMeadow(site,mat){
 const [mx,mz]=site;let seed=917281;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const p=[],wind=[],indices=[],palette=[[.038,.096,.011],[.067,.145,.018],[.111,.209,.024],[.187,.289,.040],[.27,.35,.056]];
 function tri(a,b,c,col,root){
  const i=p.length/6;
  for(const v of [a,b,c]){p.push(...v,...col);wind.push(...root.map(x=>Math.round(x*512)),Math.round(root[0]*512),0,Math.round(root[2]*512));}
  indices.push(i,i+1,i+2);
 }
 for(let k=0;k<1000;k++){
  const r=Math.sqrt(rand())*3.22,a=rand()*Math.PI*2,x=mx+r*Math.cos(a),z=mz+r*Math.sin(a),y=.012;
  if(rand()>.82+.12*Math.sin(x*2.3+z*1.6))continue;
  const root=[x,y,z],col=palette[Math.floor(rand()*palette.length)],n=3+Math.floor(rand()*3);
  for(let j=0;j<n;j++){
   const u=rand()*Math.PI*2,h=(.075+rand()*.16)*(r>2.3?1.10:.85),w=.018+rand()*.018,dx=Math.cos(u),dz=Math.sin(u),sx=-dz*w,sz=dx*w;
   const a=[x+sx,y,z+sz],b=[x-sx,y,z-sz],c=[x+dx*h*.24+sx*.54,y+h*.58,z+dz*h*.24+sz*.54],d=[x+dx*h*.24-sx*.54,y+h*.58,z+dz*h*.24-sz*.54],e=[x+dx*h*.61,y+h,z+dz*h*.61];
   tri(a,b,c,col,root);tri(b,d,c,col,root);tri(c,d,e,col.map(q=>q*1.13),root);
  }
  if(k%37===0&&r>.6){
   const h=.16+rand()*.075,top=[x,y+h,z],leaf=[.14,.24,.035],flower=k%3===0?[.74,.58,.12]:[.86,.75,.36];
   tri([x-.011,y,z],[x+.011,y,z],top,leaf,root);
   for(let j=0;j<5;j++){const a=j*Math.PI*2/5,b=a+.48;tri(top,[x+.048*Math.cos(a),y+h+.011,z+.048*Math.sin(a)],[x+.049*Math.cos(b),y+h+.009,z+.049*Math.sin(b)],flower,root);}
  }
 }
 const g=new T.BufferGeometry(),v=new T.InterleavedBuffer(new Float32Array(p),6),w=new T.InterleavedBuffer(new Int16Array(wind),6);
 g.setAttribute("position",new T.InterleavedBufferAttribute(v,3,0));g.setAttribute("color",new T.InterleavedBufferAttribute(v,3,3));
 g.setAttribute("windPivot",new T.InterleavedBufferAttribute(w,3,0));g.setAttribute("windRoot",new T.InterleavedBufferAttribute(w,3,3));g.setIndex(new T.BufferAttribute(new Uint32Array(indices),1));g.computeBoundingSphere();
 const m=mat.clone();m.uniforms={...mat.uniforms,mode:{value:4.2}};
 const meadow=new T.Mesh(g,m);meadow.name="Visiting merchant: living wildflower meadow";return meadow;
}
export function createProjection(data,stat,live,clock,skyDirection,tex,spec=null,finale=null){
 const [meta,buf,windBuf,full,clean]=data;qa("build",spec?.id);
 finale?.configureAtlas(meta.ortho,meta.ortho*meta.height/meta.width,meta.centerY??1.28,meta.tilt??.777);
 if(!(meta.width>0&&meta.height>0&&meta.ortho>0))throw Error("Invalid Cycles atlas camera");
 const parts=[],magic=new DataView(buf).getUint32(0,true),delta=magic===0x34314648,compact=delta||magic===0x33314648;
 let off=compact?4:0;
 const windValues=new Int16Array(windBuf);
 while(off<buf.byteLength){
  const [k,n,c]=new Uint32Array(buf,off,3);off+=12;
  if(![0,2,4,5].includes(k)||off+n*(compact?9:24)+c*4>buf.byteLength)throw Error("Corrupt Heart mesh kind "+k);
  let v;
  if(compact){
   const pos=delta?decodeI16(buf,off,n*3,3):new Int16Array(buf,off,n*3);off+=n*6;
   const color=new Uint8Array(buf,off,n*3);off+=n*3;
   off=(off+3)&~3;
   v=new Float32Array(n*6);
   for(let i=0;i<n;i++){const a=i*3,b=i*6;v[b]=pos[a]/512;v[b+1]=pos[a+1]/512;v[b+2]=pos[a+2]/512;v[b+3]=color[a]/255;v[b+4]=color[a+1]/255;v[b+5]=color[a+2]/255;}
  }else{v=new Float32Array(buf,off,n*6);off+=n*24;}
  const idx=delta?decodeU32(buf,off,c):new Uint32Array(buf,off,c);off+=c*4;
  if(n&&c)parts.push({k,n,c,v,idx});
 }
 qa("decoded",parts.length);
 const torchPoints=(meta.torches??[]).slice(0,95);
 const [torchGrid,height]=grids(torchPoints,parts);qa("grids");
 const torchData=Array.from({length:96},(_,i)=>{const t=torchPoints[i];return t?new T.Vector4(t[0],t[2],t[1],t[3]??19):new T.Vector4(999,999,999,0);});
 const detail={value:2},softwareBlend={value:0},foliage=[],roots=new Map();
 const routeDistance=(x,z)=>{let best=Infinity;for(const path of spec?.roads??spec?.paths??[]){for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz,q=T.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/Math.max(1e-8,l),0,1);best=Math.min(best,Math.hypot(x-a[0]-q*dx,z-a[1]-q*dz));}}return best;};
 // New sockets use precisely the original authored stone/gold mesh and
 // its Cycles texture coordinates. Destination position is still used for
 // sky, torch bounce, depth, normals and atmosphere. One batched draw.
 const extraPads=spec?.bakedPads?spec.pads.flatMap(row=>row.slice(spec.bakedPads)):[];
 function copySockets(part,material){
  if(!extraPads.length)return 0;
  const [sx,sz]=spec.pads[0][0],{v,idx,n}=part;
  const selected=new Uint8Array(n),map=new Map(),vertices=[],indices=[];
  for(let i=0;i<n;i++){const a=i*6;selected[i]=Math.hypot(v[a]-sx,v[a+2]-sz)<.98&&v[a+1]>=-.01&&v[a+1]<=.39;}
  for(let a=0;a<idx.length;a+=3){
   if(!selected[idx[a]]||!selected[idx[a+1]]||!selected[idx[a+2]])continue;
   for(let j=0;j<3;j++){const i=idx[a+j];if(!map.has(i)){map.set(i,vertices.length);vertices.push(i);}indices.push(map.get(i));}
  }
  if(vertices.length!==600||indices.length!==3372)throw Error("Invalid authored construction socket "+vertices.length+"/"+indices.length);
  const pos=new Float32Array(vertices.length*extraPads.length*3),color=new Float32Array(pos.length),offset=new Float32Array(vertices.length*extraPads.length*2),all=new Uint32Array(indices.length*extraPads.length);
  for(let q=0;q<extraPads.length;q++){const [x,z]=extraPads[q],dx=x-sx,dz=z-sz,base=q*vertices.length;
   for(let j=0;j<vertices.length;j++){const a=vertices[j]*6,b=(base+j)*3,c=(base+j)*2;pos[b]=v[a]+dx;pos[b+1]=v[a+1];pos[b+2]=v[a+2]+dz;color[b]=v[a+3];color[b+1]=v[a+4];color[b+2]=v[a+5];offset[c]=-dx;offset[c+1]=-dz;}
   for(let j=0;j<indices.length;j++)all[q*indices.length+j]=indices[j]+base;
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("color",new T.BufferAttribute(color,3));g.setAttribute("padAtlasOffset",new T.BufferAttribute(offset,2));g.setIndex(new T.BufferAttribute(all,1));g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name="Additional authored construction sockets";mesh.userData.padCount=extraPads.length;stat.add(mesh);
  qa("added authored sockets",extraPads.length,all.length/3);return all.length/3;
 }
 let tris=0;
 for(const {k,n,c,v,idx} of parts){
  tris+=c/3;
  const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(v,6);
  g.setAttribute("position",new T.InterleavedBufferAttribute(b,3,0));g.setAttribute("color",new T.InterleavedBufferAttribute(b,3,3));
  g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
  if(k===4){
   if(windBuf.byteLength!==n*12)throw Error("Heart family wind vertex count mismatch");
   const vals=windValues,wb=new T.InterleavedBuffer(vals,6);
   g.setAttribute("windPivot",new T.InterleavedBufferAttribute(wb,3,0));g.setAttribute("windRoot",new T.InterleavedBufferAttribute(wb,3,3));
   for(let i=0;i<n;i+=3){
    let x=vals[i*6+3]/512,z=vals[i*6+5]/512,h=Math.abs(vals[i*6+4]/512);
    if(h<1.25)continue;
    const key=vals[i*6+3]+","+vals[i*6+5];
    if(!roots.has(key)||roots.get(key)[2]<h)roots.set(key,[x,z,h]);
   }
  }
  const m=new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,uniforms:{
   plate:{value:k===4?full:clean},softwarePlate:{value:full},softwareBlend,rock:{value:tex[3]},ground:{value:tex[0]},pavement:{value:tex[2]},
   torchGrid:{value:torchGrid},torchHeight:{value:height},torchData:{value:torchData},
   cycle:lightState,skyDirection,clock,mode:{value:k},detail,atmosphere,weatherClock,heartStress,heartCollapse,collapseMask:finale?.mask??{value:emptyCollapseMask},collapsePiece:{value:0},
   ortho:{value:meta.ortho},centerY:{value:meta.centerY??1.28},tilt:{value:meta.tilt??.777},ratio:{value:meta.height/meta.width}
  },vertexShader:vert,fragmentShader:frag,defaultAttributeValues:{color:[1,1,1],uv:[0,0],uv1:[0,0],windPivot:[0,0,0],windRoot:[0,0,0],padAtlasOffset:[0,0]}});
  if(k===0){tris+=copySockets({v,idx,n},m);if(finale)g.setIndex(new T.BufferAttribute(finale.split(v,idx,m),1));}
  const o=new T.Mesh(g,m);o.name=["Cycles architecture","", "Cycles terrain and lanes","","Live authored canopy","Faceted authored amethyst"][k];
  // True depth for every surface. Static shadows remain stable in the SW
  // cache; native renderer updates animated canopy and crystal lighting.
  if(k===4){
   // The software renderer retains complete distant geometry in its
   // depth cache; the near playfield is still animated at full resolution.
   // Native GPU renders all foliage as a living layer. Split only indexed
   // triangles (never cut a branch mesh or duplicate vertices).
   const vals=windValues,cone=new Uint8Array(n),tips=new Map();
   for(let i=0;i<n;i++){
    const a=i*6,h=vals[a+4]/512;if(h<=1.)continue;
    const y=v[a+1];if(Math.min(Math.abs(y-.88*h),Math.abs(y-1.1*h))>=.003)continue;
    if(Math.hypot(v[a]-vals[a+3]/512,v[a+2]-vals[a+5]/512)<=h*.044+.002)cone[i]=1;
   }
   const rank=[...roots].map(([key,[x,z,h]])=>[key,Math.min(routeDistance(x,z),Math.abs(Math.hypot(x,z)-8.5))+.12*Math.hypot(x,z)]);
   rank.sort((a,b)=>a[1]-b[1]);
   const selected=new Set(rank.slice(0,18+(spec?.paths?.length??1)*4).map(a=>a[0]));
   const split=new Uint32Array(idx.length);let nearN=0,farN=idx.length;
   // Grass tufts are a rooted animated mesh; clear low foliage only beneath
   // the new footprint, leaving the original trees/rock walls and all lanes.
   // Memoizing by root avoids scanning sockets for each triangle.
   const rootClear=new Map();
   const underSocket=(a,key)=>{if(!extraPads.length||Math.abs(vals[a+4]/512)>=1.25)return false;
    if(rootClear.has(key))return rootClear.get(key);
    const x=vals[a+3]/512,z=vals[a+5]/512,clear=extraPads.some(p=>Math.hypot(x-p[0],z-p[1])<1.15);
    rootClear.set(key,clear);return clear;
   };
   for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*6,key=vals[a+3]+","+vals[a+5],isNear=selected.has(key);
    if(underSocket(a,key))continue;
    if(cone[idx[i]]&&cone[idx[i+1]]&&cone[idx[i+2]]){
     if(!tips.has(key))tips.set(key,[vals[a+3]/512,vals[a+5]/512,vals[a+4]/512,v[a+3],v[a+4],v[a+5]]);
     continue;
    }
    if(isNear){split[nearN++]=idx[i];split[nearN++]=idx[i+1];split[nearN++]=idx[i+2];}
    else{farN-=3;split[farN]=idx[i];split[farN+1]=idx[i+1];split[farN+2]=idx[i+2];}
   }
   const near=split.subarray(0,nearN),far=split.subarray(farN);
   featherTips(tips,selected,m,stat,live,foliage);
   if(near.length){g.setIndex(new T.BufferAttribute(near,1));live.add(o);}
   if(far.length){
    const fg=new T.BufferGeometry();
    for(const key of ["position","color","windPivot","windRoot"])fg.setAttribute(key,g.getAttribute(key));
    fg.setIndex(new T.BufferAttribute(far,1));fg.boundingSphere=g.boundingSphere;
    const distant=new T.Mesh(fg,m);distant.name="Distant living canopy";
    // Full geometry is retained for native GPUs. In software, preserve
    // complete large trunk/branch faces and coherent groups of small
    // needle triangles at distant overview scale as in the original map.
    const reduced=[];
    for(let a=0;a<far.length;a+=12){
     let keep=(a/12)%5<2;
     if(!keep){const v0=far[a]*6;for(let j=a+1;j<Math.min(a+12,far.length);j++)if(Math.abs(v[far[j]*6+1]-v[v0+1])>.45){keep=true;break;}}
     if(keep)for(let j=a;j<Math.min(a+12,far.length);j++)reduced.push(far[j]);
    }
    distant.userData.highIndex=fg.index;distant.userData.lowIndex=new T.BufferAttribute(new Uint32Array(reduced),1);
    live.add(distant);foliage.push(distant);
   }
  }else if(k===5)live.add(o);else stat.add(o);
 }
 qa("geometry ready",tris);
 const trees=(meta.treePositions??meta.trees??Array.from(roots.values())).filter(t=>t[2]>1.25);
 const template=stat.children.find(o=>o.material?.isShaderMaterial)?.material;let lastTier;
 return {meta,torchPoints,trees,height,detail,foliage,triangles:tris,
  makeMerchantMeadow(site){return makeMeadow(site,template);},
  decoratePortable(group,mode,atlas){
   if(!template||!group||!atlas)return;
   const m=template.clone();m.uniforms={...template.uniforms,plate:{value:atlas},mode:{value:mode}};
   group.traverse(o=>{if(o.isMesh)o.material=m;});
  },
  update(soft,q){
   const reduced=soft||q===0;detail.value=soft?0:q;softwareBlend.value=reduced?.56:0;
   const tier=soft+"-"+q;if(lastTier!==tier){qa("render tier",tier,foliage.map(x=>[x.userData.highIndex?.count??x.geometry.index.count,x.userData.lowIndex?.count??x.geometry.index.count]));lastTier=tier;}
   for(const tree of foliage){
    const target=soft?stat:live;if(tree.parent!==target)target.add(tree);
    const index=reduced?tree.userData.lowIndex:tree.userData.highIndex;
    if(index&&tree.geometry.index!==index)tree.geometry.setIndex(index);
   }
  }};
}
