import * as T from './three.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const cache=new Map(),PI=Math.PI,tau=PI*2
export const eyeHeight=l=>2.22*(.76+.06*Math.min(l,5))
function observatory(v,high){
 const l=v<5?v+1:v-2,alt=v>=5,R=new T.Group(),A=new T.Group(),B=new T.Group(),C=new T.Group()
 const mat=(color,metalness=.1,roughness=.65,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity,flatShading:true})
 const rock=mat(0x454055),slate=mat(0x71667b),iron=mat(0x282131,.42),gold=mat(alt?0x89a6d9:0xd78a38,.62,.32),lip=mat(alt?0xcbeaff:0xffda89,.48,.27,alt?0x184477:0x66300d),cloth=mat(alt?0x28217c:0x561987),fire=mat(0xffbc44,0,.4,0xff700a,3),gem=mat(alt?0x65faff:0xbb64ff,.3,.25,alt?0x0098ff:0x8122ff,1.7)
 // Object-space grain follows the masonry through atlas rotation.
 for(const material of [rock,slate,iron]){
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 masonry;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmasonry=position;')
   shader.fragmentShader='varying vec3 masonry;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 cell=floor(masonry*82.);
    float grain=fract(sin(dot(cell,vec3(13.47,76.32,51.78)))*13752.3);
    float seam=abs(fract(masonry.y*4.8+.018*sin(23.*masonry.z+16.*masonry.x))-.5);
    float ao=smoothstep(.13,.42,masonry.y)*(1.-smoothstep(.96,1.18,masonry.y));
    diffuseColor.rgb*=(.73+.46*grain)*(.65+.35*ao)*(.48+.52*smoothstep(.006,.026,seam));
    diffuseColor.rgb+=vec3(.31,.087,.006)*exp(-8.*distance(masonry.y,.35)-14.*min(abs(masonry.x),abs(masonry.z)));
   `)
  }
 }
 let group=R,seed=1987
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 function put(g,m,x,y,z,a=0,b=0,c=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(a,b,c,'YXZ');group.add(o);return o
 }
 const box=(m,x,y,z,w,h,d,b=0,c=0)=>put(new T.BoxGeometry(w,h,d),m,x,y,z,0,b,c)
 const drum=(m,y,r,s,h,n=12)=>put(new T.CylinderGeometry(r,s,h,n),m,0,y,0)
 function jewel(x,y,z,r,h,m=gem){
  const o=put(new T.OctahedronGeometry(1),m,x,y,z);o.scale.set(r,h,r);return o
 }
 function radial(a,fn){
  const parent=group;group=new T.Group();parent.add(group);group.rotation.y=a;fn();group=parent
 }
 drum(iron,.09,.86,.91,.18,16)
 drum(rock,.68,.52,.71,1.11,8).rotation.y=PI/8
 for(let i=0;i<16;i++)radial(i*PI/8,()=>{
  box(i%3?rock:slate,0,.097,.811,.313,.16+rnd()*.04,.21)
  if(i>1&&i<15){
   const o=put(new T.DodecahedronGeometry(.1+rnd()*.109),i%2?rock:slate,0,.165,.813,rnd(),rnd());o.scale.y=.5+rnd()
   if(l>=3&&i%4===3)jewel(0,.318,.85,.079,.14+rnd()*.2).rotation.x=.33
  }
 })
 for(let i=0;i<3;i++)box(i%2?rock:slate,0,.06+i*.071,.926-i*.119,.61-i*.05,.116,.19)
 for(let i=0;i<8;i++)radial(i*PI/4,()=>{
  if(i%2===1){
   box(rock,0,.714,.612,.19,.98,.196).rotation.x=-.19
   box(slate,0,.41,.695,.245,.315,.23).rotation.x=-.19
   for(const [y,z,w,m] of [[.259,.736,.287,iron],[.535,.688,.24,slate],[1.08,.555,.236,iron],[1.16,.555,.263,gold]])box(m,0,y,z,w,.079,w)
  }else{
   box(iron,0,.455,.633,.326,.46,.078)
   box(fire,0,.427,.676,.151,.306,.025)
   jewel(0,.579,.68,.087,.125,fire)
   for(const s of [-1,1]){
    box(gold,s*.106,.44,.69,.035,.35,.048)
    box(slate,s*.15,.436,.684,.06,.359,.086)
    box(gold,s*.063,.653,.68,.175,.041,.056,0,-s*.83)
   }
   box(gold,0,.446,.694,.015,.329,.016)
   box(gold,0,.483,.698,.159,.022,.016)
  }
 })
 for(const [y,r,h,m] of [[1.195,.698,.103,iron],[1.255,.753,.039,lip],[1.345,.736,.159,gold],[1.35,.742,.113,iron],[1.436,.766,.041,lip],[1.477,.675,.057,iron],[1.525,.39,.067,gold]])drum(m,y,r,r,h,8).rotation.y=PI/8
 for(let i=0;i<8;i++)radial(i*PI/4,()=>{
  box(gold,0,1.35,.691,.172,.175,.069)
  jewel(0,1.35,.742,.071,.078,lip)
  if(l===5)for(let j=-2;j<=2;j++)box(lip,j*.048+.246,1.35,.691,.014,.079,.013,0,j%2?.6:-.6)
 })
 if(l>=2)for(const a of [0,PI])radial(a,()=>{
  box(cloth,0,1.064,.764,.258,.702,.033)
  box(cloth,0,.716,.764,.182,.182,.03,0,PI/4)
  for(const s of [-1,1]){
   box(lip,.134*s,1.064,.783,.015,.704,.014)
   box(lip,.068*s,.65,.783,.014,.193,.014,0,-s*PI/4)
  }
  for(let j=0;j<4;j++)box(lip,0,.978,.796,.013,j===0?.286:j===2?.216:.166,.018,0,j*PI/4)
  jewel(0,1.398,.788,.088,.121,lip);jewel(0,1.404,.837,.054,.073)
 })
 if(l>=4)for(const s of [-1,1])radial(s*PI/2,()=>{
  box(gold,0,1.406,.867,.083,.075,.406,0,0).rotation.x=-.28
  for(const [y,r,b,h,m] of [[1.39,.096,0,.316,gold],[1.55,.128,.096,.075,lip],[1.6,.098,.127,.033,iron]]){
   drum(m,y,r,b,h,6).position.z=1.054
  }
  jewel(0,1.706,1.054,.075,.19)
 })
 A.position.y=2.22;A.name='Bearing';R.add(A)
 function orbit(g,r,w){
  group=g;A.add(g)
  for(const [d,t,m] of [[0,w,gold],[-w*.76,w*.34,lip],[w*.76,w*.34,lip]]){
   put(new T.TorusGeometry(r,t,high?8:5,high?96:44),m,0,0,d)
  }
  for(let i=0;i<4;i++){
   const a=i*PI/2,x=Math.cos(a)*r,y=Math.sin(a)*r
   box(gold,x,y,0,.146,.146,.153,0,a+PI/4)
   jewel(x,y,.079,.058,.068,i%2?lip:gem)
  }
 }
 orbit(B,.691,.042);B.name='Meridian'
 if(l>=3){jewel(0,.875,0,.071,.192);drum(gold,.778,.103,.073,.058,6)}
 orbit(C,.818,.047);C.name='Ecliptic'
 if(l>=4){
  for(let j=0;j<32;j++){
   const a=tau*j/32;box(lip,.805*Math.cos(a),.805*Math.sin(a),.047,.045,.011,.009,0,a+.38)
  }
 }
 if(l===5){
  group=R
  for(const s of [-1,1])radial(s*PI/2,()=>{
   for(let j=0;j<3;j++)jewel(.19*(j-1),.286,.878,.076,.187+.066*(j%2)).rotation.x=.33+.19*j
  })
  group=C
  if(alt)put(new T.TorusGeometry(.947,.007,6,64,5.1),gem,0,0,.011)
 }
 group=A
 const sky=new T.ShaderMaterial({uniforms:{clock:{value:0},power:{value:0}},vertexShader:`
 varying vec3 p,eye,n;
 void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);eye=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}`,
 fragmentShader:`
 uniform float clock,power; varying vec3 p,eye,n;
 float hash(vec2 a){return fract(sin(dot(a,vec2(41.31,289.1)))*43758.54);}
 float noise(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 N=normalize(n),V=normalize(eye);float edge=1.-max(0.,dot(N,V));
 vec2 q=(N-V).xy+vec2(-.022,-.065);q.y*=1.25;
 float r=length(q),a=atan(q.y,q.x)+r*6.-clock*.19;
 vec2 u=vec2(cos(a),sin(a))*r;
 float gas=noise(u*5.)*.55+noise(u*13.)*.26+noise(u*39.)*.15+noise(u*88.)*.09;
 float arms=pow(max(0.,.5+.5*cos(a*3.+gas*4.)),3.);
 vec3 c=vec3(.024,.006,.087)+vec3(.223,.036,.606)*gas*gas*(.42+arms*4.)*(1.3-r);
 c+=vec3(1.6,.22,1.94)*exp(-r*6.)+vec3(5.,2.9,4.8)*exp(-r*r*(152.-power*110.));
 vec2 st=normalize(p).xy*38.+normalize(p).z*12.;
 float star=hash(floor(st));
 c+=vec3(1.7,1.36,2.)*step(.91,star)*exp(-90.*dot(fract(st)-.5,fract(st)-.5))*(.72+.28*sin(clock*2.+star*322.));
 c+=vec3(.34,.116,.88)*pow(edge,2.4)+vec3(.17,.06,.51)*power;
 gl_FragColor=vec4(${alt?"vec3(.68*c.r,.56*c.b+.4*c.g,c.b)":"c"},1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
 const globe=put(new T.SphereGeometry(.482,high?64:32,high?40:20),sky,0,0,0);globe.name='Galaxy'
 // Batch rigid parts per pivot, retaining PBR surfaces and shadow silhouettes.
 R.updateMatrixWorld(true)
 for(const root of [R,A,B,C]){
  const batches=new Map(),inv=root.matrixWorld.clone().invert()
  root.traverse(o=>{
   if(!o.isMesh||o===globe)return
   let pivot=o.parent
   while(![R,A,B,C].includes(pivot))pivot=pivot.parent
   if(pivot!==root)return
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
   if(!batches.has(o.material))batches.set(o.material,[])
   batches.get(o.material).push(geo)
  })
  for(const o of [...root.children])if(![A,B,C,globe].includes(o))root.remove(o)
  for(const [material,list] of batches){
   const o=new T.Mesh(mergeGeometries(list),material);o.castShadow=o.receiveShadow=true;root.add(o)
  }
 }
 R.scale.setScalar(eyeHeight(l)/2.22)
 return R
}
export function createStarEye(v,high){
 const key=v+8*Number(Boolean(high))
 if(!cache.has(key))cache.set(key,observatory(v,high))
 const root=new T.Group(),m=cache.get(key).clone(),a=m.getObjectByName('Bearing'),b=m.getObjectByName('Meridian'),c=m.getObjectByName('Ecliptic'),g=m.getObjectByName('Galaxy')
 root.add(m);g.material=g.material.clone()
 root.userData.starEye={dispose(){g.material.dispose()},animate(t,aim,age=10,charge=0,disabled=false){
  const u=g.material.uniforms
  if(disabled){u.power.value=0;return}
  u.clock.value=t;u.power.value=Math.max(charge,age>=0?Math.max(0,1-age*4):0)
  a.rotation.y=aim;b.rotation.y=.24+.31*Math.sin(.61*t);b.rotation.z=.21
  c.rotation.set(1.07+.09*Math.sin(t),.18*Math.sin(.7*t),0,'ZXY')
  c.visible=v!==0;c.rotation.z=.46+.12*Math.sin(t*.7)+charge*.25
  g.rotation.y=t*.067
 }}
 return root
}
