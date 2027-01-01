// Heart-family Cycles stage. Each arena has its own authored photographic
// lighting atlas bound to real mesh geometry, shared living actor systems.
// This is presentation only. Host routes and shop positions come from layout.
import * as T from "./three.js";
import {GLTFLoader} from "./GLTFLoader.js";
import {lightState} from "./dusk.mjs";
import {skyTime} from "./sky.mjs";
import {casino} from "./casino.mjs";
import {heartAtmosphere,weatherAt,atmosphere,weatherClock,cloudGLSL} from "./heart-weather.mjs";
import {createHeartFinale} from "./heart-finale.mjs";
import {heartStress,createHeartCoreStress} from "./heart-core-v9.mjs";
import {createHeartMerchantMotion} from "./heart-merchant-v9.mjs";
import {heartWildlife} from "./heart-wildlife.mjs";
import {prepareHeartActorLighting} from "./heart-actor-light.mjs";
import {loadProjection,createProjection,releaseProjectionSource} from "./heart-family-projection.mjs";

const TAU=Math.PI*2,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const C=hex=>new T.Color(hex);
const themes={
 amber:{grass:0xc4ba87,forest:0x839345,stone:0xa89c92,road:0xc3a289,rock:0xb9aab0,foliage:0xadb678,crystal:0xe4a9ff,gate:0xffbd54},
 emerald:{grass:0xb1ce91,forest:0x5e895a,stone:0x9caba2,road:0xb2b1a2,rock:0xabb8ab,foliage:0x94bc9a,crystal:0xcb9fff,gate:0x46e3ba},
 amethyst:{grass:0xb8c5a0,forest:0x657b62,stone:0xa09baf,road:0xbaabb6,rock:0xb2adba,foliage:0xacb69a,crystal:0xd8a3ff,gate:0xd09eff}
};
const laneColors=[0x6aaeff,0xf77e62,0x78eca2,0xc990ff];
let assetJob;
function textures(){
 const l=new T.TextureLoader();
 const names=["aerial_grass_rock-Diffuse","forest_ground_04-Diffuse","cobblestone_floor_08-Diffuse","mossy_rock-Diffuse",
  "aerial_grass_rock-nor_gl","cobblestone_floor_08-nor_gl","mossy_rock-nor_gl"];
 return Promise.all([...names.map(n=>l.loadAsync(n+".webp").then(t=>{
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=n.includes("Diffuse")?T.SRGBColorSpace:T.NoColorSpace;return t;
 })),...["heart-cycles.webp","heart-jewel.png"].map(n=>l.loadAsync(n).then(t=>{t.anisotropy=12;t.colorSpace=T.SRGBColorSpace;return t;}))]);
}
function assets(){return assetJob??=Promise.all([new GLTFLoader().loadAsync("./heart-family-kit.glb").then(g=>g.scene).catch(e=>{
 console.warn("Heart family kit unavailable; using original-style procedural fallback",e);return new T.Group();
}),textures()]);}
function distSegment(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],q=clamp(((x-a[0])*dx+(z-a[1])*dz)/Math.max(1e-8,dx*dx+dz*dz),0,1);
 return Math.hypot(x-a[0]-q*dx,z-a[1]-q*dz);
}
function length(path){let n=0;for(let i=1;i<path.length;i++)n+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);return n;}
function pathAt(p,d){
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<1e-6)continue;
 if(d<=l||i===p.length-1){const t=clamp(d/l,0,1);return [a[0]+t*dx,a[1]+t*dz,dx/l,dz/l];}d-=l;}
 return [0,0,0,1];
}
function rng(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);}
function mesh(g,m,x=0,y=0,z=0){const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a;}
function cylinder(r1,r2,h,n=24){return new T.CylinderGeometry(r1,r2,h,n);}
function ring(r,t,material,n=48){const m=mesh(new T.TorusGeometry(r,t,6,n),material);m.rotation.x=-Math.PI/2;return m;}
function localLightTexture(bounds,torches){
 const [bx,bz]=bounds,c=document.createElement("canvas");c.width=c.height=256;const ctx=c.getContext("2d");ctx.fillStyle="#000";ctx.fillRect(0,0,256,256);
 ctx.globalCompositeOperation="lighter";
 for(const p of torches){const x=(p[0]/(bx*2)+.5)*256,y=(.5-p[1]/(bz*2))*256,r=5.1*256/(bx*2),g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,"rgba(255,194,112,.92)");g.addColorStop(.27,"rgba(255,150,65,.65)");g.addColorStop(.62,"rgba(255,105,26,.18)");g.addColorStop(1,"rgba(255,75,8,0)");
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;return t;
}
// Keep torch bounce shader-local; no giant shader variant when a torch enters
// the frame. A handful of fixed-topology real point lights serve living actors.
function stageLit(mat,uniforms,wind=false){
 if(!mat?.isMeshStandardMaterial)return mat;
 const original=mat.onBeforeCompile,key=mat.customProgramCacheKey.call(mat);
 mat.onBeforeCompile=function(s,r){
  original.call(this,s,r);
  Object.assign(s.uniforms,uniforms);
  s.vertexShader="varying vec3 hfWorld;uniform float hfTime;\n"+s.vertexShader.replace("#include <project_vertex>",`
    vec4 hfP=vec4(transformed,1.);
    #ifdef USE_INSTANCING
    hfP=instanceMatrix*hfP;
    #endif
    hfWorld=(modelMatrix*hfP).xyz;
    ${wind?`float h=max(0.,position.y);vec2 seed=hfWorld.xz-position.xz;
     transformed.x+=.014*h*h*(.62*sin(hfTime*1.9+seed.x*.71+seed.y*.63)+.38*sin(hfTime*3.15+position.z*2.+seed.x));
     transformed.z+=.009*h*h*sin(hfTime*2.2+seed.y*.73+position.x*2.6);`:""}
    #include <project_vertex>`);
  s.fragmentShader="varying vec3 hfWorld;uniform sampler2D hfTorches;uniform vec2 hfBounds;uniform float hfTime;uniform vec4 hfAtm;uniform float hfWeather;uniform vec3 hfCycle;\n"+cloudGLSL+s.fragmentShader.replace("#include <opaque_fragment>",`
    float hfNight=clamp(max(hfCycle.y,hfCycle.z*.62),0.,1.);
    float hfCloud=cloudShadow(hfWorld.xz,hfWeather);
    vec3 hfTorch=texture2D(hfTorches,clamp(hfWorld.xz/(2.*hfBounds)+.5,0.,1.)).rgb;
    float hfFlick=.89+.07*sin(hfTime*6.2+hfWorld.x*1.4+hfWorld.z)+.04*sin(hfTime*10.7-hfWorld.z);
    float hfTop=.55+.45*abs(normal.y);
    vec3 hfAmbient=sqrt(clamp(diffuseColor.rgb,0.,1.))*(.11+.065*hfTop)*vec3(.74,.84,1.);
    outgoingLight*=1.-(1.-hfNight)*(.14*hfCloud+.10*hfAtm.y);
    outgoingLight+=hfAmbient*(.58+.72*hfNight);
    outgoingLight+=sqrt(clamp(diffuseColor.rgb,0.,1.))*vec3(.07,.064,.057)*(1.-hfNight);
    outgoingLight+=hfTorch*sqrt(clamp(diffuseColor.rgb,0.,1.))*(.38+.64*hfNight)*hfFlick*hfTop;
    #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>key+"/hf-static-v1-"+Number(wind);mat.needsUpdate=true;return mat;
}
function cloneKit(source,name,uniforms,wind=false){
 let src=source.getObjectByName(name);
 if(!src){const n=source.children.map(o=>o.name).find(n=>n.toLowerCase()===name.toLowerCase());if(n)src=source.getObjectByName(n);}
 if(!src)return null;
 const c=src.clone(true),materials=new Map();
 c.name=name;
 c.traverse(o=>{if(!o.isMesh)return;const copy=m=>{if(!materials.has(m)){const a=m.clone();stageLit(a,uniforms,wind);materials.set(m,a);}return materials.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);o.castShadow=o.receiveShadow=true;});
 c.updateMatrixWorld(true);return c;
}
function simpleAbyss(root,clock){
 const g=new T.RingGeometry(4.165,7.43,144,14);g.rotateX(-Math.PI/2);g.translate(0,-3.12,0);
 const mat=new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,uniforms:{clock,heartStress},vertexShader:`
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
 const mistM=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{clock},vertexShader:`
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
 const bubbleM=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{clock},vertexShader:`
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
 root.add(mesh,mist,bubbles);
}
function flameLayer(torches,core,clock){
 // 3-D curved tapered gas volume, not a camera-facing sprite. Each torch
 // has independent phases; the shell is transparent and the core is hot.
 const g=new T.CylinderGeometry(.018,1,1,10,7,true);
 g.translate(0,.5,0);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending,
  uniforms:{clock,core:{value:core?1.:0.}},vertexShader:`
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
 const mesh=new T.InstancedMesh(g,mat,torches.length),o=new T.Object3D();
 torches.forEach(([x,z,h,e=19],i)=>{
  const w=Math.sqrt(e/19);
  o.position.set(x,h-.18*w,z);o.scale.set(w*(core?.16:.29),w*(core?.55:.91),w*(core?.16:.29));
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
function flameInstances(root,torches,clock){
 const shell=flameLayer(torches,false,clock),core=flameLayer(torches,true,clock);shell.name="Shaped torch gas";core.name="White hot torch cores";root.add(shell,core);
 const glow=glowTexture();
 const mat=new T.SpriteMaterial({map:glow,color:new T.Color(1,.48,.12),transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 for(const [x,z,h,e=19] of torches){const sprite=new T.Sprite(mat);sprite.position.set(x,h,z);sprite.scale.setScalar(.78+Math.sqrt(e)*.10);root.add(sprite);}
 const sg=new T.BufferGeometry(),v=[],phase=[];torches.forEach(([x,z,y],i)=>{for(let j=0;j<4;j++){v.push(x,y,z);phase.push((i*.47+j*.19)%1)}});
 sg.setAttribute("position",new T.Float32BufferAttribute(v,3));sg.setAttribute("phase",new T.Float32BufferAttribute(phase,1));
 const sm=new T.ShaderMaterial({transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},vertexShader:`uniform float clock;attribute float phase;varying float alpha;void main(){float a=fract(clock*.56+phase);vec3 p=position;p.y+=a*1.1;p.x+=.23*a*sin(phase*57.+clock);p.z+=.23*a*cos(phase*71.+clock);alpha=sin(a*3.14159);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=2.+a;}`,fragmentShader:`varying float alpha;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(1.,.54,.09,alpha*exp(-dot(q,q)*16.));#include <colorspace_fragment>}`.replace(";#include",";\n#include")});
 const sparks=new T.Points(sg,sm);sparks.frustumCulled=false;root.add(sparks);
}
function build(spec,kit,tex,projectionData){
 const theme=themes[spec.theme]??themes.amethyst, [bx,bz]=spec.bounds,rand=rng(spec.seed??83920);
 const stat=new T.Group(),live=new T.Group();stat.name=spec.name+" — landscape";live.name=spec.name+" — life";
 const clock={value:0},skyDir={value:new T.Vector3(-.6,.82,-.32).normalize()};
 const pads=spec.pads.flat(),gates=spec.paths.map(p=>p[0]),shopSites=[spec.ogre,spec.merchant];
 const roads=spec.roads??spec.paths,actualTrees=projectionData[0].trees??projectionData[0].treePositions??[];
 const finale=createHeartFinale(live,spec.bridgeAngles);
 const projection=createProjection(projectionData,stat,live,clock,skyDir,tex,spec,finale);
 const heights=projection.height.image,groundClear=(x,z)=>{
  const X=clamp(Math.round((.5+x/63)*heights.width-.5),0,heights.width-1),Z=clamp(Math.round((.5+z/50)*heights.height-.5),0,heights.height-1);
  const h=heights.data[(Z*heights.width+X)*4]/255*9;return 2.2-3.2*Math.max(0,h-.3);
 };
 const roadDistance=(x,z)=>{let d=Infinity;for(const path of roads)for(let i=1;i<path.length;i++)d=Math.min(d,distSegment(x,z,path[i-1],path[i]));return d;};
 const travelClear=(x,z)=>Math.min(bx-Math.abs(x),bz-Math.abs(z),Math.hypot(x,z)-7.8,roadDistance(x,z)-1.05,...pads.map(p=>Math.hypot(x-p[0],z-p[1])-.95),...gates.map(p=>Math.hypot(x-p[0],z-p[1])-3.3),Math.hypot(x-spec.ogre[0],z-spec.ogre[1])-3.5,groundClear(x,z),...actualTrees.map(([tx,tz,h])=>Math.hypot(x-tx,z-tz)-(.65+.16*h)));
 let cartRotation=0,cartPath=[],cartBest=-Infinity;
 for(let i=0;i<48;i++){
  const angle=i*TAU/48,c=Math.cos(angle),s=Math.sin(angle),row=[];
  let score=0;
  for(let j=0;j<=10;j++){const t=j/10,X=-8.2+4.03*t,Z=-7+5.84*t+1.4*Math.sin(Math.PI*t),x=spec.merchant[0]+X*c+Z*s,z=spec.merchant[1]-X*s+Z*c;
   row.push([x,z]);score+=clamp(travelClear(x,z),-4,2.2);
  }
  if(score>cartBest){cartBest=score;cartRotation=angle;cartPath=row;}
 }
 const cartDist=(x,z)=>{let d=Infinity;for(let i=1;i<cartPath.length;i++)d=Math.min(d,distSegment(x,z,cartPath[i-1],cartPath[i]));return d;};
 const clear=(x,z,margin=.4)=>Math.hypot(x,z)>7.6+margin&&roadDistance(x,z)>1.06+margin&&cartDist(x,z)>1.25+margin&&pads.every(p=>Math.hypot(x-p[0],z-p[1])>.97+margin)&&gates.every(p=>Math.hypot(x-p[0],z-p[1])>3.65+margin)&&shopSites.every(p=>Math.hypot(x-p[0],z-p[1])>3.45+margin);
 const torchPoints=projection.torchPoints;
 const groves=projection.trees.map(([x,z,h])=>[x,z,h/2.9]);
 const torchTex=localLightTexture(spec.bounds,torchPoints);
 const uniforms={hfTime:clock,hfTorches:{value:torchTex},hfBounds:{value:new T.Vector2(bx,bz)},hfAtm:atmosphere,hfWeather:weatherClock,hfCycle:lightState};
 const mat=(hex,map=null,norm=null,metal=.0,rough=.88,vertexColors=false,emissive=null)=>stageLit(new T.MeshStandardMaterial({color:hex,map,normalMap:norm,normalScale:new T.Vector2(.55,.55),roughness:rough,metalness:metal,vertexColors,emissive:emissive??0,emissiveIntensity:emissive?.7:0,side:T.DoubleSide}),uniforms);
 const stone=mat(theme.stone,tex[3],tex[6],.05,.78);
 const crystalMat=mat(0xae43ef,null,null,.3,.28,false,0x7622a6);
 simpleAbyss(live,clock,theme);
 const gem=cloneKit(kit,"Crystal",uniforms);
 if(gem)projection.decoratePortable(gem,3,tex[8]);
 let crystal=gem;
 if(!crystal){crystal=mesh(new T.OctahedronGeometry(1.04),crystalMat,0,3.62,-.58);crystal.scale.y=1.57;}
 live.add(crystal);finale.attachCrystal(crystal);finale.finishMask();finale.textures(tex[3]);const crystalY=crystal.position.y,crystalYaw=crystal.rotation.y;prepareHeartActorLighting(crystal,false,true,.60);
 const fractured=new Set();crystal.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m?.isMeshStandardMaterial||fractured.has(m))continue;fractured.add(m);const old=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.onBeforeCompile=function(s,r){old.call(this,s,r);s.uniforms.hfCoreStress=heartStress;s.fragmentShader="uniform float hfCoreStress;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
   if(hfCoreStress>.002){
    float u=hfWorld.x*4.7+hfWorld.z*3.1+sin(hfWorld.y*4.)*.53;
    float fracture=1.-smoothstep(.025,.09,abs(fract(u)-.5));
    float branch=1.-smoothstep(.018,.071,abs(fract(u+hfWorld.y*2.1)-.5));
    float reveal=smoothstep(.21,.8,hfCoreStress+sin(hfWorld.y*2.7)*.22);
    outgoingLight=mix(outgoingLight,vec3(.18,.006,.065),fracture*reveal*.62);
    outgoingLight+=vec3(1.2,.12,.46)*(fracture+branch*.42)*reveal*hfCoreStress*(.62+.38*sin(hfTime*4.6+hfWorld.y));
   }
   #include <opaque_fragment>`);};m.customProgramCacheKey=()=>key+"/heart-fracture";m.needsUpdate=true;
 }});
 flameInstances(live,torchPoints,clock);
 // Casino plaza belongs to its new field; the dealer reads the committed
 // decisions from the original state. Only a visual family marker is passed.
 const plaza=(x,z,y=.02)=>{const o=mesh(cylinder(3.36,3.4,.11,40),stone,x,y,z);return o;};
 const shop=casino();shop.root.position.set(spec.ogre[0],.055,spec.ogre[1]);shop.root.rotation.y=-Math.sign(spec.ogre[0])*.24;shop.root.scale.setScalar(1.04);
 live.add(shop.root);
 const meadow=projection.makeMerchantMeadow(spec.merchant);live.add(meadow);
 const shopMarket=new T.Group();shopMarket.name="Market visiting stall";shopMarket.position.set(spec.merchant[0],0,spec.merchant[1]);live.add(shopMarket);
 const marketPla=plaza(0,0);shopMarket.add(marketPla);
 const stand=cloneKit(kit,"Market",uniforms)??new T.Group();
 if(stand.children.length)projection.decoratePortable(stand,8,tex[7]);
 if(!stand.children.length){const fabric=mat(0xa42f64,null,null,.05,.62),frame=mat(0x6f422d);
 for(const d of [-1,1])for(const e of [-1,1])stand.add(mesh(new T.CylinderGeometry(.08,.10,2.75,8),frame,d*1.26,1.375,e*1.1));
 stand.add(mesh(new T.ConeGeometry(2.15,.92,8),fabric,0,2.98,0));stand.add(mesh(new T.BoxGeometry(2.35,.78,.59),frame,0,.81,1.05));}
 shopMarket.add(stand);prepareHeartActorLighting(stand,true);
 const merchantMotion=createHeartMerchantMotion(),caravanPivot=new T.Group();caravanPivot.position.set(spec.merchant[0],0,spec.merchant[1]);
 caravanPivot.rotation.y=cartRotation;
 merchantMotion.root.position.set(17,0,0);caravanPivot.add(merchantMotion.root);live.add(caravanPivot);
 const core=createHeartCoreStress(clock);live.add(core.root);
 // Every field gets a local meadow and weather extents instead of reusing
 // animals in the old locations. Choose verified open meadow centers.
 const shelter=[];for(let j=0;j<1800&&shelter.length<8;j++){
  const x=(rand()*2-1)*bx*.89,z=(rand()*2-1)*bz*.89;
  if(!clear(x,z,1.32)||groundClear(x,z)<1.25||Math.hypot(x/bx,z/bz)>.83||groves.some(p=>Math.hypot(x-p[0],z-p[1])<1.05*p[2])||shelter.some(p=>Math.hypot(x-p[0],z-p[1])<2.05))continue;
  shelter.push([x,z]);
 }
 // Rain and rays follow the actual geometry and original tree locations.
 const weather=heartAtmosphere(lightState,skyDir,projection.height,{bounds:spec.bounds,treePositions:groves});live.add(weather.root);
 const wildlife=heartWildlife(lightState,{centers:shelter,leafCenters:groves.filter((_,i)=>i%Math.max(1,Math.floor(groves.length/8))===0).slice(0,8).map(([x,z,s])=>[x,z,2.7*s]),orbit:Math.min(bx,bz)*.87});
 live.add(wildlife.root);
 // Fixed light topology during an active family arena. Nearest lamps light
 // actors only; all terrain uses the deterministic atlas bounce.
 const localLights=[];
 for(let i=0;i<6;i++){const l=new T.PointLight(0xffa553,0,5.1,2);l.castShadow=false;live.add(l);localLights.push(l);}
 stat.userData={map:spec.id,pads:pads.length,bridges:spec.bridgeAngles.length,gateCount:gates.length,torchCount:torchPoints.length};
 live.userData={map:spec.id,trees:groves.length,triangles:projection.triangles,wildlifeMeadows:shelter.length,cycles:true};
 function tick(t,s,quality,focus,soft){
  clock.value=t;core.update(t,s?.state,true,quality,soft);
  projection.update(soft,quality);
  if(s?.phase!=="lost"){crystal.visible=true;crystal.position.y=crystalY+(.092+.056*heartStress.value)*Math.sin(t*(2.3+heartStress.value));crystal.rotation.y=crystalYaw+.033*Math.sin(t*.85);}
  finale.update(s?.state,quality,soft);
  // Keep all original casino gestures and settled roll animations in family maps.
  if(s)shop.update(t,s.state?{...s.state,map:"heart"}:null,quality);
  const progress=merchantMotion.update(t,s,true);shopMarket.visible=progress>.02;meadow.visible=progress<.76;
  stand.scale.set(lerp(.38,1,progress),lerp(.04,1,progress),lerp(.38,1,progress));stand.visible=progress>.03;marketPla.visible=progress>.64;
  wildlife.update(t,s,true,quality,soft);
  const nearest=torchPoints.map((p,i)=>[(p[0]-focus[0])**2+(p[1]-focus[1])**2,i]).sort((a,b)=>a[0]-b[0]);
  localLights.forEach((l,j)=>{if(!nearest.length){l.visible=false;return;}const p=torchPoints[nearest[j%nearest.length][1]];l.position.set(p[0],p[2],p[1]);l.visible=quality>0&&!soft;l.intensity=(1.2+Math.max(lightState.value.y,lightState.value.z*.62)*3.1)*(.85+.13*Math.sin(t*7+j));});
 }
 function detach(){
  stat.removeFromParent();live.removeFromParent();merchantMotion.update(0,null,false);
  wildlife.update(0,null,false);weather.update(null,false);core.update(0,null,false);finale.reset();
 }
 // Resources cached per field and never disposed while shared kit buffers
 // remain active. Active maps only are attached and counted in draw calls.
 return {stat,live,tick,detach,weather,skyDir};
}
const sunDir=new T.Vector3(),moonDir=new T.Vector3();
function arc(out,f,moon=false){const a=(moon?1:-1)*(1.30-2.60*f),h=(moon?.40:.32)+(moon?.38:.91)*Math.sin(Math.PI*f);return out.set(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h)*(moon?-1:1)).normalize();}
export function createHeartFamilyScene(base,actors){
 const cache=new Map();let active=null,pending=null,serial=0,failed=null;
 return {
  load(spec){
   if(!spec?.id)throw Error("Missing Heart family layout");
   if(active?.stat.userData.map===spec.id)return Promise.resolve(active);
   this.detach();const token=++serial;failed=null;
   pending=(cache.has(spec.id)?Promise.resolve(cache.get(spec.id)):Promise.all([assets(),loadProjection(spec)]).then(([[kit,tex],projectionData])=>{const stage=build(spec,kit,tex,projectionData);releaseProjectionSource(spec);cache.set(spec.id,stage);return stage;})).then(stage=>{if(token===serial)active=stage;return stage;}).catch(e=>{if(token===serial)failed=e;console.error("Heart family map build",e);});
   return pending;
  },
  mount(){if(failed)throw failed;if(!active)return false;if(active.stat.parent!==base)base.add(active.stat);if(active.live.parent!==actors)actors.add(active.live);return true;},
  detach(){serial++;if(active)active.detach();active=null;pending=null;failed=null;},
  tick(on,t,s,quality=2,focus=[0,0],soft=false){if(!active)return;active.live.visible=!!on;if(on&&s)active.tick(t,s,quality,focus,soft);},
  weather(s,quality,soft){return active?.weather.update(s,!!s&&active.live.visible,quality,soft)??"";},
  lightSky(s,sun,back,hemi,scene){
   const {c,pos}=skyTime(s),f=s.lab?.sky==="day"?.5:clamp(pos/c.day,0,1),m=s.lab?.sky==="night"||s.lab?.sky==="blood"?.5:clamp((pos-c.day)/c.night,0,1);
   arc(sunDir,f);arc(moonDir,m,true);
   const n=Math.max(lightState.value.y,lightState.value.z*.62),cover=weatherAt(s).rain;
   if(n>.35&&lightState.value.z<.25){sun.color.lerp(C(0xa7c6ff),n*.55);hemi.color.lerp(C(0x749bdc),n*.35);}
   sun.color.lerp(C(0xc5d4e0),cover*.48);const direction=active?.skyDir.value??sunDir;direction.lerpVectors(sunDir,moonDir,n).normalize();
   sun.position.copy(direction).multiplyScalar(34);sun.intensity=lerp(2.4,.49,n)*(1-.45*cover)*(1-.15*heartStress.value);
   hemi.intensity=lerp(1.03,.30,n)*(1-.17*cover);back.intensity=lerp(.60,.18,n);scene.environmentIntensity=lerp(.17,.047,n);
   return [Math.round(f*12),Math.round(m*8),Math.round(n*8),Math.round(heartStress.value*12)].join(":");
  }
 };
}
