import * as T from "./three.js";

// Both clients and the Atlas use the host's shot/impact kind. No local hit detection.
export function previewAttack(age){
  const index=Math.floor(age/1.5)%3;
  return {since:age%1.5,charge:(index+1)%3,heavy:index===2};
}
const V=(...p)=>new T.Vector3(...p),up=V(0,1,0),front=V(0,0,1);
const {sin,cos,PI,min,max,exp}=Math;
const violet=new T.Color(1.03,.074,3.8),rose=new T.Color(2.7,.18,1.73),
      amber=new T.Color(3.1,.46,.056),gold=new T.Color(3.1,1.89,.38),
      white=new T.Color(5,3.4,5),stone=new T.Color(.14,.083,.18),black=new T.Color(.002,.0003,.007);

export function chaosEffects(parent){
  const group=new T.Group(),bins=[],tmp=new T.Object3D(),d=V(),mid=V();
  const energy=new T.MeshBasicMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  function batch(geo,capacity,material=energy){
    const mesh=new T.InstancedMesh(geo,material,capacity);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=material!==energy;
    group.add(mesh);bins.push(mesh);
    return (p,x,y,z,color,intensity=1,n=null,normal=up,spin=0)=>{
      if(mesh.count>=capacity||Math.min(x,y,z,intensity)<=0)return;
      tmp.position.copy(p);tmp.scale.set(x,y,z);
      if(n)tmp.quaternion.setFromUnitVectors(normal,n);else tmp.rotation.set(spin,spin*.79,spin*.36);
      tmp.updateMatrix();mesh.setMatrixAt(mesh.count,tmp.matrix);
      mesh.setColorAt(mesh.count++,tint.copy(color).multiplyScalar(intensity));
    };
  }
  const tint=new T.Color();
  let line,ring,ball,hole,chips,rubble,light,best;
  function init(){
    parent.add(group);
    line=batch(new T.CylinderGeometry(1,1,1,6),768);
    ring=batch(new T.TorusGeometry(1,.033,5,48),80);
    ball=batch(new T.SphereGeometry(1,14,9),64);
    hole=batch(new T.SphereGeometry(1,28,18),12,new T.MeshBasicMaterial());
    chips=batch(new T.OctahedronGeometry(),224);
    rubble=batch(new T.DodecahedronGeometry(.86),96,new T.MeshStandardMaterial({roughness:.55,metalness:.29}));
    light=new T.SpotLight(0xffffff,0,7,1.23,.71,1.7);
    light.shadow.mapSize.setScalar(512);light.shadow.camera.near=.07;
    light.shadow.bias=-.001;light.shadow.normalBias=.012;
    group.add(light,light.target);
    for(const m of bins)m.count=0;
  }
  function begin(){
    best=0;
    if(light)light.intensity=0;
    for(const m of bins)m.count=0;
  }
  function finish(){
    for(const m of bins){
      m.visible=m.count>0;
      if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    }
  }
  function flash(p,heavy,strength,q){
    if(q<1||strength<=best)return;
    best=strength;light.color.setHex(heavy?0xff8a28:0xb453ff);
    light.position.copy(p);light.position.y+=.79;light.position.z+=.41;
    light.target.position.copy(p).setY(0);
    light.intensity=strength*(q>1?1:.56);
  }
  function segment(a,b,w,c,i=1){
    d.subVectors(b,a);const len=d.length();
    if(len>.0001)line(mid.lerpVectors(a,b,.5),w,len,w,c,i,d.normalize());
  }
  function hoop(p,r,n,c,i=1){ring(p,r,r,r,c,i,n,front)}
  function glow(p,r,c,i){
    for(let j=1;j<=4;j++){const w=r*j/4;ball(p,w,w,w,c,i*(5-j)*.023)}
  }
  function vortex(p,r,t,q){
    hole(p,r*.79,r*.79,r*.79,black);
    for(let j=0;j<(q>0?5:3);j++){
      const n=V(.39*sin(t*3+j*.45),.65-.246*j,.95).normalize();
      hoop(p,r*(.826+j*.148),n,j===0?white:j%2?amber:gold,1-j*.126);
    }
    for(let j=0;j<(q>=2?30:8);j++){
      const a=j*2.4-t*6,h=r*(1.41+.37*sin(j*57));
      const x=p.clone().add(V(sin(a)*h,cos(a)*h*.18,cos(a)*h));
      segment(x,x.clone().addScaledVector(V(cos(a),-.18*sin(a),-sin(a)),r*.27),r*.014,j%3?amber:gold);
    }
  }
  function bolt(p,u,t,q){
    if(!light)init();
    const heavy=p.chaos===2,c=heavy?amber:violet,scale=p.preview?.68:1;
    const aim=V(p.to[0]-p.from[0],0,p.to[1]-p.from[1]).normalize();
    const reach=(p.preview?1:.91*.756)*1.126*(1-.055*exp(-u*(heavy?.32:.22)*5));
    const a=V(p.from[0],p.preview?p.origin:p.origin-.351*.91,p.from[1]).addScaledVector(aim,reach);
    const b=V(p.to[0],p.end,p.to[1]),axis=b.clone().sub(a).normalize();
    const side=axis.clone().cross(up);if(side.lengthSq()<.001)side.set(1,0,0);
    side.normalize();const top=side.clone().cross(axis);
    const at=(f,r=0,k=0)=>a.clone().lerp(b,f).addScaledVector(side,r*sin(k)).addScaledVector(top,r*cos(k));
    const head=at(u);
    flash(head,heavy,heavy?31:22,q);
    glow(a,.49*scale,c,1);
    for(let j=0;j<(q?3:1);j++)hoop(at(.014+.032*j),(.19+.05*j)*scale,axis,j===1?white:c);
    if(heavy){
      vortex(head,scale*(.144+.277*sin(PI*u)+.17*u),t,q);
      for(let j=0;j<(q?32:9);j++){
        const f=j/(q?32:9),k=j*2.4+t*6,r=.27*scale*(1-f),g=max(0,u-f*.42);
        segment(at(g,r,k),at(max(0,g-.11),r*.74,k-.51),.023*(1-f)*scale,j%3?amber:gold);
      }
    }else{
      segment(a,head,.046*scale,white);segment(a,head,.13*scale,c,.34);
      if(q)segment(a,head,.216*scale,c,.089);
      const steps=q>=2?34:16;
      for(let j=0;j<(q?3:1);j++){
        let prev=a;
        for(let k=1;k<=steps;k++){
          const f=k/steps*u,next=at(f,.199*scale*sin(PI*k/steps),f*19-t*14+j*2*PI/3);
          segment(prev,next,.022*scale,j?c:rose);prev=next;
        }
      }
      if(q)for(let j=0;j<4;j++)hoop(at(((u*.9+j*.25)%1)*u),.273*scale,axis,rose,.79);
      ball(head,.137*scale,.137*scale,.137*scale,white);glow(head,.62*scale,c,1);
    }
  }
  function burst(e,u,q){
    if(u>=1)return;
    if(!light)init();
    const heavy=e.chaos===2,c=heavy?amber:violet,h=heavy?gold:rose;
    const p=V(e.pos[0],e.y,e.pos[1]),foot=p.clone().setY(.086);
    const pull=heavy?max(0,1-u/.32):0,f=heavy?max(0,(u-.32)/.68):u,fade=1-f;
    const scale=min(1,e.radius/(heavy?2.5:1.3)),spread=1-fade**3;
    if(pull){
      vortex(p,scale*(.315+.443*sin(PI*pull)),u*1.7,q);
      flash(p,true,32,q);
    }else{
      const w=scale*.485*exp(-9*f);
      ball(p,w,w,w,white);glow(p,1.29*scale,c,fade);flash(p,heavy,42*exp(-6*f),q);
      hoop(foot,e.radius*(.1+.9*spread),up,c,fade);
      if(q)hoop(foot,e.radius*(.08+.71*spread),up,h,fade);
      for(let j=0;j<(q?18:6);j++){
        const a=j*2.4,r=e.radius*(.59+.258*cos(j*88));
        const v=V(sin(a)*r,scale*(.67+sin(j*53)),cos(a)*r);
        segment(p.clone().addScaledVector(v,spread*.31),p.clone().addScaledVector(v,spread),.031*fade*scale,j%2?c:h,fade);
      }
    }
    for(let j=0;j<(q>=2?54:q?24:9);j++){
      const k=.5+.5*sin(j*113.51),a=j*2.4+pull*1.9;
      const r=e.radius*(.54+.41*k)*(pull+.1+.87*f);
      const y=.072+scale*(4*f*fade*(.95+.69*cos(j*73))+.94*sin(PI*pull));
      const x=V(p.x+r*sin(a),y,p.z+r*cos(a)),w=scale*(.036+.083*k)*fade*(1-pull**4);
      if(j%3===0)rubble(x,w,w,w,stone,1,null,up,a+u*6);
      else chips(x,w*.32,w*2.16,w*.32,j%2?c:h,fade,null,up,a+u*6);
    }
  }
  return {begin,finish,bolt,burst,setShadows(enabled){if(light)light.castShadow=enabled}};
}
