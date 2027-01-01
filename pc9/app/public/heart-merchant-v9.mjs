// Heart merchant caravan. All movement and objects are client-only scenery;
// the server's visit availability, prices, offers and timers are untouched.
import * as T from "./three.js";
import {prepareHeartActorLighting} from "./heart-actor-light.mjs";
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=v=>{v=clamp(v);return v*v*(3-2*v)}, lerp=(a,b,f)=>a+(b-a)*f;
const TAU=2*Math.PI, pivot=new T.Object3D(), Y=new T.Vector3(0,1,0);
const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.45,side:T.DoubleSide});
function baked(parent,name,shapes,material=matte){
 const positions=[],normals=[],colors=[];
 for(const s of shapes){
  const g=s.g.index?s.g.toNonIndexed():s.g.clone();
  pivot.position.set(...(s.p||[0,0,0]));pivot.rotation.set(...(s.r||[0,0,0]));pivot.scale.set(...(s.s||[1,1,1]));if(s.q)pivot.quaternion.copy(s.q);pivot.updateMatrix();g.applyMatrix4(pivot.matrix);
  const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(s.c);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=.91+.09*Math.sin(x*41+y*29+z*53);
   positions.push(x,y,z);normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(c.r*noise,c.g*noise,c.b*noise);}
  g.dispose();s.g.dispose();
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeBoundingSphere();
 const mesh=new T.Mesh(g,material);mesh.name=name;parent.add(mesh);return mesh;
}
const box=(p,s,c,r)=>({g:new T.BoxGeometry(1,1,1),p,s,c,r});
const ell=(p,s,c,r)=>({g:new T.SphereGeometry(1,12,9),p,s,c,r});
const cyl=(p,r1,r2,h,c,r,n=12)=>({g:new T.CylinderGeometry(r1,r2,h,n),p,c,r});
const ring=(p,r,t,c,r0)=>({g:new T.TorusGeometry(r,t,6,24),p,c,r:r0});
function beam(a,b,ra,rb,c,segments=7){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
 return {g:new T.CylinderGeometry(rb,ra,d.length(),segments),p:A.add(B).multiplyScalar(.5).toArray(),q:new T.Quaternion().setFromUnitVectors(Y,d.normalize()),c};
}
function group(parent,name,p=[0,0,0]){const o=new T.Group();o.name=name;o.position.set(...p);parent.add(o);return o;}
const wood=0x82502b, dark=0x40291c, pale=0xb1844b, gold=0xb99243, steel=0x5a5550, red=0x9d392c, canvas=0xa56d43, leather=0x4a2921;
function crate(p,s=.32){
 const [x,y,z]=p,sh=[box(p,[s,s*.9,s],wood)];
 for(const d of [-1,1]){
  sh.push(box([x+d*s*.43,y,z],[s*.11,s*.96,s*1.05],dark),box([x,y-s*.34,z+d*s*.505],[s*.95,s*.11,s*.045],pale),box([x,y+s*.34,z+d*s*.505],[s*.95,s*.11,s*.045],pale),box([x,y,z+d*s*.51],[s*.10,s*.95,s*.06],dark,[0,0,d*.69]));
 }
 for(const d of [-1,1])sh.push(box([x+d*s*.28,y+s*.46,z],[s*.08,s*.04,s*.95],pale));
 return sh;
}
function barrel(p,s=.24){const [x,y,z]=p;return [cyl(p,s*.86,s*.82,s*1.9,wood),ring([x,y-s*.63,z],s*.84,.035,steel,[Math.PI/2,0,0]),ring([x,y+s*.63,z],s*.87,.035,steel,[Math.PI/2,0,0]),cyl([x,y+s*.96,z],s*.81,s*.81,.04,dark)];}
function rider(parent,name,scale=1){
 const r=group(parent,name);r.scale.setScalar(scale);
 const cloak=0x315e60,trim=0x97804a,skin=0xc3976f; 
 baked(r,"robed traveller",[
  cyl([0,.63,0],.19,.28,.74,cloak,[0,0,0],8),ell([0,.93,0],[.22,.22,.24],cloak),
  box([0,.52,.01],[.49,.095,.42],leather),box([.215,.52,.03],[.06,.085,.11],gold),
  ell([.04,1.15,0],[.153,.20,.147],skin),ell([.145,1.12,0],[.067,.066,.06],skin),
  ell([.02,1.08,0],[.135,.08,.136],0x443326),
  cyl([.02,1.31,0],.29,.29,.06,trim,[0,0,.05],12),cyl([.02,1.43,0],.09,.20,.23,0x724630,[0,0,.12],9),
  box([-.06,.25,-.12],[.13,.28,.12],dark),box([-.06,.25,.12],[.13,.28,.12],dark),
  ell([.01,.09,-.12],[.17,.085,.095],leather),ell([.01,.09,.12],[.17,.085,.095],leather)
 ]);
 const arms=[];
 for(const side of [-1,1]){const a=group(r,"traveller arm",[0,.88,side*.19]);
  baked(a,"sleeve and hand",[beam([0,0,0],[.14,-.24,side*.055],.085,.065,cloak),beam([.14,-.24,side*.055],[.29,-.20,side*.02],.065,.047,trim),ell([.315,-.2,side*.02],[.067,.055,.055],skin)]);arms.push(a);
 }
 return {root:r,arms};
}
function draftAnimal(parent){
 const mule=group(parent,"harnessed pack mule",[1.68,0,0]),fur=0x76513a,light=0x9e7758,mane=0x47352a;
 baked(mule,"mule torso",[
  ell([.04,1.04,0],[.64,.37,.29],fur),ell([-.43,1.01,0],[.28,.365,.31],fur),ell([.43,1.05,0],[.24,.31,.265],fur),
  beam([.39,1.02,0],[.67,1.59,0],.23,.155,fur,10),ell([.55,1.27,0],[.18,.38,.18],fur,[0,0,-.4]),
  beam([.42,1.37,0],[.62,1.61,0],.095,.105,mane),ell([.19,1.39,0],[.12,.08,.21],leather),
  box([.32,1.11,0],[.10,.45,.59],leather,[0,0,.09]),box([.34,1.34,0],[.125,.07,.59],gold),
  ell([-.67,1.12,0],[.13,.09,.09],mane)
 ]);
 const head=group(mule,"mule head",[.67,1.56,0]);
 baked(head,"head, halter and ears",[
  ell([.12,.00,0],[.29,.175,.14],fur,[0,0,-.26]),ell([.30,-.085,0],[.17,.13,.125],light),
  beam([.01,.06,-.075],[-.045,.34,-.12],.045,.017,fur),beam([.01,.06,.075],[-.045,.34,.12],.045,.017,fur),
  ell([.105,.018,-.13],[.03,.023,.013],0x1e1813),ell([.105,.018,.13],[.03,.023,.013],0x1e1813),
  box([.23,-.04,0],[.055,.24,.29],leather,[0,0,-.26]),box([.01,.02,0],[.08,.22,.29],leather)
 ]);
 const legs=[];
 for(const x of [-.42,.40])for(const z of [-.19,.19]){
  const hip=group(mule,"mule shoulder",[x,.89,z]),knee=group(hip,"mule knee",[.055,-.43,0]);
  baked(hip,"upper leg",[beam([0,0,0],[.055,-.43,0],.11,.063,fur),ell([.055,-.40,0],[.078,.085,.075],light)]);
  baked(knee,"lower leg",[beam([0,0,0],[-.025,-.39,0],.065,.045,light),box([.016,-.41,0],[.165,.12,.13],mane)]);legs.push([hip,knee,x,z]);
 }
 const tail=group(mule,"mule tail",[-.61,1.13,0]);
 baked(tail,"tail",[beam([0,0,0],[-.13,-.23,0],.067,.06,mane),beam([-.13,-.23,0],[-.24,-.53,0],.07,.083,mane)]);
 return {root:mule,head,legs,tail};
}
const ARRIVAL=2.65,DEPART=2.55,OPEN=1.10;
const travel=(f)=>{const a=clamp(f);return [-25.2+4.03*a,-7.0+5.84*a+1.4*Math.sin(Math.PI*a)];};
function motionSample(stage,dt){
 if(stage==="idle")return {tent:0,show:false,travel:0,work:0};
 if(stage==="parked")return {tent:1,show:true,travel:1,work:0};
 if(stage==="arrive"){
  const progress=smooth(dt/1.18),tent=smooth((dt-OPEN)/(ARRIVAL-OPEN));
  return {tent,show:true,travel:progress,work:dt>1.03&&dt<ARRIVAL?clamp((dt-1.03)/(ARRIVAL-1.03)):0};
 }
 const tent=1-smooth(dt/.94),f=1-smooth((dt-.82)/(DEPART-.82));
 return {tent,show:true,travel:f,work:dt<.90?1-clamp(dt/.90):0};
}
export function createHeartMerchantMotion(){
 const root=new T.Group();root.name="Heart travelling merchant caravan";root.visible=false;
 const cart=group(root,"caravan moving rig"),body=group(cart,"wagon chassis");
 const staticShapes=[];
 for(let i=0;i<7;i++)staticShapes.push(box([-.24,.66,-.46+i*.155],[1.86,.12,.14],i%2?wood:pale));
 staticShapes.push(box([-.25,.53,0],[1.78,.15,.96],dark),box([-.20,.76,-.62],[1.96,.12,.12],dark),box([-.20,.76,.62],[1.96,.12,.12],dark));
 for(const side of [-1,1]){
  for(let i=0;i<6;i++)staticShapes.push(box([-.99+i*.30,.91,side*.59],[.285,.28,.09],i%2?wood:pale));
  staticShapes.push(box([-.23,1.08,side*.59],[2,.085,.12],dark),box([-.23,.77,side*.59],[2,.07,.13],dark));
  staticShapes.push(beam([.66,.58,side*.43],[1.82,.84,side*.33],.045,.039,wood),beam([-.96,.7,side*.57],[-.73,1.6,side*.56],.049,.038,dark));
 }
 staticShapes.push(box([-.93,.91,0],[.11,.36,1.11],wood),box([.67,.89,0],[.28,.17,1.09],dark),
  box([.76,1.00,0],[.35,.11,1.10],pale),box([-.43,1.10,0],[1.12,.11,1.09],dark));
 baked(body,"planked wagon, seat and shafts",staticShapes);
 baked(body,"gold iron reinforcement",[
  ...[-.98,-.29,.55].flatMap(x=>[-1,1].map(z=>box([x,.92,z*.646],[.075,.39,.035],gold))),
  ...[-.82,.51].map(x=>beam([x,.44,-.81],[x,.44,.81],.051,.051,steel)),ring([-.98,1.15,0],.12,.024,gold,[0,Math.PI/2,0])
 ],metal);
 // Tensioned rolled canopy on the cargo bed; cloth ribs echo the original market.
 const canvasShapes=[cyl([-.52,1.39,0],.12,.12,1.05,canvas,[Math.PI/2,0,0]),cyl([-.27,1.30,.04],.13,.13,.94,red,[Math.PI/2,0,0])];
 for(const side of [-1,1])canvasShapes.push(ring([-.52,1.39,side*.39],.12,.026,leather),ring([-.27,1.3,side*.33+.04],.13,.027,gold));
 baked(body,"rolled tent canvas",canvasShapes);
 const cargo=group(body,"bundles and crates");
 baked(cargo,"goods aboard",[
  ...crate([-.80,1.25,-.28],.39),...crate([-.39,1.22,.34],.36),...barrel([-.8,1.29,.34],.16),
  ell([-.23,1.24,-.26],[.27,.21,.20],0x6d6b46),ell([-.19,1.42,-.27],[.085,.065,.065],leather)
 ]);
 const wheels=[];
 for(const x of [-.85,.54])for(const z of [-.73,.73]){
  const w=group(cart,"spoked wheel",[x,.46,z]),sh=[];
  sh.push(ring([0,0,0],.407,.053,dark),cyl([0,0,0],.11,.11,.17,wood,[Math.PI/2,0,0]),ring([0,0,0],.39,.018,pale));
  for(let i=0;i<10;i++){const a=i*TAU/10;sh.push(beam([Math.cos(a)*.085,Math.sin(a)*.085,0],[Math.cos(a)*.376,Math.sin(a)*.376,0],.038,.028,pale));}
  baked(w,"wooden wheel spokes",sh);baked(w,"iron tire and hub",[ring([0,0,0],.458,.024,steel),cyl([0,0,.10],.072,.072,.07,gold,[Math.PI/2,0,0]),cyl([0,0,-.10],.072,.072,.07,gold,[Math.PI/2,0,0])],metal);wheels.push(w);
 }
 const driver=rider(body,"driver seated",.68);driver.root.position.set(.64,.96,0);driver.root.rotation.z=-.15;
 const mule=draftAnimal(cart);
 baked(cart,"reins",[beam([.81,1.45,-.18],[2.54,1.63,-.14],.019,.018,leather),beam([.81,1.45,.18],[2.54,1.63,.14],.019,.018,leather)]);
 const lantern=group(body,"wagon lantern",[-1.04,1.29,-.68]);
 baked(lantern,"lantern frame",[cyl([0,.04,0],.10,.13,.07,steel),cyl([0,.27,0],.08,.12,.08,gold),ring([0,.37,0],.075,.015,steel)]);
 const glow=new T.Mesh(new T.CylinderGeometry(.073,.10,.22,8),new T.MeshStandardMaterial({color:0xf6c879,emissive:0xff9c36,emissiveIntensity:.9,roughness:.35}));glow.position.y=.15;lantern.add(glow);
 const porter=rider(root,"merchant unpacking",.83);
 const parcel=group(porter.root,"carried goods",[.38,.63,0]);baked(parcel,"parcel",crate([0,0,0],.29));
 const goods=group(root,"market stand goods",[-19.85,.1,1.30]);baked(goods,"unloaded crates and sacks",[...crate([0,.255,0],.48),...crate([.46,.20,.39],.34),...barrel([-.34,.28,.33],.18),ell([.26,.17,-.38],[.32,.20,.24],0x858044),ell([.35,.32,-.37],[.075,.06,.07],leather)]);
 // Preserve cloth, skin, harness, fur and timber details through the night.
 // No additional lamps: all opaque caravan materials use the scoped fill.
 prepareHeartActorLighting(root,true);
 let stage="idle",started=0,previous=null,last=0;
 function update(t,state,active){
  const available=!!active&&!!state&&state.phase!=="lost"&&state.phase!=="won",wanted=available&&!!state.merchant;
  if(!available){previous=null;stage="idle";root.visible=false;return 0;}
  if(!Number.isFinite(t))t=last;
  if(t<last&&previous!==null){previous=null;stage="idle";}
  const first=previous===null;
  if(first){let age=Number.NaN;if(Number.isFinite(state.visit?.until)&&Number.isFinite(state.elapsed))age=40-(state.visit.until-state.elapsed);
   stage=wanted?(age<=ARRIVAL&&age>=0?"arrive":"parked"):"idle";started=t-(stage==="arrive"?age:0);previous=wanted;
  }else if(wanted!==previous){stage=wanted?"arrive":"depart";started=t;previous=wanted;}
  last=t;
  let dt=Math.max(0,t-started);
  if(stage==="arrive"&&dt>=ARRIVAL)stage="parked";
  if(stage==="depart"&&dt>=DEPART)stage="idle";
  const m=motionSample(stage,dt);root.visible=m.show;
  root.userData.stage=stage;root.userData.tentProgress=m.tent;
  if(!m.show)return 0;
  const [x,z]=travel(m.travel),moving=(stage==="arrive"&&dt<1.18)||(stage==="depart"&&dt>.82);
  cart.position.set(x,.018+(moving?.025*Math.sin(dt*21):0),z);
  // At the end of the arrival the caravan is aligned alongside the shop;
  // on departure it turns outwards. Scale tapers subtly behind the trees.
  cart.rotation.y=lerp(-.61,-1.42,smooth(m.travel));if(stage==="depart"&&moving)cart.rotation.y+=Math.PI*smooth((dt-.82)/.35);
  cart.scale.setScalar(.94*(.78+.22*smooth(m.travel*4)));
  wheels.forEach(w=>w.rotation.z=-m.travel*14+(stage==="depart"?Math.PI:0));
  const pace=dt*12,gait=moving?1:0;
  mule.legs.forEach(([h,k,lx,lz],i)=>{const phi=pace+(lx*lz>0?0:Math.PI);h.rotation.z=gait*.30*Math.sin(phi)+.015*Math.sin(t*1.5+i);k.rotation.z=Math.max(0,Math.sin(phi))*.42*gait;});
  mule.head.rotation.z=moving?.035*Math.sin(pace):.08*Math.sin(t*.7);
  mule.tail.rotation.y=.3*Math.sin(t*1.9);driver.root.rotation.z=-.15+(moving?.045*Math.sin(pace):.02*Math.sin(t));
  driver.arms[0].rotation.z=.13;driver.arms[1].rotation.z=.13;
  lantern.rotation.x=(moving?.10:.04)*Math.sin(t*4.2);lantern.rotation.z=(moving?.11:.03)*Math.sin(t*3.7);glow.material.emissiveIntensity=.92+.22*Math.sin(t*7.9);
  // Handcart parked, driver dismounts to carry goods, then returns. During
  // an active visit the cargo lies beside the stall, no collision volume.
  const handling=(stage==="arrive"&&dt>1.03&&dt<ARRIVAL)||(stage==="depart"&&dt<.90);
  const walk=stage==="depart"?1-smooth(dt/.90):smooth((dt-1.03)/1.22);
  porter.root.visible=handling;
  if(handling){
   porter.root.position.set(lerp(-20.8,-19.6,walk),.05,lerp(-.82,1.14,walk));
   porter.root.rotation.y=stage==="depart"?1.97:-1.17;
   const lift=.14*Math.sin(Math.PI*clamp(walk));porter.root.position.y+=lift;porter.arms.forEach((a,i)=>{a.rotation.z=.32+.09*Math.sin(t*8+i);});
   driver.root.visible=false;
  }else driver.root.visible=true;
  cargo.visible=stage==="depart"?dt>.68:stage==="arrive"&&dt<1.85;
  goods.visible=m.tent>.45;goods.scale.setScalar(.65+.35*smooth((m.tent-.45)/.5));
  return m.tent;
 }
 return {root,update};
}
