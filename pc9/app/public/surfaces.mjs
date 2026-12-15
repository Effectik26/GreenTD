import { illuminate, lightState, radiance } from "./dusk.mjs";
import { tile } from "./biome.mjs";
import * as T from "./three.js";
// Seamless multi-scale grain, sampled in model space so it travels with animated joints.
let seed = 566734;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function seamless() {
  const n = 256,
    field = new Float32Array(n * n),
    pixels = new Uint8Array(n * n * 4);
  for (let z of [4, 8, 16, 32, 64, 128, 256]) {
    const table = Float32Array.from({ length: z * z }, () => rand() - 0.5);
    let at = (x, y) => table[(y % z) * z + (x % z)];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let x = (i * z) / n,
          y = (j * z) / n,
          a = x | 0,
          b = y | 0,
          u = x - a,
          v = y - b;
        u *= u * (3 - 2 * u);
        v *= v * (3 - 2 * v);
        field[j * n + i] +=
          ((at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) +
            (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v) *
          0.29;
      }
  }
  for (let i = 0; i < n * n; i++) {
    pixels[i * 4] = Math.min(255, Math.max(0, 128 + field[i] * 255));
    pixels[i * 4 + 1] = 255 * rand();
    pixels[i * 4 + 2] = Math.min(255, Math.abs(field[i]) * 530);
    pixels[i * 4 + 3] = 255;
  }
  const map = new T.DataTexture(pixels, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
const grain = seamless();
export function enamel(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.quarry = { value: tile(3) };
    shader.uniforms.relief = { value: grain };
    shader.vertexShader =
      "varying vec3 loc;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nloc=position;",
      );
    shader.fragmentShader =
      "uniform sampler2D quarry,relief; varying vec3 loc;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 vec2 uvRock=vec2(loc.x+.65*loc.z, loc.y-.38*loc.z);
 vec3 speckle=texture2D(relief,uvRock*1.64).rgb;
 float patina=texture2D(relief,uvRock*.5).r;
 float brass=step(.38,diffuseColor.r)*step(diffuseColor.b*.95+.03,diffuseColor.g);
 float gloss=brass*(1.-smoothstep(.16,.38,diffuseColor.b));
 float shade=.82+.22*smoothstep(-.46,.36,loc.y)+.44*(speckle.r-.45)+.19*(speckle.g-.45)+.18*(patina-.44);
 vec3 weather=texture2D(quarry,uvRock*.74).rgb;
 float soot=smoothstep(-.43,.15,loc.y);
 diffuseColor.rgb*=max(.28,shade)*mix(.60,1.0,soot)*(.61+.38*gloss+weather*1.91);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.23,.57,.2))),.19);
 
 `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
 roughnessFactor=clamp(.8-gloss*.49+.24*(speckle.b-.4),.23,.91);
 `,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
 metalnessFactor=gloss*.47;
 `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 float edgeLight=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 outgoingLight+=edgeLight*(.016+.125*gloss)*vec3(.68,.89,1.)*(.18+speckle.r);
 #include <opaque_fragment>`,
        );
    illuminate(shader);
  };
}
export const flowTime = { value: 0 };
export function waterSurface(pass, landMap, field) {
  const material = new T.ShaderMaterial({
    uniforms: {
      grain: { value: grain },
      clock: flowTime,
      pass: { value: pass },
      terrainShape: {
        value: new T.Vector4(...(field.river ?? [0, 0, 0]), field.coast ?? 0),
      },
      sunCycle: lightState,
      valeLights: radiance,
      land: { value: landMap },
    },
    vertexShader: `varying vec2 p;void main(){
 p=position.xy*vec2(1.,-1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 varying vec2 p;
 uniform sampler2D grain,valeLights,land;
 uniform float clock;
 uniform bool pass; uniform vec4 terrainShape;
 uniform vec3 sunCycle;
 float n(vec2 u){return texture2D(grain,u).r;}
 float hash(float v){return fract(sin(v*78.173)*3748.74);}
 float cloud(vec2 u){return .54*n(u)+.31*n(u*2.1)+.15*n(u*5.33);}
 vec3 horizon(vec2 uv,float m){
 float dusk=sunCycle.x,night=sunCycle.y,red=sunCycle.z;
 vec3 lit=mix(vec3(.54,.44,.33),vec3(.98,.207,.061),dusk);
 lit=mix(lit,vec3(.3,.46,.82),night);
 lit=mix(lit,vec3(1.34,.095,.054),red);
 vec3 col=vec3(.012,.028,.059)+lit*(.16+.39*dusk+.14*red)*exp(-m*.146);
 float haze=cloud(uv*vec2(.048,.104)+vec2(clock*.002,0.));
 m/=1.+.32*red;
 float lunar=smoothstep(.971,1.012,m);
 col*=.43+haze;
 col+=lit*(.29*exp(-m*.57)+.28*exp(-m*.16));
 col+=lit*(1.-lunar)*(1.34+.68*n(uv*.8)+.31*cloud(uv*1.53));
 col=mix(col,vec3(.026,.037,.065),smoothstep(.51,.79,haze)*.86);
 float ridge=2.52+4.*(n(vec2(uv.x*.076,.67))-.45)+.54*sin(uv.x);
 col=mix(col,vec3(.025,.041,.073)+lit*.038,smoothstep(ridge-.13,ridge+.1,uv.y));
 float x=uv.x-.29,cell=floor(x/.66+.5),seed=hash(cell),cx=abs(fract(x/.66+.5)-.5);
 float peak=1.08+abs(cell)*.42-1.34*seed-.58*step(abs(cell),.1);
 float keep=max(step(peak,uv.y)*step(cx,.317),step(peak+cx*2.7-1.03,uv.y)*step(cx,.434));
 keep*=step(abs(x),2.84);
 keep=max(keep,step(1.09+.186*abs(x)+.36*seed,uv.y)*step(abs(x),2.52));
 float foot=.94+pow(abs(x)*.28,1.4)+.72*cloud(uv*.53);
 keep=max(keep,smoothstep(foot-.07,foot,uv.y));
 float arch=abs(fract(x*.398)-.5);
 float bridge=smoothstep(1.65,1.72,uv.y)*step(1.61,uv.y)*
 (1.-smoothstep(2.03,2.12,uv.y-4.*arch*arch))*smoothstep(-12.,-9.,x);
 bridge=max(bridge,step(.423,arch)*step(1.72,uv.y)*smoothstep(-12.,-9.,x));
 vec3 silhouette=vec3(.006,.009,.022);
 silhouette+=lit*.56*step(.88,hash(cell+floor(uv.y*5.)))*step(cx,.061)*step(peak+.27,uv.y);
 col=mix(col,silhouette,max(keep,bridge));
 float nearer=2.58+1.93*cloud(vec2(uv.x*.105,uv.y*.177))+.65*sin(.83*uv.x);
 col=mix(col,vec3(.009,.019,.034)+haze*.022,smoothstep(nearer-.11,nearer,uv.y));
 col+=vec3(.056,.091,.136)*(.57+.71*haze)*smoothstep(1.7,4.8,uv.y);
 return col;
 }
 void main(){
 float dusk=sunCycle.x,night=sunCycle.y,red=sunCycle.z;
 float river=terrainShape.x+terrainShape.y*cos(terrainShape.z*p.x);
 if(pass)river=6.66+.4*sin(.63*p.x)*min(1.,abs(p.x)/5.)+.67*pow(abs(sin(p.x*.25)),2.);
 vec2 dir=p/vec2(30.,24.6);
 float ph=atan(dir.y,dir.x);
 float edge=1.+.043*sin(ph*11.)+.024*sin(7.*ph)+.018*cos(19.*ph)+.011*cos(41.*ph);
 if(!pass)edge=1.005+.032*sin(ph*3.+terrainShape.w)+.018*sin(ph*13.+terrainShape.w)+.013*cos(ph*29.)+.035*pow(abs(sin(ph)),4.);
 float coast=(length(dir)-edge)*26.;
 float bank=p.y-river,d=abs(bank);
 float inRiver=1.-smoothstep(.66,1.04,d);
 float time=clock;
 vec2 u=vec2(p.x,bank)*vec2(.099,.65);
 float a=n(u+vec2(-time*.107,time*.019));
 float b=n(vec2(.27,.48)*p+vec2(-time*.131,.026*time)+a*.41);
 float c=n(vec2(.11,.42)*p+vec2(time*.051,.021*time));
 vec2 ripple=vec2(b-.5,c-.5);
 float dist=mix(coast,.79-d,inRiver);
 float swell=sin(11.*dist-time*2.7+7.*b+3.*c);
 float foam=(1.-smoothstep(.09,.92,dist+.31*swell))*(.17+.8*smoothstep(.47,.71,b))*(.27+abs(swell)*.73);
 float wake=pow(abs(sin(12.*p.y+11.*b+6.*c+time)),7.)*smoothstep(.51,.7,c);
 vec3 sea=mix(vec3(.002,.011,.029),vec3(.003,.12,.177),smoothstep(.24,.76,b*.66+a*.34)*(.46+inRiver*.54));
 sea+=vec3(.22,.58,.66)*(foam*.58+wake*.147);
 vec2 ref=p+ripple*vec2(.86,.44);
 ref.y-=mix(1.37,1.53+2.*bank,inRiver);
 vec2 shore=ref/64.+.5;
 vec4 trees=texture2D(land,vec2(shore.x,1.-shore.y));
 sea*=1.-trees.a*.36*smoothstep(.28,.61,b);
 vec3 light=texture2D(valeLights,shore).rgb;
 sea+=light*light*(.56+1.7*wake)*(.1+.9*b);
 float radius=length(p-vec2(27.6,-22.1));
 float mist=cloud(p*.05+vec2(.012*time,.004*time));
 vec3 moon=mix(vec3(.28,.45,.77),vec3(1.,.036,.018),red);
 sea+=moon*(.12+.6*dusk+.72*red)*exp(-abs(p.x-27.6+ripple.x*2.)*.7)*(.14+wake);
 sea+=vec3(.075,.107,.143)*smoothstep(.52,.75,mist)*smoothstep(.15,3.46,coast);
 float horizonMix=smoothstep(12.,19.,-p.y+mist*2.51);
 if(horizonMix>.001)sea=mix(sea,horizon(p-vec2(27.6,-22.1),radius),horizonMix);
 gl_FragColor=vec4(sea,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const sheet = new T.Mesh(new T.PlaneGeometry(196, 174), material);
  sheet.renderOrder = 4;
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = -0.27;
  sheet.userData.ocean = true;
  return sheet;
}
