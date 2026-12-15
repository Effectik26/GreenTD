from pathlib import Path
def change(f,items):
 p=Path('public/'+f+'.mjs')
 s=p.read_text()
 for a,b in items:
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s)
change('forge',[('casting.source=scene;casting.steel=steel;casting.luminous=luminous;casting.glass=crystal;', 'casting.source=scene;'),(' || vec.scale.y>2.65 && vec.scale.x>1',''),('export const jewel = lathe(', 'const cutQuartz = '),('    [0, 0.5],\n  ],\n  6,\n);\nexport const leaf','    [0, 0.5],\n  ];\nexport const jewel = lathe(cutQuartz,6);\nexport const heart = lathe(cutQuartz,8,crystal);\nexport const leaf')])
change('citadel',[
 ('PI,TAU,sin,cos,ink,iron,wood,bark,shine,gold,brass,silver,ivory,joint,radial,box,bar,drum,bevel,taper,beam,gem,ring,rim,jewel,glow,shadow,forged,inscription,part,casting,lathe','PI,sin,cos,ink,iron,wood,rock,shine,gold,brass,joint,radial,box,bar,drum,taper,gem,ring,jewel,glow,shadow,forged,inscription'),('standard,quarry','standard'),
 ('const {tile,silk,h,light}','const {tile,silk,light}'),('const q=wide?2.62:1.59','const q=2.62'),
 ('function houseOfFortune(x,z,fine){','function houseOfFortune(x,z,fine,map){'),
 ('   shadow(0,.024,-1.27,6.16,3.25)','''   if(map!=="pass"){
    for(const d of sides){
     const u=d*(map==="valley"?1.34:1.1)
     bastion(u,-.75,.932,1.64,0x432744,.957,fine)
     standard(u,1.572,-.212,.386,.91,0x7b2181)
     crest(u,1.731,-.1,.524,.594,c)
    }
    return
   }
   shadow(0,.024,-1.27,6.16,3.25)'''),
 ('vault(0,1.05,-1.8,1.29,1.318,1.39)','vault(0xa899bb,0,1.05,-1.8,1.29,1.318,1.39)'),
 ('vault(0,.323,-.136,1.251,1.346,1.6)','vault(0x99a1b5,0,.323,-.136,1.251,1.346,1.6)'),
 ('   box(iron,0,.292,.986,1.117,.117,.49)\n  }','  }\n  box(iron,0,.292,.986,1.117,.117,.49)')])
change('world',[
 ('southWorks,quarter','outposts,watch,braziers,southWorks,quarter'),('  jewel,','  jewel,heart,'),
 ('forged(()=>jewel(\n      shine+', 'heart(\n      shine+'),('      t * 0.61,\n    ));','      t * 0.61,\n    );'),
 ('    Math.abs(z - river(x)) < 1.09 ||','    outposts[match.map].some(([u,v])=> Math.abs(x-u)<2.28 && Math.abs(z-v)<2.04) ||\n    Math.abs(z - river(x)) < 1.09 ||'),
 ('  houseOfFortune(...fields[match.map].ogre,fine)','  houseOfFortune(...fields[match.map].ogre,fine,match.map)\n  watch(match.map,fine)'),
 ('    for (let x of [1.79, 9.45]) {','    for (const [x,z] of braziers) {'),
 ('    for (const x of [1.79, 8.826]) {','    for (const [x,z] of braziers) {'),
 ('1.78, 4.6, 0.33','1.78, z, 0.33'),('1.72,\n        4.73,','1.72,\n        z+.13,'),('1.78, 4.66,','1.78, z+.06,'),
 ('return Math.atan2(b[0]-a[0],b[1]-a[1])','return Math.atan2(b[0]-a[0],b[1]-a[1])*.84')])
change('ward',[('import {guardian,standard}', 'import {braziers} from "./citadel.mjs"\nimport {guardian,standard}'),('for (const x of [1.79, 9.45]) warm(d * x, 4.6, 3.32);','for (const [x,z] of braziers) warm(d * x, z, 2.79);'),('      warm(d*8.816,5.056,2.135);','')])
change('masonry',[('   sh.vertexShader=sh.vertexShader.replace','   sh.vertexShader="varying vec2 clothUV;\\n"+sh.vertexShader.replace'),('    float a=1.-uv.y;', '    clothUV=uv; float a=1.-uv.y;'),('   sh.fragmentShader=sh.fragmentShader.replace("#include <color_fragment>"','   sh.fragmentShader="varying vec2 clothUV;\\n"+sh.fragmentShader.replace("#include <color_fragment>"'),('vMapUv.','clothUV.')])
