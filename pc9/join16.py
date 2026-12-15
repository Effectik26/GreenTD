from cut16 import *
prepend('world','''import {guardian,standard,quarry,shaft,cornice} from "./masonry.mjs"
import {forged,inscription} from "./forge.mjs"
import {southWorks,quarter,reliquary,coreTurret,houseOfFortune,sanctum,breach,barricade} from "./citadel.mjs"''')
edit('world','import { spire, windows, pennant }','import { windows, pennant }')
edit('world','    shadow(0, 0.04, 0, 3.21);','    quarter(x,z,fine);\n    shadow(0, 0.04, 0, 3.21);')
edit('world','function bridge(x, z) {','''function bridge(x,z){
 for(const d of [-1,1]){
  for(const s of [-1,1]){
    shaft(x+d*1.025,.012,z+s*1.09,.438,.616,false)
    cornice(brass,x+d*1.025,.6,z+s*1.09,.492,.118,.514)
    gem(shine+0xffab42,x+d*1.025,.768,z+s*1.09,.145,.374,.125)
  }
  box(ink,x+d*1.027,.032,z,.236,.32,2.45)
  box(brass,x+d*1.025,.386,z,.074,.066,2.257)
 }''')
edit('world','function southGate() {','function southGate() {\n  southWorks(fine)')
edit('world','    pennant(0x6c1928, d * 9.45, 1.8, 4.43, 1.33, t);','    pennant(0x6c1928,d*9.53,4.28,4.33,.99,t);')
edit('world','for (const x of [1.79, 9.45]) {','for (const x of [1.79, 8.826]) {')
edit('world','function altar(f) {','''export function fortress(){
  joint(corePos[0],0,corePos[1],0,0,0,1,()=>forged(()=>altar(0)))
}
function altar(f) {''')
edit('world','    drum(stone, 0, 0.882','    reliquary(match.map,fine);\n    drum(stone, 0, 0.882')
span('world','      bevel(iron, 0, 0.26, 0, 1.35','    });\n  }\n  if (f < 0.7)','      coreTurret(match.map,fine)\n')
span('world','function gate(j) {','      for (let d of [-1, 1]) {','''function gateAngle(j){
  const [a,b]=paths[j]
  return Math.atan2(b[0]-a[0],b[1]-a[1])
}
function gate(j){
  const [x,z]=paths[j][0],i=match.gates.indexOf(j),c=lanes[i]??0x59482f
  joint(x,0,z,gateAngle(j),0,0,1,()=>{
      breach(c,i>=0,fine)
''')
edit('world','  seed = 7321;','  quarry();seed = 7321;')
edit('world','  ward(match, homes, edge, river);','  forged(()=>ward(match, homes, edge, river, fine));\n  houseOfFortune(...fields[match.map].ogre,fine)')
edit('world','    altar(f);','    if(s.phase==="lost")forged(()=>altar(f));\n    if(f<1.86)sanctum(t,radiance,impact);')
edit('world','    jewel(\n      f > 1.54 ? 0xff6122 : crystal,','    forged(()=>jewel(\n      shine+(f > 1.54 ? 0xff6122 : crystal),')
edit('world','      t * 0.61,\n    );','      t * 0.61,\n    ));')
edit('world','pennant(teal, d * 1.61, 2.72, -0.89, 0.91, t);','pennant(teal,d*1.61,isPass?4.19:3.56,-.89,.961,t);')
edit('world','const yaw = i < 2 && isPass ? 1.224 * (i ? -1 : 1) : 0;','const yaw=gateAngle(i);')
edit('world','      for (let j = 0; j < 3; j++) {\n        const p = (t * 0.57','      if(fine)inscription(lanes[who],0,1.205,-t*.217,0);\n      for (let j = 0; j < 3; j++) {\n        const p = (t * 0.57')
edit('world','        if (hp > 0) {','        if (hp > 0) {\n          forged(()=>barricade(hp,lanes[i]));')
edit('world','distance([x, z], corePos) < 2.84','distance([x, z], corePos) < (isPass?3.85:2.84)')
edit('world','import {guardian,standard,quarry,shaft,cornice}', 'import {quarry,shaft,cornice}')
prepend('ward','import {guardian,standard} from "./masonry.mjs"')
edit('ward','function ward(site, homes, edge, river)','function ward(site, homes, edge, river, fine)')
edit('ward','      sentinel(d * 2.86, 4.6, d);','      if (fine) guardian(d*2.86,4.6,d);else sentinel(d*2.86,4.6,d);')
edit('ward','      herald(d * 6.96, 1.58, 5.035, 1.23);','      warm(d*8.816,5.056,2.135);')
span('ward','      for (let j = 0; j < 3; j++) {\n        const x = d * (0.82','      for (const x of [2.87, 4.04])','')
edit('ward','herald(px, 2.89, -17.811, 1.25);','standard(px,2.89,-17.811,.793,1.547);')
span('ward','function herald(','function sentinel(','')
edit('forge','(g === diamond || g === ball)','(g === diamond || g === ball || vec.scale.y>2.65 && vec.scale.x>1)')
edit('scene','import { selectField, landscape, plots, objects, ambience }','import { fortress, selectField, landscape, plots, objects, ambience }')
edit('scene','    Number(detail) +','    s.map+":"+(s.phase==="lost")+":"+Number(detail) +')
edit('scene','  begin(masonry);','  begin(masonry);\n  if(s.phase!=="lost")fortress()')
edit('scene','    lastRadar = 0;','    lastRadar = 0;lastFootprint="";')
prepend('foundry','import {shaft,crest} from "./masonry.mjs";')
edit('foundry','  moulding(ink, 0, 0.12','  if(detail)shaft(0,.212,0,1.218,h*.976,false);\n  moulding(ink, 0, 0.12')
edit('foundry','  if (l > 3) {','  if(detail&&l>=3)crest(0,h*.49+.24,.617,.291,.435,c);\n  if (l > 3) {')
for f in ['package.json','DESKTOP.md','FINAL-SIEGE.md','GRAPHICS.md','public/index.html','public/front.mjs','public/app.mjs']:
 p=Path(f)
 s=p.read_text()
 s=s.replace('0.15.0','0.16.0').replace('ПК 0.15','ПК 0.16').replace('В версии 0.15 ','В версии 0.16 ')
 p.write_text(s)
