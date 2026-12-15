from pathlib import Path
def get(f):return Path("app/public/"+f).read_text()
def save(f,s):Path("app/public/"+f).write_text(s)
p='cast.mjs';s=get(p).replace('if(!common)common=o.material','if(!common)common=o.material').replace('o.material.roughnessMap]', 'o.material.roughnessMap,o.material.emissiveMap]').replace('o.material.dispose();o.material=common','const glow=o.material.emissive;o.material.dispose();o.material=common.clone();o.material.emissive.copy(glow)').replace('}).catch(e=>console.error(id,e)))','}))')
s=s.replace("k<9&&(wide<1.65||q===0&&wide<3.1)","(wide<1.65||q===0&&wide<3.1)").replace('clip,rate=1)','clip,rate=1,phase=null)').replace(" a.timeScale=rate"," if(phase!==null) a.time=phase;\n a.timeScale=rate")
s=s.replace(" for(const k of list)await request(String(k))",""" for(const k of list)await Promise.all([request(String(k)),request(k+'b')])""")
save(p,s)
p='scene.mjs';s=get(p).replace("import { creature, kind","import { kind")
s=s.replace('preload([0,1,2,3,7,8,9]);','await preload(Array.from({length:16},(_,i)=>i));')
i=s.index('    if(!actor(u.id');j=s.index('    if (hit) glow',i)
s=s[:i]+'''    actor(u.id,k,x,y,z,angle,scale,mood,u.slow>0&&mood==='walk'?.62:1,mood==='attack'?u.attack:null)
''' +s[j:]
i=s.index('    if(actor(u.id');j=s.index('    return true;',i)
s=s[:i]+'''    actor(u.id,k,u.pos[0],.09+flyHeight(k)*(1-f)-Math.max(0,f-.7)*1.44,u.pos[1],yaw(u),size[k],'death')
''' +s[j:]
i=s.index("    else if(!actor('book'");j=s.index('  });\n  let c = stand',i)
s=s[:i]+"""    else actor('book',j,0,.026+flyHeight(j),0,spin+.187+.219*sin(time*.6),1,flyHeight(j)?'fly':time%8>6?'cast':'idle')
""" +s[j:]
s=s.replace('if (f.k === 1 || f.k == null || f.k === 2)','''if(f.k===1){
 for(let j=0;j<11;j++){
  const ang=j*2.399,d=(.38+j%4*.15)*a,v=Math.sin(a*PI)*(.36+(j%3)*.28)
  const xx=x+Math.sin(ang)*d,zz=z+Math.cos(ang)*d
  fang(shine+(j%3?0xff6820:0xffdb65),[xx,.14+v,zz],[xx+.12*sin(ang),.13+v+.54*(1-a),zz+.13*cos(ang)],.18*(1-a))
  if(j%2===0)rock(0x483339,xx,.25+v+a*.85,zz,.24*(1-a),.32*(1-a),.23*(1-a),ang)
 }
} else if(f.k===3 || f.k===4){
 for(let j=0;j<4;j++){
 const ang=j*1.57+5*a
 const c=shine+(f.k===3?0xd9c3ff:0xb0fc44)
 beam(c,[x,.2,z],[x+.39*cos(ang),.19+a*.69,z+.39*sin(ang)],.041*(1-a))
 gem(c,x+.39*cos(ang),.17+a*.72,z+.39*sin(ang),.09*(1-a),.15*(1-a),.07)
 }
} else if([0,5,6].includes(f.k)){
 for(let j=0;j<5;j++){
 const ang=j*2.4
 beam(shine+0xffcf7b,[x+.43*a*sin(ang),.35+a*.41,z+.46*a*cos(ang)],[x+.69*a*sin(ang),.36+a*.62,z+.7*a*cos(ang)],.042*(1-a))
 }
}
if (f.k === 1 || f.k == null || f.k === 2)''').replace('4.62 : 2.12','3.45 : 1.51')
s=s.replace('const draw = () => joint(x, 0.269','''if(o.k===7)for(let l=0;l<3;l++){
 const a=t*1.16+l*2.094,color=auras[o.aura].color
 let p=[x+.71*sin(a),.7,z+.71*cos(a)]
 for(let j=1;j<=6;j++){
 const u=a-j*.256, next=[x+.74*sin(u),.7+j*.104+.16*sin(t*3+u),z+.74*cos(u)]
 beam(shine+color,p,next,.029-j*.002);p=next
 }
}
const draw = () => joint(x, 0.269''')
save(p,s)
p="creatures.mjs";s=get(p)
s=s[s.index('export const bosses'):s.index('const black')]+'const aqua=0x27eacc,flame=0xff5d16;\n'+s[s.index('export const auraColors'):s.index('function crown')]
save(p,s)
p="ogre.mjs";s=get(p)
s="import {actor} from './cast.mjs';\n"+s[:s.index("function dealer")]+s[s.index("export function ogre"):]
s=s.replace("    joint(0, 0.134, -0.63, 0, 0, 0, 1, () => dealer(t, sin(f * PI)));","""    actor('dealer',15,x,.185,z-.63,.11*sin(t),1.495,f>0?'cast':'idle')
    radial(14,1.61,.157,(j)=>{
     gem(j%2?gold:shine+crystal,0,0,0,.116,.045,.25)
     box(brass,0,0,.138,.183,.029,.028)
    })""")
save(p,s)
p="world.mjs";s=get(p)
s=s.replace('    altar(f);','''    altar(f);
    if(f<2.25){
     const fade=Math.min(1,(2.25-f)*1.69)
     radial(10,1.68,.481,j=>{
       bevel(ink,0,.242,0,.334,.527,.381)
       bar(brass,[0,.014,.027],[0,.863,-.23],.171,.192)
       gem(gold,0,.473,.097,.177,.31,.097)
       gem(shine+radiance,0,.483,.134,.08,.195,.082)
     },PI/10)
     radial(6,1.23,2.25,j=>{
       const y=.46*sin(t*1.9+j*2.09)
       jewel(brass,0,y,0,.229,.67*fade,.231)
       gem(shine+radiance,0,y,.09,.153,.42*fade,.1)
       fang(gold,[0,y-.31,0],[0,y-.48,.012],.09)
     },t*.404)
     for(const d of [-1,1]){
       joint(d*1.135,1.31,-1.33,0,0,0,fade,()=>{
        bar(brass,[0,0,0],[0,1.95,0],.118)
        for(let n=0;n<5;n++){
         box(n===2?gold:teal,0,1.82-n*.239,.059+.074*sin(t*2+n*.75),.528,.257,.042)
        }
        fang(gold,[0,1.95,0],[0,2.48,0],.25)
       })
     }
    }''')
s=s.replace('    if (\n      j < 1520 &&','''    if(j<45 && Math.hypot(x,z)>14 && clear(x,z-h) && clear(x+.7,z)){
      joint(x,0,z,rand()*TAU,0,.09*rand(),.94,()=>{
       bevel(iron,0,.146,0,.931,.294,.931)
       for(let i=0;i<3;i++)drum([0x686d61,0x878474,0x556348][i],0,.31+i*h*.217,0,.72-i*.077,.24*h,.71-i*.076,.21*i)
       rock(0x748252,0,.43+h*.52,0,.64,.23,.623)
       bar(brass,[-.287,.45,.225],[.239,.421,.228],.037)
      })
    }else if (
      j < 1520 &&''')
save(p,s)
save('index.html',get('index.html').replace('Final Siege · ПК 0.8','Graphics Remaster · ПК 0.9').replace('</head>','<link rel="stylesheet" href="/regalia.css" />\n  </head>'))
save('app.mjs',get('app.mjs').replace('FINAL SIEGE　 /　 Последняя осада','GRAPHICS REMASTER　 /　 Изумрудный рубеж').replace('ПК 0.8','ПК 0.9').replace('ПК　 ·　 0.8','ПК　 ·　 0.9'))
p=Path('app/package.json');p.write_text(p.read_text().replace("0.8.0","0.9.0"))

