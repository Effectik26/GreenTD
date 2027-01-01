// Heart deterioration is presentation only. The host's real HP remains
// authoritative. Healing reverses the effect, and the existing loss finale
// is not replaced.
import * as T from "./three.js";
export const heartStress={value:0}, marketProgress={value:1};
const cap=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=cap(x);return x*x*(3-2*x)};
export const stressFor=(s)=>!s||s.phase==="lost"||s.phase==="won"?0:smooth((.66-(s.hp/Math.max(s.maxHp,1)))/.56);
export function createHeartCoreStress(clock){
 const root=new T.Group();root.name="Heart V9 · unstable throne";root.visible=false;
 const points=[],seeds=[],sizes=[];
 for(let i=0;i<144;i++){const a=i*2.399963,r=.32+1.05*((i*.6180339)%1);points.push(Math.cos(a)*r,2.05+((i*.391)%1)*2.95,-.59+Math.sin(a)*r);seeds.push((i*.47391)%1);sizes.push(.6+((i*.283)%1)*1.1)}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(points,3));g.setAttribute("seed",new T.Float32BufferAttribute(seeds,1));g.setAttribute("size",new T.Float32BufferAttribute(sizes,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
 uniforms:{clock,stress:heartStress},vertexShader:`
 uniform float clock;uniform float stress;attribute float seed;attribute float size;varying float glow;
 void main(){float life=fract(seed*8.7+clock*(.30+seed*.29));float a=seed*6.283185+clock*.41;
 vec3 p=position;float radius=.15+life*.81;
 p.x+=cos(a)*radius;p.z+=sin(a)*radius;p.y+=life*1.45;
 glow=stress*smoothstep(.05,.23,life)*(1.-smoothstep(.56,1.,life))*(.35+seed*.65);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=(2.+4.*stress)*size;}
 `,fragmentShader:`varying float glow;void main(){float r=length((gl_PointCoord-.5)*2.);float a=pow(max(0.,1.-r),2.);gl_FragColor=vec4(1.,.19,.46,a*glow);
 #include <colorspace_fragment>
 }`});
 const embers=new T.Points(g,m);embers.name="Cracked Heart · escaping arcane embers";embers.renderOrder=4;embers.frustumCulled=false;root.add(embers);
 const lamp=new T.PointLight(0xdd296b,0,7,2);lamp.position.set(0,3.2,-.54);lamp.castShadow=false;root.add(lamp);
 let last=null,current=0;
 function update(t,s,active,quality=2,soft=false){
  if(!active||!s){root.visible=false;embers.visible=false;lamp.intensity=0;heartStress.value=0;current=0;last=null;return 0}
  const target=stressFor(s),dt=last===null||t<last?1:Math.min(.25,t-last);last=t;
  current+=(target-current)*(1-Math.exp(-dt*4));if(s.phase==="lost"||s.phase==="won")current=0;
  heartStress.value=current;
  // Keep the light in the renderer's light list while this map is active:
  // switching the entire group on at 66% HP caused a global PBR shader variant
  // change. Only the particles and the intensity should follow damage.
  root.visible=true;embers.visible=current>.014;
  const q=soft?Math.min(quality,1):quality;g.setDrawRange(0,[24,60,100,144][q]);
  lamp.visible=q>0&&!soft;lamp.intensity=embers.visible?current*(1.0+.32*Math.sin(t*3.0)+.13*Math.sin(t*5.4)):0;
  root.userData.stress={target,current,particles:g.drawRange.count};
  return current;
 }
 return {root,update};
}
