from pathlib import Path as P
import sys,base64,json,gzip
v=P('source/guardian/viewer.html').read_text()
v=v[:v.index('const views=')]
v=v.replace('Страж чащи • GreenTD','GreenTD • Бестиарий').replace('Страж чащи</h1>','</h1><select id="boss" aria-label="Босс"></select>').replace('header{left','header select{pointer-events:auto;max-width:209px}header{left').replace('>Ядро<','>Секира<').replace('<button id="wire">','<button id="turn">Обзор 360°</button><button id="wire">').replace('1024,1024','1024,1024').replace('r.toneMappingExposure=1.04','r.toneMappingExposure=1.14')
v=v.replace('>Маска<','>Лик<').replace('<option value="side">','<option value="angle">45°</option><option value="side">').replace('1024,1024','1024,1024').replace('Бестиарий','GREEN TD   /   БЕСТИАРИЙ').replace('Пробуждение…','Загрузка…')
v=v.replace('r.toneMappingExposure=1.14','r.toneMappingExposure=1.035').replace('0xb0ccff,1.24','0xb0ccff,1.51').replace('env;scene.environmentIntensity=.52','env;scene.environmentIntensity=.96')
mods={}
for k,f in [('three','three'),('buffers','BufferGeometryUtils'),('loader','GLTFLoader')]:
 text=(P(sys.argv[1])/(f+'.js')).read_text().replace("'./three.js'","'three'").replace("'./BufferGeometryUtils.js'","'buffers'")
 mods[k]='data:text/javascript;base64,'+base64.b64encode(text.encode()).decode()
v=v.replace('MODULES',json.dumps(dict(imports=mods)))+'\nconst roster='+json.dumps([dict(name='Аурекс',label='B7 · Золотой хранитель',boss=7),dict(name='Вейрон',label='B6 · Падший король',boss=6),dict(name='Страж чащи',label='B4 · Страж чащи',boss=4)])+'\n'+P('source/aurex/gallery.js').read_text().replace('// EFFECTS',P('source/aurex/fx.js').read_text())+'\n</script></html>'
P('preview/gallery/index.html').write_text(v)
for i in sys.argv[2:]:
 raw=P('glb/'+{'7':'Aurex','4':'B4','6':'Veyron'}[i]+'.glb').read_bytes()
 P(f'preview/gallery/B{i}.js').write_text('window.releaseBoss('+i+',"'+base64.b64encode(gzip.compress(raw,6,mtime=0)).decode()+'")')
