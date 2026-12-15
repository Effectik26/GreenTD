from pathlib import Path
def read(n):return Path('verify/Vale/resources/app/public/'+n).read_text()
def put(n,s):Path('app/public/'+n).write_text(s)
def mod(n,*pairs):
 s=read(n)
 for a,b in pairs:
  assert a in s,(n,a)
  s=s.replace(a,b)
 put(n,s)
name="surfaces.mjs"
s=read(name).split('export function waterSurface')[0].split('export const flowTime')[0]
s="import {illuminate,lightState,radiance} from './dusk.mjs';\nimport {tile} from './biome.mjs';\n"+s.replace('shader.uniforms.relief =','shader.uniforms.quarry={value:tile(3)};\n    shader.uniforms.relief =').replace('uniform sampler2D relief;', 'uniform sampler2D quarry,relief;').replace('diffuseColor.rgb*=max(.42,shade);','''vec3 weather=texture2D(quarry,uvRock*.74).rgb;
 float soot=smoothstep(-.43,.15,loc.y);
 diffuseColor.rgb*=max(.28,shade)*mix(.60,1.0,soot)*(.61+.38*gloss+weather*1.91);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.23,.57,.2))),.19);
 ''').replace('gloss*.22','gloss*.47').replace('(.07+.18*gloss)','(.016+.125*gloss)').replace('  };\n}', '   illuminate(shader);\n  };\n}')
put(name,s+Path('water.txt').read_text())
mod('biome.mjs',('const sources =','import {illuminate} from "./dusk.mjs";\nconst sources ='),('color = [],','color = [], texcoords=[],'),
 ('const value = br * t;', 'texcoords.push(.5+q*.5,p); const value = br*t;'),
 ('  geom.computeVertexNormals();','  geom.setAttribute("uv",new T.Float32BufferAttribute(texcoords,2));geom.computeVertexNormals();'),
 ('    for (const units of cells.values())','''    bark.map=bough(pine);bark.alphaTest=.35
    bark.onBeforeCompile=shader=>illuminate(shader,true)
    for (const units of cells.values())'''),
 ('  };\n  mat.addEventListener','    illuminate(s)\n  };\n  mat.addEventListener'),
 ('diffuseColor=vec4(mix(margin*aoG,mix(cobble,biome.rgb*.67,.18)*bed,mixRoad),biome.a);','''float gval=dot(margin,vec3(.31,.46,.23));
 margin=mix(margin,vec3(gval*.8,gval*.81,gval*.86),.38)*vec3(.57,.405,.548);
 cobble*=vec3(.86,.79,.78);
 vec3 roadstone=mix(cobble,biome.rgb*.54,.15)*bed;
 float rim=smoothstep(.45,.6,verge)*(1.-smoothstep(.61,.8,verge));
 diffuseColor=vec4(mix(margin*aoG,roadstone,mixRoad)+rim*vec3(.116,.065,.032),biome.a);'''))
b=Path('app/public/biome.mjs')
b.write_text(b.read_text()+'''
// One cutout per species for the instanced sprays of leaves.
function bough(pine){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 let seed=331;const rng=()=> (seed=seed*16807%2147483647)/2147483647
 const g=canvas.getContext('2d')
 g.fillStyle='#81765d';g.fillRect(61,5,6,123)
 for(let j=0;j<40;j++){
 const f=j/41,y=f*123,w=(1-Math.abs(f-.5)*1.67)*55
 for(let d of [-1,1]){
 const p=64+d*w*(.6+.59*rng()),h=y-19*rng()
 const val=Math.round(107+94*rng()+47*f)
 g.strokeStyle=g.fillStyle='rgb('+val+','+val+','+(val-11)+')'
 g.lineWidth=2;g.beginPath();g.moveTo(64,y+4);g.lineTo(p,h);g.stroke()
 for(let i=0;i<6;i++){
 const u=i/6;g.beginPath()
 g.ellipse(p*(1-u)+64*u,h*(1-u)+y*u, pine?2:4,pine?9:6,d*(.4+rng()),0,Math.PI*2);g.fill()
 }
 }
 }
 const tex=new T.CanvasTexture(canvas);tex.flipY=false;return tex
}
''')
mod('scene.mjs',('import { composition', 'import {daylight,lightState} from "./dusk.mjs";\nimport { composition'),('Exposure = 1.035','Exposure = .92'),
 ('0x568895, 60.5, 88','0x273348, 58.9, 88'),
 ('    scene.fog = book ? null : mist;', '''    const skyKey=daylight(book?null:s,scene,sun,back,hemi,mist,quality)
    if(!book)document.body.style.setProperty("--redMoon",lightState.value.z.toFixed(2))
    scene.fog = book ? null : mist;'''),
 ('    paint(view, book);','    paint(view+(soft&&!book?skyKey:""), book);'),
 ('  if (view !== prevView) {','  if (view !== prevStatic) {\n    prevStatic=view;'),
 ('function paint(view, album) {','let prevStatic;\nfunction paint(view, album) {'),
 ('  if (view !== prevStatic) {','  if (!prevView || view !== prevStatic) {'),
 ('  function frame(ms) {','''  addEventListener("keydown",e=>{
    if(e.code==="F9"&&!e.repeat&&state().s&&!document.querySelector("dialog[open]"))document.body.classList.toggle("panorama")
  })
  function frame(ms) {'''),
 ('    resetOverlays();','    document.body.classList.remove("panorama");resetOverlays();'))
mod('forge.mjs',('0xc88432','0xa76733'),('0xffcd62','0xe8b267'),('0x8e4b27','0x693c28'),('const luminous = new T.MeshBasicMaterial();','''const luminous = new T.MeshBasicMaterial({color:new T.Color(1.35,1.18,1.18)});
'''))
mod('cast.mjs',('const loader =','import {illuminate} from "./dusk.mjs";\nconst loader ='),('        });\n        meshes.set','''          o.material.onBeforeCompile=shader=>illuminate(shader)
        });
        meshes.set'''),('  p.root.rotation.y = angle;', '''  if(p.facing==null || key==='book')p.facing=angle
  p.facing+=Math.atan2(Math.sin(angle-p.facing),Math.cos(angle-p.facing))*(1-Math.exp(-14*delta))
  p.root.rotation.y=p.facing;'''),('    p.anim = null;', '    p.anim = null;p.facing=null;'),('0.122','0.158'))

