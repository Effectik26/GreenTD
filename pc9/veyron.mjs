// GreenTD | Veyron, Warden of the Eclipse. Y up, front +Z. Units in metres.
import * as T from './app/public/three.js'
import fs from 'node:fs'
import { PNG } from 'pngjs'
const {PI,sin,cos,pow,abs,max,min,sqrt}=Math,tau=2*PI
let seed=555
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const V=(...q)=>new T.Vector3(...q), vec=a=>V(...a),add=(a,b)=>vec(a).add(vec(b)).toArray(),mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+t*b[i]),lerp=(a,b,t)=>a+(b-a)*t
const g={asset:{version:'2.0',generator:'GreenTD / Atelier'},scene:0,scenes:[{nodes:[0,1]}],nodes:[{name:'Veyron',skin:0,mesh:0}],skins:[],accessors:[],bufferViews:[],meshes:[{name:'Warden',primitives:[]}],animations:[],images:[],textures:[],materials:[],buffers:[]}
let chunks=[],bytes=0
function view(data){const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength);chunks.push(b);let start=bytes;bytes+=b.length;const pad=(-bytes)&3;if(pad){chunks.push(Buffer.alloc(pad));bytes+=pad}return g.bufferViews.push({buffer:0,byteOffset:start,byteLength:b.length})-1}
function acc(a,type,size=1,range=false){
const t={Float32Array:5126,Uint16Array:5123,Uint32Array:5125,Uint8Array:5121}[a.constructor.name]
let v={bufferView:view(a),type,componentType:t,count:a.length/size}
if(range){v.min=Array(size).fill(Infinity);v.max=Array(size).fill(-Infinity);for(let i=0;i<a.length;i++){let j=i%size;v.min[j]=min(a[i],v.min[j]);v.max[j]=max(a[i],v.max[j])}}
return g.accessors.push(v)-1
}
// Periodic, multi-scale pitting, machining marks, grain and damask.
function texture(woven){
const n=512,N=n*n,H=new Float32Array(N),A=new Float32Array(N)
const sample=(x,y)=>((x+n)%n)+((y+n)%n)*n
for(let f=4;f<=n;f*=2){
 const bank=Float32Array.from({length:f*f},()=>rnd()-.5)
 for(let k=0;k<N;k++){
 let x=k%n*f/n,y=(k/n|0)*f/n,i=x|0,j=y|0,p=(u,v)=>bank[u%f+v%f*f]
 let m=lerp(lerp(p(i,j),p(i+1,j),x-i),lerp(p(i,j+1),p(i+1,j+1),x-i),y-j)
 A[k]+=m*min(1,7/sqrt(f));H[k]+=m*min(1,9/sqrt(f))
 }}
for(let i=0;i<(woven?100:1500);i++){let x=rnd()*n,y=rnd()*n,t=rnd()*tau,l=2+rnd()**4*75
 for(let j=0;j<l;j++){let k=sample(Math.floor(x+j*cos(t)),Math.floor(y+j*sin(t)));H[k]-=.32;A[k]+=.5}}
let maps=[0,1,2].map(()=>new PNG({width:n,height:n}))
if(woven)for(let i=0;i<N;i++)H[i]+=.55*sin(i%n*PI/2)*cos((i/n|0)*PI/2)
for(let i=0;i<N;i++){
 let x=i%n,y=i/n|0,z=A[i],d=T.MathUtils.clamp(197+z*47+ (woven?20:7)*H[i],90,255)
 const u=vec([(H[sample(x-1,y)]-H[sample(x+1,y)]),(H[sample(x,y+1)]-H[sample(x,y-1)]),woven?2:3.1]).normalize()
 maps[0].data.set([d,d,d,255],i*4)
 maps[1].data.set([128+126*u.x,128+126*u.y,128+126*u.z,255],i*4)
 maps[2].data.set([255,min(255,max(50,168-z*55+H[i]*20)),255,255],i*4)
}
return maps.map(m=>({index:g.textures.push({source:g.images.push({bufferView:view(PNG.sync.write(m)),mimeType:'image/png'})-1})-1}))
}
const ironTex=texture(false),silkTex=texture(true),batches=[]
function mat(name,hex,metal=0,rough=.65,light=0,tex=ironTex){
 const [c,n,r]=tex
 const p={baseColorFactor:[...new T.Color(hex).toArray(),1],metallicFactor:metal,roughnessFactor:rough}
 if(!light)Object.assign(p,{baseColorTexture:c,metallicRoughnessTexture:r})
 const i=g.materials.push({name,pbrMetallicRoughness:p,doubleSided:true,...light?{emissiveFactor:new T.Color(light).toArray()}:{normalTexture:{...n,scale:tex===silkTex?.65:.56}}})-1
 batches[i]={p:[],c:[],u:[],j:[],w:[],f:[]};return i
}
const steel=mat('Midnight steel',0x52617c,.86,.57),edge=mat('Honed silver',0xb2c2d7,.85,.43),gold=mat('Weathered orichalcum',0xe7ac5e,.84,.54),bronze=mat('Tarnished recesses',0x8c4c25,.8,.73),black=mat('Blue black iron',0x1c2030,.67,.64),leather=mat('Oxhide',0x532728,.08,.94,0,silkTex),ivory=mat('Carved ivory',0xead8b5,.17,.77),horn=mat('Striated horn',0x776459,.28,.76),silk=mat('Oxblood brocade',0xa11630,.12,.84,0,silkTex),jade=mat('Soul glass',0x015968,.54,.22,0x007978),glow=mat('Witchfire',0x62feff,.15,.3,0x50ffff),crack=mat('Fissures',0x00dce4,.36,.4,0x00b7bc),voidM=mat('Hollow',0x090813,.01,.98)
const bones=[],by={},I=new T.Matrix4()
let bone,bind=[]
function joint(name,parent,pos){
 let p=by[parent],b={name,pos,i:bones.length,parent:p}
 b.local=vec(pos).sub(vec(p?.pos||[0,0,0])).toArray();bones.push(b);by[name]=b
 g.nodes.push({name,translation:b.local,children:[]})
 if(p)g.nodes[p.i+1].children.push(b.i+1)
 bind.push(...I.makeTranslation(...pos).invert().elements);return b
}
joint('Root',null,[0,0,0]);joint('Pelvis','Root',[0,2.04,0]);joint('Chest','Pelvis',[0,2.63,0]);joint('Crown','Chest',[0,4.01,.2]);joint('Mantle','Chest',[0,3.9,-.44]);joint('Banner','Pelvis',[0,2.12,.54])
for(let s of [-1,1]){
 joint('Hip'+s,'Pelvis',[s*.46,1.99,0]);joint('Knee'+s,'Hip'+s,[s*.69,1.06,.22]);joint('Foot'+s,'Knee'+s,[s*.8,.31,-.02])
 joint('Guard'+s,'Chest',[s*1.04,3.84,0]);joint('Arm'+s,'Chest',[s*1.12,3.73,0]);joint('Elbow'+s,'Arm'+s,[s*1.53,2.93,.04]);joint('Hand'+s,'Elbow'+s,[s*1.74,2.33,.76])
}
joint('Eclipse','Hand1',[1.76,2.2,.95])
joint('Focus','Hand-1',[-1.93,2.12,1.48])
const wear=(u,v)=>.85+.13*cos(v*6)
function grid(m,n,h,point,uv=[1,1],color=wear,wrap=false){
 const a=batches[m],base=a.p.length/3
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
 let u=i/n,v=j/h,xyz=point(u,v),f=typeof color==='number'?color:color(u,v)
 a.p.push(...xyz.slice(0,3));a.u.push(u*uv[0],v*uv[1]);f=min(1,max(0,f));a.c.push(f,f,f)
 let w=xyz[4]||0
 a.j.push(bone.i,w?by[xyz[3]].i:0,0,0);a.w.push(1-w,w,0,0)
 if(i&&j){let k=base+j*(n+1)+i;a.f.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }
 if(wrap)(a.seams??=[]).push([base,n,h])
}
const spline=(knots,t)=>{
 let k=min(knots.length-2,Math.floor(t*(knots.length-1))),u=t*(knots.length-1)-k
 return knots[k].map((a,i)=>{let b=knots[k+1][i],v0=(b-(knots[k-1]?.[i]??a))*.5,v1=((knots[k+2]?.[i]??b)-a)*.5
 return a+(v0+((3*(b-a)-2*v0-v1)+(2*(a-b)+v0+v1)*u)*u)*u})
}
// Elliptical cross sections, forward surface centred at zero radians
function loft(m,K,n=32,fac=null,color=wear,sub=2){
 const h=(K.length-1)*sub
 grid(m,n,h,(u,v)=>{
 let [y,x,z,w,d]=spline(K,v),a=(u-.5)*tau
 let p=[x+w*sin(a),y,z+d*cos(a)]
 return fac?fac(p,a,v):p
 },[max(.42,K[1][3]*4),max(.3,abs(K.at(-1)[0]-K[0][0]))],color,true)
}
function orb(m,[x,y,z],w,h=w,d=w,n=12,tilt=0){
 grid(m,n,Math.ceil(n*.65),(u,v)=>{
 let a=tau*u,b=(v-.5)*PI,X=w*sin(a)*cos(b),Y=h*sin(b)
 return [x+X*cos(tilt)-Y*sin(tilt),y+Y*cos(tilt)+X*sin(tilt),z+d*cos(a)*cos(b)]
 },[w*5,h*3],wear,true)
}
function tube(m,K,r=.02,n=7,h=0,decor=null,shade=wear){
 h=h||max(K.length-1,(K.length-1)*2)
 let prev,P,U,W,R
 grid(m,n,h,(u,v)=>{
 if(!u){
 let p=spline(K,v)
 P=vec(p);R=p[3]??r
 const dir=vec(spline(K,min(1,v+.001))).sub(vec(spline(K,max(0,v-.001)))).normalize()
 prev=prev||(abs(dir.z)>.88?V(0,1,0):V(0,0,1))
 W=dir.clone().cross(prev).normalize();U=prev=W.clone().cross(dir)
 }
 const t=u*tau,b=R*(decor?decor(t,v):1)
 return P.clone().addScaledVector(U,b*cos(t)).addScaledVector(W,b*sin(t)).toArray()
 },[.45,1],shade,true)
}
function loop(m,k,r=.018,n=6){tube(m,[...k,k[0]],r,n,k.length)}
function band(m,x,y,z,w,d,r=.024,drop=0,slope=0){
 loop(m,Array.from({length:40},(_,i)=>{let a=tau*i/40;return [x+w*sin(a),y-drop*pow(max(0,cos(a)),5)+slope*sin(a),z+d*cos(a)]}),r)
}
function rivet(p,r=.033,m=gold){orb(m,p,r,r,r*.72,8)}
function shield(m,K,depth=.055,trim=gold,bevel=.015,lines=true){
 // raised and bevelled polygon with forged central ridge
 let C=K.reduce((a,p)=>add(a,p),[0,0,0]).map(v=>v/K.length);C[2]+=depth
 for(let j=0;j<K.length;j++){
 const l=K[j],r=K[(j+1)%K.length]
 grid(m,1,2,(u,v)=>{let p=mix(l,r,u);return mix(p,C,v===.5?.17:v)},[.22,.42],(u,v)=>.66+v*.34)
 }
 if(trim!=null)loop(trim,K,bevel,6)
 if(lines&&K.length>3)tube(trim??edge,[K[0],C,K[Math.floor(K.length/2)]],bevel*.62,5)
}
function gem(x,y,z,w,h,m=jade){
 let k=[[x,y+h,z],[x+w,y,z],[x,y-h,z],[x-w,y,z]]
 shield(black,k,.03,gold,w*.18,false)
 shield(m,k.map(p=>[p[0],p[1],p[2]+.035]),w*.73,null,0,false)
 const tip=[x,y,z+w*.73+.036]
 if(w>.08)for(let i=0;i<4;i++){
 let p=k[i],q=k[(i+1)%4]
 const rim=(p,r=.085)=>add(mix(p,tip,r),[0,0,.041])
 tube(i===0||i===2?crack:edge,[rim(p),rim(p,.493),add(tip,[0,0,.005])],.005,4)
 tube(black,[rim(p),rim(q)],.007,4)
 if(w>.12)for(let j=0;j<4;j++){
 let r=(j+1)*.21
 let a=rim(mix(p,q,r),.124),b=rim(mix(p,q,r+.09),.163),c=rim(mix(p,q,r-.043),.212)
 tube(gold,[a,b,c],.005,4)
 }
 }
 shield(glow,[[x,y+h*.69,z+.085],[x+w*.29,y,z+w*.7],[x,y-h*.72,z+.085],[x-w*.27,y,z+w*.7]],.04,null,0,false)
}
const tooth=(K,m=ivory)=>tube(m,K,0,9,8,null,(u,v)=>.48+.5*v)
const sides=[-1,1]
function chain(K,n,r=.046){
 for(let i=0;i<n;i++){
 let t=(i+.5)/n,p=vec(spline(K,t)),d=vec(spline(K,t+.01)).sub(vec(spline(K,t-.01))).normalize()
 let w=V(0,0,1).cross(d).normalize().applyAxisAngle(d,i%2?.85:-.48)
 loop(i%3===1?bronze:gold,Array.from({length:10},(_,j)=>p.clone().addScaledVector(d,r*1.46*sin(j*tau/10)).addScaledVector(w,r*cos(j*tau/10)).toArray()),r*.3,5)
 }}

// Drapery with weighted pleats, stitched galloons and distressed hem
for(let cape of [true,false]){
 bone=by[cape?'Mantle':'Banner']
 function cloth(u,v){
 let a=u*2-1,w=cape?1.06+.85*v:.322+.135*v
 let tears=pow(v,10)*(.067*sin(u*103)+.045*cos(u*229)+.13*pow(abs(sin(u*33)),9))
 let fold=(.087*cos(a*14+v*2)+.032*sin(30*a+v*4))*(cape?1.65:.67)
 return [a*w+v*v*(cape?.17:-.09),cape?3.94-v*(3.83-a*a*.43)+tears:2.03-v*(1.39-.47*abs(a))+tears*.32,cape?-.46-.99*v*v-.24*sin(v*PI)+fold+.25*a*a:.565+.19*v+fold]
 }
 grid(silk,120,26,cloth,[cape?2.6:.7,cape?3:1.2],(u,v)=>.44+.5*v+.065*cos(u*54))
 for(let a of [.04,.079,.92,.96])tube(gold,Array.from({length:20},(_,i)=>add(cloth(a,i/20),[0,0,cape?-.016:.021])),cape?.018:.009,5,24)
 if(!cape){
 for(let s of sides){
 const line=K=>tube(gold,K.map(([u,v])=>add(cloth(.5+s*u,v),[0,0,.039])),.013)
 line([[0,.12],[.27,.32],[0,.62],[.07,.35],[0,.12]])
 line([[.29,.26],[.16,.22],[.35,.36],[0,.75]])
 }
 gem(0,1.54,.73,.057,.13)
 }
}
bone=by.Pelvis
loft(leather,[[1.66,0,0,.56,.36],[1.96,0,0,.73,.45],[2.45,0,0,.61,.44],[2.96,0,0,.71,.45]])
for(let j=0;j<4;j++){
 let y=2.18+j*.182,w=.65+j*.032
 loft(j===0?leather:steel,[[y,0,0,w,.5],[y+.115,0,0,w+.028,.53],[y+.24,0,0,w-.04,.44]],32,(p,a)=>[p[0],p[1]-.128*max(cos(a),0)**5,p[2]])
 band(j?edge:gold,0,y,0,w,.5,.019,.128)
}
band(gold,0,2.25,0,.715,.553,.032,.08)
band(gold,0,2.025,0,.75,.548,.037,.085)
for(let s of sides){
 for(let j=0;j<3;j++){
 let x=s*(.4+j*.128)
 rivet([x,2.13,.5-j*.11],.044)
 }
 chain([[s*.15,2.08,.595],[s*.5,1.79,.667],[s*.9,1.92,.41]],13,.04)
}
shield(gold,[[0,2.44,.58],[.32,2.14,.55],[0,1.81,.64],[-.32,2.14,.55]],.12,bronze,.03)
gem(0,2.135,.727,.158,.209)
bone=by.Chest
loft(black,[[2.54,0,0,.55,.39],[2.9,0,0,.84,.49],[3.44,0,0,1.12,.615],[3.84,0,0,1.16,.535],[4.08,0,0,.61,.4],[4.1,0,0,.34,.28]],42)
for(let s of sides){
 const face=(K,m=steel,t=gold,d=.12,b=.02,lines=true)=>shield(m,K.map(([x,y,z])=>[s*x,y,z]),d,t,b,lines)
 for(let j=0;j<3;j++){
 let y=2.59+.228*j,z=.51+j*.069,w=.84+j*.11
 face([[.02,y+.43,z],[w,y+.69,.32],[w-.057,y+.39,.397],[.48,y+.117,z],[.006,y-.012,z]],steel,j===0?gold:edge,.091,.016,false)
 tube(bronze,[[0,y+.064,z+.027],[s*.45,y+.164,z+.055],[s*(w-.05),y+.45,.417]],.024)
 }
 face([[.017,3.64,.686],[.65,3.988,.456],[1.09,3.899,.405],[.961,3.425,.542],[.427,3.135,.637],[.03,3.02,.68]],steel,gold,.196,.035,false)
 for(let j=0;j<3;j++) {
 let x=.78-.087*j
 tube(j===1?bronze:gold,[[s*.139,3.272+j*.085,.748,.008],[s*.495,3.43+j*.067,.826,.038],[s*x,3.596+j*.066,.707,.019],[s*(x+.1),3.815+j*.045,.551,.003]])
 }
 face([[.38,3.36,.788],[.36,3.59,.785],[.21,3.901,.676],[.174,3.61,.85]],gold,bronze,.052,.014)
 for(let j=0;j<3;j++)rivet([s*(.46+j*.168),3.225+j*.107,.684-j*.014],.028)
 chain([[s*.16,3.55,.885],[s*.61,3.61,.845],[s*1.14,3.97,.665]],14)
}
for(let j=0;j<3;j++)band(j===2?gold:steel,0,3.85+j*.113,-.052,.78-.043*j,.59-.05*j,.085,.21)
shield(black,[[0,3.935,.739],[.39,3.43,.81],[0,2.762,.695],[-.39,3.43,.81]],.174,gold,.032)
gem(0,3.412,.94,.219,.388)
for(let s of sides)tooth([[s*.313,3.53,.88,.078],[s*.28,3.262,.963,.043],[s*.085,3.083,1,.004]],gold)
// Skull and split coronet
bone=by.Crown
loft(black,[[3.88,0,.3,.155,.197],[4.04,0,.318,.291,.282],[4.29,0,.261,.431,.39],[4.6,0,.21,.401,.406],[4.86,0,.206,.274,.229],[4.919,0,.225,.028,.036]],42)
loft(ivory,[[3.828,0,.604,.062,.071],[3.913,0,.601,.189,.134],[4.014,0,.596,.22,.085],[4.063,0,.559,.23,.07]],24)
loft(voidM,[[3.97,0,.641,.195,.092],[4.065,0,.637,.22,.107],[4.143,0,.58,.225,.084]])
for(let s of sides){
 const face=(K,m=steel,t=gold,d=.055,b=.015,l=false)=>shield(m,K.map(([x,y,z])=>[s*x,y,z]),d,t,b,l)
 face([[.027,4.35,.704],[.239,4.449,.657],[.356,4.348,.56],[.208,4.182,.69],[.04,4.19,.727]],voidM,null,.04)
 face([[.051,4.3,.782],[.237,4.361,.742],[.17,4.278,.777],[.077,4.266,.787]],glow,null,.024)
 tube(ivory,[[s*.084,4.236,.711,.056],[s*.229,4.239,.696,.066],[s*.306,4.288,.624,.055],[s*.25,4.16,.615,.054],[s*.194,4.068,.629,.041]],0,12,12)
 tube(ivory,[[s*.028,4.226,.724,.03],[s*.101,4.145,.75,.052],[s*.169,4.117,.682,.079],[s*.203,4.099,.642,.044]],0,12,10)
 tube(ivory,[[s*.105,3.911,.656,.063],[s*.226,3.995,.61,.062],[s*.302,4.15,.5,.044]],0,10)
 for(let i=0;i<4;i++){
 let x=.026+i*.048,z=.755-i*i*.006,y=4.107+i*.004
 tooth([[s*x,y+.032,z-.026,.037],[s*x,y,z+.008,.027],[s*(x+.008),y-(i===3?.127:.066),z+.019,.006]])
 tooth([[s*x,3.961,z-.033,.03],[s*x,3.999,z,.021],[s*x,4.037,z+.015,.008]])
 }
 tooth([[s*.221,3.972,.588,.054],[s*.252,4.04,.687,.034],[s*.223,4.166,.745,.003]])
 face([[.077,4.38,.75],[.408,4.649,.54],[.412,4.266,.481],[.292,3.879,.507],[.29,4.239,.63],[.34,4.369,.614]],steel,bronze,.043,.023)
 face([[.31,4.454,.632],[.515,4.514,.39],[.428,4.164,.399],[.335,3.939,.593]],steel,gold,.071,.017,true)
 face([[0,4.341,.794],[.007,4.838,.509],[.363,4.995,.287],[.407,4.512,.593],[.21,4.396,.738]],steel,gold,.062,.024)
 tube(gold,[[0,4.318,.805,.018],[s*.225,4.405,.761,.043],[s*.358,4.478,.657,.048],[s*.461,4.682,.511,.018],[s*.53,4.985,.364,.003]])
 for(let j=0;j<2;j++){
 let x=.18+.167*j
 face([[x*.58,4.5,.732-.068*j],[x*1.11,4.953,.479-.057*j],[x*1.34,5.22-.122*j,.338],[x*1.34,4.726,.531-j*.113]],steel,gold,.035,.012,true)
 }
 const K=[[s*.289,4.472,.18,.229],[s*.567,4.557,.14,.195],[s*.775,4.759,.072,.14],[s*.841,5.006,-.057,.095],[s*.772,5.302,-.163,.048],[s*.637,5.546,-.179,.002]]
 tube(horn,K,0,22,78,(a,t)=>1+.036*sin(23*tau*t)+.046*cos(a*9),(u,v)=>.36+.52*v+.099*sin(23*tau*v))
 for(let i=1;i<=5;i++){let h=i*.062
 tube(i===3?bronze:gold,[h-.014,h,h+.014].map((t,j)=>{let p=spline(K,t);p[3]*=j===1?1.21:1.09;return p}),0,16,4)}
 tooth([[s*.337,4.533,.012,.143],[s*.468,4.799,-.204,.111],[s*.37,5.176,-.363,.004]],steel)
 // Temple filigree and bone sutures
 tube(bronze,[[.113*s,4.513,.795,.014],[.232*s,4.577,.733,.018],[.283*s,4.741,.611,.009],[.294*s,4.828,.572,.002]])
 tube(gold,[[.099*s,4.529,.795,.007],[.18*s,4.608,.735,.012],[.229*s,4.771,.621,.004]])
 tube(horn,[[s*.253,4.237,.741],[s*.19,4.206,.768],[s*.172,4.174,.765]],.005,4)
 for(let j=0;j<3;j++)rivet([s*(.086+j*.068),4.363+j*.028,.84-j*.026],.011)
 gem(s*.351,4.49,.671,.044,.083)
}
shield(black,[[0,4.247,.795],[.056,4.142,.788],[0,4.16,.79],[-.056,4.142,.788]],.008,null)
shield(steel,[[0,5.359,.428],[.154,4.792,.666],[0,4.211,.866],[-.154,4.792,.666]],.084,gold,.017)
gem(0,4.642,.827,.069,.197)

for(let s of sides){
 const F=(x,y,z,...etc)=>[x*s,y,z,...etc],S=(m,k,d=.088,trim=gold,th=.019,l=true)=>shield(m,k.map(p=>F(...p)),d,trim,th,l)
 bone=by['Guard'+s]
 for(let j=0;j<3;j++){
 let x=1.415-j*.098,y=3.301+j*.236,w=.476+j*.096,d=.565+j*.082
 const cap=(p,a,v)=>[p[0],p[1]+s*sin(a)*.135-.117*max(0,cos(a))**5,p[2]]
 loft(j===2?steel:black,[[y,s*x,0,w,d],[y+.099,s*x,0,w+.026,d+.038],[y+.292,s*x,0,w*.93,d*.88],[y+.47,s*x,0,w*.48,d*.53],[y+.491,s*x,0,.05,.071]],42,cap)
 band(j===2?gold:edge,s*x,y,0,w,d,.041,.117,s*.135)
 band(j===2?bronze:gold,s*x,y+.089,0,w+.027,d+.036,.018,.117,s*.135)
 for(let k=0;k<7;k++){
 let a=.295*k-.676;rivet(F(x+(w+.041)*sin(a),y+.06+.135*sin(a)-.117*cos(a)**5,(d+.05)*cos(a)),.03)
 }
 }
 for(let j=0;j<4;j++){
 let x=.869+j*.242,y=4.103-j*.057,h=[.632,.692,.644,.468][j]*(s===1?.89:1.04),b=.153+.13*j,z=-.026+j*.046
 let K=[F(x,y-.102,z,.21),F(x+b*.55,y+.163,z,.153),F(x+b*.93,y+h*.71,z-.09,.078),F(x+b,y+h,z-.164,.004)]
 tube(j%2===0?steel:horn,K,0,12,18,(a,t)=>1+.09*cos(5*a)+.027*sin(56*t))
 tube(gold,[.24,.29,.323].map((v,i)=>{let p=spline(K,v);p[3]*=i===1?1.23:1.12;return p}),0,14,4)
 tube(gold,K.map(([x,y,z,r])=>[x,y,z+r*1.03,r*.116]))
 }
 // ornate pauldron shrine
 S(steel,[[1.19,4.316,.454],[1.756,4.023,.534],[1.613,3.731,.615],[1.299,3.36,.655],[.916,3.845,.649]],.202,gold,.038)
 S(black,[[1.222,4.221,.586],[1.567,3.958,.704],[1.303,3.538,.793],[1.025,3.905,.739]],.11,bronze,.026)
 for(let i=0;i<2;i++){
 let z=.756+i*.013
 tube(i?gold:bronze,[F(1.383,4.118,z-.105,.004),F(1.518,4.04,z-.06,.015),F(1.637,3.949,z-.122,.013),F(1.532,3.84,z-.01,.003)])
 tube(gold,[F(1.17,3.617,.782,.005),F(1.17,3.763,.82,.017),F(1.067,3.875,.783,.006)])
 }
 gem(s*1.289,3.898,.865,.117,.207)
 for(let j=0;j<3;j++)tooth([F(1.49+j*.117,3.827+j*.056,.782-j*.091,.066),F(1.677+j*.126,3.969+j*.043,.701-j*.113,.056),F(1.865+j*.146,4.178+j*.045,.647-j*.107,.002)],gold)
 chain([F(1.471,3.714,.738),F(1.765,3.381,.597),F(1.959,3.708,.101)],13,.043)
 bone=by['Arm'+s]
 tube(leather,[F(1.129,3.814,0,.344),F(1.299,3.477,0,.414),F(1.55,2.916,.05,.266)],0,24)
 for(let j=0;j<4;j++)band(j===1?gold:black,s*(1.49-j*.063),2.972+.138*j,0,.297+j*.041,.299+j*.042,.049,0,s*.042)
 bone=by['Elbow'+s]
 orb(steel,F(1.525,2.897,.042),.355,.335,.346,22)
 let K=[F(1.53,2.938,.087,.286),F(1.605,2.804,.248,.381),F(1.703,2.373,.739,.241)]
 tube(steel,K,0,24,12,(a)=>1+.052*cos(a*8))
 for(let t of [.24,.31,.82,.91]){
 tube(t===.31?bronze:gold,[t-.039,t,t+.039].map((k,i)=>{let p=spline(K,k);p[3]*=i===1?1.103:1.059;return p}),0,20,4)
 }
 S(steel,[[1.72,3.286,.325],[1.997,2.873,.401],[1.855,2.415,.931],[1.643,2.197,.985],[1.407,2.461,.798],[1.34,2.915,.43]],.17,gold,.023)
 gem(s*1.689,2.774,.804,.106,.179)
 for(let j=0;j<2;j++)tooth([F(1.889,2.761-j*.212,.293+j*.192,.105),F(2.069,2.887-j*.226,.236+j*.169,.083),F(2.182,3.215-j*.301,.121+j*.24,.002)],edge)
 bone=by['Hand'+s]
 orb(black,F(1.746,2.207,.875),.247,.25,.234,18)
 for(let i=0;i<4;i++){
 let y=2.317-i*.104,x=1.555+i*.14
 let k=s===1?[F(1.963,y,.915,.078),F(1.947,y,1.107,.081),F(1.802,y,1.187,.072),F(1.665,y,1.157,.053),F(1.584,y,1.089,.008)]:
 [F(x,2.17,.963,.077),F(x+.014,2.06,1.127,.082),F(x+(i-1)*.058,2.071,1.305+.061*sin(i),.068),F(x+(i-1)*.07,2.186,1.439,.045),F(x+(i-1)*.068,2.328-(i===3?.08:0),1.417,.005)]
 tube(steel,k,0,10,10)
 for(let t of [1,2])orb(gold,k[t].slice(0,3),.086,.057,.081,10)
 tooth(k.slice(2),edge)
 }
 tube(gold,s===1?[F(1.549,2.149,.919,.098),F(1.517,2.286,1.016,.102),F(1.689,2.368,1.086,.027)]:[F(1.57,2.237,.891,.115),F(1.437,2.239,1.145,.086),F(1.435,2.39,1.274,.021)])
 bone=by['Hip'+s]
 tube(leather,[F(.46,2.131,-.003,.37),F(.558,1.74,.07,.395),F(.691,1.097,.21,.269)],0,22)
 for(let j=0;j<3;j++){
 let x=.768-.045*j,y=1.202+.227*j
 loft(steel,[[y,x*s,.052,.416,.445],[y+.109,x*s,.052,.418,.473],[y+.445,(x-.093)*s,.061,.32,.352]],28,(p,a,v)=>[p[0],p[1]-.124*max(0,cos(a))**5+s*.06*sin(a),p[2]])
 band(gold,s*x,y,.052,.421,.461,.026,.124,s*.06)
 band(bronze,s*x,y+.057,.052,.426,.487,.017,.124,s*.06)
 rivet(F(x,y+.011,.55),.037)
 }
 bone=by['Knee'+s]
 loft(steel,[[.213,s*.811,-.025,.266,.28],[.453,s*.755,.018,.251,.253],[.797,s*.734,.113,.336,.322],[1.067,s*.674,.22,.265,.261]],28)
 band(gold,.785*s,.441,0,.271,.296,.03)
 S(steel,[[.702,1.118,.611],[.989,.856,.443],[.804,.184,.414],[.531,.858,.467]],.108,edge)
 S(black,[[.675,1.513,.52],[1.056,1.089,.422],[.735,.723,.601],[.383,1.046,.462]],.194,gold,.033)
 gem(s*.713,1.109,.67,.116,.169)
 bone=by['Foot'+s]
 loft(black,[[.02,.831*s,.121,.33,.553],[.098,.831*s,.137,.358,.593],[.23,.831*s,.113,.348,.562],[.387,.804*s,.021,.254,.341],[.437,s*.792,.009,.184,.201]],30)
 for(let j=0;j<3;j++){
 let z=.68-.138*j,y=.203+.061*j
 S(steel,[[.816,y+.058,z-.163],[1.14,y-.041,z-.119],[1.11,y-.118,z],[.854,y-.143,z+.147],[.541,y-.126,z],[.535,y-.044,z-.087]],.051,j===0?gold:edge,.017)
 }
 band(bronze,s*.831,.063,.138,.372,.636,.033)
}
// Crescent halberd, split blade and inlaid letters
bone=by.Eclipse
function ax(x,y,z,r){let a=[1.76+x*.966+y*.258,2.2+y*.966-x*.258,.992+z];if(r!==undefined)a.push(r);return a}
function shaft(m,K,n=16){tube(m,K.map(([y,r])=>ax(0,y,0,r)),0,n,(K.length-1)*2)}
shaft(leather,[[-2.157,.009],[-1.933,.089],[-1.6,.073],[1.097,.078],[1.66,.132],[2.26,.011]])
for(let j=-10;j<9;j++)shaft(j%3===0?gold:bronze,[[j*.153,.078],[j*.153+.035,.088],[j*.153+.066,.079]])
for(let y of [-1.731,-.35,.31,.958,1.18,1.842])shaft(gold,[[y-.11,.078],[y-.039,.117],[y,.142],[y+.053,.117],[y+.11,.078]])
shaft(steel,[[-2.17,.003],[-1.909,.132],[-1.731,.047]])
const plate=(m,k,z,d=.061,t=gold,r=.022)=>shield(m,k.map(([x,y])=>ax(x,y,z)),d,t,r,false)
for(let s of [-1,1]){
 let K=[[.142,2.079],[.523,2.235],[.747,2.51],[.979,2.149],[1.143,1.688],[1.091,1.086],[.826,.595],[.437,.245],[.583,.813],[.437,1.121],[.154,1.185]]
 if(s===-1)K=K.map(([x,y])=>[-x*.62,1.6+(y-1.6)*.796])
 const curve=(i,k=0,z=.065)=>{let [x,y]=spline(K.slice(2,8),i);return ax(x-s*k*sin(i*PI),y+(i-.5)*k*.86,z)}
 for(let side of [-1,1]){
 grid(edge,36,4,(u,v)=>curve(u,v*.137,side*(.007+v*.077)),[2,.19])
 grid(steel,36,7,(u,v)=>mix(curve(u,.127,.079*side),ax(.16*s,1.62,.107*side),v),[1.6,.63])
 }
 // Veins in the blade, with a branching enamel inlay
 for(let t of [.275,.48,.72]){
 const fissure=Array.from({length:7},(_,i)=>{
 let k=curve(t+i*.024,.18,.109)
 return mix(k,ax(.16*s,1.62,.129),.18+i*.086+(i%2)*.091)
 })
 tube(crack,fissure.map((p,i)=>p.concat(.009-.0011*i)),0,5,10)
 tube(jade,[fissure[2],add(fissure[2],[s*.066,-.061,.003]),add(fissure[2],[s*.04,-.13,.003])],.007,4)
 }
 for(let t of [0,.153,.307])tube(t===.153?crack:t?gold:edge,Array.from({length:37},(_,j)=>curve(j/36,t,t===0?0:.093)),t===.153?.017:.014,6,36)
 for(let j=1;j<10;j++){
 let t=j/11
 tube(glow,[curve(t-.02,.183,.101),curve(t,.259,.11),curve(t+.017,.194,.109)],.009,5)
 }
 let B=K.slice(8).concat(K.slice(0,3))
 tube(gold,B.map(([x,y])=>ax(x,y,.114,.052)),0,10,14)
 plate(steel,[[s*.09,1.922],[s*.568,2.077],[s*.379,1.647],[s*.448,1.11],[s*.104,1.231]],.124,.119)
}
plate(black,[[0,2.404],[.367,1.619],[0,.739],[-.356,1.619]],.194,.073,gold,.042)
plate(jade,[[0,2.085],[.196,1.611],[0,1.063],[-.19,1.611]],.27,.14,gold,.019)
plate(glow,[[0,1.871],[.058,1.611],[0,1.248],[-.058,1.611]],.409,.037,null)

// Soft skin across cloth suspension, armour pieces follow rigid articulated plates.
for(let [idx,a] of batches.entries()){
 for(let i=0;i<a.p.length/3;i++){
 let b=bones[a.j[i*4]],name=b.name
 if(name==='Mantle'||name==='Banner'){
 let t=T.MathUtils.smoothstep(b.pos[1]-a.p[i*3+1],.04,name==='Mantle'?1.42:.57)
 if(t===0)a.j[i*4]=b.parent.i;else if(t<1){a.j[i*4+1]=b.parent.i;a.w[i*4]=t;a.w[i*4+1]=1-t}
 }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));geo.setIndex(a.f);geo.computeVertexNormals()
 let normal=geo.attributes.normal
 for(let [base,n,h] of a.seams||[])for(let j=0;j<=h;j++){
 let i=base+j*(n+1),N=V().fromBufferAttribute(normal,i).add(V().fromBufferAttribute(normal,i+n)).normalize()
 normal.setXYZ(i,...N);normal.setXYZ(i+n,...N)
 }
 for(let i=0;i<normal.count;i++)if(V().fromBufferAttribute(normal,i).lengthSq()<.9)normal.setXYZ(i,0,1,0)
 // Omit degenerate pole triangles
 let faces=[]
 for(let i=0;i<a.f.length;i+=3){
 let v=a.f.slice(i,i+3),[x,y,z]=v.map(k=>V().fromBufferAttribute(geo.attributes.position,k))
 if(y.sub(x).cross(z.sub(x)).lengthSq()>1e-19)faces.push(...v)
 }
 const at={POSITION:acc(geo.attributes.position.array,'VEC3',3,true),NORMAL:acc(normal.array,'VEC3',3),COLOR_0:acc(new Float32Array(a.c),'VEC3',3),JOINTS_0:acc(new Uint8Array(a.j),'VEC4',4),WEIGHTS_0:acc(new Float32Array(a.w),'VEC4',4)}
 if(g.materials[idx].normalTexture){
 at.TEXCOORD_0=acc(new Float32Array(a.u),'VEC2',2)
 geo.setAttribute('uv',new T.Float32BufferAttribute(a.u,2));geo.computeTangents()
 let t=geo.attributes.tangent
 for(let i=0;i<t.count;i++){
 const N=V().fromBufferAttribute(normal,i),U=V().fromBufferAttribute(t,i)
 if(!Number.isFinite(U.x)||U.lengthSq()<.9||abs(U.dot(N))>.001)U.copy(abs(N.x)>.85?V(0,1,0):V(1,0,0)).cross(N).normalize()
 t.setXYZW(i,...U,t.getW(i)<0?-1:1)
 }
 at.TANGENT=acc(t.array,'VEC4',4)
 }
 g.meshes[0].primitives.push({attributes:at,material:idx,indices:acc(a.p.length/3>65535?new Uint32Array(faces):new Uint16Array(faces),'SCALAR')})
}
for(let n of g.nodes)if(!n.children?.length)delete n.children
g.skins.push({skeleton:1,joints:bones.map(b=>b.i+1),inverseBindMatrices:acc(new Float32Array(bind),'MAT4',16)})
const timeline=[['idle',4],['walk',1.84],['attack',2.25],['cast',3.4],['hit',1.05],['death',3.75],['intro',3.6]]
for(let [name,duration] of timeline){
 let frames=Math.round(duration*30),times=Float32Array.from({length:frames+1},(_,i)=>i/frames*duration)
 let anim={name,channels:[],samplers:[]},input=acc(times,'SCALAR',1,true)
 let tracks={}
 function key(j,path,value){let track=tracks[j+path]??={j,path,out:[]};track.out.push(...value)}
 for(let i=0;i<=frames;i++){
 const t=i/frames,v=t*tau,B=sin(v),A=cos(v),S=(l,h)=>T.MathUtils.smoothstep(t,l,h),P=(l,m,h)=>S(l,m)*(1-S(m,h))
 const move=+(name==='walk'),attack=+(name==='attack'),cast=+(name==='cast'),hit=+(name==='hit'),dead=+(name==='death'),intro=+(name==='intro')
 let stride=move*B,raise=attack*P(0,.358,.54),slam=attack*P(.353,.542,.994),recoil=hit*P(0,.193,.912)+dead*P(0,.165,.436)
 let spell=cast*P(.05,.49,.968),push=cast*P(.498,.657,.973),spawn=intro*(1-S(.23,.64)),roar=intro*P(.358,.658,1)
 let fall=dead*S(.184,.526)+spawn,bow=dead*S(.432,.76)+spawn,ash=dead*S(.729,1),breath=.022*B*(1-move)
 const rot=(n,x=0,y=0,z=0)=>key(n,'rotation',new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')).toArray())
 key('Root','translation',[.086*move*A,.032*B*(1-move)-.075*move*(1-cos(2*v))-.115*slam-.64*fall-.15*bow-.11*recoil-1.53*ash-2.86*intro*(1-S(0,.352)),.146*slam-.16*recoil-.11*fall])
 rot('Pelvis',.12*fall,.16*stride+.18*raise-.21*slam,-.04*move*A)
 rot('Chest',.03+breath-.25*raise+.45*slam-.22*spell-.317*recoil+.81*bow-.24*roar,-.334*stride+.71*raise-.926*slam-.31*spell+.98*push-.35*recoil,.092*stride-.13*raise+.182*recoil-.16*bow)
 rot('Crown',-.022-.031*B+.13*raise-.279*slam-.31*recoil+.45*bow-.29*roar-.21*spell+.32*push,.065*B+.155*stride-.49*raise+.41*slam+.16*spell-.49*push,.05*A+.26*recoil+.12*bow)
 rot('Mantle',.052*sin(v*2)-.135*move-.25*slam+.14*spell-.49*fall,.137*sin(v+.31)+.38*slam-.42*raise,.06*B)
 rot('Banner',-.05-.33*move*(.65-.35*cos(v*2))-.58*fall-.135*slam,.063*B+.143*stride,-.06*B+.134*slam)
 for(let s of sides){
 let h=s*stride,m=max(0,h),bounce=move*(1-cos(2*v)),bend=.57*m+.16*bounce+.282*slam+.21*recoil
 rot('Hip'+s,-.336*h-.61*bend-1.36*fall,-.068*s,.046*s*fall)
 rot('Knee'+s,bend+1.74*fall)
 rot('Foot'+s,.326*h-.41*bend+.34*fall)
 rot('Guard'+s,-.11*raise-.09*spell,.135*h,s*(.039*B+.28*(s===1?raise:spell)+.125*roar-.13*bow))
 if(s===1){
 rot('Arm1',.295*h-.053*B-1.436*raise-.531*slam-.263*recoil+.397*spell-.25*roar-.331*bow,-.28*slam+.16*raise,.23*raise+.21*spell+.31*roar+.38*bow)
 rot('Elbow1',-.041*A-.422*raise+.18*slam-.133*h,.18*slam,.18*roar)
 rot('Hand1',.026*B-.168*raise)
 }else{
 rot('Arm-1',.391*h-.021*B-.41*raise+.61*slam-1.38*spell-.79*push+.31*recoil-.27*roar-.29*bow,.49*spell-.63*push,-.18*spell-.27*raise-.286*roar-.21*bow)
 rot('Elbow-1',-.06*B-.144*h-.26*raise+.357*push+.54*spell+.23*bow,.17*slam,-.19*spell)
 rot('Hand-1',.07*A-.53*spell+.38*push,0,.23*spell)
 }
 }
 rot('Eclipse',-.075+.034*B-.24*stride+1.385*raise+1.46*slam+.12*recoil-.33*spell+.65*bow,-.17+.14*B+.19*raise-.31*slam,-.085-.051*B-.15*move-.238*spell-.7*fall-.209*roar)
 }
 for(let {j,path,out} of Object.values(tracks)){
 const q=path==='rotation'
 const sampler=anim.samplers.push({input,output:acc(new Float32Array(out),q?'VEC4':'VEC3',q?4:3),interpolation:'LINEAR'})-1
 anim.channels.push({sampler,target:{node:by[j].i+1,path}})
 }
 g.animations.push(anim)
}
for(const m of g.meshes[0].primitives){ for(const k of Object.values(m.attributes))g.bufferViews[g.accessors[k].bufferView].target=34962;g.bufferViews[g.accessors[m.indices].bufferView].target=34963 }
g.buffers=[{byteLength:bytes}]
let json=JSON.stringify(g);json+=' '.repeat((-Buffer.byteLength(json))&3)
let size=Buffer.byteLength(json),hdr=Buffer.from(new Uint32Array([0x46546c67,2,bytes+size+28,size,0x4e4f534a]).buffer)
fs.writeFileSync('app/public/veyron.glb',Buffer.concat([hdr,Buffer.from(json),Buffer.from(new Uint32Array([bytes,0x004e4942]).buffer),...chunks]))
console.log(bytes,bones.length,'bones',g.meshes[0].primitives.reduce((n,m)=>n+g.accessors[m.indices].count/3,0),'triangles')

