// Heart of Chaos. All geometry is local, in plot units. Bake solid parts by
// material, sharing the buffers across the atlas and all four player seats.
import * as T from "./three.js";
import { mergeGeometries } from "./BufferGeometryUtils.js";
import { heart } from "./chaos.mjs";

const TAU=Math.PI*2, {sin,cos}=Math;
const glass=0x3f4164, edge=0x919bb1, steel=0x232039, dark=0x161324;
const brass=0xad552b, gold=0xf9ad54, pale=0xffe694, violet=0xaa27ff, rose=0xff4824;

function batch(){
  const bins=[[],[],[]];
  function put(g,color,kind=0,angle=0) {
    if(g.index) g=g.toNonIndexed();
    g.rotateY(angle);
    g.deleteAttribute("uv");
    const col=new T.Color(color), n=g.attributes.position.count;
    const attr=new T.BufferAttribute(new Float32Array(n*3),3);
    // Darken grooves at the foot. Keep polished ridges brighter.
    for(let i=0;i<n;i++){
      const ny=g.attributes.normal.getY(i);
      const ao=kind===2 ? 1 : .82+.18*ny;
      attr.setXYZ(i,col.r*ao,col.g*ao,col.b*ao);
    }
    g.setAttribute("color",attr);
    bins[kind].push(g);
  }
  // Sweep diamond and polygon sections along a raked blade. Each new
  // section defines height, radial offset, width, depth, and tangential lean.
  function sweep(rows,col,kind,angle=0,sides=4,twist=0){
    const pos=[],points=rows.map(([y,r,w,d,x=0])=>Array.from({length:sides},(_,j)=>{
      const a=j*TAU/sides+twist;
      return [x+w*sin(a),y,r+d*cos(a)];
    }));
    for(let i=1;i<points.length;i++)for(let j=0;j<sides;j++){
      const a=points[i-1],b=points[i],k=(j+1)%sides;
      pos.push(...a[j],...a[k],...b[j],...a[k],...b[k],...b[j]);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.computeVertexNormals();
    put(g,col,kind,angle);
  }
  function band(y,r,h,col,kind=1,n=12,top=r){
    put(new T.CylinderGeometry(top,r,h,n).translate(0,y,0),col,kind);
  }
  function hoop(y,r,w,c,kind=1,tilt=0){
    put(new T.TorusGeometry(r,w,6,64).rotateX(Math.PI/2+tilt).translate(0,y,0),c,kind);
  }
  function cut(y,r,w,h,d,c,k,a,x=0){
    put(new T.OctahedronGeometry().scale(w,h,d).translate(x,y,r),c,k,a);
  }
  function bar(a,y,r,w,h,d,c,k,roll=0){
    put(new T.BoxGeometry(w,h,d).rotateZ(roll).translate(0,y,r),c,k,a);
  }
  return {sweep,band,hoop,cut,bar,done:()=>bins.map(b=>b.length ? mergeGeometries(b) : null)};
}
function temple(){
  const b=batch(), {sweep,band,cut,bar,hoop}=b;
  band(.058,.997,.116,steel,0,8,.96);
  band(.132,.975,.058,brass,1,8,.949);
  band(.168,.946,.026,gold,1,8,.93);
  band(.242,.918,.14,dark,0,8,.9);
  band(.313,.898,.02,violet,2,8);
  band(.373,.967,.116,glass,0,8,.903);
  band(.445,.901,.035,pale,1,8,.88);
  band(.485,.85,.05,steel,0,8,.83);
  band(.617,.59,.24,edge,0,8,.435);
  band(.767,.49,.07,gold,1,8,.43);
  band(1.035,.4,.5,steel,0,8,.29);
  band(1.327,.34,.12,brass,1,8,.395);
  band(1.39,.407,.04,rose,2);
  band(1.51,.422,.199,glass,0,12,.536);
  band(1.635,.562,.06,gold,1,12,.535);
  band(1.693,.48,.055,dark,0,12,.45);
  hoop(1.729,.403,.015,violet,2);
  for(let j=0;j<32;j++){
    const a=j*TAU/32+TAU/16;
    if(j%4!==2)cut(.24,.86,.032,.063,.021,j%4?gold:rose,j%4?1:2,a);
    if(j%4)bar(a,.516,.685,.019,.02,j%2?.067:.12,j%2?gold:violet,j%2?1:2);
  }
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    cut(.297,.904,.148,.23,.112,gold,1,a);
    cut(.307,.947,.105,.153,.09,dark,0,a);
    cut(.31,.98,.055,.093,.078,violet,2,a);
    // The lower lancets form a second, inverted crown when seen from above.
    sweep([[.47,.4,.14,.14],[.84,.49,.132,.12],[1.39,.33,.065,.094],[1.91,.58,0,0]],brass,1,a);
    sweep([[.64,.52,0,0],[.87,.59,.078,.04],[1.34,.408,.04,.04],[1.83,.575,0,0]],pale,1,a);
    cut(1.026,.368,.052,.305,.05,violet,2,a+TAU/16);
    cut(1.83,.39,.074,.32,.084,j%2?rose:violet,2,a);
    if(j%2)continue;
    // Four split, swept obsidian horns, with a recessed strip of plasma.
    const arc=[[.42,.68,.225,.197],[.79,.767,.246,.237],[1.29,.682,.189,.175],
      [1.97,.854,.181,.143],[2.34,.952,.137,.109],[2.765,.909,.072,.063],[3.215,.715,0,0]];
    sweep(arc,glass,0,a);
    sweep(arc.map(([y,r,w,d])=>[y,r+d*.88,w*.38,d*.45]),gold,1,a);
    sweep(arc.slice(0,-1).map(([y,r,w,d],i)=>[y,r+d*1.31,i===5?0:w*.15,d*.12]),rose,2,a);
    for(const dir of [-1,1]){
      sweep(arc.map(([y,r,w,d])=>[y,r+.01,w*.17,d*.34,w*dir*.94]),brass,1,a);
      sweep([[.44,.58,.08,.095,dir*.17],[.88,.66,.085,.078,dir*.26],
        [1.39,.767,.051,.056,dir*.33],[1.77,.823,0,0,dir*.311]],edge,0,a);
      cut(1.36,.795,.028,.26,.032,gold,1,a,dir*.325);
    }
    sweep([[1.13,.68,.12,.109],[1.8,.572,.14,.089],[2.22,.741,0,0]],gold,1,a);
    for(let i=0;i<4;i++){
      const y=.655+i*.131, r=.989-Math.abs(y-.81)*.25;
      for(const d of [-1,1]){
        cut(y,r-.051,.05,.098,.036,i%2?brass:gold,1,a,.107*d);
        cut(y,r-.021,.018,.047,.024,i%2?dark:glass,0,a,.107*d);
      }
    }
    // Cloisonné petals framing the running light on both sides.
    for(const d of [-1,1]){
      sweep([[1.65,.809,0,0,.05*d],[1.992,.922,.05,.051,.091*d],
        [2.255,.969,.028,.042,.124*d],[2.748,.901,0,0,.056*d]],gold,1,a);
      cut(2.072,.974,.026,.117,.032,glass,0,a,.087*d);
    }
    cut(1.69,.728,.179,.35,.21,brass,1,a);
    cut(1.7,.852,.121,.244,.128,steel,0,a);
    cut(1.71,.924,.08,.181,.087,rose,2,a);
    sweep([[2.49,.937,.114,.089],[2.647,.945,.101,.095],[3.241,.71,0,0]],gold,1,a);
    cut(2.61,1.012,.048,.114,.036,violet,2,a);
  }
  return b.done();
}
function armillary(outer){
  const b=batch(), r=outer?.939:.758;
  b.hoop(0,r,.024,outer?gold:pale);
  b.hoop(0,r-.054,.009,outer?rose:violet,2);
  if(outer)b.hoop(0,r+.026,.008,pale);
  for(let j=0;j<48;j++){
    const a=j*TAU/48;
    if(j%6===0){
      const d=j%12?.142:.243;
      b.cut(0,r+.043,.104,.057,d,gold,1,a);
      b.cut(0,r+.062,.058,.071,d*.63,steel,0,a);
      b.cut(0,r+.07,.034,.08,d*.28,outer?rose:violet,2,a);
    }else if(outer||j%2){
      b.bar(a,0,r-.029,.013,.022,j%3?.042:.092,j%3?pale:0xff972e,j%3?1:2);
    }
  }
  return b.done();
}
function satellites(){
  const b=batch();
  for(let j=0;j<6;j++){
    const a=j*TAU/6;
    b.cut(.068,.55,.123,.362,.139,glass,0,a);
    b.cut(.063,.62,.077,.251,.098,gold,1,a);
    b.cut(.098,.675,.045,.163,.062,violet,2,a);
    b.cut(.516,.563,.033,.084,.033,pale,2,a);
  }
  return b.done();
}
function embers(){
  const b=batch();
  for(let i=0;i<44;i++){
    const h=1.4+((i*127)%53)/23,r=.42+(i*17%13)/16,w=.006+.008*(i%4)/3;
    b.cut(h,r,w,3.7*w,w,i%3?0xef7654:0x9251ff,2,i*2.4);
  }
  return b.done();
}
const resolve=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
// Camera space Fresnel keeps the eclipse readable at steep map angles.
// Distort the plasma in object space, so it moves under the silhouette.
function eclipse(uniforms){
  return new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 vN,vP;
      void main(){vN=normalMatrix*normal;vP=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time, power; varying vec3 vN,vP;
    float hash(vec3 p){
      p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
    }
    float noise(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      vec2 d=vec2(0.,1.);
      return mix(mix(mix(hash(i),hash(i+d.yxx),f.x),mix(hash(i+d.xyx),hash(i+d.yyx),f.x),f.y),
        mix(mix(hash(i+d.xxy),hash(i+d.yxy),f.x),mix(hash(i+d.xyy),hash(i+1.),f.x),f.y),f.z);
    }
    void main(){
      vec3 n=normalize(vN);
      float a=atan(n.y,n.x),r=length(n.xy);
      vec3 q=vP*7.+vec3(0.,time*.94,0.);
      float f=noise(q+noise(q*2.+time*.35))+.45*noise(q*4.1-time*.7);
      float bend=r+f*.069+.014*sin(9.*a-time*3.);
      float swirl=pow(.5+.5*sin(39.*bend-4.*a+time*6.+f*4.),3.);
      vec3 col=mix(vec3(.033,.003,.19),vec3(.98,.008,.14),smoothstep(.3,1.17,f));
      col*=.64+swirl*1.07;
      col+=vec3(3.9,.69,.08)*exp(-15.*abs(bend-.68))*(.2+f);
      col=mix(vec3(.007,.001,.018),col,smoothstep(.615,.662,bend));
      col+=vec3(6.,2.25,.61)*exp(-120.*abs(bend-.657));
      col+=vec3(2.,.44,6.)*pow(1.-max(n.z,0.),2.);
      gl_FragColor=vec4(col*power,1.);
      ${resolve}
    }`});
}
function corona(uniforms){
  return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
      center.xy+=p*length(modelMatrix[0].xyz);
      gl_Position=projectionMatrix*center;}`,
    fragmentShader:`uniform float time,power;varying vec2 p;
      void main(){
        float r=length(p),a=atan(p.y,p.x);
        float w=.5+.5*sin(a*10.+r*3.+time*2.+sin(a*14.-time+r*2.)*1.65);
        float halo=exp(-abs(r-.474)*9.)*(.48+w*.36);
        float rays=pow(w,6.)*exp(-abs(r-.49)*5.);
        vec3 c=vec3(.54,.025,.44)*halo+vec3(.24,.016,1.36)*rays;
        gl_FragColor=vec4(c*power,(1.-smoothstep(.62,1.16,r))*smoothstep(.39,.49,r));
        ${resolve}
      }`});
}
// Short, braided arcs rising into the chamber. One draw for every filament.
function vortex(){
  const g=[];
  for(let i=0;i<5;i++){
    const p=[];
    for(let j=0;j<=22;j++){
      const u=j/22,a=i*TAU/5+u*4.5,r=.232+.218*u+.038*sin(u*10);
      p.push(new T.Vector3(r*sin(a),u*1.33,r*cos(a)));
    }
    g.push(new T.TubeGeometry(new T.CatmullRomCurve3(p),26,.009,4,false));
  }
  return mergeGeometries(g);
}
let parts;
function forge(){
  return {
    base:temple(), rim:armillary(true), inner:armillary(false), shards:satellites(), embers:embers(),
    ball:new T.SphereGeometry(.477,48,32), flare:new T.PlaneGeometry(2.65,2.65),
    stream:vortex(), body:new T.MeshStandardMaterial({vertexColors:true,metalness:.57,roughness:.31,flatShading:true}),
    trim:new T.MeshStandardMaterial({vertexColors:true,metalness:.77,roughness:.265}),
  };
}
export function createHeart(){
  const p=(parts??=forge()), root=new T.Group();
  root.name="Heart of Chaos";
  const uniforms={time:{value:0},power:{value:1}};
  const runes=new T.MeshBasicMaterial({vertexColors:true});
  const flux=new T.MeshBasicMaterial({color:0x922aff});
  const mats=[p.body,p.trim,runes];
  function assemble(geoms){
    const node=new T.Group();
    for(let j=0;j<geoms.length;j++)if(geoms[j]){
      const m=new T.Mesh(geoms[j],mats[j]);
      m.castShadow=m.receiveShadow=j<2;
      node.add(m);
    }
    root.add(node);
    return node;
  }
  assemble(p.base);
  const rim=assemble(p.rim), inner=assemble(p.inner), shards=assemble(p.shards), dust=assemble(p.embers);
  const core=new T.Mesh(p.ball,eclipse(uniforms)), halo=new T.Mesh(p.flare,corona(uniforms)),
    stream=new T.Mesh(p.stream,flux);
  root.add(core,halo,stream);
  core.castShadow=true;
  stream.position.y=1.7;
  halo.renderOrder=2;
  function update(time,charge=0,age=10,disabled=false,quality=3){
    const blast=age>=0?Math.exp(-age*5):0;
    const power=disabled?.06:1+.21*charge+blast*1.7;
    const y=heart.height+.056*sin(time*1.9);
    uniforms.time.value=time;
    uniforms.power.value=power;
    runes.color.setScalar(power*2.56);
    if(charge===2&&!disabled)runes.color.g*=1.85;
    flux.color.setRGB(.63,.039,2.46).multiplyScalar(power);
    stream.visible=quality>0&&!disabled;
    halo.visible=!disabled;
    stream.rotation.y=-time*1.76;
    core.position.y=halo.position.y=rim.position.y=inner.position.y=y;
    core.rotation.y=time*-.57;
    core.scale.setScalar(1+blast*.158+charge*.042);
    halo.scale.copy(core.scale);
    rim.rotation.set(.75+.32*sin(time*.63),time*.54,.49+.2*cos(time*.71),"ZXY");
    inner.rotation.set(-.98+.28*cos(time*.55),-time*.86,-.24+.4*sin(time*.67),"ZXY");
    rim.scale.setScalar(1+blast*.133);
    dust.visible=quality>1&&!disabled;
    dust.position.y=sin(time*1.64)*.19;
    dust.rotation.y=-time*.38;
    shards.rotation.y=time*.42;
    shards.position.y=2.117+.08*cos(time*2.03);
    return disabled ? 0 : .96+charge*.42+blast*3.7;
  }
  update(0);
  return {root,update};
}

// One bounded light for the strongest pulse on screen. Do not change the
// shader light count on every shot or allocate emitters on a respawn.
export function chaosStage(parent){
  const models=[], light=new T.PointLight(0x9c35ff,0,4.8,2);
  let active=0;
  return {
    begin(){
      active=0;
      light.intensity=0;
      for(const m of models)m.root.visible=false;
    },
    draw(x,y,z,facing,scale,time,charge,age,disabled,quality){
      if(active>=4)return;
      if(!models[active]){
        const m=createHeart();
        if(!active)parent.add(light);
        parent.add(m.root);models.push(m);
      }
      const m=models[active++];
      m.root.visible=true;
      m.root.position.set(x,y,z);
      m.root.rotation.y=facing;
      m.root.scale.setScalar(scale);
      const intensity=m.update(time,charge,age,disabled,quality);
      if(quality>0&&intensity>light.intensity){
        light.intensity=intensity;
        light.position.set(x,y+2.78*scale,z);
      }
    }
  };
}
