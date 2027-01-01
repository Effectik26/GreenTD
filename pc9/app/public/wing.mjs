import * as T from './three.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const P=Math.PI,V=(...a)=>new T.Vector3(...a),rank=v=>v<5?v+1:v-2,sc=[0,.755,.815,.88,.946,1],cache=new Map()
const mat=(color,metalness=.12,roughness=.56,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
const tin=mat(0x493029,.52,.39),copper=mat(0xb37548,.53,.28),gold=mat(0xf4bb71,.54,.27,0x412304),silver=mat(0xabbadd,.52,.31),rock=mat(0x7f728b),slate=mat(0x998995),dark=mat(0x1b1228),fire=mat(0xffafff,.1,.47,0xad29ff,1.85),cloth=mat(0x60198c),iron=mat(0x44384a,.56,.37),hot=mat(0x720dda,.2,.44,0x7800e3,.78)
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
const amethyst=new T.ShaderMaterial({transparent:true,depthWrite:true,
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
 vec3 c=mix(vec3(.082,.002,.332),vec3(.564,.014,1.97),b)+vec3(.804,.355,2.08)*(vein*.27+seam*1.58+pow(1.-h,3.)+2.*pow(h,8.));
 gl_FragColor=vec4(c,.93+.07*seam);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
function prism(){
 const points=[],uv=[],segments=6
 const vertex=(i,j,u)=>{
  const a=i*P/3+[0,0,.077,.077][j],r=[0,1,.846,0][j]
  const h=[0,.42+.018*(i%2),.574+.038*(i%2),1][j]
  points.push(Math.sin(a)*r,h,Math.cos(a)*r);uv.push(u,h)
 }
 for(let i=0;i<segments;i++)for(let j=0;j<3;j++){
  if(j!==0){vertex(i,j,0);vertex(i+1,j,1);vertex(i,j+1,j===2?.5:0)}
  if(j!==2){vertex(i+1,j,j===0?.5:1);vertex(i+1,j+1,1);vertex(i,j+1,0)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
const gem=prism()
const moss=mat(0x6c7435),edge=mat(0xdcb3ff,.53,.232,0x7614c3,1.14)
for(const m of [edge,iron,silver])m.side=T.DoubleSide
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
   o.castShadow=o.receiveShadow=m!==hot&&m!==fire&&m!==amethyst
   group.add(o)
  }
 }
 function badge(m,points,y,z,size,depth=.01){
  const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a*size,b*size)))
  shape.closePath()
  put(new T.ExtrudeGeometry(shape,{depth,bevelThickness:.004,bevelSize:.004,bevelSegments:1}),m,0,y,z)
 }
 const sash=[[-.177,.28],[-.177,-.16],[0,-.355],[.177,-.16],[.177,.28]]
 function jewel(x,y,z,r,h){
  const o=put(gem,amethyst,x,y,z);o.scale.set(r,h,r)
 }
 const sigil=[[.109,.058],[.081,.127],[.024,.153],[-.044,.146],[-.103,.089],[-.13,.002],[-.094,.054],[-.045,.081],[-.067,.037],[-.061,-.024],[-.016,-.068],[.011,-.116],[-.006,-.17],[.04,-.131],[.047,-.074],[.003,-.011],[-.005,.03],[.032,.079],[.076,.085]]
 cyl(dark,0,.137,0,.882,.274,.834,12)
 cyl(iron,0,1.026,0,.711,1.65,.403,12)
 for(let i=0;i<12;i++)rad(i*P/6,()=>{
  box(rock,0,.131,.799,.394,.228,.238,-.083)
  box(i%3?iron:slate,0,.247,.807,.401,.063,.245)
  if(i%3!==0&&hi)for(let j=0;j<3;j++){
   put(new T.DodecahedronGeometry(.036+rand()*.064),rock,.31*rand()-.16,.042,.981,rand(),rand())
   for(let s=0;s<4;s++)put(new T.ConeGeometry(.021,.063+rand()*.115,4),moss,.29*rand()-.15,.063,.938+rand()*.096,.56*rand(),.3,rand()-.5)
  }
 })
 for(let i=0;i<8;i++)rad((i+.5)*P/4,()=>{
  box(rock,0,1.02,.573,.146,1.596,.162,-.165)
  box(iron,0,1.121,.636,.09,1.255,.075,-.165)
  for(let j=0;j<4;j++)box(rock,0,.829+.222*j,.734-.037*j,.09,.216,.058,-.165)
  box(rock,0,.406,.765,.229,.633,.238,-.231)
  box(slate,0,.691,.719,.268,.115,.274,-.104)
  box(slate,0,.219,.926,.217,.469,.203,-.488)
  box(iron,0,.063,1.012,.238,.097,.212)
  if(l>=3)box(trim,0,.721,.726,.275,.031,.283)
 })
 for(let i=0;i<4;i++)rad(i*P/2,()=>{
  if(i%2===0){
   for(let s=0;s<2;s++)box(slate,0,.067+s*.113,1.006-.113*s,.461,.101,.192)
   box(rock,0,.63,.682,.216,.716,.095,-.151)
   stone(iron,0,.572,.747,.113,.266)
  }else{
   box(rock,0,.358,.851,.333,.664,.293,-.118)
   box(slate,0,.703,.838,.424,.137,.388)
   box(trim,0,.667,.846,.432,.037,.386)
   cyl(tin,0,.826,.838,.117,.102,.183,8)
   ring(trim,0,.879,.838,.16,.022)
   if(l>=2)jewel(0,.874,.838,.072,l>=4?.275:.163)
  }
  const prev=p;p=new T.Group();prev.add(p)
  p.position.set(0,1.337,.634);p.rotation.x=-.182
  const size=i%2?.85:1.133
  p.scale.set(size,1.338*size,size)
  badge(trim,sash,0,0,1);badge(cloth,sash,.007,.014,.921)
  if(l>=3)badge(gold,sigil,-.012,.035,.812)
  else jewel(0,-.192,.055,.066,.312)
  rod(iron,[-.197,.287,.027],[.197,.287,.027],.03)
  for(const s of [-1,1])stone(gold,s*.208,.286,.029,.035,.054)
  p=prev
 })
 cyl(iron,0,1.86,0,.558,.209,.599,12)
 for(const y of [1.77,1.956])cyl(trim,0,y,0,.607,.034,.607,12)
 for(let i=0;i<12;i++)rad(i*P/6,()=>{
  box(i%3?rock:iron,0,1.872,.566,.29,.154,.096)
  if(i%3===0){
   stone(trim,0,1.837,.643,.143,.236)
   stone(iron,0,1.855,.696,.097,.181)
   if(l>=2)jewel(0,1.74,.764,.055,.228)
  }
 })
 cyl(tin,0,1.996,0,.382,.092,.323,12)
 cyl(iron,0,2.284,0,.217,.551,.151,10)
 for(let i=0;i<8;i++)rad(i*P/4,()=>box(rock,0,2.327,.168,.041,.393,.057,-.082))
 cyl(tin,0,2.551,0,.146,.138,.226,12)
 cyl(trim,0,2.622,0,.254,.046,.254,12)
 ring(silver,0,2.656,0,.236,.02)
 if(l>=4)for(const s of [-1,1])rad(s*P/2,()=>{
  rod(iron,[0,2.591,.162],[0,2.712,.396],.091,.119,5)
  rod(slate,[0,2.714,.396],[0,2.92,.309],.119,.065,5)
  rod(silver,[0,2.92,.309],[0,3.115,.175],.067,.003,5)
  rod(trim,[0,2.716,.495],[0,3.115,.175],.029,.001,4)
 })
 bake(R)
 const rotor=p=new T.Group()
 cyl(iron,0,0,0,.273,.192,.278,10)
 for(const s of [-1,1])ring(trim,0,s*.09,0,.257,.023)
 for(let j=0;j<(l<4?2:4);j++)rad(j*P/2+(l<4?(j+1)*P/2:0),()=>{
  const y=j%2?.057:-.094
  if(l===1){
   box(iron,0,0,.371,.194,.163,.311)
   box(trim,0,0,.506,.217,.189,.059)
   return
  }
  rod(iron,[0,0,.16],[0,y,.867],.121,.071,6)
  rod(trim,[0,.073,.225],[0,y+.057,.829],.039,.022,5)
  rod(tin,[0,y,.681],[0,y,.818],.104,.116,6)
  rod(trim,[0,y,.761],[0,y,.815],.123,.117,6)
  stone(gold,0,y,.824,.099,.125)
  const handle=p;p=new T.Group();handle.add(p)
  p.position.set(0,y,.879);p.rotation.z=.32;p.scale.setScalar(l===2?.782:l===3?.92:1)
  // Swept spine, bevels and luminous cutting edge, with a closed cross section.
  const section=(a,k)=>{
   const width=Math.pow(Math.max(.00003,Math.sin(P*a)),.728)
   const angle=1.494-a*1.596
   const [side,offset]=[[0,.108],[.054,.043],[.077,-.042],[0,-.207],[-.077,-.042],[-.054,.043],[0,.108]][k]
   const r=.617+offset*width
   return [side*width,.37-.754*a*a+Math.sin(angle)*(r-.617),-.314+Math.cos(angle)*r+.163*Math.sin(P*a)+.335*a]
  }
  const n=hi?26:14
  for(let k=0;k<6;k++){
   const pts=[],uv=[]
   for(let i=0;i<n;i++)for(const [di,dk] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){
    pts.push(...section((i+di)/n,k+dk));uv.push((i+di)/n,dk)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   put(g,[edge,silver,iron,iron,silver,edge][k],0,0,0)
  }
  for(let i=0;i<n;i++){
   rod(l>=3?fire:silver,section(i/n,0),section((i+1)/n,0),.009,.009,5)
   for(const k of [2,4])rod(trim,section(i/n,k),section((i+1)/n,k),.008,.008,4)
  }
  rod(iron,[0,0,-.148],[0,.122,.307],.091,.092,6)
  rod(iron,[0,.122,.259],[0,.191,.372],.121,.106,6)
  rod(trim,[0,.153,.295],[0,.185,.35],.122,.116,6)
  stone(iron,0,.087,.219,.088,.153)
  for(const s of [-1,1])rod(trim,[s*.057,.087,.003],[s*.071,.188,.207],.032,.008,5)
  p=handle
 })
 bake(rotor);R.add(rotor)
 const core=p=new T.Group()
 jewel(0,0,0,.158,.436)
 bake(core);R.add(core)
 return R
}
const bloom=`float r=length(p);gl_FragColor=vec4(vec3(1.18,.032,2.17),u*pow(max(0.,1.-r),2.39));`
const flame=`float h=.5+.5*p.y;
 float f=cloud(p*2.9-vec2(.0,t*3.3));
 float k=1.-abs(p.x+.61*(f-.51)+.13*h*sin(t*6.+h*5.))*1.67-h*1.24+.9*(f-.49);
 gl_FragColor=vec4(vec3(1.52+.75*k,.031+1.16*pow(max(0.,k),3.),3.),smoothstep(.03,.24,k)*smoothstep(.0,.16,h)*(1.-smoothstep(.74,.99,h)));`
const circle=`float r=length(p),a=atan(p.y,p.x);
 float d=abs(r-.827);
 float light=exp(-125.*d)+.28*exp(-24.*d);
 float glint=pow(.5+.5*cos(a*4.-t*2.3),12.);
 gl_FragColor=vec4(vec3(1.67,.068,3.27)+vec3(.57,.89,1.)*glint,light*u);`
export const wingHeight=l=>sc[l]*2.244
export function createWing(v,hi){
 const key=v+8*Number(!!hi),l=rank(v)
 if(!cache.has(key))cache.set(key,model(v,hi))
 const root=new T.Group(),base=cache.get(key).clone(),core=base.children.at(-1),rotor=base.children.at(-2)
 base.scale.setScalar(sc[l]);root.add(base);rotor.position.y=2.241
 const halo=effect(base,bloom),pool=effect(base,circle,false),spin=effect(base,circle,false)
 pool.position.y=.023;pool.rotation.x=spin.rotation.x=-P/2;pool.scale.setScalar(3.04)
 spin.position.y=2.214;spin.scale.setScalar(3.447)
 const lights=[halo,pool,spin]
 if(l>=4)for(const s of [-1,1]){
  const f=effect(base,flame),g=effect(base,bloom)
  f.position.set(.839*s,1.1,0);f.scale.set(.34,.535,1)
  g.position.set(.839*s,1.047,0);g.scale.setScalar(.859)
  lights.push(f,g)
 }
 let previous,angle=0
 root.userData.wing={
  animate(t,age,charge=0,disabled=false){
   const dt=previous==null?0:Math.max(0,Math.min(.12,t-previous));previous=t
   const kick=disabled?0:Math.exp(-7*Math.max(0,age)),u=disabled?0:charge
   if(!disabled&&l>1)angle=(angle+dt*(.257+u*u*14.2+kick*15))%(P*2)
   rotor.rotation.y=angle;rotor.position.y=2.241+.052*u-.066*kick
   core.position.y=2.669+.024*Math.sin(t*2.35)+u*.117;core.rotation.y=t*.75
   halo.position.y=core.position.y+.207;halo.scale.setScalar(1.154+u*.74)
   for(const o of lights){o.visible=!disabled;update(o,t,.58+.65*u+.41*kick)}
   pool.visible=!disabled&&l===5;update(pool,t,.97+.61*u)
   spin.visible=!disabled&&l>1&&(kick+u>.035);update(spin,t,.89*(u+kick))
  },
  dispose(){for(const o of lights)o.material.dispose()}
 }
 root.userData.wing.animate(0,10)
 return root
}

// One logical hit, paired crescents converging on the same target.
function crescent(){
 const pts=[],uv=[]
 const at=(u,k)=>{
  const w=Math.sin(u*P),a=(u-.5)*2.75
  const [x,y]=[[.0,0],[-.068,.044],[-.147,.0],[-.068,-.044],[0,0]][k]
  const r=.44+w*x
  pts.push(Math.cos(a)*r-.238,y*w,Math.sin(a)*r);uv.push(u,k*.25)
 }
 for(let j=0;j<22;j++)for(let k=0;k<4;k++)
  for(const [da,db] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]])at((j+da)/22,k+db)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.computeVertexNormals();return geo
}
const moon=new T.ShaderMaterial({side:T.DoubleSide,
 vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 q;void main(){
 float edge=pow(abs(q.y*2.-1.),3.);float rib=exp(-26.*abs(abs(q.y-.5)-.255));
 gl_FragColor=vec4(vec3(.54,.034,1.45)+vec3(2.52,.95,2.41)*rib+vec3(2.1,1.19,2.7)*edge,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
const cut=`float v=abs(p.y+.24*p.x*p.x);
 float edge=exp(-49.*v),f=exp(-9.*v);
 gl_FragColor=vec4(vec3(1.74,.028,2.6)+vec3(1.3,1.55,1.1)*edge,(edge+f*.66)*u*(1.-smoothstep(.41,1.,abs(p.x))));`
const white=new T.MeshBasicMaterial({color:new T.Color(3.,1.24,3.43)})
const trail=new T.MeshBasicMaterial({color:new T.Color(.95,.032,1.64),opacity:.73,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
export function wingFX(scene){
 const batches=[],helper=new T.Object3D(),axis=V(0,1,0)
 function batch(g,m,n){
  const obj=new T.InstancedMesh(g,m,n)
  obj.frustumCulled=false;obj.visible=false;obj.count=0
  scene.add(obj);batches.push(obj)
  return (pos,dim,dir,rot)=>{
   if(obj.count>=n)return
   helper.position.copy(pos);helper.scale.copy(dim)
   if(dir)helper.quaternion.setFromUnitVectors(axis,dir.normalize())
   else helper.rotation.copy(rot)
   helper.updateMatrix();obj.setMatrixAt(obj.count++,helper.matrix)
  }
 }
 const blades=batch(crescent(),moon,270),streak=batch(new T.CylinderGeometry(1,.62,1,5),trail,3900),shard=batch(new T.OctahedronGeometry(),white,1200)
 const sprites=new Map()
 function sprite(body,pos,w,h,t,u,angle=0){
  if(!sprites.has(body))sprites.set(body,{n:0,list:[]})
  const b=sprites.get(body)
  if(b.n>=148||w<=0||h<=0)return
  const o=b.list[b.n]??=effect(scene,body,body===bloom)
  b.n++;o.visible=true;o.position.copy(pos);o.scale.set(w,h,1)
  if(body===cut)o.rotation.z=angle
  update(o,t,u)
 }
 return {
  begin(){for(const b of batches)b.count=0;for(const b of sprites.values())b.n=0},
  finish(){
   for(const b of batches){b.visible=b.count>0;if(b.visible)b.instanceMatrix.needsUpdate=true}
   for(const b of sprites.values())for(let i=b.n;i<b.list.length;i++)b.list[i].visible=false
  },
  bolt(from,to,f,t,q,l=5){
   const start=V(...from),end=V(...to),dir=end.clone().sub(start),yaw=Math.atan2(-dir.z,dir.x)
   const side=V(-dir.z,0,dir.x).normalize(),tilt=Math.atan2(dir.y,Math.hypot(dir.x,dir.z))
   const n=l<3?1:l<5?2:3
   for(let i=0;i<n;i++){
    const s=i-(n-1)/2
    const at=u=>start.clone().lerp(end,u+.079*s*Math.sin(P*u)).addScaledVector(side,s*.84*Math.sin(P*u)).add(V(0,(.13-.26*s)*Math.sin(P*u),0))
    const pos=at(f),rot=new T.Euler(.72+.24*s+.32*Math.sin(f*P*2),yaw,tilt,'YZX')
    blades(pos,V(1,1,1),null,rot)
    sprite(bloom,pos,.907,.907,t,.464)
    for(const j of [-1,1]){
     const off=V(-.109,0,j*.376).applyEuler(rot)
     for(let k=0;k<(q>1?8:4);k++){
      const a=f-k*.034
      if(a<=0)break
      const x=at(a).add(off),y=at(Math.max(0,a-.036)).addScaledVector(off,.94)
      const d=x.clone().sub(y),r=.024*(1-k/8)
      streak(x.lerp(y,.5),V(r,d.length()+.009,r),d)
     }
    }
   }
  },
  hit(pos,y,f,t,q){
   if(f>=1||f<0)return
   const p=V(pos[0],y,pos[1]),fade=(1-f)**2
   sprite(bloom,p,2.5,2.5,t,2.42*fade)
   sprite(cut,p,2.53,.89,t,2.01*fade,.82)
   if(f>.08)sprite(cut,p,1.91,.65,t,1.55*fade,-.61)
   for(let i=0;i<(q>1?19:9);i++){
    const a=2.4*i,d=V(Math.cos(a),Math.sin(a),.52*Math.sin(i*31.7)).normalize()
    const point=p.clone().addScaledVector(d,(.26+1.18*f)*(.8+.27*Math.sin(i*37)))
    point.y-=.38*f*f
    shard(point,V(.038*fade,(.21+.127*Math.cos(i*2))*fade,.024*fade),d)
   }
  }
 }
}
