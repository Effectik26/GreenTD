from edit15 import *
for name in ('scene','eclipse','lighting','dusk','foundry','towers'):prepend('public/'+name+'.mjs','import {visual} from "./tuning.mjs";')
pub('lighting','max(a-.69,0.)*.073','max(a-${visual.bloomThreshold.toFixed(4)},0.)*${visual.bloom.toFixed(4)}')
pub('scene','Exposure = 0.83','Exposure = visual.exposure')
for i in range(2):pub('scene','zoom>=1.45','zoom>=visual.closeZoom')
pub('scene','(k===3||k===11?.74:.85)*Math.sqrt(mass)+(heavy?.35:0)','(k===3||k===11?visual.beastFall:visual.fall)*Math.sqrt(mass)+(heavy?visual.heavyExtra:0)')
pub('scene','heavy?.82:.49,hold=heavy?.36:.2','heavy?visual.heavyFade:visual.fade,hold=heavy?visual.heavySettle:visual.settle')
pub('eclipse','smooth(u, 0.765, 0.998)','smooth(u, visual.wardenFadeStart, 0.998)')
pub('dusk','1.51 - 0.30','visual.sun - 0.30')
pub('dusk','58.9-3.6*R','58.9-visual.bloodFog*R')
pub('foundry','k===1?.57:.39','k===1?visual.mortarBurst:visual.burst')
pub('towers','k===1?.37:.23','k===1?visual.mortarRecoil:visual.recoil')
pub('towers','    c = auras[o.aura]?.color || towers[k][6],','    c = k===7?auras[o.aura||0].color:towers[k][6],')
pub('towers','    c = auras[o.aura]?.color || towers[k][6],','    c = k===7?auras[o.aura||0].color:towers[k][6],')
pub('foundry','gem(shine+c,0,H*.52,.335','gem(shine+c,0,H*.52,.27')
pub('foundry','gem(shine+c,0,H*.79,.267','gem(shine+c,0,H*.79,.244')
pub('foundry','  const H=h+(k===8?.58:.79)','  const H=h+(k===8?.58:.79)')
pub('forge','const seal=new','''// Enamelled ice, luminous quartz and cut gemstones. The glow follows
// the facet normals instead of washing the whole stone out to a solid disc.
const crystal=new T.MeshStandardMaterial({roughness:.23,metalness:.29,envMapIntensity:2.7,flatShading:true})
crystal.onBeforeCompile=(sh)=>{
 sh.vertexShader="varying vec3 vein;\\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\\n vein=position;")
 sh.fragmentShader="varying vec3 vein;\\n"+sh.fragmentShader.replace("#include <opaque_fragment>",`
 float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
 float fault=abs(fract(dot(vein,vec3(2.73,1.4,2.05))+.095*sin(vein.y*20.+vein.x*11.))-.5);
 float spark=1.-smoothstep(.0,.021+fwidth(fault)*.4,fault);
 vec3 jewel=pow(diffuseColor.rgb,vec3(1.6));
 outgoingLight=outgoingLight*(.20+.35*smoothstep(-.5,.5,vein.y))+jewel*(.32+.84*fres+.26*spark)+vec3(.34,.56,.68)*(fres+.18*spark);
 #include <opaque_fragment>`)
}
const seal=new''')
pub('forge','  if(workshop&&mat===stone','''  if(workshop && ((mat===luminous && vec.scale.x>=.275 && (g===diamond||g===ball))||c===0x69dfff||c===0xa6faff||c===0x327cc0))mat=crystal
  if(workshop&&mat===stone''')
pub('forge','p.mat===steel;','p.mat===steel||p.mat===crystal;')
pub('towers','orb(shine + 0xc990ff, 0, 1.37, 0, 0.52);','jewel(shine + 0xba73ff, 0, 1.37, 0, .57,.78,.57,t*.45);')
pub('towers','  orb(0x443356, 0, 0.44, 0, 1.21, 1, 1.21);','  bevel(0x443356, 0, 0.39, 0, 1.21, .76, 1.21);')
pub('towers','    if (k === 4) joint','    if (k === 4) joint')
pub('surfaces','float lunar=smoothstep(.971,1.012,m);','''m/=1.+.32*red;
 float lunar=smoothstep(.971,1.012,m);''')
pub('surfaces','(1.9+.47*n(uv*.8))','(1.34+.68*n(uv*.8)+.31*cloud(uv*1.53))')
pub('sky-ui','import {skyTime','import {count} from "./waves.mjs"\nimport {skyTime')
pub('sky-ui',"blood?1:1-left/duration","blood?Math.max(0,1-((s.left||0)*s.n+s.units.length)/(s.n*count(s.w,s.n))):1-left/duration")
pub('sky-ui',"Штрафы действуют до конца волны.","Полоса показывает прогресс волны.<br>Штрафы действуют до конца боя.")
pub('app',' (room ? gatesCard(room, i) : "")',' gatesCard(room,i)')
