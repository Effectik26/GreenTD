import * as T from './three.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const P=Math.PI,V=(...a)=>new T.Vector3(...a),rank=v=>v<5?v+1:v-2,sc=[0,.755,.815,.88,.946,1],cache=new Map()
const mat=(color,metalness=.12,roughness=.56,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
const tin=mat(0x493029,.52,.39),copper=mat(0xb37548,.53,.28),gold=mat(0xf4bb71,.54,.27,0x412304),silver=mat(0xabbadd,.52,.31),rock=mat(0x897889),slate=mat(0xa29294),dark=mat(0x22182a),fire=mat(0xffb21a,.1,.47,0xff5400,2.7),cloth=mat(0x501050),iron=mat(0x40354b,.56,.37),hot=mat(0xff7304,.2,.44,0xff3400,1.5)
if(typeof document!=='undefined'){
 for(const [name,mats] of [['mossy_rock',[rock,slate,iron]],['cobblestone_floor_08',[tin,copper]]]){
  const load=f=>{const t=new T.TextureLoader().load('./'+name+'-'+f+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  const map=load('Diffuse');map.colorSpace=T.SRGBColorSpace
  const normalMap=load('nor_gl')
  for(const m of mats){m.normalMap=normalMap;m.normalScale.setScalar(.35);if(m===rock||m===slate){m.map=map;m.color.multiplyScalar(2.1)}}
 }
}
for(const m of [tin,copper,gold,silver,iron])m.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 r=reflect(-normalize(vViewPosition),normal);
 outgoingLight+=vec3(.92,.63,.38)*pow(max(0.,dot(r,normalize(vec3(.33,.63,.66)))),10.)+vec3(.28,.18,.32)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 #include <opaque_fragment>`)
}
function model(v,hi){
 const R=new T.Group(),l=rank(v),trim=v>=5?silver:copper
 let p=R,seed=311
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function put(g,m,x,y,z,a=0,b=0,c=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(a,b,c);p.add(o);return o}
 function box(m,x,y,z,w,h,d,a=0,c=0){
  const g=new T.BoxGeometry(w,h,d,3,3,3),pt=g.attributes.position,r=Math.min(.024,w*.14,h*.14,d*.14)
  for(let i=0;i<pt.count;i++){
   const q=V().fromBufferAttribute(pt,i),u=V(),b=V()
   for(const [key,s] of [['x',w],['y',h],['z',d]]){
    u[key]=Math.sign(q[key])*(s/2-r)
    b[key]=Math.abs(q[key])>s*.4?Math.sign(q[key]):0
   }
   u.addScaledVector(b.normalize(),r);pt.setXYZ(i,u.x,u.y,u.z)
  }
  const f=g.toNonIndexed();f.computeVertexNormals();return put(f,m,x,y,z,a,0,c)
 }
 function rad(a,fn){const prev=p;p=new T.Group();p.rotation.y=a;prev.add(p);fn();p=prev}
 function rod(m,a,b,r,s=r,n=12){const x=V(...a),y=V(...b),d=y.clone().sub(x),o=put(new T.CylinderGeometry(s,r,d.length(),n),m,...x.add(y).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
 const cyl=(m,x,y,z,r,h,s=r,n=16)=>put(new T.CylinderGeometry(s,r,h,n),m,x,y,z)
 const ring=(m,x,y,z,r,w)=>put(new T.TorusGeometry(r,w,hi?8:5,hi?48:24),m,x,y,z,P/2)
 const ball=(m,x,y,z,r,h=r)=>{const o=put(new T.SphereGeometry(r,16,10),m,x,y,z);o.scale.y=h/r;return o}
 const stone=(m,x,y,z,r,h)=>{const o=put(new T.OctahedronGeometry(r),m,x,y,z);o.scale.y=h/r;return o}
 function bake(group){
  group.updateMatrixWorld(true)
  const buckets=new Map()
  group.traverse(o=>{if(o.isMesh){
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   g.applyMatrix4(o.matrixWorld)
   if(!buckets.has(o.material))buckets.set(o.material,[])
   buckets.get(o.material).push(g)
  }})
  group.clear()
  for(const [m,list] of buckets){
   const o=new T.Mesh(mergeGeometries(list),m)
   o.castShadow=o.receiveShadow=m!==hot&&m!==fire
   group.add(o)
  }
 }
 function badge(m,points,y,z,size,depth=.01){
  const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a*size,b*size)))
  shape.closePath()
  put(new T.ExtrudeGeometry(shape,{depth,bevelThickness:.004,bevelSize:.004,bevelSegments:1}),m,0,y,z)
 }
 const sash=[[-.177,.28],[-.177,-.16],[0,-.355],[.177,-.16],[.177,.28]]
 const flame=[[-.01,-.155],[-.043,-.081],[-.103,-.041],[-.116,.027],[-.084,.109],[-.079,.031],[-.052,.001],[-.051,.053],[.023,.17],[.016,.102],[.082,.041],[.086,-.008],[.114,.059],[.114,-.024],[.079,-.069],[.019,-.095]]
 cyl(dark,0,.13,0,1.06,.26,.99,16)
 cyl(rock,0,.77,0,.902,1.19,.678,12)
 for(let j=0;j<12;j++)rad((j+.5)*P/6,()=>{
  box(j%3?rock:slate,0,.126,.987,.5,.226+.034*rand(),.252,-.19)
  if(hi)for(let k=0;k<2;k++)put(new T.DodecahedronGeometry(.03+.076*rand()),rock,.36*rand()-.18,.022,1.081,rand(),rand())
 })
 for(let i=0;i<8;i++)rad(i*P/4,()=>{
  if(i%2){
   box(rock,0,.76,.795,.342,1.05,.327,-.18)
   box(slate,0,.364,1.004,.378,.339,.331,-.29)
   box(rock,0,.638,.944,.318,.195,.303,-.24)
   box(iron,0,.16,1.011,.319,.28,.239,-.37)
   if(l>=2)box(trim,0,.312,1.06,.321,.045,.146,-.37)
   stone(copper,0,.161,1.14,.043,.047)
   box(iron,0,1.085,.868,.197,.321,.117)
   stone(trim,0,1.041,.936,.043,.05)
  }else{
   box(dark,0,.469,.873,.412,.505,.108)
   for(const s of [-1,1]){
    box(rock,s*.236,.404,.947,.108,.319,.144)
    box(slate,s*.132,.679,.929,.113,.336,.166,0,s*.766)
    box(tin,s*.155,.409,.933,.036,.306,.095)
    box(copper,s*.081,.608,.938,.032,.234,.061,0,s*.74)
   }
   box(hot,0,.411,.946,.28,.305,.034)
   stone(hot,0,.56,.944,.132,.152)
   stone(fire,0,.353,.978,.102,.234)
   box(rock,0,.208,1.012,.426,.095,.207)
   if(l>=2){
    box(tin,0,.891,.831,.225,.463,.057,-.187)
    box(hot,0,.91,.863,.093,.332,.036,-.187)
    stone(gold,0,1.102,.841,.066,.098)
   }
  }
 })
 cyl(iron,0,1.343,0,.84,.218,.863,16)
 for(const y of [1.226,1.452])cyl(l>1?trim:tin,0,y,0,.86,.044,.86,16)
 for(let i=0;i<12;i++)rad(i*P/6,()=>{
  box(i%3?slate:iron,0,1.344,.828,.424,.195,.112)
  for(const s of [-1,1])stone(tin,s*.158,1.347,.891,.028,.029)
  if(i%3===0){
   if(i%6===0){
    stone(tin,0,1.285,.92,.171,.219)
    stone(trim,0,1.346,.987,.121,.141)
    stone(gold,0,1.349,1.058,.051,.065)
   }else{
    const size=l===1?.92:1.31
    badge(copper,sash,1.089,.989,size)
    badge(cloth,sash,1.102,1.002,size*.91)
    badge(gold,flame,1.073,1.019,size*.86)
    stone(cloth,0,1.06,1.031,.041,.056)
    rod(cloth,[-.264,1.494,1.001],[.264,1.494,1.001],.043)
    for(const s of [-1,1]){
     rod(trim,[s*.221,1.494,1.001],[s*.271,1.494,1.001],.055)
     rod(trim,[s*.271,1.494,1.001],[s*.385,1.494,1.001],.079,0,5)
    }
   }
  }
 })
 bake(R)
 const mount=p=new T.Group()
 cyl(tin,0,1.506,0,.665,.087,.62)
 for(const s of [-1,1]){
  box(iron,s*.46,1.731,0,.164,.452,.474)
  box(trim,s*.476,1.566,0,.172,.069,.509)
  rod(iron,[s*.425,1.934,0],[s*.639,1.934,0],.287,.269,10)
  rod(trim,[s*.632,1.934,0],[s*.678,1.934,0],.265,.234,10)
  rod(tin,[s*.678,1.934,0],[s*.724,1.934,0],.205,.168,8)
  rod(gold,[s*.721,1.934,0],[s*.744,1.934,0],.124,.093,4)
  if(l>=3){
   stone(trim,s*.398,1.844,-.544,.158,.32).rotation.x=-.62
   stone(hot,s*.398,1.977,-.663,.082,.213).rotation.x=-.62
  }
 }
 bake(mount)
 const barrel=p=new T.Group()
 // Local Y runs along the bore. Each profile describes the actual cross section.
 function turn(m,profile,n=24,start=0,len=2*P){
  const g=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),n,start,len).toNonIndexed()
  g.computeVertexNormals();put(g,m,0,0,0)
 }
 const L=lengthOf(l),d=l===1?.89:1
 turn(iron,[[0,-.652],[.284,-.602],[.433,-.441],[.478,-.256],[.503,L-.12],[.416,L-.12],[.4,L-.41],[0,L-.41]])
 for(const h of [-.44,.047,L-.403]){
  if(h===.047&&l<3)continue
  const r=h<0?.452:.502
  turn(tin,[[r-.056,h-.063],[r+.025,h-.056],[r+.039,h-.039],[r+.039,h+.044],[r+.022,h+.061],[r-.04,h+.065]])
  turn(trim,[[r+.037,h-.038],[r+.046,h-.032],[r+.046,h+.032],[r+.037,h+.039]])
 }
 for(let i=0;i<12;i++){
  const a=i*P/6
  turn(l===1?iron:slate,[[.489,L-.182],[.569,L-.164],[.593,L-.137],[.593,L-.034],[.564,L],[.453,L],[.424,L-.023],[.418,L-.181]],2,a+.006,P/6-.012)
  turn(trim,[[.593,L-.154],[.604,L-.129],[.604,L-.108],[.591,L-.094]],2,a+.005,P/6-.01)
  rad(a,()=>{
   if(i%3===0&&l>=3){
    stone(trim,0,L-.338,.543,.082,.157)
    stone(hot,0,L-.337,.593,.036,.069)
   }
   if(i%3===0&&l>=4){
    stone(trim,0,L-.071,.602,.087,.19).rotation.x=.273
    stone(fire,0,L-.036,.649,.036,.121).rotation.x=.273
   }
   if(l>=5&&(i===2||i===10)){
    box(tin,0,.375,.492,.103,.517,.043)
    stone(hot,0,.379,.519,.032,.218)
   }
  })
 }
 turn(hot,[[.425,L-.044],[.403,L-.159],[.4,L-.366],[0,L-.37]])
 cyl(tin,0,-.613,0,.268,.119,.281,10)
 cyl(trim,0,-.683,0,.171,.067,.215,8)
 cyl(iron,0,-.718,0,.117,.043,.117,8)
 bake(barrel)
 barrel.scale.set(d,1,d)
 mount.add(barrel);R.add(mount)
 return R
}
const lengthOf=l=>.965+.062*l
const plane=new T.PlaneGeometry(),orb=new T.SphereGeometry(1,10,7)
const noise=`
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.3);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 a=floor(p),d=fract(p);d=d*d*(3.-2.*d);return mix(mix(hash(a),hash(a+vec2(1,0)),d.x),mix(hash(a+vec2(0,1)),hash(a+1.),d.x),d.y);}
float cloud(vec2 p){return n(p)*.52+n(p*2.12)*.27+n(p*4.25)*.145+n(p*8.5)*.065;}
`
function effect(group,body,bill=true){
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{t:{value:0},u:{value:0}},
 vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;vec4 q=modelViewMatrix*vec4(${bill?'vec3(0.)':'position'},1.);
 ${bill?'q.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));':''}
 gl_Position=projectionMatrix*q;}`,
 fragmentShader:noise+`uniform float t,u;varying vec2 p;void main(){${body}
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
 const o=new T.Mesh(plane,material);group.add(o);o.renderOrder=3;return o
}
const update=(mesh,t,u)=>{mesh.material.uniforms.t.value=t;mesh.material.uniforms.u.value=u}
const blaze=`
 float h=.5+.5*p.y;
 vec2 q=vec2(p.x,h);
 float a=cloud(q*vec2(3.,3.3)-vec2(0.,t*2.5));
 float f=cloud(q*vec2(4.,4.5)+a*1.42-vec2(0.,3.*t));
 float x=abs(q.x+(a-.5)*(.35+h));
 float b=1.-x*1.43-h*1.34-1.45*x*(1.-smoothstep(.0,.37,h))+1.28*(f-.43);
 gl_FragColor=vec4(vec3(4.2,.12+1.56*max(b,0.),.013+.24*pow(max(0.,b),4.)),smoothstep(.02,.27,b)*smoothstep(.0,.24,h)*(1.-smoothstep(.79,1.,h)));`
const flare=`float r=length(p);gl_FragColor=vec4(vec3(4.5,.57,.025),max(0.,1.-r)*max(0.,1.-r)*u);`
const vortex=`
 float r=length(p),a=3.4*r-t*2.1;
 vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
 float f=cloud(q*3.6+t*.61);
 float b=clamp(.89-r*1.32+.63*f+.18*sin(25.*r-7.*t+f*12.)+u*.55,0.,1.6);
 gl_FragColor=vec4(vec3(2.8+b,.036+b*b*1.18,.002+pow(b,5.)*.073),1.-smoothstep(.94,1.,r));`
// A single draw call for the inlaid channels and the rising tongues of fire.
// Coordinates follow the recoil group and the stepped outer barrel profile.
function makeRails(){
 const profile=[[-.565,.382],[-.48,.496],[-.386,.501],[-.265,.49],[-.049,.5],[.006,.55],[.09,.55],[.143,.509],[.774,.512],[.831,.552],[.922,.552],[.974,.516],[1.08,.519],[1.143,.609],[1.239,.609],[1.277,.567]]
 const xyz=[],uv=[],ix=[]
 for(const a of [-1.984,1.984,Math.PI]){
  for(const fin of [false,true]){
   const start=xyz.length/3
   for(let i=0;i<profile.length;i++){
    const [y,r]=profile[i]
    for(const side of [-1,1]){
     const angle=fin?a:a+side*.238,radius=fin?r+.004+(side+1)*.196:r+.014
     xyz.push(radius*Math.sin(angle),y,radius*Math.cos(angle))
     uv.push(fin?1.5+side*.5:.5+side*.5,(y+.565)/1.842)
    }
    const j=start+2*i
    if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute("position",new T.Float32BufferAttribute(xyz,3))
 g.setAttribute("uv",new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix)
 return g
}
const railMesh=makeRails()
const ignition=`
 float y=.5+.5*p.y;
 float c=clamp(u,0.,1.);
 float front=c*1.4-.18;
 float lit=smoothstep(-.15,.15,front-y);
 float tip=exp(-82.*(y-front)*(y-front));
 float pulse=lit*(.48+.52*c)+.37*tip*c;
 float ends=smoothstep(.0,.067,y)*(1.-smoothstep(.968,1.,y));
 float scroll=y*12.-t*5.;
 float x=p.x>1. ? (p.x-1.)*.5 : abs(p.x);
 float v=cloud(vec2(scroll,x*3.-t*2.));
 float noise2=cloud(vec2(y*23.-t*6.+v*1.8,x*4.-t*3.1));
 float mask,heat;
 if(p.x>1.){
  float height=(.032+pulse*.75)*(.18+1.15*noise2*noise2+.32*v)*ends;
  mask=(1.-smoothstep(height*.39,height+.004,x))*min(1.,pulse*2.)*smoothstep(0.,.054,x);
  heat=max(0.,1.-x/max(.01,height))*(.56+.53*c);
 }else{
  float width=(.077+.19*v+.46*pulse)*ends;
  mask=(1.-smoothstep(width*.63,width+.035,x))*.94+.33*pulse*(1.-smoothstep(.0,1.,x));
  heat=(.13+.16*v+pulse*(.79+.33*noise2))*(1.-smoothstep(.0,width+.075,x));
 }
 gl_FragColor=vec4(vec3(1.18+4.2*heat,.019+1.21*heat*heat,.001+.19*pow(heat,4.)),clamp(mask*ends,0.,1.));`

const pitch=.89
export function muzzle(l,scale=1){
 const size=sc[l]*scale
 return [Math.sin(pitch)*lengthOf(l)*size,(1.934+Math.cos(pitch)*lengthOf(l))*size]
}
export function createMortar(v,hi){
 const key=v+8*Number(!!hi),l=rank(v)
 if(!cache.has(key))cache.set(key,model(v,hi))
 const root=new T.Group(),base=cache.get(key).clone(),mount=base.children.at(-1),barrel=mount.children.at(-1),L=lengthOf(l)
 base.scale.setScalar(sc[l]);root.add(base)
 const core=effect(barrel,vortex,false),glow=effect(barrel,flare),burst=effect(barrel,blaze)
 core.rotation.x=-P/2;core.position.y=L-.225;core.scale.setScalar(.856)
 glow.position.y=L+.026;burst.position.y=L+.26
 const rails=l===5?effect(barrel,ignition,false):null
 if(rails){rails.geometry=railMesh;rails.name='MoltenSeams'}
 const fires=[]
 function light(obj,x,y,z,w,h){
  const o=effect(obj,blaze);o.position.set(x,y,z);o.scale.set(w,h,1);fires.push(o)
 }
 for(let i=0;i<4;i++)light(base,Math.sin(i*P/2)*1.007,.462,Math.cos(i*P/2)*1.007,.34,.473)
 if(l>=3)for(const s of [-1,1])light(mount,s*.385,2.158,-.711,.38,l===5?.795:.55)
 if(l>=4)for(const s of [-1,1])light(barrel,s*.538,L-.063,.022,.277,l===5?.573:.338)
 root.userData.mortar={
  animate(t,age,charge=0,disabled=false,yaw=0){
   mount.rotation.y=yaw
   const a=disabled?10:Math.max(0,age),kick=Math.min(1,a*23)*Math.exp(-9*a),flash=Math.exp(-15*a),u=disabled?0:charge
   barrel.rotation.x=pitch-kick*.187
   barrel.position.set(0,1.934-.239*kick,-.315*kick)
   if(rails){
    rails.visible=!disabled
    update(rails,t,Math.max(u,Math.exp(-6*a)))
   }
   update(core,t,u);update(glow,t,disabled?0:.11+(l===5?.24:.61)*u+flash)
   glow.scale.setScalar(1.65+.72*u+flash);burst.visible=a<.22
   burst.scale.set(1.47*flash,1.39*flash,1);update(burst,t,1)
   fires.forEach((m,i)=>{m.visible=!disabled;update(m,t+i*.581,0)})
  },
  dispose(){rails?.material.dispose();for(const o of [core,glow,burst,...fires])o.material.dispose()}
 }
 root.userData.mortar.animate(0,10)
 return root
}
const smoke=`
 float f=cloud(3.*p+vec2(1.,-t*.94));
 float b=1.-length(p)+.64*(f-.52);
 gl_FragColor=vec4(mix(vec3(.076,.047,.072),vec3(.46,.197,.094),f*f),smoothstep(.08,.64,b)*u);`
const scorch=`
 float r=length(p),a=atan(p.y,p.x),f=cloud(p*6.);
 float x=abs(sin(a*7.+f*3.+1.1*r));
 float b=(1.-smoothstep(.6,.99,r+f*.23))*(1.-smoothstep(.68,1.,u));
 float lava=(1.-smoothstep(.02,.14,x))*(1.-r)+max(0.,.46-r+f*.26);
 gl_FragColor=vec4(vec3(.021,.008,.02)+vec3(4.,.51,.008)*lava*(1.-u),b);`
const magma=new T.ShaderMaterial({
 vertexShader:`varying vec3 v,N;void main(){v=position;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:noise+`varying vec3 v,N;void main(){
 float a=cloud(vec2(v.x+v.y*.5,v.z+v.y)*3.2);
 float g=1.-smoothstep(.015,.098,abs(a-.515));
 float e=pow(1.-abs(normalize(N).z),1.4);
 gl_FragColor=vec4(vec3(.34,.024,.005)+vec3(3.6,.65,.012)*(g+e*2.3),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
export function siegeFX(scene){
 const pools=[],dummy=new T.Object3D()
 function batch(geometry,material,n){
  const b=new T.InstancedMesh(geometry,material,n)
  b.count=0;b.visible=false;b.frustumCulled=false;scene.add(b);pools.push(b)
  return (x,y,z,r,h=r,a=0)=>{
   if(b.count>=n||r<=0)return
   dummy.position.set(x,y,z);dummy.scale.set(r,h,r);dummy.rotation.set(a,.684*a,-.813*a)
   dummy.updateMatrix();b.setMatrixAt(b.count++,dummy.matrix)
  }
 }
 const shell=batch(new T.IcosahedronGeometry(1,3),magma,80)
 const shard=batch(new T.DodecahedronGeometry(1),iron,540)
 const spark=batch(orb,fire,1800)
 const sprites=new Map()
 function sprite(body,x,y,z,w,h,t,u=1){
  if(!sprites.has(body))sprites.set(body,{n:0,list:[]})
  const b=sprites.get(body)
  if(b.n>=168||w<=0||h<=0)return
  const o=b.list[b.n]??=effect(scene,body,body!==scorch)
  b.n++;o.visible=true;o.position.set(x,y,z);o.scale.set(w,h,1)
  if(body===scorch){o.rotation.x=-P/2;o.renderOrder=1}
  if(body===smoke)o.renderOrder=2
  update(o,t,u)
 }
 return {
  begin(){for(const b of pools)b.count=0;for(const b of sprites.values())b.n=0},
  finish(){
   for(const b of pools){b.visible=b.count>0;if(b.visible)b.instanceMatrix.needsUpdate=true}
   for(const b of sprites.values())for(let i=b.n;i<b.list.length;i++)b.list[i].visible=false
  },
  bolt(path,f,t,q){
   const [x,y,z]=path(f)
   shell(x,y,z,.18,.18,t*4)
   sprite(flare,x,y,z,1.02,1.02,t,.55)
   for(let i=q>1?12:6;i>0;i--){
    const a=i/(q>1?12:6)
    if(a*.35>f)continue
    const [u,v,w]=path(f-a*.35)
    sprite(smoke,u,v+.18*a,w,.35+.4*a,.37+.315*a,t+i*.43,.79*(1-a))
    if(a<.65)sprite(blaze,u,v+.06,w,.62-.64*a,.55-.61*a,t+i*.32)
    spark(u+.22*a*Math.cos(i*5),v+.19*a*Math.sin(i*7+t),w+.17*a,.021*(1-a))
   }
  },
  hit(pos,y,f,t,q){
   if(f<0||f>=1)return
   const [x,z]=pos,h=Math.max(.04,y),size=1-Math.exp(-12*f)
   sprite(scorch,x,h,z,3.96*size,3.96*size,t,f)
   sprite(flare,x,h+.27,z,4.3,3.9,t,1.21*Math.exp(-8*f))
   for(let i=0;i<(q>1?13:7);i++){
    const a=i*2.4,r=(i%5)*.243*size,b=(1-f)**1.24
    const u=x+r*Math.cos(a),w=z+r*Math.sin(a),m=(2.6-r*1.7)*size*b
    sprite(smoke,u,h+.22+f*(1.18+.56*Math.sin(i)),w,1.06*size,1.44*size,t+i*.92,Math.sin(f*P)*.85)
    if(f<.88)sprite(blaze,u,h+m*.68,w,m*.84,m*1.82,t+i*.73)
   }
   for(let i=0;i<(q>1?72:28);i++){
    const a=i*2.39996,g=.5+.5*Math.sin(43.78*i),r=f*(.44+3.65*g),u=x+r*Math.cos(a),w=z+r*Math.sin(a)
    const v=h+f*(2.1+5.63*(.5+.5*Math.cos(i*17.84))-8.7*f)
    if(v<h)continue
    if(i%4===0)shard(u,v,w,(.042+.108*g)*(1-f),.214*(1-f),a+7*f)
    else spark(u,v,w,.033*(1-f),.157*(1-f),-a+f*3)
   }
  }
 }
}
