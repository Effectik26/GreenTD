from pathlib import Path
def patch(file,*pairs):
 p=Path("app/public/"+file);s=p.read_text()
 for a,b in pairs:assert a in s,a;s=s.replace(a,b)
 p.write_text(s)
patch("scene.mjs",('import {terrainCache}',"import {composition} from './lighting.mjs';\nimport {terrainCache}"),('function paint(view, album)',"const post=composition(r,scene,cam);\nfunction paint(view, album)"),('    r.shadowMap.autoUpdate = true;\n    r.render(scene, cam);','''    r.shadowMap.autoUpdate = true;
    if(quality>=2&&!album&&gl.getExtension("EXT_color_buffer_float"))post(quality)
    else r.render(scene, cam);'''),('Math.min(1.75, Math.max(1.125, devicePixelRatio))','Math.min(1.4, Math.max(1, devicePixelRatio))'),('Math.min(2, Math.max(1.5, devicePixelRatio))','Math.min(1.75, Math.max(1.18, devicePixelRatio))'),('quality = j;','quality = j;'),('  r.setPixelRatio(', '  r.shadowMap.enabled=quality>0;\n  r.setPixelRatio('),('if (s && !baked) {','if (s && !baked) {'),('landscape(base);','landscape(base,quality);'),('0.031;', '0.031;'))
patch("world.mjs",('function landscape(group)', 'function landscape(group,quality)'),('woodlands(group,trees)','woodlands(group,trees,quality)'),('ring(0xaa793f, x, 0.36, z, 1.35, 1.35, 1.35','ring(0x986532, x, 0.36, z, 1.24, 1.24, 1.24'),('z - 0.16, 0.51, 0.54, 0.51','z - 0.098, 0.365, 0.37, 0.365'),('0xe1a153, x, 0.41, z + 0.133, 0.69, 0.084, 0.485','0xc79452, x, 0.41, z + 0.1, 0.52, 0.084, 0.353'),('z + 0.139, 0.091, 0.03, 0.21','z + 0.094, 0.074, 0.03, 0.167'),('0x14222d, x, 0.303','0x283030, x, 0.303'),('bevel(ink, x, 0.072','bevel(0x383937, x, 0.072'),('    drum(0x283e41','''    joint(x,.042,z,0,0,0,1,()=>radial(10,.819,.094,i=>{
     box([0x847c62,0x595d52,0x5a5b54][(id+i)%3],0,0,0,.481,.17,.159)
    }))
    drum(0x283e41'''),('group.add(waterSurface())','group.add(waterSurface(isPass))'))
patch("biome.mjs",("function canopy(pine)","function canopy(pine,res)"),("for(let i=0;i<10;i++){","for(let i=0;i<(res?10:6);i++){"),("for(let d of [-1,1])leaf","if(res)for(let d of [-1,1])leaf"),("i<24;i++","i<24;i+=res?1:3"),("woodlands(group,trees)","woodlands(group,trees,quality)"),("const units=trees.filter(o=>o.pine===pine)","""const cells=new Map()
 for(const t of trees)if(t.pine===pine){
 const id=Math.floor(t.x/13)*12+Math.floor(t.z/12)
 if(!cells.has(id))cells.set(id,[])
 cells.get(id).push(t)
 }
 const geom=canopy(pine,quality>=2),bark=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 for(const units of cells.values()){"""),("new T.InstancedMesh(canopy(pine),new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),units.length)","new T.InstancedMesh(geom,bark,units.length)"),("group.add(m)","group.add(m)\n }"))
patch("surfaces.mjs",("function waterSurface()","function waterSurface(pass)"),("clock: flowTime","clock: flowTime, pass:{value:pass}"),("uniform float clock;", "uniform float clock;uniform bool pass;"),(" float d=abs(p.y-river);",""" if(pass)river=6.66+.4*sin(.63*p.x)*min(1.,abs(p.x)/5.)+.67*pow(abs(sin(p.x*.25)),2.);
 float d=abs(p.y-river);"""),('gl_FragColor=vec4(old,1.);','''float glint=sin(48.*p.y+3.*p.x+12.*b+clock*1.67)*.5+.5;
 old+=vec3(.34,.74,.85)*pow(glint,12.)*smoothstep(.5,.73,a)*.56;
 old+=vec3(.2,.72,.69)*smoothstep(.46,.67,d+.1*a)*(1.-smoothstep(.69,.77,d))*(.18+.73*b);
 gl_FragColor=vec4(old,1.);
 #include <tonemapping_fragment>'''))

