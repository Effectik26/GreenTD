import {auras} from "./auras.mjs"
import * as T from './three.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
const P=Math.PI,V=(...a)=>new T.Vector3(...a),rank=v=>v<5?v+1:v-2,sc=[0,.755,.815,.88,.946,1],cache=new Map()
const mat=(color,metalness=.12,roughness=.56,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
const tin=mat(0x493029,.52,.39),copper=mat(0xb37548,.53,.28),gold=mat(0xf4bb71,.54,.27,0x412304),silver=mat(0xabbadd,.52,.31),rock=mat(0x746976),slate=mat(0x998995),dark=mat(0x1b1228),fire=mat(0xffafff,.1,.47,0xad29ff,1.85),cloth=mat(0x53106c),iron=mat(0x45394c,.56,.37),hot=mat(0x720dda,.2,.44,0x7800e3,.78)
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
function prism(){
 const points=[],uv=[],segments=6
 const vertex=(i,j,u)=>{
  const a=i*P/3+[0,0,.077,.077][j],r=[0,1,.962,0][j]
  const h=[0,.17+.016*(i%2),.826+.017*(i%2),1][j]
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
   o.castShadow=o.receiveShadow=m!==fire
   group.add(o)
  }
 }
 function badge(m,points,y,z,size,depth=.01){
  const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a*size,b*size)))
  shape.closePath()
  put(new T.ExtrudeGeometry(shape,{depth,bevelThickness:.004,bevelSize:.004,bevelSegments:1}),m,0,y,z)
 }
 const sash=[[-.177,.28],[-.177,-.16],[0,-.355],[.177,-.16],[.177,.28]]
 const moss=mat(0x666125)
 cyl(dark,0,.123,0,1.033,.243,.954,16)
 cyl(iron,0,.793,0,.814,1.174,.471,12)
 cyl(rock,0,1.465,0,.492,.307,.394,12)
 for(let i=0;i<16;i++)rad(i*P/8,()=>{
  box(i%3?rock:slate,0,.126,.951,.374,.194+rand()*.068,.244,-.106)
  if(hi)for(let b=0;b<3;b++){
   put(new T.DodecahedronGeometry(.038+.042*rand()),rock,rand()*.296-.148,.04,1.071,rand(),rand())
   put(new T.ConeGeometry(.022,.07+.109*rand(),4),moss,rand()*.249-.12,.058,1.086,.58,rand(),rand()-.5)
  }
 })
 for(let j=0;j<8;j++)rad(j*P/4,()=>{
  if(j%2){
   box(rock,0,.392,.817,.316,.364,.26,-.21)
   box(slate,0,.252,.927,.364,.282,.254,-.12)
   box(iron,0,.919,.623,.176,1.142,.194,-.289)
   for(let i=0;i<4;i++)box(rock,0,.657+.199*i,.829-.062*i,.163,.19,.117,-.282)
   box(trim,0,1.216,.648,.238,.092,.176,-.254)
   stone(trim,0,1.448,.563,.107,.341)
   if(l>1){
    stone(fire,0,.621,.856,.078,.285)
    for(const s of [-1,1])stone(copper,s*.085,.604,.829,.054,.189)
   }
  }else{
   for(const s of [-1,1])box(rock,s*.229,.78,.716,.069,.952,.129,-.265)
   stone(fire,0,1.375,.531,.105,.175)
   for(const s of [-1,1])box(trim,s*.074,1.47,.553,.034,.222,.079,0,s*.652)
   if(j===0||j===4){
    const prev=p;p=new T.Group();prev.add(p);p.position.set(0,.902,.82);p.rotation.x=-.262
    p.scale.set(1.311,1.34,1.2)
    badge(trim,sash,0,0,1);badge(cloth,sash,.007,.013,.924)
    put(new T.TorusGeometry(.061,.009,6,18),gold,0,.025,.039)
    for(let b=0;b<8;b++){
     const a=b*P/4
     rod(gold,[.061*Math.sin(a),.025+.061*Math.cos(a),.041],[.126*Math.sin(a),.025+.126*Math.cos(a),.041],.017,.001,4)
    }
    stone(gold,0,.025,.043,.036,.055)
    rod(trim,[-.211,.284,.041],[.211,.284,.041],.023)
    p=prev
   }else{
    stone(trim,0,.916,.788,.173,.274)
    stone(iron,0,.928,.852,.136,.211)
    stone(fire,0,.943,.942,.07,.139)
   }
  }
 })
 for(const h of [1.226,1.591]){
  const r=h>1.5?.417:.578
  cyl(iron,0,h,0,r,.091,r)
  ring(trim,0,h+.049,0,r,.028)
 }
 cyl(tin,0,1.698,0,.347,.149,.291)
 ring(gold,0,1.763,0,.296,.024)
 cyl(fire,0,1.78,0,.203,.028)
 // Upright broken armillary arch, open on the banner side.
 const arc=(a,r)=>[r*Math.sin(a)*.83,2.272+r*Math.cos(a),-.144]
 for(let i=0;i<24;i++){
  if(i>=5&&i<=7)continue
  const a=i*P/12,b=a+P/12
  rod(i%6===0||i===23?trim:iron,arc(a,.779),arc(b,.779),.089,.089,6)
  if(l>1)rod(trim,arc(a,.854),arc(b,.854),.017,.017,5)
  if(i%4===0)rod(trim,arc(a,.779),arc(a+.062,.779),.098,.098,6)
 }
 stone(trim,0,3.062,-.141,.127,.202)
 stone(gold,0,3.289,-.141,.073,.148)
 stone(iron,0,3.061,-.041,.066,.108)
 stone(fire,0,3.061,.012,.035,.057)
 for(const s of [-1,1]){
  stone(rock,s*.363,1.658,0,.118,.367).rotation.z=-s*.18
  stone(trim,s*.37,1.819,0,.069,.25).rotation.z=-s*.178
  if(l>=3)stone(trim,s*.768,1.079,0,.089,.323).rotation.z=-s*.276
 }
 bake(R)
 const band=p=new T.Group()
 const radius=.792+.062*l,n=hi?48:30
 for(let i=0;i<n;i++)rad(i*P*2/n,()=>{
  const w=radius*2*P/n
  put(new T.BoxGeometry(w+.003,.103,.076),tin,0,0,radius)
  for(const s of [-1,1])put(new T.BoxGeometry(w+.005,.019,.091),trim,0,s*.052,radius)
  const glyph=(x,y,u,v)=>rod(fire,[x,y,radius+.043],[u,v,radius+.043],.006,.006,4)
  if(i%3===0){glyph(-.031,-.026,0,.026);glyph(0,.026,.031,-.026);glyph(-.019,-.004,.019,-.004)}
  if(i%3===1){glyph(-.027,-.03,.023,.004);glyph(.023,.004,-.026,.028)}
  if(i%3===2){glyph(-.033,0,0,.026);glyph(0,.026,.033,0);glyph(.033,0,0,-.026);glyph(0,-.026,-.033,0)}
 })
 for(const s of [-1,1])ring(fire,0,.039*s,0,radius+.039,.005)
 bake(band);R.add(band)
 const crown=p=new T.Group()
 if(l>=3){
  ring(fire,0,0,0,.99,.006)
  for(let i=0;i<(l===5?3:1);i++)rad(i*2*P/3,()=>{
   stone(gold,0,0,.957,.082,.164)
   stone(fire,0,0,1.008,.046,.11)
   if(l>=4)for(let j=0;j<4;j++){
    const a=j*P/2
    rod(fire,[0,0,.967],[.184*Math.sin(a),.262*Math.cos(a),.971],.022,.001,5)
   }
  })
 }
 bake(crown);R.add(crown)
 return R
}
const field=`
 float r=length(p);
 if(r>1.0||r<.035)discard;
 float a=atan(p.y,p.x),pi=3.14159265;
 float aa=clamp(fwidth(r)*.78,.0008,.012);
 float d=abs(r-.936);
 float edge=1.-smoothstep(.0018,.0037+aa,d);
 float inner=abs(r-.303);
 float gl=exp(-36.*d)+.63*exp(-54.*inner);
 float line=edge+.48*exp(-165.*abs(r-.896))+.8*exp(-163.*inner);
 float k=0.,z=0.;
 float spin=a-.21*t;
 float phase=fract(t*.39);
 float wave=exp(-65.*abs(r-(.224+.71*phase)))*sin(pi*phase);
 float f=0.;
 if(kind==0){
  float x=abs(sin(a*2.))*.5;
  float gem=abs(x+abs(r-.934)*.59-.029);
  k=exp(-180.*gem)+exp(-175.*x-16.*d)+exp(-58.*x-150.*d);
  z=exp(-220.*x*r)*.47+exp(-173.*abs(sin(a*4.))*r)*.17;
  f=exp(-150.*abs(sin(12.*a))*r-43.*inner);
 }else if(kind==1){
  float u=fract((a-1.23*t)*2.54648)-.5;
  k=exp(-36.*abs(u+8.*abs(r-.857)-.258))*step(.795,r)*step(r,.908);
  z=.61*pow(.5+.5*cos(5.*a-7.*t-8.*r),17.)*smoothstep(.43,.82,r);
  f=.75*exp(-130.*abs(sin(spin*8.))*r-23.*d);
 }else if(kind==2){
  float x=abs(sin(3.*a))/3.*r;
  z=exp(-160.*x)*.9;
  k=exp(-180.*abs(x-.73*(r-.591)))*step(.59,r)*step(r,.799);
  f=exp(-156.*abs(x-.69*(r-.382)))*step(.38,r)*step(r,.551)+exp(-90.*abs(x+d-.049));
 }else if(kind==3){
  float x=abs(sin(6.*a))/6.;
  k=exp(-119.*abs(r-.732-1.28*x))*step(x,.128);
  z=exp(-155.*x)*smoothstep(.517,.763,r);
  f=.73*exp(-74.*abs(r-.695-1.21*x))*step(x,.127);
 }else if(kind==4){
  float b=a+t*.186;
  float tri=r*cos(mod(b+pi/3.,2.*pi/3.)-pi/3.);
  float tri2=r*cos(mod(b,2.*pi/3.)-pi/3.);
  k=exp(-152.*abs(tri-.438))+exp(-152.*abs(tri2-.438));
  z=exp(-133.*abs(r-.512))*.56;
  f=exp(-97.*abs(abs(sin(3.*b))*.29+d-.032));
 }else if(kind==5){
  float x=abs(sin(a*5.))*.2;
  k=exp(-134.*abs(x+abs(r-.788)*.73-.102))*smoothstep(.008,.023,x);
  z=exp(-170.*abs(x-.045-.023*sin(27.*r)))*smoothstep(.507,.769,r);
  line*=smoothstep(.008,.031,x);
 }else if(kind==6){
  float b=a-.13*t;
  float hex=r*cos(mod(b+pi/6.,pi/3.)-pi/6.);
  k=exp(-162.*abs(hex-.688))+exp(-148.*abs(hex-.43));
  z=exp(-126.*abs(sin(3.*b))*r)*smoothstep(.32,.55,r);
  f=exp(-123.*abs(length(vec2(r-.726,sin(3.*b)*.24))-.069));
 }else if(kind==7){
  float x=abs(sin(4.*a))*.25;
  float rad=.51+.26*pow(.5+.5*cos(a*4.),2.);
  k=exp(-130.*abs(r-rad+.122-1.61*x))*step(x,.123);
  z=exp(-174.*x)*smoothstep(.316,.798,r);
  f=exp(-86.*abs(x+d*.48-.032));
 }else{
  float b=mod(a+t*1.65,2.*pi);
  k=exp(-b*5.)*.8+exp(-b*114.);
  z=exp(-180.*abs(r-.593))*.52+exp(-156.*abs(sin(2.*a))*r)*.33;
  f=exp(-130.*abs(sin(28.*a))*r-35.*d);
 }
 float pulse=.77+.14*sin(2.44*t)+.31*pow(.5+.5*cos(3.*spin),8.);
 float power=line*pulse+k+z+f+.46*wave;
 vec3 light=tint*(power*1.96+.36*gl+.032)+vec3(.86,.79,.56)*pow(max(0.,power-.67),2.);
 gl_FragColor=vec4(light,u*(1.-smoothstep(.953,1.,r))*smoothstep(.06,.213,r));`
const palette=auras.map(a=>new T.Color(a.color))
palette[0].set(0xff9410);palette[5].set(0xe1ef51)
const crystal=new T.ShaderMaterial({
 uniforms:{tint:{value:new T.Color()},t:{value:0}},
 vertexShader:`varying vec3 N;varying vec2 q;void main(){N=normalMatrix*normal;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec3 tint;uniform float t;varying vec3 N;varying vec2 q;void main(){
 vec3 n=normalize(N);float x=min(q.x,1.-q.x);
 float f=1.-smoothstep(.004,.049,x);
 float pulse=.5+.5*sin(t*3.4+q.y*6.);
 vec3 c=tint*(1.27+.69*n.x+.53*pulse+1.18*abs(n.y))+vec3(1.97,1.57,1.14)*(f+.52*pow(1.-abs(n.z),2.)+.35*pow(pulse,6.));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})
function colored(group,body,id,bill){
 const o=effect(group,body,bill)
 o.material.uniforms.tint={value:palette[id]}
 o.material.uniforms.kind={value:id}
 o.material.fragmentShader='uniform vec3 tint;uniform int kind;\n'+o.material.fragmentShader
 o.material.blending=T.AdditiveBlending
 return o
}
const halo=`gl_FragColor=vec4(tint*2.3,u*pow(max(0.,1.-length(p)),2.46));`
const sigils=[
 '1.-smoothstep(.03,.102,abs(length(p)-.38))+.88*exp(-34.*abs(sin(a*4.)))*smoothstep(.4,.56,r)*step(r,.85)',
 'exp(-19.*abs(abs(p.y-.42+.72*abs(p.x))-.22))*step(abs(p.x),.66)',
 'exp(-26.*abs(sin(3.*a))*r)*step(r,.86)',
 'exp(-26.*abs(abs(p.x)-abs(p.y)))*step(r,.86)',
 'exp(-26.*abs(abs(p.x)+abs(p.y)-.65))',
 'exp(-28.*abs(abs(p.x)+abs(p.y)-.76))*step(.07,abs(p.x))',
 'exp(-29.*abs(r-.6))+exp(-37.*abs(r-.23))',
 'exp(-28.*abs(r-.56-.24*cos(4.*a)))',
 'exp(-25.*abs(p.x*p.x+1.6*abs(p.y)-.67))+exp(-50.*r*r)'
]
export function solarMarker(group,id){
 const o=colored(group,'float r=length(p),a=atan(p.y,p.x);float s='+sigils[id]+';gl_FragColor=vec4(tint*2.6+vec3(.37),u*s);',id,true)
 o.scale.setScalar(.814);return o
}
// The ground aura is a selection cue, not a density-dependent brightness.
 // Keep all inactive auras at 30%, and the selected one at full authored gain.
export function solarAuraOpacity(tower,selectedTower){
 return tower?.k===7&&tower===selectedTower?1:.30
}
export function createSolar(variant,hi,id=0){
 const v=variant>=8?(variant===8?0:variant===9?1:variant-5):variant
 const key=v+8*Number(!!hi),l=rank(v)
 if(!cache.has(key))cache.set(key,model(v,hi))
 const root=new T.Group(),base=cache.get(key).clone(),band=base.children.at(-2),crown=base.children.at(-1)
 base.scale.setScalar(sc[l]);root.add(base)
 const light=fire.clone();light.color.copy(palette[id]);light.emissive.copy(palette[id]);light.emissiveIntensity=2.35
 base.traverse(m=>{if(m.material===fire)m.material=light})
 const core=new T.Mesh(gem,crystal.clone())
 core.material.uniforms.tint.value.copy(palette[id]);core.scale.set(.168,1.036,.151);base.add(core)
 const glow=colored(base,halo,id,true),floor=colored(root,field,id,false)
 floor.name='SolarRange';floor.rotation.x=-P/2;floor.renderOrder=1;floor.position.y=.029
 root.userData.solar={
  id,
  animate(t,radius,opacity=1){
   const pulse=.5+.5*Math.sin(t*2.53)
   core.rotation.y=.58*t;core.position.y=1.759+.048*pulse
   core.material.uniforms.t.value=t
   band.position.y=2.264+.047*Math.sin(t)
   band.rotation.set(.14*Math.sin(.7*t),.52*t,.19+.087*Math.cos(.91*t),'ZXY')
   crown.position.y=2.51+.11*Math.cos(1.49*t)
   crown.rotation.set(-.27,1.05+.812*t,.22,'ZXY')
   glow.position.y=2.229;glow.scale.setScalar(1.81+pulse*.229);update(glow,t,.32+.167*pulse)
   light.emissiveIntensity=2.24+.75*pulse
   floor.visible=radius>0
   floor.scale.setScalar(2*radius/.936);update(floor,t,opacity)
   floor.renderOrder=opacity===1?2:1
  },
  dispose(){for(const m of [light,core.material,glow.material,floor.material])m.dispose()}
 }
 root.userData.solar.animate(0,0)
 return root
}
// Reuse one marker per affected ally. Multiple bonuses cycle instead of stacking.
export function solarSignals(parent){
 const bins=auras.map(()=>({list:[],n:0}))
 return {
  begin(){for(const b of bins)b.n=0},
  mark(keys,x,y,z,t){
   const buffs=auras.filter(a=>!a.enemy&&keys[a.key]>0)
   if(!buffs.length)return
   const id=buffs[Math.floor(t/1.46)%buffs.length].id,b=bins[id]
   const o=b.list[b.n]??=solarMarker(parent,id);b.n++
   const f=(t/1.46)%1
   o.visible=true;o.position.set(x,y+.309*f,z);update(o,t,Math.sin(f*P)**.52)
  },
  finish(){for(const b of bins)for(let j=b.n;j<b.list.length;j++)b.list[j].visible=false}
 }
}
