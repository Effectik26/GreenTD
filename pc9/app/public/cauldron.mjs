import * as T from './three.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const P=Math.PI,V=(...a)=>new T.Vector3(...a),rank=v=>v<5?v+1:v-2,sc=[0,.755,.815,.88,.946,1],cache=new Map()
export const kettleHeight=l=>2*sc[l]
const mat=(color,metalness=.12,roughness=.56,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
const tin=mat(0x493029,.52,.39),copper=mat(0xb37548,.53,.28),gold=mat(0xf4bb71,.54,.27,0x412304),silver=mat(0xabbadd,.52,.31),rock=mat(0x736683),slate=mat(0xa095a1),dark=mat(0x22182a),fire=mat(0xffb21a,.1,.47,0xff5400,2.7),green=mat(0x85e401,.18,.14,0x65c902,.81),cloth=mat(0x631583),violet=mat(0x8926f9,.28,.23,0x4d09be)
if(typeof document!=='undefined'){
 for(const [name,mats] of [['mossy_rock',[rock,slate]],['cobblestone_floor_08',[tin,copper]]]){
  const load=f=>{const t=new T.TextureLoader().load('./'+name+'-'+f+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  const map=load('Diffuse');map.colorSpace=T.SRGBColorSpace
  const normalMap=load('nor_gl')
  for(const m of mats){m.normalMap=normalMap;m.normalScale.setScalar(.35);if(m===rock||m===slate){m.map=map;m.color.multiplyScalar(2.1)}}
 }
}
for(const m of [tin,copper,gold,silver])m.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 r=reflect(-normalize(vViewPosition),normal);
 outgoingLight+=vec3(.92,.63,.38)*pow(max(0.,dot(r,normalize(vec3(.33,.63,.66)))),10.)+vec3(.28,.18,.32)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 #include <opaque_fragment>`)
}
const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec3 N;void main(){N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 N;void main(){vec3 v=normalize(N);float e=pow(1.-abs(v.z),2.);float g=pow(max(0.,dot(v,normalize(vec3(-.51,.44,.76)))),70.)+exp(-88.*abs(v.x-.73))*.63;gl_FragColor=vec4(vec3(.14,.48,.034)+vec3(.7,1.,.63)*e+vec3(1.7)*g,min(.92,.19+.79*e+g));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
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
 function pipe(points,r){
  const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)))
  put(new T.TubeGeometry(curve,hi?36:18,r,hi?10:6,false),copper,0,0,0)
  for(const t of [.061,.349,.678,.961]){
   const q=curve.getPoint(t),d=curve.getTangent(t)
   for(const [offset,m,w] of [[0,tin,1.38],[.023,trim,1.3]])rod(m,q.clone().addScaledVector(d,offset-.016).toArray(),q.clone().addScaledVector(d,offset+.016).toArray(),r*w)
  }
 }
 cyl(dark,0,.105,0,1.01,.21,.935,12)
 cyl(rock,0,.66,0,.839,1.03,.69,8).rotation.y=P/8
 for(let i=0;i<12;i++)rad(i*P/6,()=>{
  box(i%3?rock:slate,0,.113,.899,.459,.19+rand()*.042,.238)
  if(hi&&i)for(let j=0;j<3;j++)put(new T.DodecahedronGeometry(.046+rand()*.082),rock,.34*rand()-.17,.05,1.037,rand(),rand())
 })
 for(let i=0;i<8;i++)rad(i*P/4,()=>{
  if(i%2){
   box(rock,0,.643,.77,.28,.933,.244,-.168)
   box(slate,0,.267,.897,.348,.305,.293,-.22)
   box(rock,0,.532,.861,.311,.21,.25,-.25)
   box(slate,0,.649,.844,.322,.06,.273)
   box(tin,0,1.104,.753,.332,.223,.244)
   for(const s of [-1,1])stone(trim,s*.101,1.11,.88,.024,.027)
   return
  }
  const w=i%4?.123:.205
  box(dark,0,.499,.744,2*w+.164,.574,.11)
  box(fire,0,.454,.812,2*w,.421,.027)
  ball(fire,0,.645,.81,w,.16).scale.z=.145
  for(const s of [-1,1]){
   for(let j=0;j<3;j++)box(j%2?rock:slate,s*(w+.052),.316+j*.134,.803,.103,.13,.15)
   for(let j=0;j<5;j++){
    const a=(j+.5)*P/10
    box(j===4?trim:rock,s*(w+.051)*Math.cos(a),.65+.201*Math.sin(a),.798,.11,.081,.149,0,s*a)
   }
  }
  for(let j=-1;j<2;j++)box(tin,j*w*.62,.539,.853,.038,.531-.085*Math.abs(j),.052)
  box(trim,0,.235,.819,2*w+.131,.048,.178)
  for(let j=0;j<6;j++)stone(fire,(j/5-.5)*w*1.76,.297,.857,.039,.057+rand()*.112)
 })
 for(const [y,r,h,m] of [[1.07,.826,.119,dark],[1.121,.845,.087,trim],[1.181,.819,.058,tin],[1.23,.552,.085,copper]])cyl(m,0,y,0,r,h)
 rad(.302,()=>{
  rod(gold,[-.23,1.198,.881],[.23,1.198,.881],.025)
  const pt=(x,f)=>[.177*x,1.2-f*(.716-.123*Math.abs(x)),.924+.021*Math.cos(5*x+f)+.035*f]
  const g=new T.PlaneGeometry(1,1,12,9)
  for(let j=0;j<=9;j++)for(let i=0;i<=12;i++)g.attributes.position.setXYZ(12*j+j+i,...pt(i/6-1,j/9))
  g.computeVertexNormals();put(g,cloth,0,0,0)
  for(const s of [-1,1]){
   rod(gold,pt(s,0),pt(s,1),.009);rod(trim,pt(s,1),pt(0,1),.011)
   rod(gold,[s*.029,.972,.982],[s*.029,.891,.982],.01)
   rod(gold,[s*.029,.891,.982],[s*.087,.786,.982],.011)
   rod(gold,[s*.087,.786,.982],[s*.066,.744,.982],.01)
   rod(trim,[s*.109,.689,.975],[0,.608,.986],.007)
  }
  for(const [y,w] of [[.974,.05],[.744,.066],[.781,.048],[.795,.041]])rod(gold,[-w,y,.982],[w,y,.982],.011)
 })
 const profile=[[0,1.24],[.4,1.24],[.497,1.303],[.56,1.401],[.609,1.576],[.595,1.74],[.541,1.879],[.556,1.98],[.491,1.98],[.473,1.77]]
 put(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),hi?52:32),tin,0,0,0)
 for(const [y,r,w,m] of [[1.324,.49,.024,copper],[1.58,.607,.042,trim],[1.877,.541,.021,copper],[1.966,.569,.059,trim],[2.007,.569,.018,gold]])ring(m,0,y,0,r,w)
 for(let i=0;i<4;i++)rad(i*P/2,()=>{
  rod(dark,[0,1.58,.556],[0,1.58,.694],.139,.114)
  rod(trim,[0,1.58,.636],[0,1.58,.716],.141,.094)
  rod(dark,[0,1.58,.711],[0,1.58,.723],.076)
  put(new T.TorusGeometry(.081,.013,6,18),gold,0,1.58,.724)
  for(const s of [-1,1])rod(tin,[s*.21,1.243,.406],[s*.18,1.413,.492],.049,.021)
 })
 function flask(x,y,z,r){
  ball(glass,x,y+.118,z,r,.135)
  ball(green,x,y+.09,z,r*.887,.085)
  cyl(glass,x,y+.251,z,.054,.134)
  cyl(tin,x,y+.326,z,.058,.062)
  ring(trim,x,y+.305,z,.06,.014);ring(copper,x,y+.022,z,r*.864,.021)
 }
 for(const s of [-1,1]){
  if(s===1&&l<3)continue
  const small=l===1,x=s*(small?.94:1.014),y=small?.439:.74,z=.052,r=small?.126:.19
  pipe([[s*.344,2.123,z],[s*.482,2.14,z],[s*.588,2.114,z],[s*.641,2.021,z],[s*.81,1.962,z],[x,1.84,z],[x,1.614,z],[x,y+.245,z]],.065)
  rod(green,[s*.344,1.96,z],[s*.344,2.122,z],.014)
  pipe([[s*.484,1.592,.34],[s*.706,1.524,.368],[s*.754,1.39,.368],[s*.771,y-.182,.368],[x,y-.271,.235],[x,y-.18,z]],.037)
  for(const j of [-1,1]){
   const h=y+j*.222
   cyl(copper,x,h,z,r+.044,.108)
   ring(trim,x,h+.042,z,r+.042,.014);ring(tin,x,h-.042,z,r+.04,.015)
   rod(tin,[x,h+j*.048,z],[x,h+j*.129,z],r+.025,.086)
  }
  cyl(glass,x,y,z,r,.366)
  ball(green,x,y,z,r*.71)
  cyl(green,x,y-.146,z,r*.96,.04)
  if(!small)flask(.971*s,.216,.448,.124)
  if(l>=4&&s===-1)flask(-.959,1.09,.308,.157)
 }
 if(l>=4){
  put(new T.SphereGeometry(.486,32,18,0,2*P,0,P/2),glass,0,1.976,0)
  ring(trim,0,2.432,0,.147,.026);cyl(copper,0,2.465,0,.164,.076,.104);cyl(gold,0,2.524,0,.091,.048,.053)
  stone(violet,.55,1.936,-.283,.103,.293)
  if(l===5)for(const s of [-1,1]){
   pipe([[0,2.478,-.05],[s*.274,2.449,-.17],[s*.477,2.292,-.192],[s*.621,1.965,-.146]],.033)
   stone(violet,s*.615,1.721,-.361,.116,.298)
   ring(trim,s*.549,1.69,-.325,.156,.02)
  }
 }
 R.updateMatrixWorld(true)
 const buckets=new Map()
 R.traverse(o=>{if(o.isMesh){
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.applyMatrix4(o.matrixWorld)
  if(!buckets.has(o.material))buckets.set(o.material,[])
  buckets.get(o.material).push(g)
 }})
 R.clear()
 for(const [m,list] of buckets){
  const o=new T.Mesh(mergeGeometries(list),m)
  o.castShadow=o.receiveShadow=m!==glass;o.renderOrder=m===glass?2:0;R.add(o)
 }
 return R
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
const vapor=`
 float h=.5+.5*p.y;vec2 q=vec2(p.x,h);q.x+=.25*sin(h*7.-t*1.4)*h;
 float a=cloud(q*vec2(4.,5.)-vec2(.17*t,.82*t));
 float f=cloud(q*vec2(5.,4.)+a*1.53-vec2(.0,1.1*t));
 float edge=abs(q.x+(a-.5)*(.46+.63*h));
 float mist=(1.-smoothstep(.12,.26+.74*h,edge))*smoothstep(.22,.76,f)*(1.-smoothstep(.49,1.,h))*smoothstep(0.,.11,h);
 gl_FragColor=vec4(mix(vec3(.033,.153,.004),vec3(.61,1.25,.019),pow(1.-h,2.)+f*.27),mist*max(0.,.91+.52*u));`
const update=(mesh,t,u)=>{mesh.material.uniforms.t.value=t;mesh.material.uniforms.u.value=u}
export function createKettle(v,hi){
 const key=v+8*Number(!!hi),l=rank(v)
 if(!cache.has(key))cache.set(key,model(v,hi))
 const root=new T.Group(),m=cache.get(key).clone();root.add(m)
 const liquid=effect(m,`
 float d=length(p);if(d>1.)discard;
 float g=smoothstep(.27,.78,cloud(p*7.+cloud(p*3.+t*.51)*2.-t*.31));
 gl_FragColor=vec4(vec3(.079+g*.46,.59+g*.73,.001)+vec3(.62,.53,.03)*(u+exp(-7.*d)+exp(-33.*abs(d-.965))),1.);`,false)
 liquid.rotation.x=-P/2;liquid.position.y=1.96;liquid.scale.setScalar(1.035);liquid.renderOrder=1
 const bubbles=new T.InstancedMesh(orb,green,hi?23:11),tmp=new T.Object3D()
 bubbles.frustumCulled=false;m.add(bubbles)
 const smoke=effect(m,vapor),fog=effect(m,vapor)
 smoke.position.y=l>=4?2.816:2.407;smoke.scale.set(l>=4?.92:1.45,l>=4?.69:1.04,1)
 fog.position.y=2.174;fog.scale.set(.92,.51,1)
 let start=null
 function animate(t,age=10,charge=0,disabled=false){
  if(start===-1)start=t
  const f=start===null?1:Math.min(1,Math.max(0,(t-start)/.74))
  m.scale.setScalar(T.MathUtils.lerp(sc[Math.max(1,l-1)],sc[l],f*f*(3-2*f)))
  const hot=disabled?0:Math.max(charge,age>=0?1-age*3.7:0,Math.sin(P*f))
  for(const o of [smoke,fog,liquid])update(o,disabled?0:t+(o===fog?8:0),hot)
  smoke.visible=fog.visible=bubbles.visible=!disabled
  for(let i=0;i<bubbles.count;i++){
   const a=i*2.399+t*.18,d=.416*Math.sqrt((i+.3)/bubbles.count),h=(i*.618+t*(.67+i%4*.147))%1
   tmp.scale.setScalar((.024+.046*(i%5)/4)*(1-h*h)*(1+hot*.39))
   tmp.position.set(Math.sin(a)*d,1.96+h*h*(.09+.073*(i%5)+hot*.16),Math.cos(a)*d)
   tmp.updateMatrix();bubbles.setMatrixAt(i,tmp.matrix)
  }
  bubbles.instanceMatrix.needsUpdate=true
 }
 root.userData.kettle={animate,upgradeFrom(old){if(rank(old)+1===l)start=-1},dispose(){for(const o of [smoke,fog,liquid])o.material.dispose();bubbles.dispose()}}
 animate(0);return root
}
function spray(parent){
 const group=new T.Group();parent.add(group)
 const puddle=effect(group,`
 float d=length(p),a=atan(p.y,p.x),f=cloud(p*6.+.24*t);
 float r=(.52+.24*f+.067*sin(a*7.+f*8.)+.063*cos(a*11.))*smoothstep(0.,.26,u);
 float edge=exp(-76.*abs(r-d)),ripple=exp(-67.*abs(d-.46*fract(u*2.)));
 gl_FragColor=vec4(vec3(.024,.26,.002)+vec3(.49,.94,.001)*(edge+ripple*.57+f*f),.95*(1.-smoothstep(.61,1.,u))*(1.-smoothstep(r-.024,r+.01,d)));`,false)
 const sign=effect(group,`
 vec2 q=p;q.x+=.065*(cloud(p*5.+t)-.5);
 float head=length((q-vec2(0.,.142))*vec2(1.,1.08)),jaw=max(abs(q.x)-.298,abs(q.y+.366)-.209);
 float mask=1.-smoothstep(-.041,.04,min(head-.591,jaw));
 float hole=length(vec2(abs(q.x)-.226,q.y-.043+.33*(abs(q.x)-.22))*vec2(.81,1.1));
 mask*=smoothstep(.112,.166,hole)*smoothstep(.036,.073,length(vec2(q.x,q.y*.53+.115)));
 mask*=1.-smoothstep(.4,.56,-q.y)*smoothstep(.4,.94,cos(q.x*34.));
 gl_FragColor=vec4(.21,.78,.008,.76*mask*smoothstep(.16,.44,u)*(1.-smoothstep(.67,.986,u)));`)
 const mist=effect(group,vapor),light=effect(group,'gl_FragColor=vec4(.53,1.21,.008,exp(-length(p)*5.)*(1.-smoothstep(.68,1.,length(p)))*(1.-u));')
 light.material.blending=T.AdditiveBlending;puddle.rotation.x=-P/2;sign.renderOrder=5
 const drops=new T.InstancedMesh(orb,green,46),tmp=new T.Object3D(),up=V(0,1,0)
 drops.frustumCulled=false;group.add(drops)
 return {group,draw(path,f,t,q,pos,y){
  const hit=!!pos
  puddle.visible=mist.visible=sign.visible=hit
  for(const m of [puddle,mist,sign,light])update(m,t,hit?f:0)
  if(hit){
   const [x,z]=pos,base=y>1.38?y-.279:.037
   puddle.visible=y<1.38;puddle.position.set(x,base,z);puddle.scale.setScalar(2.18)
   sign.position.set(x,base+.64+.89*f,z);sign.scale.setScalar(.62+.35*f)
   mist.position.set(x,base+.832,z);mist.scale.set(2.13,1.769,1)
   update(mist,t,1-2.75*T.MathUtils.smoothstep(f,.49,1))
   light.position.set(x,base+.07,z);light.scale.setScalar(2.45)
   let count=0
   for(let i=0;i<16+10*q;i++){
    const a=i*2.4,k=Math.min(1,f*(1.7+.64*Math.cos(i*13.4))),h=.11+.91*(.5+.5*Math.sin(i*34.17))**2
    const speed=.51+.54*(.5+.5*Math.cos(7*i)),d=k*speed,r=(.028+.038*Math.sin(i*5)**2)*Math.sin(P*k)**.42
    if(k===1)continue
    tmp.position.set(x+d*Math.cos(a),base+4*h*k*(1-k),z+d*Math.sin(a))
    tmp.quaternion.setFromUnitVectors(up,V(speed*Math.cos(a),4*h*(1-2*k),speed*Math.sin(a)).normalize())
    tmp.scale.set(r,r*(1+6*(1-k)**3),r);tmp.updateMatrix();drops.setMatrixAt(count++,tmp.matrix)
   }
   drops.count=count
  }else{
   light.position.set(...path(f));light.scale.setScalar(.96);drops.count=9+q*5
   for(let i=0;i<drops.count;i++){
    const k=i/drops.count
    tmp.position.set(...path(Math.max(0,f-.38*k)))
    tmp.position.y+=Math.sin(12*k+13*t)*.13*k;tmp.position.z+=Math.sin(i*8+t)*.14*k
    tmp.quaternion.identity();tmp.scale.setScalar(.147*(1-k)**1.35);tmp.updateMatrix();drops.setMatrixAt(i,tmp.matrix)
   }
  }
  drops.instanceMatrix.needsUpdate=true
 }}
}
export function alchemyEffects(parent){
 const pool=[];let n=0
 function draw(...args){
  if(n>=36)return
  const obj=pool[n]??(pool[n]=spray(parent));n++;obj.group.visible=true;obj.draw(...args)
 }
 return {begin(){n=0},bolt(path,f,t,q){draw(path,f,t,q)},hit(pos,y,u,t,q){if(u>=0&&u<1)draw(null,u,t,q,pos,y)},finish(){for(let i=n;i<pool.length;i++)pool[i].group.visible=false}}
}
