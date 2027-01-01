// Heart V10: local night readability for opaque tower and bazaar surfaces.
// Terrain, global exposure, particles, spell effects and floor auras are
// deliberately excluded. No additional Three.js scene lights or shadow passes.
import * as T from "./three.js";
const cycle={value:new T.Vector2(0,0)};
const prepared=new WeakSet();
export function setHeartActorLighting(active,sky){
  // Match the existing twilight blend; a blood eclipse retains its own tint.
  cycle.value.set(active?Math.max(0,Math.min(1,Math.max(sky?.y??0,(sky?.z??0)*.56))):0,
                  active?Math.max(0,Math.min(1,sky?.z??0)):0);
}
export function prepareHeartActorLighting(root,bazaar=false,allowEmissiveMap=false,strength=1){
  const fillGain=((bazaar?1.24:1)*Math.max(0,Math.min(1.4,strength))).toFixed(3);
  let count=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of(Array.isArray(o.material)?o.material:[o.material])){
      if(!m?.isMeshStandardMaterial||m.transparent||prepared.has(m)||
         (m.emissive?.getHex()&&m.emissiveIntensity>1.2&&!(allowEmissiveMap&&m.emissiveMap))||
         /тьма забоя|тен[ьи].*забо|singularity|emissive fx/i.test(m.name||""))continue;
      prepared.add(m);
      const original=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
      m.onBeforeCompile=function(shader,r){
        original.call(this,shader,r);
        shader.uniforms.heartActorCycle=cycle;
        shader.fragmentShader="uniform vec2 heartActorCycle;\n"+shader.fragmentShader.replace(
          "#include <opaque_fragment>",`
          if(heartActorCycle.x>0.001){
            // The normal is already textured and transformed by the original
            // PBR shader. This camera-facing soft key approximates reflected
            // torchlight; a cooler opposing fill preserves silhouettes.
            vec3 haN=normalize(normal);
            vec3 haKey=normalize(mat3(viewMatrix)*vec3(-.39,.63,.66));
            vec3 haMoon=normalize(mat3(viewMatrix)*vec3(.78,.46,-.43));
            float haK=max(dot(haN,haKey),0.);
            float haM=max(dot(haN,haMoon),0.);
            float haH=max(dot(haN,vec3(0.,0.,1.)),0.);
            vec3 haPigment=clamp(diffuseColor.rgb,vec3(0.),vec3(1.));
            vec3 haPaint=sqrt(haPigment);
            float haDark=mix(.29,1.,smoothstep(.0025,.035,dot(haPigment,vec3(.2126,.7152,.0722))));
            vec3 haWarm=mix(vec3(1.0,.82,.63),vec3(1.0,.55,.50),heartActorCycle.y*.42);
            vec3 haCool=vec3(.53,.69,1.0);
            vec3 haFill=haPaint*(haWarm*(.060+.22*haK+.065*haH)+haCool*.145*haM)*haDark;
            vec3 haHalf=normalize(haKey+normalize(vViewPosition));
            float haLobe=pow(max(dot(haN,haHalf),0.),mix(10.,30.,1.-roughnessFactor));
            vec3 haF0=mix(vec3(.16),haPaint,metalnessFactor);
            vec3 haFinish=haF0*haWarm*haLobe*(.040+.18*metalnessFactor)*haDark;
            // Avoid whitening an already well-lit metal or luminous inlay.
            float haBright=1.-smoothstep(.30,.70,dot(outgoingLight,vec3(.2126,.7152,.0722)));
            outgoingLight+=(haFill+haFinish)*haBright*heartActorCycle.x*${fillGain};
          }
          #include <opaque_fragment>`);
      };
      m.customProgramCacheKey=()=>key+"/heart-actor-light-v10/"+(bazaar?"bazaar":"tower")+"/"+fillGain;
      m.needsUpdate=true;count++;
    }
  });
  return count;
}
