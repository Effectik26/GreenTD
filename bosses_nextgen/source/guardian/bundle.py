from pathlib import Path
import json,base64,sys
game=Path(sys.argv[1])
def data(f):return base64.b64encode(f).decode()
mods={}
for k,f in [('three','three'),('buffers','BufferGeometryUtils'),('loader','GLTFLoader')]:
 text=(game/(f+'.js')).read_text().replace("'./three.js'","'three'").replace("'./BufferGeometryUtils.js'","'buffers'")
 mods[k]='data:text/javascript;base64,'+data(text.encode())
Path('Viewer.html').write_text(Path('source/viewer.html').read_text().replace('MODULES',json.dumps(dict(imports=mods))).replace('MODEL64',data(Path('Guardian.glb').read_bytes())))
