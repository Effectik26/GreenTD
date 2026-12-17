import * as T from "./three.js";

// Original Blender point emitters: game coordinates, already lit in the material bake.
const torches=[
  [-17.3442,0.931035,-1.79581,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-14.8069,0.860266,-5.1367,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-13.9722,0.885912,-8.48053,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-12.007,0.870431,-5.98607,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-11.7859,0.724519,-3.33828,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-13.072,0.849411,0.497699,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-9.21747,0.824286,0.583194,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-9.43802,0.732732,4.25514,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-6.66726,0.825247,5.85974,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-4.10087,0.79684,7.65637,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-1.36354,0.83454,9.80594,0.29,0.37,1,0.40724,0.0953075,0.105],
  [16.8112,0.724,-1.90216,0.29,0.37,1,0.40724,0.0953075,0.105],
  [14.8069,0.894222,-5.4467,0.29,0.37,1,0.40724,0.0953075,0.105],
  [13.5015,0.772246,-8.51063,0.29,0.37,1,0.40724,0.0953075,0.105],
  [11.9942,0.839532,-5.83027,0.29,0.37,1,0.40724,0.0953075,0.105],
  [11.7859,0.827822,-3.02828,0.29,0.37,1,0.40724,0.0953075,0.105],
  [12.823,0.724,0.758456,0.29,0.37,1,0.40724,0.0953075,0.105],
  [8.77991,0.923172,0.928781,0.29,0.37,1,0.40724,0.0953075,0.105],
  [7.75802,0.787746,4.56514,0.29,0.37,1,0.40724,0.0953075,0.105],
  [6.40926,0.783739,5.86026,0.29,0.37,1,0.40724,0.0953075,0.105],
  [3.88048,0.903016,7.87438,0.29,0.37,1,0.40724,0.0953075,0.105],
  [1.10259,0.918676,9.97328,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-7.6031,0.920202,-14.2992,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-5.75139,0.744341,-11.3599,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-2.81916,0.750233,-11.684,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-3.47363,0.778465,-8.08937,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-4.42815,0.857174,-4.82008,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-7.93649,0.82415,-4.93429,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-6.34663,0.757593,-1.85727,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-4.59572,0.724,0.513352,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-1.87883,0.81768,2.71407,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-3.03881,0.841317,6.37112,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-0.0215955,0.885748,8.07461,0.29,0.37,1,0.40724,0.0953075,0.105],
  [7.6031,0.724,-13.9892,0.29,0.37,1,0.40724,0.0953075,0.105],
  [6.02139,0.753959,-11.3599,0.29,0.37,1,0.40724,0.0953075,0.105],
  [2.6163,0.817703,-11.4496,0.29,0.37,1,0.40724,0.0953075,0.105],
  [3.47363,0.727527,-7.77937,0.29,0.37,1,0.40724,0.0953075,0.105],
  [4.78729,0.841494,-4.81456,0.29,0.37,1,0.40724,0.0953075,0.105],
  [8.22106,0.743029,-4.38125,0.29,0.37,1,0.40724,0.0953075,0.105],
  [6.13552,0.794536,-1.63027,0.29,0.37,1,0.40724,0.0953075,0.105],
  [4.50368,0.819252,0.608507,0.29,0.37,1,0.40724,0.0953075,0.105],
  [1.87883,0.729121,3.02407,0.29,0.37,1,0.40724,0.0953075,0.105],
  [3.02857,0.894769,6.3883,0.29,0.37,1,0.40724,0.0953075,0.105],
  [-1.16,1.099,13.13,0.3,0.4,1,0.40724,0.0953075,0.12],
  [1.16,1.099,13.13,0.3,0.4,1,0.40724,0.0953075,0.12],
  [-1.16,1.099,11.8,0.3,0.4,1,0.40724,0.0953075,0.12],
  [1.16,1.099,11.8,0.3,0.4,1,0.40724,0.0953075,0.12],
  [-1.16,1.099,10.47,0.3,0.4,1,0.40724,0.0953075,0.12],
  [1.16,1.099,10.47,0.3,0.4,1,0.40724,0.0953075,0.12],
  [-2.21,1.319,16.45,0.37,0.47,1,0.40724,0.0953075,0.14],
  [2.21,1.319,16.45,0.37,0.47,1,0.40724,0.0953075,0.14]
];
const crystals=[
  [-1.61998,3.305,15.4404,0.43,0.48,0.527115,0.254152,1,0.16],
  [1.61784,3.305,15.4404,0.43,0.48,0.527115,0.254152,1,0.16],
  [-0.000639042,2.786,15.6611,0.43,0.48,0.527115,0.254152,1,0.16],
  [-1.32,1.236,15.623,0.27,0.29,0.396755,0.215861,1,0.105],
  [-1.74,0.676,15.953,0.27,0.29,0.396755,0.215861,1,0.105],
  [-2.66,1.026,15.573,0.27,0.29,0.396755,0.215861,1,0.105],
  [1.32,1.236,15.623,0.27,0.29,0.396755,0.215861,1,0.105],
  [1.74,0.676,15.953,0.27,0.29,0.396755,0.215861,1,0.105],
  [2.66,1.026,15.573,0.27,0.29,0.396755,0.215861,1,0.105]
];
// Dynamic atmosphere over the *baked* local light. No PointLights or decal
// pools, no second terrain shader and no duplicates of Blender ember meshes.
// This is intentionally 1–2 draw calls depending on graphics quality.
const phase=i=>((i+1)*2.399963)%6.283185;
const S=Math.sqrt(.60);
const tint=[.277,.337,.46];
const mistRows=Array.from({length:16},(_,i)=>{
 const side=i%2?1:-1;
 const x=side*(2.75+(i>>1)*2.12)*S;
 const z=(15.35-.44*Math.sin(x/S*.2)-.19*Math.sin(x/S*.5))*S;
 return [
  x,.12+.064*Math.cos(2.1*i),z+.48*Math.sin(2.5*i),
  1.48+(i%5)*.29,.13+(i%4)*.023,...tint,.031+(i%3)*.009,
 ];
});
function bucket(list, mist){
 const base=new T.PlaneGeometry(2,2);
 const geo=new T.InstancedBufferGeometry().copy(base);
 base.dispose();
 const anchor=[],size=[],radiance=[],alpha=[],phases=[];
 for(const [i,[x,y,z,w,h,r,g,b,a]] of list.entries()){
  anchor.push(x,y,z);size.push(w,h);radiance.push(r,g,b);alpha.push(a);phases.push(phase(i));
 }
 const buffer=(a,n)=>new T.InstancedBufferAttribute(new Float32Array(a),n);
 geo.setAttribute("aFxAnchor",buffer(anchor,3));
 geo.setAttribute("aFxSize",buffer(size,2));
 geo.setAttribute("aFxRadiance",buffer(radiance,3));
 geo.setAttribute("aFxAlpha",buffer(alpha,1));
 geo.setAttribute("aFxPhase",buffer(phases,1));
 geo.instanceCount=list.length;
 const uniforms={uTime:{value:0}};
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:true,
  blending:mist?T.NormalBlending:T.AdditiveBlending,
  uniforms,
  vertexShader:`
   uniform float uTime;
   attribute vec3 aFxAnchor, aFxRadiance;
   attribute vec2 aFxSize;
   attribute float aFxAlpha, aFxPhase;
   varying vec2 fxUV;
   varying vec4 fxPaint;
   varying float fxPhase, fxDepth;
   void main(){
    vec3 origin=aFxAnchor;
    float phase=aFxPhase;
    float s=sin(uTime*${mist?".29":"4.5"}+phase),c=cos(uTime*${mist?".18":"2.7"}+phase*1.53);
    ${mist?"origin.x+=.46*s;origin.y+=.027*c;origin.z+=.16*c;":""}
    vec4 mv=modelViewMatrix*vec4(origin,1.0);
    fxDepth=-mv.z;
    mv.xy+=position.xy*aFxSize*(1.+${mist?".086":".045"}*s);
    fxUV=position.xy;
    fxPaint=vec4(aFxRadiance,aFxAlpha*(.88+${mist?".12":".10"}*s+.05*c));
    fxPhase=phase;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform float uTime;
   varying vec2 fxUV;
   varying vec4 fxPaint;
   varying float fxPhase,fxDepth;
   void main(){
    vec2 q=fxUV;
    ${mist?"q.y+=.09*sin(q.x*6.+fxPhase+uTime*.32);q.x+=.035*sin(q.y*4.+uTime*.23);":""}
    float fall=1.-smoothstep(${mist?".0":".02"},1.,length(q));
    float air=1.-smoothstep(59.,102.,fxDepth);
    float fleck=${mist?".57+.43*sin(q.x*5.3+fxPhase)*(sin(q.y*4.3+fxPhase+uTime*.17)*.5+.5)":"1."};
    gl_FragColor=vec4(fxPaint.rgb,fxPaint.a*fall*fall*air*fleck);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const mesh=new T.Mesh(geo,material);
 mesh.frustumCulled=false;
 mesh.renderOrder=mist?3:4;
 return {mesh,uniforms,geometry:geo,material};
}

/** Attach under the dynamic world scene (not the cached terrain group).
 * Call update with the match renderer clock. It never touches game state.
 */
export function mountAmethystLighting(parent,{quality=1}={}){
 if(!parent?.add)throw new TypeError("Amethyst lighting needs a Three.js scene group");
 const group=new T.Group();
 group.name="Amethyst · authored ambience";
 const glows=bucket([...torches,...crystals],false), mist=bucket(mistRows,true);
 glows.mesh.name="Baked flame and crystal halos";
 mist.mesh.name="Low river mist";
 group.add(glows.mesh,mist.mesh);parent.add(group);
 let disposed=false;
 mist.mesh.visible=quality>0;
 return {
  group,
  update(time,currentQuality=quality){
   if(disposed)return;
   const t=Number.isFinite(time)?time:0;
   glows.uniforms.uTime.value=mist.uniforms.uTime.value=t;
   mist.mesh.visible=currentQuality>0;
  },
  setVisible(visible){group.visible=!!visible;},
  dispose(){
   if(disposed)return;
   disposed=true;
   group.removeFromParent();
   for(const m of [glows,mist]){m.geometry.dispose();m.material.dispose();}
   group.clear();
  }
 };
}
