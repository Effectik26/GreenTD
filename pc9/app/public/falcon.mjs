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
 const inlay=v>=5?silver:gold
 const cherry=mat(0x652f24,.28,.49),light=mat(0xffcf78,.14,.25,0xff790e,3.18)
 const feather=mat(0x482e26,.33,.52),ivory=mat(0xffe2ac,.14,.42)
 const oval=(m,x,y,z,w,h,d)=>{const o=put(new T.IcosahedronGeometry(1,1),m,x,y,z);o.scale.set(w,h,d);return o}
 cyl(dark,0,.134,0,.857,.254,.806,12)
 cyl(rock,0,1.036,0,.662,1.673,.458,12)
 for(let j=0;j<12;j++)rad(j*P/6,()=>{
  box(j%3?rock:slate,0,.126,.812,.397,.224,.223,-.152)
  if(j%3)for(let b=0;b<3;b++)put(new T.DodecahedronGeometry(.056+rand()*.053),rock,.27*rand()-.135,.038,.912,rand(),rand())
 })
 for(let i=0;i<8;i++)rad((i+.5)*P/4,()=>{
  box(iron,0,1.018,.607,.145,1.715,.176,-.133)
  for(let n=0;n<7;n++)box(rock,0,.49+n*.195,.754-.027*n,.12,.184,.062,-.133)
  box(slate,0,.327,.737,.239,.357,.243,-.238)
  box(trim,0,.529,.739,.183,.041,.191,-.138)
  stone(light,0,.594,.792,.043,.072)
 })
 for(let i=0;i<4;i++)rad(i*P/2,()=>{
  const h=i%2?.75:.328
  box(light,0,h*.5+.229,.671,.18,h,.076)
  stone(light,0,h+.214,.683,.09,.149)
  for(const s of [-1,1]){
   box(iron,s*.125,h*.5+.224,.694,.059,h,.119)
   box(slate,s*.074,h+.292,.701,.062,.215,.12,0,s*.732)
  }
  if(i%2)box(tin,0,.306+h*.5,.73,.02,h,.034)
  else{
   box(cherry,0,.328,.716,.154,.271,.087)
   box(slate,0,.11,.911,.342,.072,.291)
   box(slate,0,.205,.787,.311,.094,.182)
  }
  if(i%2===0&&l>=2){
   stone(trim,0,1.256,.599,.356,.427)
   stone(iron,0,1.264,.677,.292,.347)
   oval(inlay,0,1.347,.819,.156,.12,.081)
   for(let k=0;k<4;k++)rod(inlay,[.04,1.339,.867],[-.17+k*.061,1.21-k*.05,.841],.073,.006,5)
   rod(gold,[.106,1.345,.857],[.23,1.318,.876],.064,.023,5)
   rod(gold,[.225,1.325,.876],[.205,1.258,.876],.024,.001,5)
   stone(dark,.085,1.36,.893,.028,.02);stone(light,.09,1.356,.917,.012,.011)
  }
 })
 cyl(iron,0,1.874,0,.713,.258,.713,12)
 for(const y of [1.723,1.995])cyl(trim,0,y,0,.726,.042,.726,12)
 for(let i=0;i<12;i++)rad(i*P/6,()=>{
  box(rock,0,1.888,.671,.315,.194,.141)
  if(i%3===0){
   box(trim,0,1.869,.743,.159,.24,.077)
   stone(light,0,1.882,.796,.048,.078)
  }else{
   box(rock,0,2.071,.654,.138,.218,.145)
   badge(trim,sash,1.669,.751,.706)
   badge(cloth,sash,1.677,.762,.646)
   stone(gold,0,1.687,.792,.045,.067)
  }
 })
 if(l>=3)for(const s of [-1,1])for(let i=0;i<5;i++){
   const a=[s*.514,1.21+i*.102,.411],b=[s*(.801+i*.062),1.293+i*.155,.309]
   rod(trim,a,b,.118,.006,5)
   rod(inlay,[a[0],a[1]+.03,.458],[b[0],b[1]+.008,.341],.064,.002,5)
 }
 box(iron,-.864,1.989,-.123,.548,.118,.225)
 cyl(iron,-1.092,1.974,-.123,.185,.145,.178,8)
 cyl(light,-1.092,1.703,-.123,.099,.322,.122,8)
 for(const h of [1.517,1.878])cyl(trim,-1.092,h,-.123,.152,.074,.166,8)
 for(const s of [-1,1])box(tin,-1.092+s*.078,1.708,-.035,.016,.369,.024)
 stone(trim,-1.092,1.426,-.123,.091,.132)
 for(const s of [-1,1]){
  rod(gold,[-1.091+s*.043,2.048,-.077],[-1.095+s*.049,2.163,-.123],.018)
  rod(gold,[-1.091+s*.043,2.061,-.101],[-1.091+s*.047,2.061,-.012],.019,.008)
 }
 oval(feather,-1.092,2.273,-.123,.131,.199,.136).rotation.x=.44
 for(const s of [-1,1])for(let i=0;i<4;i++)
  rod(i%2?iron:feather,[-1.092+s*.105,2.356,-.076],[-1.092+s*(.147-.021*i),2.167-.04*i,-.298-.036*i],.066,.007,6)
 oval(ivory,-1.072,2.451,-.036,.127,.131,.128)
 for(const s of [-1,1])oval(dark,-1.052+s*.09,2.467,.041,.023,.027,.024)
 rod(gold,[-1.046,2.436,.041],[-1.004,2.417,.202],.068,.018,6)
 rod(gold,[-1.004,2.419,.2],[-1.014,2.376,.186],.021,.002,5)
 cyl(iron,0,2.111,0,.37,.226,.298)
 if(l>=4){
  put(new T.TorusGeometry(.626,.032,8,64),trim,0,2.363,-.734)
  if(l===5)put(new T.TorusGeometry(.627,.022,8,80),light,0,2.363,-.701)
  for(let i=0;i<12;i++){
   const x=Math.sin(i*P/6)*.626,y=2.363+Math.cos(i*P/6)*.626
   stone(i%3?inlay:gold,x,y,-.724,.048,i%3?.052:.136)
  }
 }
 bake(R)
 const bow=p=new T.Group()
 box(cherry,0,0,0,.259,.184,1.513)
 for(const s of [-1,1]){
  box(trim,s*.111,.087,0,.035,.046,1.535)
  box(iron,s*.132,.0,0,.044,.086,1.319)
  for(const z of [-.62,.054,.489,.731])box(inlay,s*.127,.012,z,.07,.191,.047)
  const q=u=>[s*(.103+.947*Math.sin(1.374*u)),.012+.042*u,.607-.659*u*u-.159*u]
  for(let j=0;j<14;j++){
   const a=q(j/14),b=q((j+1)/14)
   rod(cherry,a,b,.113,.112,8)
   for(const sign of [-1,1])rod(inlay,[a[0],a[1]+sign*.087,a[2]],[b[0],b[1]+sign*.087,b[2]],.038,.038,6)
   if(j%4===1)rod(trim,a,b,.138,.138,8)
   if(j%2===0)stone(gold,a[0],a[1],a[2]+.113,.018,.019)
  }
  rod(inlay,q(1),[s*1.146,.052,-.367],.104,.005,5)
  rod(ivory,q(1),[0,.124,-.617],.011)
 }
 stone(trim,0,0,.792,.194,.171)
 rod(gold,[0,.043,.791],[0,-.098,1.004],.143,.016,5)
 rod(iron,[0,.155,-.699],[0,.155,.69],.035)
 rod(inlay,[0,.155,.63],[0,.155,.917],.083,.001,5)
 bake(bow);R.add(bow)
 return R
}
const glint=`gl_FragColor=vec4(vec3(3.13,1.14,.105),u*pow(max(0.,1.-length(p)),2.));`
export const falconHeight=l=>sc[l]*2.49
export function createFalcon(v,hi){
 const key=v+8*Number(!!hi),l=rank(v)
 if(!cache.has(key))cache.set(key,model(v,hi))
 const root=new T.Group(),base=cache.get(key).clone(),bow=base.children.at(-1)
 base.scale.setScalar(sc[l]);root.add(base)
 const sparks=[]
 if(l===5)for(let i=0;i<9;i++){
  const a=(i-4)*P/8,o=effect(base,glint)
  o.position.set(.626*Math.sin(a),2.363+.626*Math.cos(a),-.701)
  o.scale.setScalar(.35);sparks.push(o)
 }
 root.userData.falcon={
  animate(t,aim=0,age=10,charge=0,disabled=false){
   const kick=disabled?0:Math.exp(-Math.max(0,age)*12)
   bow.rotation.y=aim;bow.position.set(-.179*kick*Math.sin(aim),2.335,-.179*kick*Math.cos(aim))
   sparks.forEach((m,i)=>{m.visible=!disabled;update(m,t,.24+.15*Math.sin(3*t+i)+charge*.72+kick)})
  },
  dispose(){for(const o of sparks)o.material.dispose()}
 }
 root.userData.falcon.animate(0)
 return root
}
