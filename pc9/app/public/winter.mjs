import * as T from './three.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const P=Math.PI,V=(...a)=>new T.Vector3(...a),rank=v=>v<5?v+1:v-2,sc=[0,.755,.815,.88,.946,1],cache=new Map()
const mat=(color,metalness=.12,roughness=.56,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
const tin=mat(0x493029,.52,.39),copper=mat(0xb37548,.53,.28),gold=mat(0xf4bb71,.54,.27,0x412304),silver=mat(0xabbadd,.52,.31),rock=mat(0x7884a8),slate=mat(0x9cabca),dark=mat(0x161e38),fire=mat(0x54cdff,.1,.47,0x168dff,1.85),cloth=mat(0x442895),iron=mat(0x56688b,.56,.37),hot=mat(0x1267c7,.2,.44,0x0059da,.78)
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
const snow=mat(0xbad6ff,.06,.8,0x161e35),frost=mat(0x67bbff,.31,.19,0x1046b7)
const ice=new T.ShaderMaterial({transparent:true,depthWrite:true,
 vertexShader:`varying vec3 N;varying vec2 q;
 void main(){q=uv;vec4 v=vec4(position,1.);vec3 n=normal;
 #ifdef USE_INSTANCING
 v=instanceMatrix*v;n=mat3(instanceMatrix)*n;
 #endif
 N=normalMatrix*n;gl_Position=projectionMatrix*modelViewMatrix*v;}`,
 fragmentShader:noise+`varying vec3 N;varying vec2 q;void main(){
 vec3 v=normalize(N);float h=q.y;
 float d=min(q.x,1.-q.x);
 float seam=1.-smoothstep(.003,.032,d);
 float f=cloud(vec2(q.x*2.1+v.x,7.*h-q.x));
 float vein=1.-smoothstep(.0,.04,abs(f-.45));
 float b=.01+.295*v.x+.37*abs(v.y)+.38*f+pow(1.-abs(v.z),2.);
 vec3 c=mix(vec3(.007,.023,.299),vec3(.021,.37,1.98),b)+vec3(.39,.79,1.61)*(vein*.17+seam*1.58+pow(1.-h,3.)+2.*pow(h,8.));
 gl_FragColor=vec4(c,.93+.07*seam);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
function prism(){
 const points=[],uv=[],segments=6
 const vertex=(i,j,u)=>{
  const a=i*P/3+[0,0,.224,.224][j],r=[0,1,.716,0][j]
  const h=[0,.34+.055*(i%2),.752+.045*(i%2),1][j]
  points.push(Math.sin(a)*r,h,Math.cos(a)*r);uv.push(u,h)
 }
 for(let i=0;i<segments;i++)for(let j=0;j<3;j++){
  if(j!==0){vertex(i,j,0);vertex(i+1,j,1);vertex(i,j+1,j===2?.5:0)}
  if(j!==2){vertex(i+1,j,j===0?.5:1);vertex(i+1,j+1,1);vertex(i,j+1,0)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
const gem=prism()
export const winterHeight=l=>sc[l]*(2.47+.04*l)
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
   o.castShadow=o.receiveShadow=m!==hot&&m!==fire&&m!==ice
   group.add(o)
  }
 }
 function badge(m,points,y,z,size,depth=.01){
  const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a*size,b*size)))
  shape.closePath()
  put(new T.ExtrudeGeometry(shape,{depth,bevelThickness:.004,bevelSize:.004,bevelSegments:1}),m,0,y,z)
 }
 const sash=[[-.177,.28],[-.177,-.16],[0,-.355],[.177,-.16],[.177,.28]]
 function shard(x,y,z,r,h,a=0,c=0){
  const g=put(gem,ice,x,y,z,a,0,c);g.scale.set(r,h,r)
 }
 function flake(y,z,r){
  for(let i=0;i<6;i++){
   const a=i*P/3
   const at=(u,w)=>[Math.cos(a)*u+Math.sin(a)*w,y-Math.sin(a)*u+Math.cos(a)*w,z]
   rod(fire,at(0,0),at(0,r),.008,.005,5)
   for(const s of [-1,1])rod(fire,at(0,.47*r),at(.25*s*r,.74*r),.007,.004,5)
  }
 }
 cyl(dark,0,.094,0,.994,.188,.91,12)
 cyl(rock,0,.887,0,.82,1.483,.574,12).rotation.y=P/12
 for(let j=0;j<16;j++)rad(j*P/8,()=>{
  const h=.113+.078*rand()
  box(j%3?rock:slate,0,h/2,.947,.379,h,.328,-.056)
  if(j!==0&&j!==8){
   box(snow,0,h+.007,.945,.354,.022,.267)
   if(j%2){
    const w=.254+.061*rand()
    put(new T.DodecahedronGeometry(w),rock,0,.245,.844,rand(),rand()).scale.y=1.32
    put(new T.DodecahedronGeometry(w*.943),snow,0,.487,.844,rand(),rand()).scale.y=.307
    if(l>=3||j%4===1)shard(0,.148,.975,.083,.216+.055*l,.32,.23)
    if(l>=4)shard(.05,.131,1,.07,.31,.49,-.26)
   }
   if(hi)for(let k=0;k<3;k++)put(new T.DodecahedronGeometry(.037+.058*rand()),j%2?rock:slate,.24*rand()-.12,.035,1.073,rand(),rand())
  }
 })
 for(let j=0;j<8;j++)rad((j+.5)*P/4,()=>{
  box(iron,0,.867,.695,.161,1.36,.186,-.16)
  for(let k=0;k<5;k++)box(rock,0,.481+k*.208,.861-.036*k,.136,.203,.073,-.16)
  box(rock,0,.398,.821,.241,.46,.219,-.201)
  box(slate,0,.629,.811,.255,.076,.213,-.276)
  box(snow,0,.675,.811,.247,.038,.237,-.276)
  stone(trim,0,1.507,.789,.076,.109)
  stone(fire,0,1.517,.839,.034,.059)
 })
 for(let j=0;j<4;j++)rad(j*P/2,()=>{
  if(j%2===0&&l>=2){
   for(let n=0;n<3;n++)box(slate,0,.093+n*.062,1.074-.092*n,.424,.078,.192)
   box(dark,0,.464,.834,.412,.544,.139)
   for(const s of [-1,1]){
    box(slate,.22*s,.468,.893,.092,.507,.168)
    box(slate,.121*s,.806,.893,.104,.363,.187,0,s*.747)
    box(snow,.121*s,.871,.896,.052,.37,.196,0,s*.747)
    box(trim,.095*s,.752,.982,.028,.302,.031,0,s*.745)
    box(trim,.179*s,.463,.981,.028,.447,.028)
    stone(fire,.095*s,.522,.919,.041,.211)
    box(hot,.094*s,.428,.916,.061,.263,.036)
   }
   stone(fire,0,.725,.914,.065,.102)
   stone(iron,0,.946,.99,.062,.106)
   box(hot,0,.296,.888,.341,.029,.238)
  }else{
   badge(iron,[[0,.25],[.13,0],[0,-.25],[-.13,0]],.864,.72,1)
   stone(fire,0,.882,.778,.056,.118)
  }
  if(l>=2){
   stone(trim,0,1.545,.787,.145,l>=3?.345:.18)
   stone(iron,0,1.55,.838,.101,l>=3?.287:.137)
   stone(fire,0,1.56,.918,.037,.099)
  }
 })
 if(l>=2)for(let j=0;j<4;j++)rad(j*P/2+P/4,()=>{
  rod(trim,[-.21,1.433,.826],[.21,1.433,.826],.027)
  badge(trim,sash,1.128,.841,1.012)
  badge(cloth,sash,1.137,.857,.917)
  flake(1.14,.882,.133)
  for(const s of [-1,1])stone(gold,s*.215,1.434,.826,.038,.047)
 })
 cyl(iron,0,1.558,0,.736,.186,.795,16)
 cyl(l===1?slate:trim,0,1.586,0,.796,.087,.796,16)
 cyl(slate,0,1.716,0,.544,.14,.49)
 cyl(hot,0,1.798,0,.426,.034)
 ring(snow,0,1.813,0,.465,.03)
 for(let j=0;j<12;j++)rad(j*P/6,()=>{
  box(rock,0,1.679,.663,.322,.106,.215)
  box(snow,0,1.74,.666,.312,.032,.213)
  if(l>2&&j%3)for(let k=0;k<3;k++){
   const h=.068+.188*rand()
   cyl(k%2?frost:snow,k*.071-.08,1.738-h/2,.782,.003,h,.038,6)
  }
 })
 // Segmented swept horns, fixed lower row and floating upper row.
 function horn(y,r,outer){
  const pts=outer?[[.51,0],[.735,.038],[.925,.144],[1.023,.29],[1.001,.44],[.888,.621]]:[[.35,0],[.537,.087],[.662,.218],[.686,.34],[.608,.467],[.478,.566],[.31,.657]]
  for(let j=0;j<pts.length-1;j++){
   const [x,h]=pts[j],[b,k]=pts[j+1],last=j===pts.length-2
   const w=r*(1-.085*j),u=last?.006:w*.918
   const a=[0,y+h,x],d=[0,y+k,b]
   rod(j%2?iron:silver,a,d,w,u,6)
   rod(slate,a,[0,y+h+(k-h)*.105,x+(b-x)*.105],w*1.046,w*1.039,6)
   rod(snow,[0,y+h+w*.794,x],[0,y+k+u*.794,b],w*.258,u*.212,5)
   if(outer&&j===2&&l>=4)for(let n=0;n<3;n++){
    const len=.09+.153*rand()
    cyl(frost,n*.046-.046,y+h-len*.5,.935,.001,len,.036,6)
   }
  }
 }
 if(l>1)for(const s of [-1,1])rad(s*P/2,()=>horn(1.639,.133,true))
 bake(R)
 const crown=p=new T.Group()
 if(l>1)for(const s of [-1,1])rad(s*P/2,()=>horn(2.017,.115,false))
 bake(crown);R.add(crown)
 const heart=p=new T.Group()
 shard(0,0,0,.222,.965+l*.061)
 for(let j=0;j<3;j++)rad(j*P*2/3+P/2,()=>shard(0,.058,.019,.111,.662+l*.022,.389))
 bake(heart);R.add(heart)
 return R
}
const halo=`float r=length(p);gl_FragColor=vec4(vec3(.047,.386,1.88),pow(max(0.,1.-r),2.)*u);`
const winterSeal=`
 float r=length(p);
 if(r<.44||r>.997)discard;
 float a=atan(p.y,p.x);
 float d=abs(r-.785);
 float aa=clamp(fwidth(r)*.67,.001,.023);
 float breath=.86+.14*sin(t*2.2);
 float sweep=pow(.5+.5*cos(3.*a-t*1.81),8.);
 float line=1.-smoothstep(.003,.006+aa,d);
 float rim=.37*(1.-smoothstep(.001,.003+aa,abs(r-.747)));
 float f=n(p*10.+vec2(.28*t,-.22*t));
 float frost=exp(-14.*abs(r-.745))*(.47+.6*f)+.23*exp(-6.*d);
 float arc=a+.095*t;
 float x=abs(sin(arc*6.))*.131;
 float rune=abs(x+abs(r-.786)*.54-.033);
 float diamond=1.-smoothstep(.002,.005+aa,rune);
 float spark=exp(-62.*x-29.*d)+exp(-295.*x-11.*d);
 float marks=(1.-smoothstep(.012,.052+aa*3.,abs(sin(24.*arc))))*(1.-smoothstep(.007,.026,d));
 float power=breath+.45*sweep+u;
 float sigil=max(line*(.66+.34*smoothstep(.0,.03,x)),max(diamond,.7*marks));
 float light=power*(sigil+rim+.56*spark);
 vec3 c=vec3(.012,.217,1.04)*frost*power+vec3(.32,1.37,2.86)*light+vec3(.76,1.05,1.39)*spark;
 gl_FragColor=vec4(c,(1.-smoothstep(.88,.994,r))*smoothstep(.44,.57,r));`

const orbit=`float r=length(p);float a=atan(p.y,p.x);float f=pow(.5+.5*cos(2.*a-t*2.3),3.);
 float w=abs(r-.847);float k=exp(-w*175.)+.29*exp(-w*34.);
 gl_FragColor=vec4(vec3(.23,1.13,3.42),k*(.18+f)*u);`
export function createWinter(v,hi){
 const key=v+8*Number(!!hi),l=rank(v)
 if(!cache.has(key))cache.set(key,model(v,hi))
 const root=new T.Group(),base=cache.get(key).clone(),heart=base.children.at(-1),crown=base.children.at(-2)
 base.scale.setScalar(sc[l]);root.add(base)
 const glow=effect(base,halo),ring=effect(base,orbit,false),lower=l===5?effect(base,winterSeal,false):null
 if(lower){
  lower.name='WinterSeal'
  lower.rotation.x=-P/2;lower.position.y=.021;lower.scale.setScalar(3.52)
  lower.material.blending=T.AdditiveBlending
  lower.renderOrder=1
 }
 root.userData.winter={
  animate(t,age,charge=0,disabled=false){
   const a=disabled?10:Math.max(0,age),u=disabled?0:charge,burst=Math.exp(-7*a)
   const h=2.003+.036*Math.sin(2*t)+.147*u-.099*burst
   heart.position.y=h;heart.rotation.y=.54*t;heart.scale.setScalar(1+.066*u)
   crown.position.y=h-1.848;crown.rotation.y=-.285*Math.sin(.82*t)+u*.52
   glow.position.y=h+.477;glow.scale.setScalar(1.956+u*.83+burst)
   glow.visible=!disabled;update(glow,t,.32+.61*u+.95*burst)
   ring.visible=!disabled&&(l>=4||u>.01);ring.position.y=h+.46
   ring.rotation.set(-P/2+.154*Math.sin(t),0,.142*Math.cos(t))
   ring.scale.setScalar(2.03+u*.37);update(ring,t,1.32+u)
   if(lower){lower.visible=!disabled;update(lower,t,.65*u+.81*burst)}
  },
  dispose(){for(const m of [glow,ring,lower])m?.material.dispose()}
 }
 root.userData.winter.animate(0,10)
 return root
}
const wave=`
 float r=length(p),a=atan(p.y,p.x);
 float b=abs(sin(a*3.)),f=cloud(p*6.);
 float ridges=abs(sin(12.*a+2.8*f+1.3*r));
 float crack=(1.-smoothstep(.02,.095,ridges))*(1.-smoothstep(.41,.94,r));
 float circle=exp(-147.*abs(r-.91))+.29*exp(-43.*abs(r-.899));
 float flake=exp(-r*28.*b)*(1.-smoothstep(.46,.56,r));
 float fade=(1.-smoothstep(.56,1.,u))*(1.-smoothstep(.936,1.,r));
 float frost=(1.-smoothstep(.45,.94,r+.34*(f-.5)))*(.16+f*.54);
 gl_FragColor=vec4(vec3(.024,.231,.68)+vec3(.45,1.65,2.92)*(crack+circle+flake),fade*min(1.,frost+circle+flake+crack));`
const mist=`
 float r=length(p);float f=cloud(p*3.1+vec2(t*.41,-t*.78));
 gl_FragColor=vec4(vec3(.19,.56,1.21),u*(1.-smoothstep(.0,1.,r))*smoothstep(.24,.81,f));`
export function winterFX(scene){
 const pools=[],dummy=new T.Object3D(),axis=V(0,1,0)
 function batch(g,m,n){
  const mesh=new T.InstancedMesh(g,m,n)
  mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
  scene.add(mesh);pools.push(mesh)
  return (pos,dir,r,h)=>{
   if(mesh.count>=n||h<=0||r<=0)return
   dummy.position.copy(pos);dummy.scale.set(r,h,r);dummy.quaternion.setFromUnitVectors(axis,dir.normalize())
   dummy.updateMatrix();mesh.setMatrixAt(mesh.count++,dummy.matrix)
  }
 }
 const spike=batch(gem,ice,1024),dust=batch(new T.OctahedronGeometry(1),fire,1024),trail=batch(new T.CylinderGeometry(.88,.03,1,6),fire,840)
 const sprites=new Map()
 function sprite(body,x,y,z,w,h,t,u){
  if(!sprites.has(body))sprites.set(body,{n:0,list:[]})
  const b=sprites.get(body)
  if(b.n>=160||w<=0||h<=0)return
  const o=b.list[b.n]??=effect(scene,body,body!==wave)
  b.n++;o.visible=true;o.position.set(x,y,z);o.scale.set(w,h,1)
  if(body===wave){o.rotation.x=-P/2;o.renderOrder=1}
  update(o,t,u)
 }
 return {
  begin(){for(const b of pools)b.count=0;for(const b of sprites.values())b.n=0},
  finish(){
   for(const b of pools){b.visible=b.count>0;if(b.visible)b.instanceMatrix.needsUpdate=true}
   for(const b of sprites.values())for(let i=b.n;i<b.list.length;i++)b.list[i].visible=false
  },
  bolt(path,f,t,q){
   const pos=V(...path(f)),dir=pos.clone().sub(V(...path(f-.012))).normalize()
   spike(pos.clone().addScaledVector(dir,-.42),dir,.118,.638)
   sprite(halo,pos.x,pos.y,pos.z,1.17,1.17,t,1.42)
   for(let i=0;i<10;i++){
    const k=f-i*.037
    if(k<=0)break
    const a=V(...path(k)),b=V(...path(Math.max(0,k-.038))),d=a.clone().sub(b),len=d.length()
    trail(a.add(b).multiplyScalar(.5),d,.028*(1-i/10),len+.009)
    if(q>0)dust(b.add(V(.035*Math.sin(i),.123*Math.cos(i*2.3+t),.133*Math.sin(3*i+t))),V(0,1,0),.014,.04)
   }
  },
  hit(pos,radius,f,t,q){
   if(f<0||f>=1)return
   const [x,z]=pos,r=radius||1.52,size=1-Math.exp(-10*f),fade=1-f*f
   sprite(wave,x,.064,z,2.18*r*size,2.18*r*size,t,f)
   sprite(halo,x,.24,z,3.36,2.46,t,1.92*Math.exp(-4*f))
   const n=q>1?19:10
   for(let i=0;i<n;i++){
    const a=i*2.39996,g=Math.sqrt(i/n),c=Math.cos(a),s=Math.sin(a)
    const age=Math.max(0,f-.19*g),rise=Math.min(1,age*6.3)
    const h=(1.84-.93*g+.24*Math.cos(i*7.1))*(1-(1-rise)**3)*(1-smooth(.48+.21*g,.998,f))
    spike(V(x+.32*r*g*c,.016,z+.32*r*g*s),V(g*c,1.14-.68*g,g*s),.153*h,h)
    const d=f*(1+.78*Math.cos(i*11)),y=.21+f*(2.9+Math.sin(34*i)*2.1-5.4*f)
    if(y>0)spike(V(x+d*c,y,z+d*s),V(c,Math.sin(6*f+i),s),.039*fade,.232*fade)
    if(i%4===0)sprite(mist,x+r*.55*c*size,.29+.47*f,z+r*.55*s*size,1.92,1.17,t+i,fade)
   }
   for(let i=0;i<(q>1?36:16);i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),d=r*size
    spike(V(x+d*c,.038,z+d*s),V(c*.21,1,s*.21),.051*fade,(.117+.14*Math.cos(i*3)**2)*fade*size)
    dust(V(x+d*c*.81,.185+Math.abs(Math.sin(i*1.7))*f*1.41,z+d*s*.81),V(0,1,0),.019*fade,.057*fade)
   }
  }
 }
}
function smooth(a,b,x){const v=Math.min(1,Math.max(0,(x-a)/(b-a)));return v*v*(3-2*v)}
