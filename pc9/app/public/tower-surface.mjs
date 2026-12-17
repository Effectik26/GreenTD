import * as T from "./three.js";

// Shared, local CC0 maps already distributed with the client (see GRAPHICS.md).
// Towers are authored per material and many have no exported UVs. Use one
// dominant-axis projection per fragment, not a costly 3-axis texture blend.
const packs = {
 stone:["mossy_rock-Diffuse.webp","mossy_rock-nor_gl.webp","mossy_rock-arm.webp"],
 paving:["cobblestone_floor_08-Diffuse.webp","cobblestone_floor_08-nor_gl.webp","cobblestone_floor_08-arm.webp"],
 ground:["aerial_grass_rock-Diffuse.webp","aerial_grass_rock-nor_gl.webp","aerial_grass_rock-arm.webp"],
};
const loader=new T.TextureLoader(), textureCache=new Map(), surfaces=new WeakMap();
const values = {
 stone: { tex:"stone",tile:2.75, dye:".26",bump:".36", rough:".84",amount:".29",metal:".04",sheen:".028" },
 paving:{ tex:"paving",tile:2.40, dye:".21",bump:".32", rough:".81",amount:".25",metal:".04",sheen:".024" },
 bronze:{ tex:"stone",tile:5.35, dye:".27",bump:".105",rough:".44",amount:".31",metal:".67",sheen:".054" },
 iron:  { tex:"ground",tile:6.20,dye:".24",bump:".10", rough:".56",amount:".29",metal:".57",sheen:".036" },
 wood:  { tex:"ground",tile:2.55,dye:".24",bump:".31", rough:".72",amount:".25",metal:".02",sheen:".021" },
 cloth: { tex:"ground",tile:4.90,dye:".23",bump:".17", rough:".83",amount:".20",metal:".00",sheen:".021" },
 enamel:{ tex:"ground",tile:4.00,dye:".17",bump:".06", rough:".33",amount:".20",metal:".37",sheen:".043" },
 crystal:{tex:"stone",tile:5.60,dye:".075",bump:".043",rough:".26",amount:".17",metal:".25",sheen:".074" },
};
const neutral=(rgba)=>{
 const t=new T.DataTexture(new Uint8Array(rgba),1,1);
 t.needsUpdate=true;return t;
};
const fallback=[neutral([108,108,108,255]),neutral([128,128,255,255]),neutral([210,192,0,255])];
function tiledPack(category,changed) {
 if(!textureCache.has(category)){
  const source=packs[category], result=fallback.map(value=>({value}));
  textureCache.set(category,result);
  source.forEach((f,i)=>loader.load("./"+f,tx=>{
    tx.wrapS=tx.wrapT=T.RepeatWrapping;
    tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;
    if(i===0)tx.colorSpace=T.SRGBColorSpace;
    tx.anisotropy=2;tx.needsUpdate=true;result[i].value=tx;changed?.();
   },undefined,()=>{}));
 }
 return textureCache.get(category);
}

export function towerMaterialFamily(n) {
 n=(n||"").toLowerCase();
 // Unlit FX, high-contrast line inlays and baked potion decorations are not base material.
 if(/разряд|пузыр|испар|мете(ль|л)|нить |рун|гер[бл]|геральд|отблеск|фонар|лампа|горячая сердцевина|обводк|печать|декоративное зелье|зелье ·|блик /.test(n))return;
 if(/кристалл|аметист|самоцвет|\bэмис|грань|гран[еи]|линза|самоцвет|осколок|скол в ледяном/.test(n))return "crystal";
 if(/бордовое дерево|дерев|дуб|брус|рукоят.*дер|древко/.test(n))return "wood";
 if(/шарф|ш[её]лк|кож|полотн|кумач|бахром|шерсть|вымпел|стяг|бархат|тесьма|складки|подкладк/.test(n))return "cloth";
 if(/эмаль|лазурит|чернил[ао]|глазурь/.test(n))return "enamel";
 if(/позолот|золот|мед[ьи]|бронз|чеканк|серебр|литая|кант|накладк/.test(n))return "bronze";
 if(/глубокие швы|т[её]мн[ао]я основа|кладк|камен|базальт|сланец|сланцев|песчаник|песок|иней по камню|пород|обсидиан|каркас опоры/.test(n))
   return /брусчатк|плита|ступен/.test(n)?"paving":"stone";
 if(/сталь|желез|металл|кован|оксид|шарнир/.test(n))return "iron";
 return;
}
const head = `
 varying vec3 tjPos;
 varying vec3 tjNormal;
 uniform sampler2D tjColor,tjNormalTex,tjArm;
 vec2 tjProject(vec3 p, vec3 n) {
  vec3 w=abs(n);
  if(w.y>w.x&&w.y>w.z)return vec2(p.x,p.z*sign(n.y));
  if(w.x>w.z)return vec2(p.z,p.y*sign(n.x));
  return vec2(p.x,p.y*sign(n.z));
 }
 vec3 tjMixNormal(vec3 viewP, vec3 N, vec2 uv, vec2 texN, float weight) {
  vec3 vx=dFdx(viewP),vy=dFdy(viewP);
  vec2 ux=dFdx(uv),uy=dFdy(uv);
  vec3 a=cross(vy,N),b=cross(N,vx);
  vec3 U=a*ux.x+b*uy.x, V=a*ux.y+b*uy.y;
  float len=max(dot(U,U),dot(V,V));
  return normalize(N+(U*texN.x+V*texN.y)*(weight*inversesqrt(max(1.e-12,len))));
 }`;
function tune(mat, info) {
 const {spec:s,maps:f,category}=info;
 surfaces.set(mat,info);
 mat.onBeforeCompile=shader=>{
  [shader.uniforms.tjColor,shader.uniforms.tjNormalTex,shader.uniforms.tjArm]=f;
  shader.vertexShader="varying vec3 tjPos,tjNormal;\n"+shader.vertexShader.replace("#include <begin_vertex>",
    "#include <begin_vertex>\ntjPos=position;tjNormal=normal;");
  shader.fragmentShader=head+"\n"+shader.fragmentShader
   .replace("#include <color_fragment>",`#include <color_fragment>
    vec2 tjUV=tjProject(tjPos,normalize(tjNormal))*${s.tile.toFixed(2)};
    ${category==="wood"?"tjUV*=vec2(2.65,.38);":category==="cloth"?"tjUV*=vec2(1.23,.79);":""}
    vec3 tjBase=texture2D(tjColor,tjUV).rgb;
    vec3 tjPack=texture2D(tjArm,tjUV).rgb;
    vec2 tjSlope=texture2D(tjNormalTex,tjUV).rg*2.-1.;
    float tjGrain=dot(tjBase,vec3(.32,.57,.11));
    float tjTone=clamp(.43+tjGrain*3.00,.42,1.63);
    ${category==="wood"?"float tjVein=sin(tjUV.x*78.+tjGrain*21.+tjUV.y*.86);tjTone*=.90+.17*smoothstep(-.31,.82,tjVein);":""}
    ${category==="cloth"?"tjTone*=.95+.09*sin(tjUV.x*106.)*sin(tjUV.y*113.);":""}
    ${category==="bronze"?"vec3 tjOxide=vec3(.095,.104,.089);diffuseColor.rgb=mix(diffuseColor.rgb,tjOxide,smoothstep(.41,.72,tjPack.g)*(1.-tjPack.r)*.18);":""}
    diffuseColor.rgb*=mix(1.,tjTone,${s.dye})*(.83+.17*tjPack.r);
    ${(category==="stone"||category==="paving")?"diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.28,.59,.13))*.91),.10);":""}`)
   .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
    roughnessFactor=clamp(mix(roughnessFactor,${s.rough},.5)+${s.amount}*(tjPack.g-.66+(.5-tjGrain)*.18),.14,.98);`)
   .replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
    metalnessFactor=mix(metalnessFactor,${s.metal},.42);`)
   .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
    normal=tjMixNormal(-vViewPosition,normal,tjUV,tjSlope,${s.bump});`)
   .replace("#include <opaque_fragment>",`float tjGlance=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=diffuseColor.rgb*(.019+${s.sheen}*tjGlance)*(.65+tjPack.r*.35);
    #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>`td-tower-surface-v1/${category}`;
 mat.needsUpdate=true;
}
export function prepareTowerSurfaces(root, changed) {
 let count=0;
 const seen=new Set();
 root.traverse(o=>{
  if(!o.isMesh)return;
  for(const mat of (Array.isArray(o.material)?o.material:[o.material])){
   if(!mat?.isMeshStandardMaterial||seen.has(mat)||surfaces.has(mat))continue;
   seen.add(mat);
   // Baked tower art can carry any authored map, including third-party material sets.
   // Even an isolated AO/normal/roughness map signifies a curated material.
   if(mat.map||mat.normalMap||mat.roughnessMap||mat.metalnessMap||mat.aoMap||mat.bumpMap||
      mat.userData?.skipTowerFinish||root.userData?.bakedTowerMaterials)continue;
   const category=towerMaterialFamily(mat.name);
   if(!category)continue;
   const spec=values[category];
   tune(mat,{category,spec,maps:tiledPack(spec.tex,changed)});count++;
  }
 });
 return count;
}
export function cloneFinishedTowerMaterial(mat) {
 const clone=mat.clone();
 const data=surfaces.get(mat);
 if(data)tune(clone,data);
 clone.onBeforeCompile=mat.onBeforeCompile;
 clone.customProgramCacheKey=mat.customProgramCacheKey;
 return clone;
}

// The original bowl lip is 1.120*h+.199+.832 high with inner radius .557*mr.
// This wet insert sits just above the old paint surface but below the rim:
// one opaque draw call, no refraction buffers or transparent screen copies.
const solutionGeo=new T.CircleGeometry(1,40);
solutionGeo.rotateX(-Math.PI/2);
export function poisonBowlLayout(variant) {
 const level=variant<2?variant+1:variant<5?variant+1:variant-2;
 const h=1+(level>=2?.053:0)+(variant>=5?.122*(level-2):variant>=2?.026*(level-2):0);
 const mr=1+(level>=2?.037:0)+(variant>=2&&variant<5?.092*(level-2):0);
 return {height:1.120*h+1.031-.003,radius:.549*mr};
}
export function addPoisonSolution(root,variant) {
 const layout=poisonBowlLayout(variant);
 const clock={value:0}, surge={value:0};
 const material=new T.MeshStandardMaterial({color:0x488414,roughness:.24,metalness:.13,emissive:0x102804,emissiveIntensity:.56});
 material.name="Animated cauldron solution";
 material.customProgramCacheKey=()=>"td-cauldron-solution-v1";
 material.onBeforeCompile=sh=>{
  sh.uniforms.tjClock=clock;sh.uniforms.tjSurge=surge;
  const [_,normal]=tiledPack("ground");
  sh.uniforms.tjWave=normal;
  sh.vertexShader="varying vec2 tjLiquid;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntjLiquid=position.xz;");
  sh.fragmentShader=`varying vec2 tjLiquid;uniform float tjClock,tjSurge;uniform sampler2D tjWave;
    float tjFlow(vec2 p){
      float r=length(p), a=atan(p.y,p.x+1.e-5), t=tjClock;
      return .56*sin(a*3.0+r*12.-t*2.15)+.25*sin(a*5.-r*21.+t*1.55)+.19*sin(r*35.-a*2.-t*2.9);
    }\n`+sh.fragmentShader
   .replace("#include <color_fragment>",`#include <color_fragment>
    float tjR=length(tjLiquid);
    float tjF=tjFlow(tjLiquid);
    float tjSwirl=smoothstep(.05,.70,tjF);
    float tjFoam=smoothstep(.66,.96,tjF)*(1.-smoothstep(.83,1.,tjR));
    vec2 tjNoise=texture2D(tjWave, tjLiquid*1.30+vec2(tjClock*.034,-tjClock*.021)).rg*2.-1.;
    diffuseColor.rgb=mix(vec3(.022,.078,.008),vec3(.112,.30,.02),tjSwirl)+tjFoam*vec3(.095,.137,.024);
    diffuseColor.rgb*=.88+.19*(1.-tjR)+tjNoise.x*.07;
    diffuseColor.rgb+=vec3(.021,.062,.01)*tjSurge;
   `)
   .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
    roughnessFactor=.27+.16*tjFoam-.06*tjSwirl;`)
   .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
    vec2 tjGrad=vec2(dFdx(tjF),dFdy(tjF));
    vec3 tjX=dFdx(-vViewPosition),tjY=dFdy(-vViewPosition);
    vec3 tjA=cross(tjY,normal),tjB=cross(normal,tjX);
    float tjDet=dot(tjX,tjA);
    normal=normalize(abs(tjDet)*normal-.011*sign(tjDet)*(tjGrad.x*tjA+tjGrad.y*tjB)+normal*1.e-8);
   `)
   .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(.024,.061,.005)*tjSwirl+vec3(.025,.042,.007)*tjFoam;`);
 };
 const mesh=new T.Mesh(solutionGeo,material);
 mesh.name="Wet cauldron swirl";mesh.position.y=layout.height;
 mesh.scale.setScalar(layout.radius);
 root.add(mesh);
 return {mesh,clock,surge,...layout};
}
