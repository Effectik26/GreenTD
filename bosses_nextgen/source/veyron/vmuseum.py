from pathlib import Path as P
import sys,base64,json,gzip
v=P('source/guardian/viewer.html').read_text()
v=v[:v.index('const views=')]
v=v.replace('Страж чащи • GreenTD','GreenTD • Вейрон').replace('Страж чащи</h1>','</h1><select id="boss" aria-label="Босс"></select>').replace('header{left','header select{pointer-events:auto;max-width:209px}header{left').replace('>Ядро<','>Секира<').replace('<button id="wire">','<button id="turn">Обзор 360°</button><button id="wire">').replace('2048,2048','1024,1024').replace('r.toneMappingExposure=1.04','r.toneMappingExposure=1.14')
v=v.replace('>Маска<','>Лик<').replace('<option value="side">','<option value="angle">45°</option><option value="side">').replace('1024,1024','2048,2048').replace('Бестиарий','Вейрон  ·  B6').replace('Пробуждение…','Загрузка…')
mods={}
for k,f in [('three','three'),('buffers','BufferGeometryUtils'),('loader','GLTFLoader')]:
 text=(P(sys.argv[1])/(f+'.js')).read_text().replace("'./three.js'","'three'").replace("'./BufferGeometryUtils.js'","'buffers'")
 mods[k]='data:text/javascript;base64,'+base64.b64encode(text.encode()).decode()
v=v.replace('MODULES',json.dumps(dict(imports=mods)))+'\nconst roster='+json.dumps([dict(name='Вейрон',label='Оригинал',boss=0),dict(name='Падший король',label='Демо',boss=1)])+'\n'+P('source/veyron/vroom.js').read_text()+'\n</script></html>'
P('preview/veyron/index.html').write_text(v)
for i in sys.argv[2:]:
 raw=(P('glb/Veyron.glb') if i=='1' else P(sys.argv[1])/'veyron.glb').read_bytes()
 P(f'preview/veyron/B{i}.js').write_text('window.releaseBoss('+i+',"'+base64.b64encode(gzip.compress(raw,6,mtime=0)).decode()+'")')
