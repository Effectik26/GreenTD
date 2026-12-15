exec(open('../systems17.py').read().split("edit('crystals'")[0])
edit('scene',('import { visual }','import {sphinx} from "./aurum.mjs";\nimport { visual }'),('    if (u.boss === 6) {\n      warden(','''    if (k===16){
      joint(x,y,z,angle,0,0,scale,()=>sphinx(t,u.d, swinging?Math.min(1,(u.attack+alpha*blendTime)/.65):0,hit,0,quality>0&&zoom>1.38))
    }else if (u.boss === 6) {
      warden('''),('    actor(u.id, k, x, y, z, angle, mass, "death", 0, motion, opacity);','''    if(k===16){
      const sink=1-.99*(1-opacity)
      joint(x,y,z,angle,0,0,mass*sink,()=>sphinx(t,0,0,0,f,quality>0&&zoom>1.38))
    }else actor(u.id, k, x, y, z, angle, mass, "death", 0, motion, opacity);'''),('j = tab === 2 ? k + 9 : k,','j = tab === 2 ? k===6?16:k + 9 : k,'),(': j === 3\n      ? 1.46',': j===16?1.73:j === 3\n      ? 1.46'),('    if (stand) tower({ k, l, branch: l > 2 ? 1 : 0 }, time, true);','    if(j===16)sphinx(time,0,time%7>6?time%7-6:0);\n    else if (stand) tower({ k, l, branch: l > 2 ? 1 : 0 }, time, true);'),('  canvas.onpointercancel =','  canvas.onpointerleave=()=>{hover=-1};\n  canvas.onpointercancel ='))
for f in ['DESKTOP.md','GRAPHICS.md','FINAL-SIEGE.md','public/front.mjs','public/app.mjs','public/index.html','package.json']:
 p=Path(f)
 p.write_text(p.read_text().replace('0.16.0','0.17.0').replace('ПК 0.16','ПК 0.17'))
