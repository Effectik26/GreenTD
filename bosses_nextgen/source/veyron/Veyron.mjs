// GreenTD | Veyron, Warden of the Eclipse. Y up, front +Z. Units in metres.
const T=await import(process.env.THREE || 'three')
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
const n=1024,N=n*n,H=new Float32Array(N),A=new Float32Array(N)
const sample=(x,y)=>((x+n)%n)+((y+n)%n)*n
for(let f=4;f<=n;f*=2){
 const bank=Float32Array.from({length:f*f},()=>rnd()-.5)
 for(let k=0;k<N;k++){
 let x=k%n*f/n,y=(k/n|0)*f/n,i=x|0,j=y|0,p=(u,v)=>bank[u%f+v%f*f]
 let m=lerp(lerp(p(i,j),p(i+1,j),x-i),lerp(p(i,j+1),p(i+1,j+1),x-i),y-j)
 A[k]+=m*min(1,7/sqrt(f));H[k]+=m*min(1,9/sqrt(f))
 }}
for(let i=0;i<(woven?210:4800);i++){let x=rnd()*n,y=rnd()*n,t=rnd()*tau,l=2+rnd()**4*75
 for(let j=0;j<l;j++){let k=sample(Math.floor(x+j*cos(t)),Math.floor(y+j*sin(t)));H[k]-=.32;A[k]+=.5}}
let maps=[0,1,2].map(()=>new PNG({width:n,height:n}))
if(woven)for(let i=0;i<N;i++)H[i]+=.55*sin(i%n*PI/2)*cos((i/n|0)*PI/2)
for(let i=0;i<N;i++){
 let x=i%n,y=i/n|0,z=A[i],d=T.MathUtils.clamp(211+z*35+(woven?24:12)*H[i]+(woven?9*sin(24*PI*x/n+1.7*cos(y*PI*12/n))*cos(y*24*PI/n):0),83,255)
 const u=vec([(H[sample(x-1,y)]-H[sample(x+1,y)]),(H[sample(x,y+1)]-H[sample(x,y-1)]),woven?2:3.1]).normalize()
 maps[0].data.set([d,d,d,255],i*4)
 maps[1].data.set([128+126*u.x,128+126*u.y,128+126*u.z,255],i*4)
 maps[2].data.set([255,min(255,max(50,168-z*55+H[i]*20)),255,255],i*4)
}
maps.forEach((m,i)=>fs.writeFileSync('textures/Veyron/'+(woven?'brocade':'alloy')+'-'+['base','normal','orm'][i]+'.png',PNG.sync.write(m)))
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
const steel=mat('Midnight steel',0x313b50,.81,.56),edge=mat('Honed silver',0xb2c2d7,.85,.43),gold=mat('Weathered orichalcum',0xdaa962,.83,.48),bronze=mat('Tarnished recesses',0x8c4c25,.8,.73),black=mat('Blue black iron',0x1c2030,.67,.64),leather=mat('Oxhide',0x532728,.08,.94,0,silkTex),ivory=mat('Carved ivory',0xead8b5,.17,.77),horn=mat('Striated horn',0x583629,.34,.61),silk=mat('Oxblood brocade',0x920c28,.12,.84,0,silkTex),jade=mat('Soul glass',0x006590,.54,.22,0x007795),glow=mat('Witchfire',0x0095b6,.15,.3,0x0084dd),crack=mat('Fissures',0x00dce4,.36,.4,0x008aaf),voidM=mat('Hollow',0x090813,.01,.98)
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
joint('Aureole','Chest',[0,4.57,-.83])
joint('Train','Mantle',[0,2.16,-1.035])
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
 let a=u*2-1,w=cape?1.19+1.25*v:.322+.135*v
 let tears=pow(v,9)*(.105*sin(u*103)+.083*cos(u*229)+.36*pow(abs(sin(u*29)),13))
 let fold=(.087*cos(a*14+v*2)+.032*sin(30*a+v*4))*(cape?1.65:.67)
 return [a*w+v*v*(cape?.17:-.09),cape?3.94-v*(3.49-a*a*.12)+tears:2.03-v*(1.39-.47*abs(a))+tears*.32,cape?-.46-.99*v*v-.24*sin(v*PI)+fold+.25*a*a:.565+.19*v+fold]
 }
 
 const start=batches[silk].f.length
 grid(silk,128,54,cloth,[cape?2.6:.7,cape?3:1.2],(u,v)=>.31+.33*v+.12*cos(u*54))
 if(cape){
  const silkMesh=batches[silk],F=silkMesh.f.splice(start)
  for(let t=0;t<F.length;t+=3){
    const i=F[t]-silkMesh.j.length/4+129*55,u=i%129/128,v=(i/129|0)/54
    if([[.14,.71,.074],[.17,.86,.105],[.327,.93,.12],[.482,.764,.059],[.606,.941,.104],[.89,.913,.129],[.765,.67,.082],[.781,.803,.047]].some(([a,b,h])=>abs(u-a+.007*sin(43*v)+.064*(v-b))<.018*(1-abs(v-b)/h)))continue
    silkMesh.f.push(...F.slice(t,t+3))
  }
 }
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
 for(let j=0;j<2;j++){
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
// Crown of the last oath. All inscriptions, sockets and crystals follow the ring.
bone=by.Aureole
const arc=(a,r,d=0)=>[sin(a)*r,4.57+cos(a)*r,-.83+d]
for(let [r,m,w,d] of [[1.342,black,.112,0],[1.45,gold,.032,.052],[1.234,gold,.029,.055],[1.406,edge,.013,.098],[1.276,bronze,.019,.1]]){
 loop(m,Array.from({length:104},(_,j)=>arc(tau*j/104,r,d)),w,m===black?12:6)
}
for(let j=0;j<64;j++){
 const a=tau*j/64
 if(j%8===0){
  const r=j%16===0?.367:.281
  for(let face of [1,-1]){
   let k=[[0,r],[.105,0],[0,-r],[-.105,0]]
   const cut=(scale,d)=>k.map(([u,v])=>arc(a+u*scale,1.34+v*scale,d*face))
   shield(bronze,cut(1,.115),.088*face,gold,.023,false)
   shield(jade,cut(.79,.16),.091*face,edge,.011,false)
   shield(glow,cut(.49,.198),.068*face,null)
   for(let q of [-1,1])tube(crack,[arc(a+q*.077,1.34,face*.171),arc(a,1.34,face*.263)],.009,4)
  }
 }else if(j%8!==1&&j%8!==7){
  let path=[[-.017,.039],[.012,.018],[-.013,-.008],[.014,-.043]]
  if(j%3===0)path=[[-.019,.012],[0,.042],[.019,0],[0,-.043],[-.019,.012]]
  if(j%3===1)path=[[0,-.047],[0,.042],[.022,.018],[-.02,-.005]]
  for(let face of [-1,1])tube(j%4===1?jade:crack,path.map(([u,v])=>arc(a+u,1.34+v,face*.116)),.008,4)
 }
}
bone=by.Chest
for(const s of sides){
 const P=(x,y,z)=>[s*x,y,z]
 shield(steel,[P(0,3.21,-.86),P(.65,3.63,-.813),P(1.26,4.19,-.61),P(.71,3.32,-.982),P(0,2.99,-1.035)],-.079,gold,.027)
 for(let j=0;j<3;j++) tube(gold,[P(.16,3.143+j*.084,-1.054),P(.46,3.32+j*.062,-1.057),P(.82,3.61+j*.067,-.917)],.014)
}
shield(gold,[[0,3.53,-1.03],[.199,3.198,-1.087],[0,2.96,-1.054],[-.199,3.198,-1.087]],-.087,bronze)
shield(jade,[[0,3.442,-1.128],[.115,3.19,-1.162],[0,3.043,-1.12],[-.115,3.19,-1.162]],-.085,gold,.015)
// Hollow sculpted visors. Separate zygomatic arches, maxilla, split jaw and cusps.
function deathMask(x,y,z,w,royal=false){
 const P=(u,v,d,r)=>[x+u*w,y+v*w,z+d*w,...r==null?[]:[w*r]]
 const plane=(m,K,h,trim=null)=>shield(m,K.map(p=>P(...p)),h*w,trim,.019*w,false)
 loft(royal?gold:ivory,[[-.31,0,0,.315,.185],[-.16,0,.014,.382,.239],[.059,0,0,.426,.283],[.303,0,-.02,.358,.269],[.421,0,-.013,.225,.19],[.468,0,0,.009,.01]].map(([v,u,d,ww,dd])=>[y+w*v,x,z+d*w,ww*w,dd*w]),20,(p,a,t)=>[p[0],p[1]+.023*w*cos(a*4),p[2]],(u,v)=>.5+.46*v)
 const shell=royal?gold:ivory
 for(let s of sides){
  const f=(a,b,c,r)=>P(s*a,b,c,r)
  plane(voidM,[[s*.043,.032,.312],[s*.311,.132,.251],[s*.374,-.041,.194],[s*.239,-.164,.32],[s*.086,-.128,.335]],.032)
  tube(shell,[f(.015,.017,.302,.048),f(.225,.14,.288,.076),f(.356,.15,.198,.053),f(.426,-.06,.091,.014)],0,9,8)
  tube(shell,[f(.371,-.061,.21,.07),f(.363,-.152,.211,.073),f(.244,-.201,.27,.057),f(.173,-.294,.265,.055)],0,9,7)
  tube(shell,[f(.073,-.089,.309,.037),f(.12,-.177,.318,.046),f(.18,-.262,.277,.058)],0,8,6)
  tube(shell,[f(.358,-.16,.143,.062),f(.258,-.398,.171,.045),f(.106,-.532,.216,.065),f(0,-.54,.233,.049)],0,8,7)
  tube(bronze,[f(.1,.219,.303),f(.184,.263,.26),f(.161,.316,.25),f(.193,.41,.127)],.007*w,4)
  plane(voidM,[[0,-.086,.348],[s*.092,-.229,.363],[0,-.208,.362]],.014)
  for(let i=0;i<4;i++){
    const u=.03+i*.055,d=.316-.005*i*i
    tooth([f(u,-.25,d,.04),f(u,-.32,d,.031),f(u,-.39-.072*(i===3),d+.018,.009)],shell)
    tooth([f(u,-.513,d-.04,.034),f(u,-.446,d-.011,.029),f(u,-.393,d,.009)],shell)
  }
  if(royal)plane(glow,[[s*.105,-.058,.37],[s*.278,.032,.341],[s*.207,-.097,.362]],.008)
 }
 plane(voidM,[[-.21,-.27,.246],[.21,-.27,.246],[.18,-.49,.208],[-.18,-.49,.208]],.023)
}
bone=by.Pelvis
deathMask(0,2.13,.826,.638,true)
for(let s of sides){
 bone=by['Guard'+s]
 deathMask(s*1.308,3.78,.819,.746)
 const F=(x,y,z,...r)=>[x*s,y,z,...r]
 // Lamellar gilded wings and the chased black carapace.
 for(let i=0;i<4;i++){
  let base=1.529+i*.04,h=4.01-i*.081,tip=2.161+.179*i-.041*i*i,crown=4.877-i*.267,z=-.08+.056*i
  const pt=(x,y,d)=>F(x,y,z+d)
  shield(gold,[pt(base,h,0),pt(base+.244,h+.35,.005),pt(tip-.12,crown-.17,.02),pt(tip,crown,-.06),pt(tip-.035,crown-.207,.065),pt(tip-.195,crown-.371,.116),pt(base+.187,h-.042,.095)],.08,bronze,.012,false)
  tube(gold,[pt(base+.15,h+.047,.142),pt(tip-.211,crown-.288,.148),pt(tip-.009,crown-.022,-.039)],.012,5)
 }
 for(let i=0;i<3;i++){
  let y=3.72-i*.218,x=1.23+i*.048
  const path=[F(x,y,.475),F(x+.147,y+.22,.649),F(x+.518,y+.282,.523),F(x+.811,y+.12,.365),F(x+.999,y-.093,.203),F(x+.522,y+.037,.52),F(x+.25,y-.159,.539)]
  shield(steel,path,.136,bronze,.021,false)
  tube(gold,path.slice(3),.019,5)
 }
 for(let j=0;j<3;j++)tube(gold,[F(1.097+j*.064,4.16,.661,.029),F(1.043+j*.055,4.362,.445,.061),F(.939+j*.052,4.69-.069*j,.371,.004)])
}

// Crescent halberd, split blade and inlaid letters
bone=by.Eclipse
function ax(x,y,z,r){let a=[1.76+x*.966+y*.258,2.2+y*.966-x*.258,.992+z];if(r!==undefined)a.push(r);return a}
function shaft(m,K,n=16){tube(m,K.map(([y,r])=>ax(0,y,0,r)),0,n,(K.length-1)*2)}
shaft(leather,[[-1.64,.02],[-1.522,.089],[-1.29,.073],[1.097,.078],[1.66,.132],[2.26,.011]])
for(let j=-8;j<9;j++)shaft(j%3===0?gold:bronze,[[j*.153,.078],[j*.153+.035,.088],[j*.153+.066,.079]])
for(let y of [-1.37,-.35,.31,.958,1.18,1.842])shaft(gold,[[y-.11,.078],[y-.039,.117],[y,.142],[y+.053,.117],[y+.11,.078]])
shaft(steel,[[-1.844,.003],[-1.574,.132],[-1.379,.072]])
const plate=(m,k,z,d=.061,t=gold,r=.022)=>shield(m,k.map(([x,y])=>ax(x,y,z)),d,t,r,false)
plate(black,[[0,-1.87],[.155,-1.579],[0,-1.373],[-.155,-1.579]],.097,.051,gold,.017)
plate(jade,[[0,-1.809],[.087,-1.579],[0,-1.437],[-.087,-1.579]],.14,.074,edge,.008)
for(let s of [-1,1]){
 let K=[[.142,2.079],[.523,2.235],[.747,2.51],[.979,2.149],[1.143,1.688],[1.091,1.086],[.826,.595],[.437,.245],[.583,.813],[.437,1.121],[.154,1.185]]
 if(s===-1)K=K.map(([x,y])=>[-x*.965,1.6+(y-1.6)*.985])
 const curve=(i,k=0,z=.065)=>{let [x,y]=spline(K.slice(2,8),i);return ax(x-s*k*sin(i*PI),y+(i-.5)*k*.86,z)}
 for(let side of [-1,1]){
 grid(edge,36,4,(u,v)=>curve(u,v*.137,side*(.007+v*.077)),[2,.19])
 grid(steel,36,7,(u,v)=>mix(curve(u,.127,.079*side),ax(.16*s,1.62,.107*side),v),[1.6,.63])
 }
 // Veins in the blade, with a branching enamel inlay
 for(let t of [.164,.275,.48,.63,.72]){
 const fissure=Array.from({length:7},(_,i)=>{
 let k=curve(t+i*.024,.18,.109)
 return mix(k,ax(.16*s,1.62,.129),.18+i*.086+(i%2)*.091)
 })
 tube(crack,fissure.map((p,i)=>p.concat(.009-.0011*i)),0,5,10)
 tube(jade,[fissure[2],add(fissure[2],[s*.066,-.061,.003]),add(fissure[2],[s*.04,-.13,.003])],.007,4)
 }
 for(let t of [0,.153,.307])tube(t===.153?crack:t?gold:edge,Array.from({length:37},(_,j)=>curve(j/36,t,t===0?0:.093)),t===.153?.017:.014,6,36)
 for(let j=1;j<11;j++){
 let t=j/12
 tube(crack,[curve(t-.019,.21,.115),curve(t,.335,.127),curve(t+.018,.221,.125),curve(t-.019,.265,.127)],.011,5)
 if(j%2)tube(crack,[curve(t-.008,.243,.131),curve(t+.017,.341,.132)],.01,4)
 }
 let B=K.slice(8).concat(K.slice(0,3))
 tube(gold,B.map(([x,y])=>ax(x,y,.114,.052)),0,10,14)
 plate(steel,[[s*.09,1.922],[s*.568,2.077],[s*.379,1.647],[s*.448,1.11],[s*.104,1.231]],.124,.119)
}
for(let q of [-1,1]){
 tube(gold,[[.08,1.96,.12,.062],[.32,2.116,.108,.058],[.57,2.209,.067,.031],[.754,2.503,0,.003]].map(([x,y,z,r])=>ax(q*x,y,z,r)),0,9,10)
 tube(gold,[[.117,1.284,.184,.057],[.334,1.107,.108,.045],[.492,.844,.087,.012]].map(([x,y,z,r])=>ax(q*x,y,z,r)),0,9,9)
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
 if(name==='Mantle'&&a.p[i*3+1]<2.62){
 let weight=T.MathUtils.smoothstep(2.62-a.p[i*3+1],0,1.35)
 if(weight===1){a.j[i*4]=by.Train.i;continue}a.j[i*4+1]=by.Train.i;a.w[i*4]=1-weight;a.w[i*4+1]=weight
 }else if(t<1e-7)a.j[i*4]=b.parent.i;else if(t<1){a.j[i*4+1]=b.parent.i;a.w[i*4]=t;a.w[i*4+1]=1-t}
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
const timeline=[['idle',4],['walk',1.84],['attack',2.25],['cast',3.4],['hit',1.05],['death',3.75],['spawn',3.6]]
for(let [name,duration] of timeline){
 let frames=Math.round(duration*30),times=Float32Array.from({length:frames+1},(_,i)=>i/frames*duration)
 let anim={name,channels:[],samplers:[]},input=acc(times,'SCALAR',1,true)
 let tracks={}
 function key(j,path,value){let track=tracks[j+path]??={j,path,out:[]};track.out.push(...value)}
 for(let i=0;i<=frames;i++){
 const t=i/frames,v=t*tau,B=sin(v),A=cos(v),S=(l,h)=>T.MathUtils.smoothstep(t,l,h),P=(l,m,h)=>S(l,m)*(1-S(m,h))
 const move=+(name==='walk'),attack=+(name==='attack'),cast=+(name==='cast'),hit=+(name==='hit'),dead=+(name==='death'),intro=+(name==='spawn')
 let stride=move*B,raise=attack*P(0,.358,.54),slam=attack*P(.353,.542,.994),recoil=hit*P(0,.193,.912)+dead*P(0,.165,.436)
 let spell=cast*P(.05,.49,.968),push=cast*P(.498,.657,.973),spawn=intro*(1-S(.23,.64)),roar=intro*P(.358,.658,1)
 let fall=dead*S(.184,.526)+spawn,bow=dead*S(.432,.76)+spawn,ash=dead*S(.729,1),breath=.022*B*(1-move)
 const rot=(n,x=0,y=0,z=0)=>key(n,'rotation',new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')).toArray())
 key('Root','translation',[.086*move*A,.032*B*(1-move)-.075*move*(1-cos(2*v))-.115*slam-.708*fall-.11*recoil,.146*slam-.16*recoil-.11*fall])
 rot('Pelvis',.12*fall,.16*stride+.18*raise-.21*slam,-.04*move*A)
 rot('Chest',.03+breath-.25*raise+.45*slam-.22*spell-.317*recoil+.624*bow-.24*roar,-.334*stride+.71*raise-.926*slam-.31*spell+.98*push-.35*recoil,.092*stride-.13*raise+.182*recoil-.16*bow)
 rot('Crown',-.022-.031*B+.13*raise-.279*slam-.31*recoil+.45*bow-.29*roar-.21*spell+.32*push,.065*B+.155*stride-.49*raise+.41*slam+.16*spell-.49*push,.05*A+.26*recoil+.12*bow)
 rot('Aureole',.022*B-.14*spell,.021*A,.056*B+cast*tau*S(.163,.914)+intro*tau*S(.02,.806))
 rot('Train',.072*sin(v*2-.87)-.143*move-.19*slam+.44*fall,.082*A+.2*spell,.041*B)
 rot('Mantle',.052*sin(v*2)-.135*move-.25*slam+.14*spell-.34*fall+.37*recoil+.18*move,.137*sin(v+.31)+.38*slam-.42*raise,.06*B)
 rot('Banner',-.05-.33*move*(.65-.35*cos(v*2))-.58*fall-.135*slam,.063*B+.143*stride,-.06*B+.134*slam)
 for(let s of sides){
 let h=s*stride,m=max(0,h),bounce=move*(1-cos(2*v)),bend=.57*m+.16*bounce+.282*slam+.21*recoil
 rot('Hip'+s,-.336*h-.61*bend-1.36*fall,-.068*s,.046*s*fall)
 rot('Knee'+s,bend+1.74*fall)
 rot('Foot'+s,.326*h-.41*bend-.31*fall)
 rot('Guard'+s,-.11*raise-.09*spell,.135*h,s*(.039*B+.28*(s===1?raise:spell)+.125*roar-.13*bow))
 if(s===1){
 rot('Arm1',.228*h-.042*B-1.325*raise-.625*slam-.263*recoil+.397*spell-.25*roar-.331*bow,-.28*slam+.16*raise,.23*raise+.21*spell+.31*roar+.38*bow)
 rot('Elbow1',-.041*A-.422*raise+.18*slam-.133*h,.18*slam,.18*roar)
 rot('Hand1',.026*B-.168*raise)
 }else{
 rot('Arm-1',.391*h-.021*B-.41*raise+.61*slam-1.38*spell-.79*push+.31*recoil-.27*roar-.29*bow,.49*spell-.63*push,-.18*spell-.27*raise-.286*roar-.21*bow)
 rot('Elbow-1',-.06*B-.144*h-.26*raise+.357*push+.54*spell+.23*bow,.17*slam,-.19*spell)
 rot('Hand-1',.07*A-.53*spell+.38*push,0,.23*spell)
 }
 }
 rot('Eclipse',-.093+.031*B-.193*stride+.91*raise+1.201*slam+.112*recoil-.19*spell+.12*bow,+.146+.049*B-.501*raise-.58*slam+.23*stride,-1.74-.043*B+.16*move+.36*spell+1.174*raise+.413*slam+.39*fall+.32*roar)
 }
  // Anchor a planted sole or a bent knee. Boot, axe and train use sampled skinned vertices.
 const Troot=tracks['Roottranslation']
 const relevant=['Foot1','Foot-1','Knee1','Knee-1','Eclipse','Banner','Mantle','Guard1','Guard-1','Train']
 const samples=Object.fromEntries(relevant.map(n=>[n,[]]))
 for(const a of batches)for(let i=0;i<a.p.length/3;i++){
  let part=bones[a.j[i*4]].name
  if(samples[part])samples[part].push([a.p[i*3],a.p[i*3+1],a.p[i*3+2],a.w[i*4],a.j[i*4+1]])
 }
 for(let frame=0;frame<=frames;frame++){
  let world=[],skin=[]
  function set(b){
   const track=tracks[b.name+'rotation'],quat=new T.Quaternion()
   if(track)quat.fromArray(track.out,4*frame)
   let m=new T.Matrix4().makeRotationFromQuaternion(quat).setPosition(...(b.parent?b.local:Troot.out.slice(3*frame,3*frame+3)))
   world[b.i]=b.parent?m.premultiply(world[b.parent.i]):m
   skin[b.i]=m.clone().multiply(new T.Matrix4().fromArray(bind,16*b.i)).elements
  }
  bones.forEach(set)
  function floor(n){
   let low=Infinity,A=skin[by[n].i]
   for(const [x,y,z,w,j] of samples[n]){
    let B=skin[j]
    const h=(A[1]*x+A[5]*y+A[9]*z+A[13])*w+(B[1]*x+B[5]*y+B[9]*z+B[13])*(1-w)
    low=min(low,h)
   }
   return low
  }
  const ground=min(...relevant.slice(0,4).map(floor))
  const amount=.006-ground
  Troot.out[3*frame+1]+=amount
  // During a collapse the weapon rolls in the grip until both wings can rest flat.
  let phase=frame/frames,
      fold=name==='death'?T.MathUtils.smoothstep(phase,.17,.678):
           name==='spawn'?1-T.MathUtils.smoothstep(phase,.32,.767):0
  if(fold){
   const hand=world[by.Hand1.i],target=new T.Quaternion().setFromRotationMatrix(hand).invert()
   target.multiply(new T.Quaternion().setFromEuler(new T.Euler(1.43,-.14,-1.31,'YXZ')))
   const a=tracks.Eclipserotation.out
   new T.Quaternion().fromArray(a,frame*4).slerp(target,fold).toArray(a,frame*4)
   set(by.Eclipse)
  }
  for(let n of ['Mantle','Eclipse','Banner']){
   const low=()=>n==="Mantle"?min(floor(n),floor("Train")):floor(n)
   if(low()+amount>.015)continue
   let tr=tracks[n+'rotation'].out,q=new T.Quaternion().fromArray(tr,4*frame)
   let lo=0,hi=n==='Eclipse'?.17:1.41
   const apply=value=>{
    q.clone().multiply(new T.Quaternion().setFromAxisAngle(n==='Eclipse'?V(0,0,1):V(1,0,0),n==='Banner'?-value:value)).toArray(tr,4*frame)
    set(by[n]);if(n==='Mantle')set(by.Train)
   }
   for(let j=0;j<10;j++){
    let v=(lo+hi)/2;apply(v)
    if(low()+amount<.015)lo=v;else hi=v
   }
   apply(hi)
  }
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
fs.writeFileSync('animations/Veyron.json',JSON.stringify({fps:30,seconds:Object.fromEntries(timeline),bones:bones.map(b=>b.name)},null,2))
let size=Buffer.byteLength(json),hdr=Buffer.from(new Uint32Array([0x46546c67,2,bytes+size+28,size,0x4e4f534a]).buffer)
fs.writeFileSync('glb/Veyron.glb',Buffer.concat([hdr,Buffer.from(json),Buffer.from(new Uint32Array([bytes,0x004e4942]).buffer),...chunks]))
console.log(bytes,bones.length,'bones',g.meshes[0].primitives.reduce((n,m)=>n+g.accessors[m.indices].count/3,0),'triangles')

