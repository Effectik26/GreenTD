from pathlib import Path
p=Path("app/public/world.mjs")
s="import {ground,woodlands} from './biome.mjs';\nlet trees=[];\n"+p.read_text()
s=s[:s.index("  let m = new T.Mesh(")]+"  let m = ground(tex,roads,plots,isPass,clear);\n"+s[s.index("  m.rotation.x = -PI / 2;"):]
s=s[:s.index('const branches = lathe(')]+'''function tree(x,z,h){
 const pine=rand()<.66,autumn=(x>2&&z<0)||rand()<.062
 const c=autumn?pick([0xe57823,0xdb4828,0xf2a531]):pine?pick([0x167060,0x45773c,0x224e42,0x3e8462,0x267b65]):pick([0x8dab36,0x64882c,0x889e37,0x61a547])
 trees.push({x,z,h:h*1.073,pine,yaw:rand()*6.28,c})
 taper(bark,x,h*.59,z,h*.147,h*1.2,h*.152)
}
'''+s[s.index('function bridge('):]
s=s.replace('  turf(group);','  trees=[];turf(group);woodlands(group,trees);')
p.write_text(s)
p=Path("app/public/scene.mjs")
s="import {terrainCache} from './biome.mjs';\n"+p.read_text()
s=s.replace('loadSky(scene,','terrainCache(()=>{prevView=""});loadSky(scene,').replace('!o.isInstancedMesh)', '!o.isInstancedMesh||o.userData.forest)').replace('          base.remove(o);','          base.remove(o); if(o.userData.forest)o.dispose();')
s=s.replace('T.AgXToneMapping','T.ACESFilmicToneMapping').replace('Exposure=1.37','Exposure=1.035')
p.write_text(s)

