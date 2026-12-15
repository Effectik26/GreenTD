from pathlib import Path
pub=Path("app/public")
def edit(n,*pairs):
 s=Path('verify/Vale/resources/app/public/'+n).read_text()
 for a,b in pairs:
  assert a in s,(a,n)
  s=s.replace(a,b)
 (pub/n).write_text(s)
edit("world.mjs",("let trees = [];",'import {ward,living} from "./ward.mjs";\nlet trees=[],fine=true;'),('  group.add(m);','  group.add(m);return tex;'),("  turf(group);","  const groundMap=turf(group);fine=quality>0;"),("  group.add(waterSurface(isPass));","  ward(match,homes,edge,river);group.add(waterSurface(isPass,groundMap));"),('  flowTime.value = t;','  flowTime.value = t;living(t,fields[s.map],fine);'),
 ('0x315c64 : 0x94543a','0x293747 : 0x393345'),('0xd4bf90','0x796455'),
 ('    box(bark, 0, 0.79','''    for(let side of [-1,1]){
     for(let row=0;row<5;row++)for(let slot=0;slot<7;slot++){
       const a=slot*.304-.923+(row%2)*.065
       box((slot+row)%3?roof:roof+0x100c08,side*(1.205-row*.28),1.456+row*.218,a,.411,.063,.29,0,0,-side*.67)
     }
     bar(brass,[side*1.443,1.22,1.162],[0,2.405,1.162],.043)
     bar(bark,[side*1.026,1.316,.902],[side*.26,.273,.902],.05)
     box(wood,side*.716,.839,.952,.413,.044,.039)
    }
    gem(shine+0xff9625,0,1.71,.931,.294,.406,.131)
    box(bark, 0, 0.79'''),
 ('0xb6a789','0x666472'),('green = 0x008568','green = 0x007a87'),
 ('0xe57823, 0xdb4828, 0xf2a531','0xb85025, 0xa0211e, 0xc07c35'),('0x167060, 0x45773c, 0x224e42, 0x3e8462, 0x267b65','0x254141, 0x445034, 0x273d38, 0x37523d, 0x31494c'),('0x8dab36, 0x64882c, 0x889e37, 0x61a547','0x778237, 0x576832, 0x8d7234, 0x525d31'),('autumn = (x > 2 && z < 0) || rand() < 0.062','autumn = ((x > 2 && z < 0) || rand() < 0.115) && sin(x*.93+z*.84)<.29'),
 ('0x235e85 : 0x9c4224','0x1e394f : 0x681c2e'),('0x867e71 : 0xb0a28a','0x44454a : 0x777476'),('0x807762 : 0x958d7c','0x474951 : 0x676266'),('0xa9a18d','0x656571'),('spire(tint, 0, 2.53, 0, 0.91, 0, false);','bevel(iron,0,2.46,0,1.32,.24,1.32);'),('    pennant(d === -1 ? 0x36c6ff : 0xff9e33, d * 2.86, 3.43, 4.6, 1.03, t);','    pennant(0x6c1928,d*9.45,1.8,4.43,1.33,t);'),
 ('0x754531 : 0x996544','0x655544 : 0x74675a'),
 ('0x383937, x, 0.072','0x23212a, x, 0.072'),('0x646962, x, 0.158','0x4c4542, x, 0.158'),('0x847c62, 0x595d52, 0x5a5b54','0x6c6152, 0x49444c, 0x454049'),('0x283e41','0x27303b'),('0x405051','0x463c29'),('0x3c4849','0x926e40'),('ring(brass, x, 0.243','ring(0xc5984b, x, 0.249'),('0x16e891','0x18cee7'),('0x00ef93','0x00ddff'),('0x00dc91','0x00b1cc'),('0xafffd7','0xaff4ff'),
 ('      rim(ink, 0, 1.007','''      for(let d of [-1,1]){
        bar(iron,[d*1.71,0,.291],[d*1.19,1.717,.16],.297,.413)
        fang(brass,[d*1.21,1.29,.19],[d*1.68,2.836,.111],.194)
        for(let i=0;i<4;i++)box(brass,d*1.21,.286+i*.351,.369,.461,.052,.082)
      }
      for(let j=0;j<13;j++){
       const a=(j-6)*.242
       gem(gold,1.38*sin(a),1+1.39*cos(a),.12,.13,.236,.134,0,0,-a)
      }
      rim(ink, 0, 1.007'''),
 ('    glow(lanes[who], x, 1, z, 3.48);','''    glow(lanes[who], x, 1, z, 2.78);
    const yaw=i<2&&isPass?1.224*(i?-1:1):0
    joint(x,1,z,yaw,0,0,1,()=>{
     for(let j=0;j<3;j++){
      const p=(t*.57+j/3)%1,sz=1.97*(1-p*.91)
      ring(shine+lanes[who],0,0,.036+p*.21,sz,sz,sz,0,0,t)
      glow(lanes[who],0,0,.025,sz*1.24)
     }
    })'''))
p=pub/'forge.mjs'
p.write_text(p.read_text()+"""
const fume=new T.MeshBasicMaterial({map:texture([[0,"#aec1d066"],[.33,"#9daaba34"],[1,"#58566b00"]]),transparent:true,side:T.DoubleSide,depthWrite:false})
export function smoke(x,y,z,w,age,t){
 vec.position.set(x,y,z);vec.rotation.set(-.68,0,t*.39+age);vec.scale.set(w*(1-age*.76),w*(1-age*.56),1)
 put(plane,0x91929a,fume)
}
""")
p=pub/'scene.mjs';p.write_text(p.read_text().replace("document.body.classList.toggle(\"panorama\")","document.documentElement.classList.toggle('panorama')").replace('document.body.classList.remove("panorama")',"document.documentElement.classList.remove('panorama')"))
edit("index.html",("Graphics Remaster · ПК 0.9","Багровая луна · ПК 0.10"),('</head>','<link rel="stylesheet" href="/blood.css" /></head>'))
edit('app.mjs',('GRAPHICS REMASTER','БАГРОВАЯ ЛУНА'),('ПК 0.9','ПК 0.10'),('ПК　 ·　 0.9','ПК　 ·　 0.10'))

