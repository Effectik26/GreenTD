import * as T from "./three.js";
import { layouts } from "./data.mjs";
import { box, gem, glow, ring, joint, shine, PI, TAU, sin, cos } from "./forge.mjs";

export function abyssPortalSites(s) {
  const a=s?.abyss,field=layouts[s?.map];
  if(a?.status!=="active"||!field||!Array.isArray(a.eligible))return [];
  const out=[],seen=new Set();
  for(const seat of a.eligible){
    const gate=s.gates?.[seat], path=field.paths[gate];
    if(!Number.isInteger(seat)||seat<0||seat>=s.n||!path||seen.has(gate))continue;
    const [head,next]=path;
    seen.add(gate);
    out.push({seat,gate,x:head[0],z:head[1],yaw:Math.atan2(next[0]-head[0],next[1]-head[1])*(["pass","demo","south-study"].includes(s.map)?.84:1)});
  }
  return out;
}
const purple=[0xa941f1,0xbf52ff,0xe571ff], violet=0x7228ab, dark=0x26183f;
const settings=l=>Math.max(1,Math.min(3,l|0));
const shader=`
uniform float clock, charge;
varying vec2 uv0;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec2 p=uv0*2.-1.;
 float a=atan(p.y,p.x),rr=length(p);
 float edge=rr-.065*sin(a*7.+4.*rr-clock*1.6)-.031*cos(a*13.+clock*2.4);
 float hide=1.-smoothstep(.80,.99,edge);
 if(hide<.006)discard;
 float coil=.5+.5*sin(a*5.-rr*15.+clock*2.2+.48*sin(a*9.-clock*1.5));
 float ripple=.5+.5*sin(a*11.+rr*36.-clock*2.1);
 float rim=exp(-pow((edge-.792)*18.,2.));
 float dash=step(.55,cos(a*19.-clock*1.23))*exp(-pow((rr-.894)*54.,2.));
 float seal=exp(-pow((rr-.59)*42.,2.))*(.68+.32*cos(a*8.+clock*.92));
 vec3 ink=vec3(.015,.005,.035)+vec3(.08,.011,.161)*coil*(1.-rr*.65);
 ink+=vec3(.415,.058,1.10)*(rim*(.59+.41*ripple)+dash*.54+seal*.24)*(.72+.14*charge);
 ink+=vec3(.14,.018,.27)*pow(coil,5.)*(1.-rr*.66);
 gl_FragColor=vec4(ink,hide*(.88+.09*coil));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function createAbyssVisualStage(parent,onOpen=()=>{}) {
  const uniforms={clock:{value:0},charge:{value:1}};
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`
    varying vec2 uv0;
    void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}
  `,fragmentShader:shader});
  const veil=new T.InstancedMesh(new T.PlaneGeometry(2,2),material,4);
  veil.name="Abyss Gates · temporary vortex";
  veil.frustumCulled=false;veil.visible=false;veil.count=0;veil.renderOrder=2;
  parent.add(veil);
  const marker=new T.Object3D(), sounded=new Set();
  let sites=[],state,level=1,budget=0;
  return {
    reset(){sounded.clear();sites=[];state=undefined;budget=0;veil.visible=false;veil.count=0;},
    begin(s,t,quality){
      sites=abyssPortalSites(s);state=s?.abyss;level=settings(state?.level);
      budget=quality>0?44:20;
      uniforms.clock.value=t;uniforms.charge.value=level;
      veil.visible=sites.length>0;veil.count=Math.min(4,sites.length);
      for(let i=0;i<veil.count;i++){
        const p=sites[i];
        marker.position.set(p.x+.155*sin(p.yaw),1.49,p.z+.155*cos(p.yaw));marker.rotation.set(0,p.yaw,0);marker.scale.set(1.09,1.27,1);marker.updateMatrix();veil.setMatrixAt(i,marker.matrix);
      }
      veil.instanceMatrix.needsUpdate=true;
      if(sites.length&&!sounded.has(state.wave)){
        sounded.add(state.wave);
        onOpen(level);
      }
    },
    gates(t,quality){
      const c=purple[level-1];
      for(const p of sites){
        joint(p.x,0,p.z,p.yaw,0,0,1,()=>{
          glow(c,0,1.37,.12,2.45+level*.16);
          ring(shine+violet,0,1.47,.22,2.29,2.65,2.3,0,0,t*.47);
          ring(shine+c,0,1.47,.241,2.04,2.39,2.02,0,0,-t*.39);
          ring(dark,0,.14,.31,2.75,2.75,2.75,0,PI/2);
          ring(shine+violet,0,.18,.31,2.51,2.51,2.51,0,PI/2);
          for(const side of [-1,1])for(let j=0;j<3;j++){
            const x=side*(1.20+j*.23),y=.38+(2-j)*.265,z=.31+j*.19;
            gem(dark,x,y-.11,z,.37,.97-j*.16,.39,0,0,-side*(.19+j*.08));
            gem(j===0?shine+c:0x55317c,x-side*.043,y+.117,z+.058,.213,.54-j*.077,.19,0,0,-side*(.19+j*.08));
          }
          for(let j=0;j<(quality>0?13:7);j++){
            const a=(j*2.399+t*.84),r=.95+.19*sin(j*7.2+t*1.92);
            const y=.24+((t*.49+j*.296)%2.26);
            gem(shine+(j%3?c:0xf2beff),cos(a)*r,y,.28+sin(a)*.34,.056,.12+.033*sin(a),.055,0,.8,a);
          }
        });
      }
    },
    unit({u,x,y,z,scale,k,yaw,healthY,angle,t,authored=false}){
      if(!Number.isInteger(u.abyss)||u.abyss<1||u.abyss>3)return;
      const c=purple[u.abyss-1],boss=k>=9;
      // Small lozenge above the original health bar. Not a replacement for it.
      joint(x,healthY+.146*scale,z,0,-angle,0,1,()=>{
        gem(shine+0x221438,0,0,.025,.191,.204,.074,0,0,PI/4);
        gem(shine+c,0,0,.071,.104,.132,.044,0,0,PI/4);
        if (k===8 || boss) for (const d of [-1,1])
          gem(shine+(boss?0xf0b4ff:c),d*.138,boss?.04:0,.058,.071,boss?.114:.075,.038,0,0,PI/4);
      });
      if(budget--<=0)return;
      const r=(boss?.98:k===8?.77:k===3?.61:.53)*scale;
      ring(shine+violet,x,.125+.04*sin(t*3+u.id),z,r*2.2,r*2.2,r*2.2,0,PI/2,t*.7);
      const mid=k===3?.78:boss?1.63:1.29;
      const head=k===3?1.1:boss?2.31:1.71;
      if (!authored) joint(x,y,z,yaw,0,0,scale,()=>{
        for(const d of [-1,1]){
          gem(0x3b1959,d*.30,mid,-.09,.142,.348,.121,0,0,-d*.35);
          gem(shine+c,d*.316,mid+.047,-.032,.085,.242,.075,0,0,-d*.39);
          // Approximate face highlights only; original mesh, rig and animation stay intact.
          gem(shine+(u.abyss===3?0xffc3ff:0xe18cff),d*.096,head,.35,.043,.043,.04);
        }
        if(u.abyss>1)gem(shine+c,.01,mid+.29,-.21,.095,.237,.092,0,.31,.17);
      });
      for(let j=0;j<3;j++){
        const a=t*1.8+u.id*.618+j*TAU/3;
        box(shine+(j===0?c:violet),x+cos(a)*r,.183,z+sin(a)*r,.088*scale,.023,.035*scale,a);
      }
    }
  };
}
