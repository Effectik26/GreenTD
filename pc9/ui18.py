from pathlib import Path
exec(Path('../world18.py').read_text().split("change('world'")[0])
change('lobby',('import { fields }','import {relief,viewBox} from "./cartography.mjs";\nimport { fields }'),(('<small>Выберите ворота',' ${f.paths.map'),'''<div class="mapTitle"><small>${r.map==="solo"?"Ваша позиция":"Выберите ворота"}</small><label><input type="checkbox" checked/> Схема</label></div><div class="terrain"><img src="/${r.map}.webp" alt="${f.name}"><svg viewBox="${viewBox}"><g opacity=".24">${relief(r.map)}</g><circle cx="${f.ogre[0]}" cy="${f.ogre[1]}" r=".93" fill="#df89ff" />
'''),(' / 60}%', ' / 64}%'),(' / 48}%', ' / 54}%'),('j >= 0 && i !== j ? "disabled"','r.map==="solo"||j >= 0 && i !== j ? "disabled"'),('i === j ? " · снять выбор"', 'i===j&&r.map!=="solo" ? " · снять выбор"'),('j === i ? "✓ Ваши · снять"', 'r.map==="solo"?"✓ Ваша позиция":j === i ? "✓ Ваши · снять"'))
change('scene',('import {', 'import {') ,('let lastRadar = 0;', 'import {relief,viewBox} from "./cartography.mjs";\nlet lastRadar = 0;'),('    \'<svg viewBox="-30 -24 60 48">\' +','    `<svg viewBox="${viewBox}">${relief(s.map)}` +'))
change('app',(('        let r = map.getBoundingClientRect();','      };\n  }\n  const gold'),'''        const m=map.querySelector("svg")?.getScreenCTM()
 if(m){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());navigate([p.x,p.y])}
'''))
change('panels',('value="${k}" ${k === current','value="${k}" ${id==="field"&&v.paths.length<n?"disabled":""} ${k === current'),(('      : map === "valley"','  return `<div class="scenario"'),'''      : fields[map].description;
'''))
for name in ['GRAPHICS.md','DESKTOP.md','FINAL-SIEGE.md','package.json','public/front.mjs','public/app.mjs','public/index.html','../Windows/Vale/README.txt']:
 p=Path(name)
 p.write_bytes(p.read_bytes().replace(b'0.17.0',b'0.18.0').replace('ПК 0.17'.encode(),'ПК 0.18'.encode()))
