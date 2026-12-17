import { Color, DataTexture, LinearFilter, RedFormat, Vector3 } from "./three.js";
import { lightState, wind } from "./dusk.mjs";

// Deliberately apply this only to the imported Amethyst map's static materials.
// Retain geometry, shadows cast by actors, pads, road collision and all positions.
const tint = Object.fromEntries(Object.entries({
  soil:0x4a564b, stone:0x777384, paving:0x9d8e7c, joint:0x514b49,
  pine:0x304c42, moss:0x627153, water:0x29596a, town:0x9c8881,
}).map(([k,v])=>[k,new Color(v)]));
const recipe={
  soil:[.48,1], paving:[.42,2], joint:[.50,2], stone:[.33,3],
  moss:[.42,4], pine:[.28,4], water:[.41,5], town:[.24,3],
};
function kind(n) {
  if (/^Почва/.test(n)) return "soil";
  if (/^Брусчатка/.test(n)) return "paving";
  if (/^Тёмный шов камня/.test(n)) return "joint";
  if (/^Обветренная порода|^Тёсаный базальт/.test(n)) return "stone";
  if (/^Тёмные хвойные ветви/.test(n)) return "pine";
  if (/^Камыш и мох/.test(n)) return "moss";
  if (/^Глубокая вода/.test(n)) return "water";
  if (/^Здания/.test(n)) return "town";
}
const common=`
 varying vec3 amethystPos;
 uniform vec3 amethystCycle;
 uniform float amethystTime;
 uniform sampler2D amethystContact;
 float amHash(vec2 q) {
   vec3 p3=fract(vec3(q.xyx)*.1031);
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float amNoise(vec2 pp) {
   vec2 i=floor(pp), p=fract(pp);
   p=p*p*(3.-2.*p);
   return mix(mix(amHash(i),amHash(i+vec2(1.,0.)),p.x),
     mix(amHash(i+vec2(0.,1.)),amHash(i+vec2(1.,1.)),p.x),p.y);
 }
`;
const surfaces={
  1:`
   float clusters=smoothstep(.29,.72,amNoise(p*.44+vec2(5.1,-3.))*.66 + amNoise(p*1.16)*.34);
   float verge=smoothstep(.19,.81,amNoise(p*.19+vec2(-3.,4.)));
   vec3 loam=mix(vec3(.077,.061,.067),vec3(.112,.101,.079),verge);
   vec3 fern=mix(vec3(.073,.113,.085),vec3(.110,.160,.079),verge);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(loam,fern,clusters),.60);
   diffuseColor.rgb*=.70+.46*macro+.22*grain;
  `,
  2:`
   float worn=smoothstep(.28,.81,macro*.55+amNoise(p*1.27)*.45);
   float moss=smoothstep(.61,.83,amNoise(p*.69+vec2(-2.,14.))*.67+grain*.33);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.18,1.01,.83),worn*.72);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.133,.160,.084),moss*.42);
   diffuseColor.rgb*=.81+.33*grain+.19*worn;
  `,
  3:`
   float seams=amNoise(vec2(p.x*.55+amethystPos.y*1.8,p.y*1.1-amethystPos.y*.93));
   diffuseColor.rgb*=.76+.32*macro+.28*grain+.21*seams;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.20,1.1,.94), smoothstep(.49,.86,seams)*.42);
  `,
  4:`
   diffuseColor.rgb*=.81+.46*macro+.14*grain;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.15,1.18,.84),macro*.30);
  `,
  5:`
   float curl=amNoise(p*vec2(.48,1.7)+vec2(amethystTime*.29,0.));
   float wave=sin(p.y*3.6+curl*4.25+p.x*.82-amethystTime*.85);
   float sheen=smoothstep(.56,.99,wave*.5+.5)*smoothstep(.35,.81,macro);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.078,.228,.258),.26+curl*.23);
   diffuseColor.rgb+=vec3(.055,.091,.094)*sheen;
  `,
};
function treatment(mat, category, contact) {
  const [mix, type]=recipe[category];
  mat.color.lerp(tint[category],mix);
  if(type!==5){mat.metalness*=.64;mat.roughness=Math.max(mat.roughness,.68);}
  else mat.roughness=.47;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.amethystCycle=lightState;
    shader.uniforms.amethystTime=wind;
    shader.uniforms.amethystContact={value:contact};
    shader.vertexShader="varying vec3 amethystPos;\n"+shader.vertexShader.replace(
      "#include <project_vertex>",
      "amethystPos=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>");
    shader.fragmentShader=common+shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
       vec2 p=amethystPos.xz;
       float macro=amNoise(p*.157+vec2(2.67,12.2));
       float grain=amNoise(p*3.8);
       ${surfaces[type]}
       ${type<=2 ? "diffuseColor.rgb*=1.-texture2D(amethystContact,p/64.+.5).r*.26;" : ""}`).replace(
      "#include <opaque_fragment>",
      `outgoingLight+=diffuseColor.rgb*vec3(${type===1?".27,.28,.27":".35,.36,.34"})*(1.-.60*amethystCycle.y)*(1.-.59*amethystCycle.z);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>`amethyst-map-surface-3/${type}`;
}
// Accumulate object feet into a short-radius baked contact field; not a full shadow pass.
function contactField(root) {
  const dim=192, area=64, hits=new Uint8Array(dim*dim), soft=new Uint8Array(dim*dim);
  const v=new Vector3();
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
    if(!mesh.isMesh||Array.isArray(mesh.material)||!/^Обветренная порода|^Тёмные хвойные ветви|^Здания/.test(mesh.material?.name))return;
    const p=mesh.geometry.getAttribute("position");
    if(!p)return;
    for(let i=0;i<p.count;i+=3){
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
      if(v.y<.09||v.y>1.35)continue;
      const x=Math.round((v.x/area+.5)*dim), y=Math.round((v.z/area+.5)*dim);
      if(x<1||x>=dim-1||y<1||y>=dim-1)continue;
      hits[x+y*dim]=255;
    }
  });
  for(let y=3;y<dim-3;y++)for(let x=3;x<dim-3;x++){
    let sum=0;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const d2=dx*dx+dy*dy;
      if(d2<=9)sum+=hits[(x+dx)+(y+dy)*dim]*(10-d2);
    }
    soft[x+y*dim]=Math.min(246,sum/84);
  }
  const tex=new DataTexture(soft,dim,dim,RedFormat);
  tex.minFilter=tex.magFilter=LinearFilter;
  tex.needsUpdate=true;
  return tex;
}
export function paintAmethystMap(root) {
  const contact=contactField(root);
  const seen=new Set();
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    for(const m of mats){
      if(!m?.isMeshStandardMaterial||seen.has(m))continue;
      seen.add(m);
      const k=kind(m.name);
      if(k)treatment(m,k,contact);
    }
  });
}
