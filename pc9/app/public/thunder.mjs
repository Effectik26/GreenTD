import * as T from './three.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const P=Math.PI,V=(...a)=>new T.Vector3(...a),rank=v=>v<5?v+1:v-2,sc=[0,.755,.815,.88,.946,1],cache=new Map()
const mat=(color,metalness=.12,roughness=.56,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
const tin=mat(0x493029,.52,.39),copper=mat(0xb37548,.53,.28),gold=mat(0xf4bb71,.54,.27,0x412304),silver=mat(0xabbadd,.52,.31),rock=mat(0x776989),slate=mat(0x998995),dark=mat(0x1b1228),fire=mat(0xffafff,.1,.47,0xad29ff,1.85),cloth=mat(0x42207b),iron=mat(0x3f3351,.56,.37),hot=mat(0x720dda,.2,.44,0x7800e3,.78)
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
 vec3 c=mix(vec3(.082,.002,.332),vec3(.453,.019,2.3),b)+vec3(.804,.355,2.08)*(vein*.27+seam*1.58+pow(1.-h,3.)+2.*pow(h,8.));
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
 const bolt=[[.026,.156],[-.089,-.014],[-.008,.006],[-.048,-.167],[.083,.045],[.002,.021]]
 cyl(dark,0,.132,0,.978,.264,.91,16)
 cyl(rock,0,.88,0,.689,1.32,.346,12)
 cyl(iron,0,1.942,0,.364,1.268,.23,12)
 for(let j=0;j<12;j++)rad(j*P/6,()=>{
  box(rock,0,.147,.858,.442,.237,.235,-.103)
  box(j%3?slate:trim,0,.264,.869,.437,.076,.261)
  box(iron,0,.046,.897,.482,.091,.292)
  if(j%3!==0){
   box(rock,0,.303,.75,.197,.515,.237,-.268)
   stone(slate,0,.624,.627,.136,.287)
   stone(trim,0,.346,.865,.06,.078)
   if(l>=2){
    box(rock,0,.189,.983,.244,.235,.211,-.145)
    box(slate,0,.07,1.019,.293,.094,.236)
    box(trim,0,.327,.982,.269,.056,.224)
    box(iron,0,.392,.975,.181,.084,.169)
    const big=l>=4&&j%3===1
    jewel(0,.401,.984,big?.084:.053,big?.36:.159)
   }
  }else{
   box(tin,0,.151,.987,.307,.187,.064)
   stone(trim,0,.151,1.024,.066,.085)
   for(const s of [-1,1])box(trim,s*.169,.153,.99,.035,.207,.058)
  }
 })
 for(let j=0;j<8;j++)rad((j+.5)*P/4,()=>{
  box(iron,0,.999,.515,.134,1.403,.161,-.227)
  for(let k=0;k<5;k++)box(k%2?slate:rock,0,.562+.207*k,.724-.047*k,.116,.196,.096,-.218)
  box(rock,0,.493,.714,.217,.429,.178,-.235)
  box(slate,0,.679,.68,.208,.122,.221,-.189)
  stone(rock,0,.834,.632,.129,.284)
  box(iron,0,1.921,.342,.086,1.018,.123,-.114)
  if(l>=3)box(trim,0,1.875,.41,.022,.872,.032,-.114)
 })
 for(let j=0;j<4;j++)rad(j*P/2,()=>{
  if(l>1){
   box(dark,0,.478,.676,.34,.405,.136)
   jewel(0,.265,.768,.14,.448)
   for(const s of [-1,1]){
    box(slate,.192*s,.415,.749,.083,.307,.147)
    box(slate,s*.102,.669,.751,.081,.30,.144,0,s*.746)
    box(trim,s*.081,.64,.826,.023,.233,.026,0,s*.741)
    box(trim,s*.155,.423,.826,.023,.276,.027)
   }
   box(trim,0,.299,.769,.378,.038,.147)
   jewel(0,.29,.868,.059,.224)
  }
  box(dark,0,1.354,.434,.225,1.054,.066,-.183)
  const panel=new T.Group();panel.position.set(0,1.33,.485);panel.rotation.x=-.183;p.add(panel)
  const prev=p;p=panel
  jewel(0,-.454,0,.115,.913)
  for(const s of [-1,1]){
   box(trim,s*.125,0,.024,.029,.699,.054)
   box(trim,s*.064,.411,.024,.034,.198,.057,0,s*.703)
   box(trim,s*.067,-.391,.024,.034,.185,.057,0,-s*.73)
  }
  stone(slate,0,-.437,.085,.074,.139)
  p=prev
  if(l>=2){
   stone(iron,0,2.34,.301,.097,.224)
   jewel(0,2.204,.37,.058,.228)
  }
 })
 for(let j=0;j<4;j++)rad(j*P/2+P/4,()=>{
  box(iron,0,.815,.546,.303,.985,.195,-.246)
  box(trim,0,1.221,.49,.238,.063,.191)
  stone(rock,0,1.327,.489,.112,.257)
  const prev=p;p=new T.Group();prev.add(p)
  p.position.set(0,.88,.68);p.rotation.x=-.242
  const size=l===1?.695:.944
  badge(trim,sash,0,0,size);badge(cloth,sash,.009,.014,size*.91)
  badge(fire,bolt,.016,.038,size*.79)
  rod(trim,[-.211,.275,.033],[.211,.275,.033],.023)
  for(const s of [-1,1])stone(gold,s*.21,.274,.031,.031,.058)
  p=prev
 })
 cyl(tin,0,2.482,0,.29,.094,.273)
 ring(trim,0,2.52,0,.268,.019)
 cyl(hot,0,2.564,0,.162,.073,.096)
 for(let i=0;i<4;i++)rad(P/4+i*P/2,()=>{
  rod(iron,[0,2.303,.19],[0,2.566,.327],.094,.112,5)
  rod(rock,[0,2.566,.327],[0,2.843,.233],.132,.006,5)
  if(l>=3)rod(trim,[0,2.588,.429],[0,2.843,.233],.026,.004,4)
  if(l>=4){
   rod(iron,[0,2.029,.297],[0,2.241,.606],.083,.091,5)
   rod(rock,[0,2.241,.606],[0,2.527,.511],.104,.004,5)
   jewel(0,2.207,.682,.034,.113)
  }
 })
 bake(R)
 // Both bands use a twisted centre line and solid beveled edges.
 const hoops=p=new T.Group()
 const turns=l>=4?2:1
 for(let j=0;j<turns;j++){
  const radius=j===0?(l===1?.76:.872):1.033
  const n=hi?44:28
  const gap=turns===2?.217:0
  function at(a,y=0,d=0){
   const h=turns===1?0:.105-j*.278+.187*(a/P-1)
   return [Math.sin(a)*(radius+d),h+y,Math.cos(a)*(radius+d)]
  }
  for(let k=0;k<n;k++){
   const a=gap+(2*P-2*gap)*k/n,b=gap+(2*P-2*gap)*(k+1)/n
   const dir=(a+b)/2,len=(b-a)*radius
   const prev=p;p=new T.Group();prev.add(p)
   p.position.set(...at(dir));p.rotation.y=dir
   p.rotation.z=turns===2?.06:0
   const h=l===1?.072:.099
   put(new T.BoxGeometry(len+.006,h,.064),tin,0,0,0)
   for(const s of [-1,1])put(new T.BoxGeometry(len+.005,.019,.075),trim,0,s*h*.5,0)
   if(l>=2){
    const m=l>=3?fire:gold
    const r=(a,b)=>rod(m,[a[0],a[1],.035],[b[0],b[1],.035],.0056,.0056,4)
    if(k%3===0){r([-.023,0],[0,.026]);r([0,.026],[.023,0]);r([.023,0],[0,-.026]);r([0,-.026],[-.023,0])}
    if(k%3===1){r([-.019,-.026],[0,.027]);r([0,.027],[.023,-.026]);r([-.011,-.009],[.013,-.009])}
    if(k%3===2){r([-.019,.026],[.016,.001]);r([.016,.001],[-.017,-.026])}
   }
   if(turns===2&&(k===0||k===n-1))box(trim,0,0,0,.043,.139,.096)
   p=prev
  }
 }
 bake(hoops);R.add(hoops)
 const heart=p=new T.Group()
 jewel(0,0,0,.12+.011*l,.536+.041*l)
 bake(heart);R.add(heart)
 return R
}
export const spireHeight=l=>(2.886+.02*l)*sc[l]
const corona=`float r=length(p);gl_FragColor=vec4(vec3(.66,.059,2.85),u*pow(max(0.,1.-r),2.44));`
const strike=`float r=length(p),a=atan(p.y,p.x);
 float width=.78+.021*sin(17.*a)+.019*cos(27.*a+t);
 float f=abs(sin(5.*a+cloud(p*6.)*2.3));
 float line=exp(-69.*abs(r-width))+exp(-48.*f)*(1.-smoothstep(.52,.82,r));
 gl_FragColor=vec4(vec3(.37,.047,1.96)+vec3(1.35,1.44,2.4)*line,(line+1.-smoothstep(.0,.72,r))*u);`
const filament=new T.CylinderGeometry(1,1,1,5),up=V(0,1,0)
const white=new T.MeshBasicMaterial({color:new T.Color(2.95,2.21,5.43)})
const blue=new T.MeshBasicMaterial({color:new T.Color(.133,.049,1.84),transparent:true,blending:T.AdditiveBlending,opacity:.44,depthWrite:false})
function network(parent,count){
 const helper=new T.Object3D(),lines=new T.InstancedMesh(filament,white,count),aura=new T.InstancedMesh(filament,blue,count)
 for(const o of [lines,aura]){o.frustumCulled=false;o.visible=false;o.count=0;parent.add(o)}
 function segment(x,y,r){
  if(lines.count>=count||r<.0003)return
  const d=y.clone().sub(x),h=d.length()
  if(h<.0001)return
  helper.position.copy(x).lerp(y,.5);helper.quaternion.setFromUnitVectors(up,d.normalize())
  for(const o of [lines,aura]){
   const w=o===lines?r:r*3.82
   helper.scale.set(w,h+r,w);helper.updateMatrix();o.setMatrixAt(o.count++,helper.matrix)
  }
 }
 function arc(start,end,r,t,n,branch=true){
  const d=start.distanceTo(end),mag=Math.min(.24,d*.13)
  let old=start
  for(let i=1;i<=n;i++){
   const u=i/n,a=i*47.34+Math.floor(t*23)*19.127
   const pt=start.clone().lerp(end,u)
   if(i<n)pt.addScaledVector(V(Math.sin(2.92*a),Math.sin(4.5*a),Math.cos(2.27*a)),mag*Math.sin(P*u)**.6)
   segment(old,pt,r*(1-.32*u))
   if(branch&&i%5===3&&i<n-1)arc(pt,pt.clone().addScaledVector(V(Math.sin(a),Math.cos(1.31*a),Math.sin(a*.87)),mag*2.31),r*.48,t+i,4,false)
   old=pt
  }
 }
 return {arc,segment,begin(){lines.count=aura.count=0},finish(){for(const o of [lines,aura]){o.visible=o.count>0;if(o.visible)o.instanceMatrix.needsUpdate=true}},dispose(){lines.dispose();aura.dispose()}}
}
export function createSpire(v,hi){
 const key=v+8*Number(!!hi),l=rank(v)
 if(!cache.has(key))cache.set(key,model(v,hi))
 const root=new T.Group(),base=cache.get(key).clone(),heart=base.children.at(-1),hoops=base.children.at(-2)
 base.scale.setScalar(sc[l]);root.add(base)
 const glow=effect(base,corona),pool=effect(base,corona,false),wires=network(base,96)
 pool.rotation.x=-P/2;pool.position.y=.019;pool.scale.setScalar(3.51)
 root.userData.spire={
  animate(t,age,charge=0,disabled=false){
   const u=disabled?0:charge,flash=disabled?0:Math.exp(-Math.max(age,0)*9)
   const y=2.619+.032*Math.sin(2.4*t)+u*.086
   heart.position.y=y;heart.rotation.y=.68*t
   const phase=.62*t+.27*u*u+.27*flash
   hoops.position.y=2.008+.054*Math.sin(1.87*t)
   hoops.rotation.set(.092*Math.cos(t),phase,l<2?.01:.146+.072*Math.sin(t*.87),'ZXY')
   hoops.updateMatrix()
   glow.position.y=y+.281;glow.scale.setScalar(1.43+u+flash);glow.visible=pool.visible=!disabled
   update(glow,t,.46+.79*u+1.3*flash);update(pool,t,.38+.87*u+1.3*flash)
   wires.begin()
   if(!disabled&&(l>=4||u>.12||flash>.1)){
    const from=V(0,y+.291,0)
    for(let i=0;i<(l===5||u>.53?2:1);i++){
     const a=i*P+.58+.31*Math.sin(t*2.07+i),r=i&&l>=4?1.033:.872
     const pt=V(Math.sin(a)*r,l>=4?.105-i*.278+.187*(a/P-1):0,Math.cos(a)*r).applyMatrix4(hoops.matrix)
     const w=.007+.009*u+.004*Math.sin(19*t+i*7)**2
     const elbow=pt.clone().multiplyScalar(1.13);elbow.y=y+.13
     wires.arc(from,elbow,w,t+i,7,false);wires.arc(elbow,pt,w,t+i,8)
     if(l===5||u>.62)wires.arc(pt,V(.522*Math.sin(t+i*P),1.316,.522*Math.cos(t+i*P)),w*.77,t*1.17+i,10)
    }
   }
   wires.finish()
  },
  dispose(){glow.material.dispose();pool.material.dispose();wires.dispose()}
 }
 root.userData.spire.animate(0,10)
 return root
}
export function spireFX(scene){
 const wires=network(scene,3500),lights=[],hits=[]
 let n=0,m=0
 function light(p,w,t,u){
  if(n>=130)return
  const o=lights[n]??=effect(scene,corona);n++;o.visible=true;o.scale.setScalar(w);o.position.copy(p);update(o,t,u)
 }
 return {
  begin(){n=m=0;wires.begin()},
  finish(){wires.finish();for(let i=n;i<lights.length;i++)lights[i].visible=false;for(let i=m;i<hits.length;i++)hits[i].visible=false},
  bolt(from,to,a,t,detail){
   const x=V(...from),y=V(...to),k=.016+.016*(1-a)
   wires.arc(x,y,k,t,detail>1?19:9,detail>0)
   if(detail>1)wires.arc(x,y,k*.49,t+.263,14,false)
   light(x,1.38,t,1.52);light(y,1.97,t,1.82)
  },
  hit(pos,y,f,t,detail){
   if(f<0||f>=1||m>=86)return
   const center=V(pos[0],.053,pos[1]),w=1-Math.exp(-12*f),power=(1-f)**2
   const o=hits[m]??=effect(scene,strike,false);m++;o.visible=true;o.rotation.x=-P/2;o.position.copy(center)
   o.scale.setScalar(2.16*w);update(o,t,1-f)
   light(V(pos[0],y*.64,pos[1]),2.58,t,2.61*power)
   if(f<.61)wires.arc(center,V(pos[0],y+.79*power,pos[1]),.035*power,t,8,false)
   for(let i=0;i<(detail>1?12:5);i++){
    const a=i*2.4,r=.61*w
    const end=V(pos[0]+r*Math.cos(a),.082+(.54+.55*Math.sin(i*7.1))*w*(1-f),pos[1]+r*Math.sin(a))
    wires.segment(center.clone().lerp(end,f),end,.016*power)
   }
  }
 }
}
