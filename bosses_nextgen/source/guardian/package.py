import os,zipfile,shutil,base64,re,json,struct,zlib,hashlib
from pathlib import Path
R=Path.cwd()
f=R/'Guardian.glb'
d=f.read_bytes()
g=json.loads(d[20:20+struct.unpack_from('<I',d,12)[0]])
assert g['accessors'][g['meshes'][0]['primitives'][0]['indices']]['count']==25636*3
assert len(g['animations'])==7 and len(g['images'])==4 and len(g['skins'][0]['joints'])==18
assert base64.b64encode(d) in Path('Viewer.html').read_bytes()
files=[Path(i) for i in ['Guardian.blend','Guardian.glb','Viewer.html','README.md','THREE-LICENSE.txt']]
files+=list(Path('textures').glob('*.jpg'))
files+=[Path('renders/'+i+'.jpg') for i in 'hero front side back angle mask heart game cast fall hit rise slam walk'.split()]
files+=[p for p in Path('source').iterdir() if p.name!='finish-view.py' and p.is_file()]
dest=R.parent/'GreenTD-Forest-Guardian.zip'
assert not dest.exists()
estimate=sum(len(zlib.compress(f.read_bytes(),7)) for f in files)
print('compressed',estimate,'avail',shutil.disk_usage(R).free,flush=True)
assert estimate+200000<shutil.disk_usage(R).free
with zipfile.ZipFile(dest,'x',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for f in files:z.write(f,'forest_guardian/'+str(f))
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None
 assert all(z.read('forest_guardian/'+str(f))==f.read_bytes() for f in files)
print('ZIP verified',len(files),dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
