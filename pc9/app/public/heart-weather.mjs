// Cosmetic, deterministic weather on the Heart map. Never changes simulation,
// game weather modifiers, RNG, collision or the multiplayer protocol.
import * as T from "./three.js";
import {skyTime} from "./sky.mjs";
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const random=n=>{const x=Math.sin(n*127.1+91.7)*43758.5453;return x-Math.floor(x)};
export const atmosphere={value:new T.Vector4(0,0,0,0)}; // dawn, rain, wetness, night star
export const weatherClock={value:0};
// Weather schedule comes from host snapshots; shader motion runs at the
// browser's actual render cadence. Never feed stepped network time directly
// into particle phase, fog noise or cloud shadows. A reconnect seeks to the
// host time while normal snapshot corrections are gradual and never rewind.
export function createWeatherClock(){
 let t=null,lastMs=null,lastHost=null,wasStopped=false;
 return {
  reset(){t=lastMs=lastHost=null;wasStopped=false;},
  frame(s,ms){
   const host=Math.max(0,Number(s?.elapsed)||0);
   const stopped=!!(s?.paused||s?.sync||s?.phase==="lost"||s?.phase==="won");
   if(t===null||lastMs===null||ms<lastMs){
    t=host;
   }else if(!stopped){
    const dt=Math.max(0,(ms-lastMs)*.001);
    // A resumed/reconnected match seeks once rather than racing to catch up.
    // A repeated or slightly late snapshot never rewinds the animation.
    if(host-lastHost>1.25||host+.50<lastHost||dt>1.5||(wasStopped&&Math.abs(t-host)>2))t=host;
    else if(!wasStopped){
     const drift=host-t;
     const correction=Math.abs(drift)>.30?Math.max(-.12,Math.min(.12,drift*.20)):0;
     t+=dt*(1+correction);
    }
   }
   lastMs=ms;lastHost=host;wasStopped=stopped;
   return t;
  }
 };
}
export function weatherAt(s){
 const {c,pos,number,day}=skyTime(s);
 const night=s.lab?.sky==="night"||s.lab?.sky==="blood"||(s.mode==="curse"&&s.weather?.forcedNight);
 const elapsed=Math.max(0,s.elapsed||0);
 const dawn=night||!day?0:(1-ease((pos/c.day-.026)/.16));
 // One occasional shower, initially during the second part of the first day.
 // All peers see the same timing, even on reconnect. Rain eases in and out.
 const start=c.day*(.34+.12*random(number+2)),duration=Math.min(48,c.day*.25),
  sample=pos-start, fade=Math.min(7,duration*.22);
 const permitted=!night&&day&&number%3!==0&&!s.lab?.sky;
 const rain=permitted?ease(sample/fade)*(1-ease((sample-duration+fade)/fade)):0;
 const wet=permitted?ease(sample/(fade*1.7))*(1-ease((sample-duration+5)/Math.min(42,c.day*.18))):0;
 const starStart=c.day+c.night*(.24+.30*random(number+21));
 const starTime=night&&day?elapsed%c.night-c.night*.45:pos-starStart;
 const star=(!day||night)&&number%3!==0&&starTime>=0&&starTime<1.65?starTime/1.65:-1;
 return {elapsed,dawn,rain,wet,star,night:night||!day};
}
const noise=`
 float hash2(vec2 q){return fract(sin(dot(q,vec2(91.7,127.1)))*43758.5453);}
 float cloudNoise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);}
`;
export const cloudGLSL=`
 ${noise}
 float cloudShadow(vec2 p,float t){vec2 q=p*.052+vec2(-t*.019,t*.010);float a=cloudNoise(q)*.73+cloudNoise(q*2.31+13.7)*.27;return smoothstep(.34,.67,a);}
`;
export function heartAtmosphere(cycle,direction,height,layout=null){
 const sx=layout?layout.bounds[0]/31.5:1,sz=layout?layout.bounds[1]/25:1;
 const root=new T.Group();root.name="Heart: dynamic weather";root.visible=false;
 const motion=createWeatherClock();
 // Banks of shallow ground fog, real depth-tested world-space geometry.
 const fogGeometry=new T.PlaneGeometry(1,1);fogGeometry.rotateX(-Math.PI/2);
 const fogMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
  uniforms:{atm:atmosphere,clock:weatherClock,cycle},vertexShader:`
  varying vec2 v;varying vec3 p;
  void main(){v=uv;vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}
  `,fragmentShader:`
  uniform vec4 atm;uniform float clock;uniform vec3 cycle;varying vec2 v;varying vec3 p;
  ${noise}
  void main(){float r=length((v-.5)*2.);float edge=1.-smoothstep(.22,1.,r);vec2 q=p.xz*.29+vec2(-clock*.041,clock*.017);
   float cloud=cloudNoise(q)*.68+cloudNoise(q*2.4+vec2(13.,clock*.04))*.32;
   float alpha=edge*smoothstep(.22,.77,cloud)*(.46*atm.x+.09*atm.y);
   vec3 color=mix(vec3(.67,.75,.71),vec3(.83,.73,.51),atm.x*.45);
   gl_FragColor=vec4(color,alpha);
   #include <colorspace_fragment>
  }`});
 const fog=new T.InstancedMesh(fogGeometry,fogMat,32),o=new T.Object3D();
 const patches=[[-22,-17],[-13,-20],[-4,-20],[5,-20],[15,-20],[25,-14],[-24,-7],[-25,6],[-20,17],[-12,20],[-3,18],[5,19],[15,20],[24,13],[24,2],[-17,1]];
 for(let i=0;i<32;i++){const [x,z]=patches[i%16];o.position.set((x+(i>=16?.8:0))*sx,i>=16?.61:.27,z*sz);o.rotation.set(0,random(i+1)*.65-.32,0);o.scale.set((7+random(i+15)*6)*sx,1,(3.2+random(i+32)*2.7)*sz);o.updateMatrix();fog.setMatrixAt(i,o.matrix);}
 fog.frustumCulled=false;fog.renderOrder=3;root.add(fog);
 // Soft, tapered sunlight ribbons aligned to the moving sun. The upper
 // origin sits in the canopy, the lower end touches the forest floor.
 const rayGeometry=new T.PlaneGeometry(2,1);rayGeometry.translate(0,.5,0);
 const rayMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
  uniforms:{atm:atmosphere,cycle,direction,clock:weatherClock},vertexShader:`
  uniform vec3 direction;uniform float clock;varying vec2 v;varying float seed;varying vec3 p;
  void main(){v=uv;vec3 origin=instanceMatrix[3].xyz;seed=origin.x*.39+origin.z*.67;
   vec3 L=normalize(direction);L.y=max(.34,L.y);L=normalize(L);
   vec3 tip=origin-L*(origin.y-.22)/L.y;
   vec3 axis=normalize(origin-tip),view=normalize(cameraPosition-origin);
   vec3 crossView=normalize(cross(axis,view)+vec3(.001,0.,0.));
   float width=mix(.14,.53,v.y)*(1.+.13*sin(seed));
   vec3 world=mix(origin,tip,v.y)+crossView*position.x*width;
   p=world;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
  `,fragmentShader:`
  uniform vec3 cycle;uniform vec4 atm;uniform float clock;varying vec2 v;varying float seed;varying vec3 p;
  void main(){float across=pow(max(0.,1.-abs(v.x*2.-1.)),2.2);
   float ends=smoothstep(.0,.13,v.y)*(1.-smoothstep(.69,1.,v.y));
   float shimmer=.72+.28*sin(seed+clock*.42+p.y*.87);
   float day=1.-smoothstep(.15,.75,max(cycle.y,cycle.z));
   float a=across*ends*shimmer*day*(.075+.24*atm.x)*(1.-atm.y);
   gl_FragColor=vec4(mix(vec3(.92,.86,.63),vec3(1.,.69,.34),atm.x*.55),a);
   #include <colorspace_fragment>
  }`});
 const rays=new T.InstancedMesh(rayGeometry,rayMat,14);
 const rayPlaces=[[-22,-16,3.2],[-16,-20,3.6],[-7,-20,3.5],[8,-20,3.5],[17,-20,3.3],[25,-10,3.8],[-25,7,3.3],[-21,16,3.7],[-9,20,3.1],[9,20,3.4],[21,16,3.5],[25,6,3.2],[-.5,-18,2.25],[.5,18,2.2]];
 rayPlaces.forEach(([x,z,y],i)=>{const tree=layout?.treePositions?.[i*Math.max(1,Math.floor(layout.treePositions.length/14))];o.position.set(tree?.[0]??x*sx,tree?2.9*tree[2]:y,tree?.[1]??z*sz);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();rays.setMatrixAt(i,o.matrix);});rays.frustumCulled=false;rays.renderOrder=3;root.add(rays);
 // Rain uses one GPU draw call; particles are clipped by the terrain depth.
 const rainGeometry=new T.BufferGeometry(),rainPositions=[],seeds=[];
 for(let i=0;i<1200;i++){const x=random(i*7+14),z=random(i*7+15),p=random(i*7+16);for(let j=0;j<2;j++){rainPositions.push((x-.5)*59*sx,j,(z-.5)*46*sz);seeds.push(p);}}
 rainGeometry.setAttribute("position",new T.Float32BufferAttribute(rainPositions,3));rainGeometry.setAttribute("seed",new T.Float32BufferAttribute(seeds,1));
 const rainMat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{clock:weatherClock,atm:atmosphere,height:{value:height}},
 vertexShader:`
 uniform float clock;uniform sampler2D height;attribute float seed;uniform vec4 atm;varying float alpha;varying vec2 q;
 void main(){vec3 p=position;float phase=fract(seed+clock*(.54+seed*.22));float end=p.y;float h=texture2D(height,clamp(.5+p.xz/vec2(63.,50.),0.,1.)).r*9.;
   p.y=14.5*(1.-phase)+end*(.46+.28*seed);p.x+=p.y*.18;p.z+=p.y*.065;
   alpha=atm.y*(.105+.17*seed)*smoothstep(h+.10,h+.75,p.y)*(1.-smoothstep(10.,14.5,p.y))*(1.-end*.65);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
 `,fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.56,.72,.84,alpha);
 #include <colorspace_fragment>
 }`});
 const rain=new T.LineSegments(rainGeometry,rainMat);rain.frustumCulled=false;rain.renderOrder=5;root.add(rain);
 // Single brief shooting star, above the edge of the map, not a combat spell.
 const starMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:{atm:atmosphere,cycle},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec4 atm;uniform vec3 cycle;varying vec2 v;void main(){
 float edge=pow(max(0.,1.-abs(v.y*2.-1.)),2.3);
 float tail=pow(v.x,2.2);float fade=smoothstep(0.,.15,atm.w)*(1.-smoothstep(.68,1.,atm.w));
 gl_FragColor=vec4(.70,.87,1.,edge*tail*fade*.85*cycle.y);
 #include <colorspace_fragment>
 }`});
 const star=new T.Mesh(new T.PlaneGeometry(5.7,.23),starMat);star.frustumCulled=false;star.renderOrder=5;root.add(star);
 function update(s,active,quality=2,soft=false,nowMs=performance.now()){
  root.visible=active;if(!active||!s){motion.reset();weatherClock.value=0;atmosphere.value.set(0,0,0,-1);return "";}
  const w=weatherAt(s),q=Math.max(0,Math.min(3,Math.floor(soft?Math.min(quality,1):quality)));
  weatherClock.value=motion.frame(s,nowMs);atmosphere.value.set(w.dawn,w.rain,w.wet,w.star);
  // Shower mist is subtle and does not need the full double layer of dawn
  // fog. Large transparent surfaces are more expensive than the rain lines.
  fog.count=w.dawn>.012?[8,16,32,32][q]:[4,6,8,12][q];fog.visible=w.dawn>.012||w.rain>.025;
  rays.count=q===0?0:q===1?7:14;rays.visible=q>0&&w.rain<.65&&cycle.value.y<.80&&cycle.value.z<.85;
  const particles=[180,360,620,900][q];
  rainGeometry.setDrawRange(0,2*particles);rain.visible=w.rain>.008;
  star.visible=q>0&&w.star>=0&&cycle.value.y>.4;
  if(star.visible){star.position.set((-21+w.star*29)*sx,10.4-w.star*2.7,(-13+w.star*3.5)*sz);star.rotation.set(-.41,.13,-.36);}
  Object.assign(root.userData.weather??={},w,{motion:weatherClock.value,quality:q,particles:rain.visible?particles:0,rays:rays.visible?rays.count:0,fog:fog.visible?fog.count:0,star:star.visible});
  return [Math.round(w.dawn*9),Math.round(w.rain*8),Math.round(w.wet*7),w.night?0:Math.floor(w.elapsed/4)].join(":");
 }
 return {root,update};
}
