// Render-only softboxes for the imported towers. No scene lamp, global exposure
// or palette changes; scene lights and the shader's existing material still do
// the main lighting. FX and deliberately black mine recesses are untouched.
const prepared=new WeakSet(), enabled={value:1};
export function towerReadabilityPreview(preview){enabled.value=preview?0:1}
export const authoredFront=(kind,heading,preview)=>kind===8&&!preview?(heading??0)-.43:heading;

export function prepareTowerReadability(root, kind){
 const mine=kind===8;
 root.traverse(o=>{
  if(!o.isMesh)return;
  for(const mat of Array.isArray(o.material)?o.material:[o.material]){
   if(!mat?.isMeshStandardMaterial||prepared.has(mat)||mat.transparent||
      /фонар|ламп|тьма забоя|тен[ьи].*забо|пламя|золотая прожилка.*эмисс|световы[ей]|emissive fx/i.test(mat.name))continue;
   prepared.add(mat);
   const baseApply=mat.onBeforeCompile, baseKey=mat.customProgramCacheKey.call(mat);
   mat.onBeforeCompile=function(shader,r){
    baseApply.call(this,shader,r);
    shader.uniforms.towerReadability=enabled;
    shader.vertexShader="varying float tdTowerHeight;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\ntdTowerHeight=position.y;");
    shader.fragmentShader="uniform float towerReadability;varying float tdTowerHeight;\n"+
      shader.fragmentShader.replace("#include <opaque_fragment>",`
       vec3 tdN=normalize(normal);
       vec3 tdView=normalize(vViewPosition);
       vec3 tdKey=normalize(mat3(viewMatrix)*vec3(.44,.83,.54));
       vec3 tdSoft=normalize(mat3(viewMatrix)*vec3(-.76,.46,.41));
       float tdMain=max(0.,dot(tdN,tdKey)), tdBounce=max(0.,dot(tdN,tdSoft));
       float tdFoot=smoothstep(.025,.27,tdTowerHeight);
       vec3 tdPaint=clamp(diffuseColor.rgb,0.,.90);
       // Taper the lift near the feet; existing world contact shadow stays dark.
       vec3 tdFill=sqrt(tdPaint)*(.045+.105*tdMain+.067*tdBounce)*(.37+.63*tdFoot);
       vec3 tdHalf=normalize(tdView+tdKey);
       float tdLobe=pow(max(dot(tdN,tdHalf),0.),mix(12.,43.,1.-roughnessFactor));
       vec3 tdFinish=mix(vec3(.8),sqrt(tdPaint),metalnessFactor)*tdLobe*(.015+.087*metalnessFactor)*(.52+.48*tdMain);
       outgoingLight+=(tdFill+tdFinish)*${mine?"1.14":".73"}*towerReadability;
       #include <opaque_fragment>`);
   };
   mat.customProgramCacheKey=()=>baseKey+"/td-tower-readability-"+(mine?"mine":"shared");
   mat.needsUpdate=true;
  }
 });
}
