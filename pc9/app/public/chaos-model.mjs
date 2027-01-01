import * as T from "./three.js";
import {GLTFLoader} from "./GLTFLoader.js";
import {prepareHeartActorLighting} from "./heart-actor-light.mjs";
const resolve=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
// Camera space Fresnel keeps the eclipse readable at steep map angles.
// Distort the plasma in object space, so it moves under the silhouette.
function eclipse(uniforms){
  return new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 vN,vP;
      void main(){vN=normalMatrix*normal;vP=(position-vec3(0.,3.546,0.))*2.1;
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
      vec3 col=mix(vec3(.033,.003,.19),vec3(.34,.008,1.74),smoothstep(.3,1.17,f));
      col*=.64+swirl*1.07;
      col+=vec3(1.56,.083,4.55)*exp(-15.*abs(bend-.68))*(.2+f);
      col=mix(vec3(.007,.001,.018),col,smoothstep(.615,.662,bend));
      col+=vec3(4.,.71,6.)*exp(-120.*abs(bend-.657));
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
// Shared model buffers. Timers, shot strength and emissive materials are per seat.
const templates=new Map(), pending=new Map();
export function loadCitadel(key="field"){
  if(!pending.has(key)){
    const task=new GLTFLoader().loadAsync(new URL("./chaos-"+key+".glb",import.meta.url).href)
      .then(({scene})=>{
        for(const name of ["Turret","Meridian","Equator","Pole","Iris","Stream","Runestones"])
          if(!scene.getObjectByName(name))throw Error("Missing assembly "+name);
        templates.set(key,scene);
        return scene;
      });
    pending.set(key,task);
    task.catch(e=>{if(key==="citadel")pending.delete(key);console.error("Citadel",key,e)});
  }
  return pending.get(key);
}
const flare=new T.PlaneGeometry(2.65,2.65);
function createHeart(key){
  const root=templates.get(key).clone(), part=name=>root.getObjectByName(name);
  const uniforms={time:{value:0},power:{value:1}},lit=new Map();
  const turret=part("Turret"),pole=part("Pole"),ring=part("Equator"),
        arch=part("Meridian"),belt=part("Runestones"),core=part("Iris"),trail=part("Stream");
  root.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    o.castShadow=o.receiveShadow=!m.emissiveIntensity||!m.emissive.getHex();
    if(m.name==="Singularity")o.material=eclipse(uniforms);
    else if(m.emissive.getHex()){
      if(!lit.has(m)){
        const copy=m.clone();
        copy.emissive.multiply(new T.Color().setRGB(.46,.58,1));
        copy.color.multiply(new T.Color().setRGB(.64,.72,1));
        lit.set(m,copy);
      }
      o.material=lit.get(m);
    }
  });
  const halo=new T.Mesh(flare,corona(uniforms));
  root.add(halo);halo.renderOrder=2;
  prepareHeartActorLighting(root);
  function update(time,charge=0,age=10,disabled=false,quality=3,aim){
    const blast=age>=0?Math.exp(-age*5):0,power=disabled?.06:1+.19*charge+blast*1.53;
    uniforms.time.value=time;uniforms.power.value=power;
    for(const [m,copy] of lit)copy.emissiveIntensity=m.emissiveIntensity*power;
    const scale=1+.039*charge+blast*.147;
    core.scale.setScalar(scale);core.position.y=3.546*(1-scale);
    core.rotation.y=-time*.55;
    halo.position.y=3.546;halo.scale.setScalar(.449*scale);
    halo.visible=!disabled;trail.visible=quality>0&&!disabled;
    trail.rotation.y=-1.71*time;
    arch.rotation.y=.08+.27*Math.sin(.56*time);
    ring.rotation.y=-.66*time;pole.position.y=.022*Math.sin(1.8*time);
    belt.rotation.y=.246*time-.22;belt.position.y=.037*Math.sin(1.41*time);
    turret.rotation.y=aim??(-.04+.067*Math.sin(.66*time));
    turret.scale.x=turret.scale.z=1-.055*blast;
    return disabled?0:1.12+.4*charge+3.55*blast;
  }
  return {root,update};
}
export function chaosStage(parent){
  const pools={field:[],citadel:[]},light=new T.PointLight(0xb42bff,0,4.6,2);
  parent.add(light); // fixed light topology, including before first Chaos build
  let active=0;
  return {
    begin(){
      active=0;light.intensity=0;
      for(const list of [pools.field,pools.citadel])for(const m of list)m.root.visible=false;
    },
    draw(x,y,z,facing,scale,time,charge,age,disabled,quality,preview=false,yaw){
      if(active>=4)return false;
      const preferred=preview?"citadel":"field";
      loadCitadel(preferred);
      const key=templates.has(preferred)?preferred:preview?"field":"citadel";
      if(!templates.has(key)){if(preview)loadCitadel("field");return false;}
      const list=pools[key];
      if(!list[active]){
        const m=createHeart(key);
        parent.add(m.root);list[active]=m;
      }
      const m=list[active++],r=preview?scale:scale*.756;
      m.root.visible=true;m.root.position.set(x,y,z);m.root.rotation.y=facing;
      m.root.scale.set(r,scale,r);
      const intensity=m.update(time,charge,age,disabled,quality,yaw==null?undefined:yaw-facing);
      if(quality>0&&intensity>light.intensity){
        light.intensity=intensity;light.position.set(x,y+2.22*scale,z);
      }
      if(preview&&key==="citadel")document.documentElement.dataset.citadel="ready";
      return !preview||key==="citadel";
    }
  };
}
