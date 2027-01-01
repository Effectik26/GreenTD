// Original neutral woodland wildlife. Client-only scenery; no game RNG,
// collision, targeting, damage, wave timers, profile or network mutation.
import * as T from "./three.js";
import {prepareHeartActorLighting} from "./heart-actor-light.mjs";
const TAU=2*Math.PI, clamp=T.MathUtils.clamp, lerp=T.MathUtils.lerp;
const tmp=new T.Object3D(), X=new T.Vector3(),Y=new T.Vector3(0,1,0);
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0,side:T.DoubleSide});
const leafMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide});
function addShapes(parent,name,shapes){
 const pos=[],norm=[],color=[],uv=[];
 for(const s of shapes){
  const g=(s.g.index?s.g.toNonIndexed():s.g.clone());
  tmp.position.set(...(s.p||[0,0,0]));tmp.rotation.set(...(s.r||[0,0,0]));tmp.scale.set(...(s.s||[1,1,1]));
  if(s.q)tmp.quaternion.copy(s.q);tmp.updateMatrix();g.applyMatrix4(tmp.matrix);
  const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(s.c),coat=g.attributes.color,texuv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=.91+.14*(.5+.5*Math.sin(x*87.1+y*51.7+z*17.8)),v=s.noise===false?1:h;
   pos.push(x,y,z);norm.push(n.getX(i),n.getY(i),n.getZ(i));uv.push(texuv?texuv.getX(i):x*.7,texuv?texuv.getY(i):z*.6);color.push(c.r*v*(coat?coat.getX(i):1),c.g*v*(coat?coat.getY(i):1),c.b*v*(coat?coat.getZ(i):1));
  }g.dispose();s.g.dispose();
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(norm,3));g.setAttribute("color",new T.Float32BufferAttribute(color,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeBoundingSphere();
 const m=new T.Mesh(g,mat);m.name=name;parent.add(m);return m;
}
const ell=(p,s,c,r)=>({g:new T.SphereGeometry(1,14,9),p,s,c,r});
function bone(a,b,ra,rb,c,n=8){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
 return {g:new T.CylinderGeometry(rb,ra,d.length(),n,1,false),p:A.add(B).multiplyScalar(.5).toArray(),q:new T.Quaternion().setFromUnitVectors(Y,d.normalize()),c};
}
function point(parent,p){const g=new T.Group();g.position.set(...p);parent.add(g);return g}
function animalTorso(rings,shade=.69){
 const p=[],col=[],ix=[],uv=[],N=24;
 for(let j=0;j<rings.length;j++){
  const [z,cy,rx,ry]=rings[j];
  for(let i=0;i<N;i++){const a=i*TAU/N,x=rx*Math.cos(a),y=cy+ry*Math.sin(a);p.push(x,y,z);uv.push(i/N,j/(rings.length-1));
   const upper=Math.sin(a),v=upper<-.14?1.04+.25*(-upper):1.-(1.-shade)*Math.pow(Math.max(0,upper),1.8);col.push(v,v*(upper<-.14?1.035:1),v*(upper<-.14?1.09:1));}
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=(j+1)*N+i,d=(j+1)*N+(i+1)%N;ix.push(a,b,c,b,d,c)}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function deer(stag=true){
 const root=new T.Group(),body=point(root,[0,0,0]),neck=point(body,[0,.94,.39]),head=point(neck,[0,.57,.26]);
 const fur=stag?0x886044:0xad8560, shade=stag?0x62432d:0x80583d, cream=0xcab28d,dark=0x30241f;
 addShapes(body,"Deer · chest, flank, rump and tail",[
  {g:animalTorso([[-.80,.86,.008,.014],[-.73,.87,.148,.17],[-.58,.91,.246,.275],[-.37,.87,.233,.258],[-.13,.85,.201,.260],[.14,.89,.254,.312],[.34,.94,.267,.295],[.52,.94,.173,.205],[.64,.98,.024,.045]]),c:fur},
  ell([0,.89,-.71],[.103,.16,.075],cream,[.7,0,0]),ell([0,.98,-.79],[.067,.12,.078],shade,[.85,0,0])
 ]);
 addShapes(neck,"Deer · neck and throat",[
  ell([0,.23,.10],[.157,.38,.182],fur,[.41,0,0]),ell([0,.41,.205],[.119,.235,.125],fur,[.45,0,0]),ell([0,.25,.23],[.082,.278,.075],cream,[.44,0,0])
 ]);
 addShapes(head,"Deer · head, muzzle, ears and eyes",[
  ell([0,.045,.075],[.14,.155,.23],fur,[-.13,0,0]),ell([0,-.025,.243],[.111,.093,.175],cream,[-.31,0,0]),ell([0,-.025,.365],[.105,.069,.072],dark),
  ...[-1,1].flatMap(d=>[ell([d*.115,.105,.153],[.025,.034,.035],dark),ell([d*.138,.113,.153],[.008,.009,.009],0xc2ab89),ell([d*.142,.19,-.04],[.08,.18,.053],fur,[.24,0,d*-.65]),ell([d*.166,.19,-.011],[.045,.126,.026],0xd0a080,[.24,0,d*-.65])])
 ]);
 if(stag){
  const horns=[];
  for(const d of [-1,1]){
   const a=[d*.097,.18,-.07], b=[d*.17,.36,-.108], c=[d*.255,.55,-.19], e=[d*.31,.70,-.16], p=[d*.36,.78,-.08];
   horns.push(bone(a,b,.038,.033,0xb79e76),bone(b,c,.033,.026,0xc5ae86),bone(c,e,.026,.017,0xcdb795),bone(e,p,.017,.004,0xe1ceac),bone(b,[d*.14,.52,.04],.027,.004,0xd6c19b),bone(c,[d*.36,.63,.015],.019,.004,0xe0ca9f),bone(e,[d*.43,.76,-.23],.012,.003,0xe0ca9f));
  }addShapes(head,"Deer · branching antlers",horns);
 }
 const legs=[];
 for(const front of [true,false])for(const d of [-1,1]){
  const hip=point(body,[d*.178,.77,front?.34:-.43]);
  addShapes(hip,"Deer · upper leg",[bone([0,.045,0],[0,-.33,front?-.025:.105],front?.081:.102,.046,fur),ell([0,-.055,front?-.01:.027],[front?.083:.114,.17,.105],shade,[front?0:.2,0,0])]);
  const knee=point(hip,[0,-.33,front?-.025:.105]);
  addShapes(knee,"Deer · lower leg and hoof",[bone([0,.025,0],[0,-.36,front?.035:-.085],.041,.025,shade),ell([0,-.37,front?.065:-.05],[.055,.048,.087],dark)]);
  legs.push({hip,knee,front,d});
 }
 return {root,body,neck,head,legs,animate(t,moving,fast,mode){
  const pace=fast?10.8:5.5,phase=t*pace,amp=moving?(fast?.64:.32):0;
  body.position.y=moving?(fast?.055:.021)*(1+Math.sin(phase*2)):0;
  for(const l of legs){const f=phase+(l.front?0:Math.PI)+(l.d===1?Math.PI:0);l.hip.rotation.x=amp*Math.sin(f);l.knee.rotation.x=moving?-(fast?.56:.24)*Math.max(0,Math.cos(f)):0}
  neck.rotation.x=mode==="graze"?1.54+.055*Math.sin(t*1.3):moving?-.08+.025*Math.sin(phase):.025*Math.sin(t*1.5);
  head.rotation.x=mode==="graze"?.19:.025*Math.sin(t*1.9);head.rotation.y=moving?0:.13*Math.sin(t*.8);
 }};
}
function rabbit(gray=false){
 const root=new T.Group(),body=point(root,[0,0,0]),head=point(body,[0,.31,.22]);
 const fur=gray?0x857f75:0x95704e,shade=gray?0x66645d:0x6c4a36,cream=0xe0cbb3;
 addShapes(body,"Hare · soft body and rump",[
  {g:animalTorso([[-.385,.23,.012,.014],[-.33,.25,.15,.14],[-.21,.25,.19,.211],[-.06,.25,.173,.205],[.09,.26,.148,.175],[.20,.28,.106,.122],[.26,.31,.019,.031]],.76),c:fur},
  ell([0,.22,-.38],[.075,.076,.074],cream)
 ]);
 addShapes(head,"Hare · head and muzzle",[
  ell([0,.02,.015],[.115,.123,.14],fur),ell([0,-.045,.116],[.093,.065,.09],cream),ell([0,-.028,.174],[.037,.025,.019],0x503337),
  ...[-1,1].flatMap(d=>[ell([d*.093,.045,.075],[.028,.031,.023],0x281d19),ell([d*.117,.054,.078],[.008,.008,.008],0xeee0c2)])
 ]);
 const ears=[];
 for(const d of [-1,1]){
  const ear=point(head,[d*.063,.105,-.018]);addShapes(ear,"Hare · long ear",[ell([0,.135,-.014],[.048,.154,.035],shade),ell([0,.137,.014],[.029,.123,.013],0xba8c83)]);
  ears.push({ear,d});
 }
 const feet=[];
 for(const d of [-1,1]){
  const rear=point(body,[d*.132,.17,-.20]),front=point(body,[d*.084,.18,.16]);
  addShapes(rear,"Hare · hindquarters",[ell([0,.02,-.02],[.096,.12,.13],shade,[.25,0,0]),ell([0,-.105,.055],[.071,.048,.14],fur)]);
  addShapes(front,"Hare · forepaw",[bone([0,.03,0],[0,-.125,.035],.039,.031,shade),ell([0,-.137,.062],[.041,.028,.065],cream)]);
  feet.push({rear,front,d});
 }
 return {root,animate(t,moving,fast,mode){const phase=t*(fast?13:7.2),hop=moving?Math.max(0,Math.sin(phase)):0;body.position.y=hop*(fast?.19:.085);body.rotation.x=moving?.13*Math.sin(phase):0;for(const f of feet){f.rear.rotation.x=moving?-.45*Math.sin(phase):0;f.front.rotation.x=moving?.47*Math.cos(phase):0}head.rotation.x=mode==="graze"?.33+.06*Math.sin(t*3):-.025+.05*Math.sin(t*1.3);head.rotation.y=moving?0:.08*Math.sin(t*1.9);for(const {ear,d} of ears){ear.rotation.z=d*(.17+.06*Math.sin(t*2+d));ear.rotation.x=moving?-.55+.18*Math.cos(phase):-.11+.08*Math.sin(t*4+d)}}};
}
function frog(){
 const root=new T.Group(),body=point(root,[0,0,0]),limbs=[];
 addShapes(body,"Forest frog · body and paired eyes",[
  ell([0,.12,-.03],[.16,.10,.21],0x526b36),ell([0,.10,.12],[.142,.073,.113],0x72824b),ell([0,.068,.03],[.11,.042,.14],0xb3b882),
  ...[-1,1].flatMap(d=>[ell([d*.095,.186,.139],[.049,.044,.049],0x778a49),ell([d*.103,.194,.176],[.024,.021,.017],0xc0a23a),ell([d*.105,.197,.191],[.013,.016,.009],0x171b15)])
 ]);
 for(const d of [-1,1]){
  const hip=point(body,[d*.123,.085,-.08]);
  addShapes(hip,"Frog · bent rear leg and webbed foot",[bone([0,0,0],[d*.105,-.01,-.085],.045,.03,0x687e40),bone([d*.105,-.01,-.085],[d*.13,-.045,.065],.025,.019,0x5b7136),ell([d*.13,-.04,.101],[.047,.018,.061],0x879557)]);
  const front=point(body,[d*.10,.078,.10]);addShapes(front,"Frog · forelimb",[bone([0,0,0],[d*.079,-.046,.045],.023,.015,0x788b43),ell([d*.079,-.045,.075],[.029,.014,.037],0x9eaa65)]);
  limbs.push({hip,front,d});
 }
 return {root,animate(t,moving,fast){const p=t*(fast?10.5:5.7),h=moving?Math.max(0,Math.sin(p)):0;body.position.y=h*(fast?.23:.13);body.scale.y=1-.12*(moving?Math.cos(p):.06*Math.sin(t*2));for(const l of limbs){l.hip.rotation.x=moving?-.5*Math.sin(p):0;l.front.rotation.x=moving?.25*Math.cos(p):0}}};
}
function wingMesh(sign){
 // Seven overlapping feather panels make an unmistakable corvid silhouette.
 const p=[],face=(a,b,c)=>p.push(...a,...b,...c);
 const A=[0,0,0],B=[sign*.24,.012,.15],C=[sign*.52,.023,.02],D=[sign*.43,-.01,-.19],E=[sign*.12,-.016,-.25];
 face(A,B,C);face(A,C,D);face(A,D,E);
 for(let i=0;i<7;i++){const u=i/6,x=sign*(.155+.36*u),z=-.10-.078*(1-u),tip=[x+sign*(.12-.031*u),-.016,z-.10-.06*u];face([x-sign*.045,.008,z+.075],[x+sign*.057,0,z+.055],tip)}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}
function raven(i){
 const root=new T.Group(),body=point(root,[0,0,0]),wings=[];
 addShapes(body,"Raven · dark feathers, beak, tail",[
  ell([0,0,-.025],[.115,.123,.24],0x32343b),ell([0,.036,.19],[.078,.076,.096],0x292b31),bone([0,.018,.24],[0,.013,.37],.043,.006,0x343136),ell([0,-.009,-.245],[.095,.029,.16],0x25272d),
  ...[-1,1].map(d=>ell([d*.064,.055,.216],[.012,.012,.012],0x666458))
 ]);
 for(const d of [-1,1]){
  const wing=point(body,[d*.075,.028,.01]);addShapes(wing,"Raven · articulated wing",[{g:wingMesh(d),p:[0,0,0],c:0x363a45}]);wings.push({wing,d});
 }
 return {root,animate(t,flap){const a=.23+.89*Math.sin(t*(flap?9.5:6.1)+i*1.23);for(const w of wings)w.wing.rotation.z=w.d*a*(flap?1:.58);body.rotation.x=.06*Math.sin(t*2.2+i)}};
}
const shelterSpecs=[
 // Two large mammals, four hares, two damp-ground frogs. Paths are inside
 // the cleared forest strips or merchant meadow, not the combat lanes.
 {k:"deer",st:true,p:[-17.75,-.50],roam:[[-17.05,-1.28],[-18.42,-.15],[-17.30,.57]],hide:[-19.74,-1.54],merchant:true,scale:1.08},
 {k:"deer",st:false,p:[.08,16.24],roam:[[.58,16.07],[-.50,16.72],[.12,17.04]],hide:[-.02,19.80],scale:.92},
 {k:"hare",p:[-.63,-16.43],roam:[[.45,-16.37],[-.71,-17.1],[.04,-16.5]],hide:[-.66,-19.8],scale:.94},
 {k:"hare",p:[-.63,9.23],roam:[[.52,9.15],[.31,10.86],[-.62,11.31]],hide:[-.3,10.15],scale:.87},
 {k:"hare",p:[-15.9,1.42],roam:[[-16.36,2.10],[-17.42,1.67],[-16.01,.50]],hide:[-17.8,3.2],merchant:true,scale:.93},
 {k:"hare",p:[.45,-9.32],roam:[[-.58,-9.55],[.49,-10.86],[-.1,-11.75]],hide:[.43,-10.4],scale:.93},
 {k:"frog",p:[-.68,8.58],roam:[[.7,8.92],[.03,9.22]],hide:[-.3,10.15],scale:1.08},
 {k:"frog",p:[.68,-8.72],roam:[[-.7,-9.0],[.01,-9.15]],hide:[.43,-10.4],scale:1.10}
];
function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function leafGeometry(){
 const g=new T.BufferGeometry(),p=[0,0,-.105,-.058,.009,-.021,0,.020,.012,0,.020,.012,-.058,.009,-.021,-.037,.01,.065,0,.020,.012,-.037,.01,.065,0,0,.115,0,0,-.105,0,.020,.012,.058,.009,-.021,0,.020,.012,.037,.01,.065,.058,.009,-.021,0,.020,.012,0,0,.115,.037,.01,.065];
 g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.computeVertexNormals();const c=[];for(let i=0;i<p.length;i+=3){const f=.8+.2*(.5+.5*Math.sin(p[i]*37+p[i+2]*13));c.push(f,f,f)}g.setAttribute("color",new T.Float32BufferAttribute(c,3));return g;
}
function furTexture(){
 const c=document.createElement("canvas");c.width=c.height=192;const ctx=c.getContext("2d");ctx.fillStyle="#e8dfd3";ctx.fillRect(0,0,192,192);
 let n=21613;const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
 for(let i=0;i<18000;i++){const x=rand()*192,y=rand()*192,v=190+Math.floor(rand()*65);ctx.strokeStyle="rgba("+v+","+(v-3)+","+(v-6)+","+(.08+rand()*.23)+")";ctx.lineWidth=.55+rand()*.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*2.1,y+1+rand()*3.1);ctx.stroke();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
export function heartWildlife(cycle,layout=null){
 const customShelters=layout?.centers?.length?shelterSpecs.map((s,i)=>{const p=layout.centers[i%layout.centers.length],angle=i*2.39996,dx=Math.cos(angle),dz=Math.sin(angle);return {...s,p:[p[0],p[1]],hide:[p[0]+.78*dx,p[1]+.78*dz],roam:[[p[0]+.55*dx,p[1]+.55*dz],[p[0]-.55*dz,p[1]+.55*dx],[p[0]-.55*dx,p[1]-.55*dz]],merchant:false};}):shelterSpecs;
 if(!mat.map){mat.map=furTexture();mat.needsUpdate=true;}
 const root=new T.Group();root.name="Heart wildlife: reactive neutral forest";
 const animals=customShelters.map((s,i)=>{const model=s.k==="deer"?deer(s.st):s.k==="hare"?rabbit(i%2===1):frog();model.root.name=s.k+"-"+i;model.root.position.set(s.p[0],.018,s.p[1]);model.root.scale.setScalar(s.scale);root.add(model.root);return {s,model,i,at:s.p.slice(),dest:s.p.slice(),idx:0,next:2.2+i*.34,mode:"graze",hidden:false,wait:0,cover:1,wasThreat:false,heading:i*1.6,emerge:0};});
 const birds=Array.from({length:5},(_,i)=>{const b=raven(i);b.root.name="Corvid "+i;root.add(b.root);return b});
 const leafCenters=layout?.leafCenters?.length?layout.leafCenters:[[-8.7,21.07,2.8],[8.7,21.07,2.8],[-8.7,-21.07,3.2],[8.7,-21.07,3.2],[-25.94,-15.3,2.9],[25.94,-15.3,2.9],[-25.94,15.3,2.2],[25.94,15.3,2.2]];
 const count=80,leaves=new T.InstancedMesh(leafGeometry(),leafMat,count);
 let seed=984313;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const pieces=Array.from({length:count},(_,i)=>{const [x,z,h]=leafCenters[i%leafCenters.length];const a=rand()*TAU,r=.35+rand()*.8;return {x:x+Math.sin(a)*r,z:z+Math.cos(a)*r,h:h+rand()*.5,s:rand()*TAU,speed:.14+rand()*.10,offset:rand(),size:.7+rand()*.7}});
 const colors=[0xb73557,0xc95d51,0xc7803b,0x9c4f39,0xcfa75b,0xa94963];for(let i=0;i<count;i++)leaves.setColorAt(i,new T.Color(colors[i%colors.length]));
 leaves.instanceMatrix.setUsage(T.DynamicDrawUsage);leaves.frustumCulled=false;leaves.name="Windborne autumn leaves";root.add(leaves);
 // Small soft contact shadow under the animals: sample camera depth normally.
 const texCanvas=document.createElement("canvas");texCanvas.width=texCanvas.height=32;const ctx=texCanvas.getContext("2d"),grad=ctx.createRadialGradient(16,16,0,16,16,16);grad.addColorStop(0,"rgba(13,10,7,0.42)");grad.addColorStop(1,"rgba(13,10,7,0)");ctx.fillStyle=grad;ctx.fillRect(0,0,32,32);
 const tex=new T.CanvasTexture(texCanvas);tex.colorSpace=T.SRGBColorSpace;
 const sg=new T.PlaneGeometry(1,1);sg.rotateX(-Math.PI/2);
 const shadows=new T.InstancedMesh(sg,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),animals.length);shadows.frustumCulled=false;root.add(shadows);
 // Share the V10 material-only night fill with wildlife. The vertex-coloured
 // coats stay naturally dark where appropriate, while normals preserve form.
 prepareHeartActorLighting(root);
 let last=NaN,birdFlight=0,wasOn=false;
 function reset(t){last=t;birdFlight=0;for(const a of animals){a.at=a.s.p.slice();a.dest=a.s.p.slice();a.idx=0;a.next=t+1.5+a.i*.38;a.mode="graze";a.hidden=false;a.wait=0;a.cover=1;a.wasThreat=false;a.heading=a.i===0?1.12:a.i===1?-1.2:(.75+a.i*1.6);}}
 function update(t,s,on,quality=2,soft=false){
  root.visible=!!on;if(!on){wasOn=false;return}if(!wasOn||!Number.isFinite(last)||t<last){reset(t);wasOn=true}
  const dt=clamp(t-last,0,.18);last=t;
  const threat=s.phase==="fight"||(s.phase==="prep"&&Number.isFinite(s.countdown)&&s.countdown<=4.0)||s.phase==="lost"||s.phase==="won";
  const night=Math.max(cycle.value.y,cycle.value.z*.62);
  for(const a of animals){
   const {s:spec,model}=a;
   const alarm=threat||!!(spec.merchant&&s.merchant);
   if(alarm&&!a.wasThreat){a.dest=spec.hide.slice();a.mode="flee";a.hidden=false}
   if(!alarm&&a.wasThreat){
    if(a.hidden||dist(a.at,spec.hide)<.08){a.mode="sheltered";a.hidden=true;a.wait=t+1.1+a.i*.51;a.cover=0}
    else{a.mode="return";a.dest=spec.p.slice();a.hidden=false;}
   }
   a.wasThreat=alarm;
   if(alarm){
    if(dist(a.at,a.dest)<.07){a.hidden=true;a.mode="sheltered";a.cover=Math.max(0,a.cover-dt*2.8)}
   }else if(a.mode==="sheltered"&&t>=a.wait){
    a.hidden=false;a.mode="return";a.dest=spec.p.slice();a.cover=0;
   }else if(a.mode==="graze"&&t>=a.next){
    a.dest=spec.roam[a.idx++%spec.roam.length].slice();a.mode="walk";
   }
   if(!a.hidden){
    const d=dist(a.at,a.dest),moving=d>.045,fast=a.mode==="flee";
    if(moving){
     const speed=(spec.k==="deer"?(fast?3.4:.65):spec.k==="hare"?(fast?2.65:.56):(fast?1.65:.31));
     const step=Math.min(d,dt*speed),dx=a.dest[0]-a.at[0],dz=a.dest[1]-a.at[1];a.at[0]+=dx/d*step;a.at[1]+=dz/d*step;
     const wanted=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(wanted-a.heading),Math.cos(wanted-a.heading));a.heading+=diff*Math.min(1,dt*(fast?10:4));
    }else if(a.mode==="walk"||a.mode==="return"){a.mode="graze";a.next=t+3.4+(a.i%3)*1.25}
    if(!alarm)a.cover=Math.min(1,a.cover+dt*1.8);
    model.root.position.set(a.at[0],.018,a.at[1]);model.root.rotation.y=a.heading;model.animate(t+a.i*.78,moving,fast,a.mode);
   }
   // Hide only once the animal reaches cover. The final short scale blend is
   // occluded by trees or underbrush, and never happens in the arena.
   const vis=!a.hidden||a.cover>.035;model.root.visible=vis;model.root.scale.setScalar(spec.scale*Math.max(.03,a.cover));
   tmp.position.set(a.at[0],.008,a.at[1]);tmp.rotation.set(0,a.heading,0);const sc=vis?a.cover*(spec.k==="deer"?.83:spec.k==="hare"?.41:.24):0;tmp.scale.set(sc*.7,1,sc*1.5);tmp.updateMatrix();shadows.setMatrixAt(a.i,tmp.matrix);
  }
  shadows.instanceMatrix.needsUpdate=true;
  birdFlight=lerp(birdFlight,threat?1:0,Math.min(1,dt*.42));
  for(let i=0;i<birds.length;i++){
   const b=birds[i],a=.12*t+i*.23,orbit=(layout?.orbit??20)+birdFlight*19,cx=Math.sin(a)*orbit,cz=Math.cos(a)*orbit*.78-1.5;
   b.root.position.set(cx+(i-2)*.68,5.0+.36*Math.sin(a*3.+i)+birdFlight*3.7,cz+Math.sin(i*1.4)*.38);
   b.root.rotation.set(0,Math.atan2(Math.cos(a),-.78*Math.sin(a)),.07*Math.sin(a+i));
   b.root.scale.setScalar(1.15);b.root.visible=birdFlight<.88&&(night<.72||i===0);b.animate(t,threat);
  }
  leaves.count=soft||quality===0?40:count;
  for(let i=0;i<leaves.count;i++){
   const p=pieces[i],age=(p.offset+t*p.speed)%1,fall=(1-age)*p.h;
   tmp.position.set(p.x+age*(1.2+.60*Math.sin(p.s))+Math.sin(t*.77+p.s)*.28,Math.max(.035,fall),p.z+age*.72+.26*Math.sin(t*.91+p.s));
   tmp.rotation.set(p.s+age*8+Math.sin(t*1.7+p.s)*.3,t*.38+p.s,Math.sin(t*2.2+p.s)*.8);
   const size=p.size*(1-clamp((age-.90)*10,0,1));tmp.scale.setScalar(Math.max(.001,size));tmp.updateMatrix();leaves.setMatrixAt(i,tmp.matrix);
  }
  leaves.instanceMatrix.needsUpdate=true;
  // Inspection data for in-engine regression checks; no presentation cheat.
  root.userData.phase=threat?"alarm":"peace";root.userData.animals=animals.map(a=>({kind:a.s.k,mode:a.mode,hidden:a.hidden,position:a.at.slice()}));root.userData.birds=birds.filter(b=>b.root.visible).length;
 }
 return {root,update};
}
