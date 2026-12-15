from pathlib import Path
import zipfile,hashlib,shutil,struct,json,zlib
from PIL import Image
out=Path('/workspace/output')
here=Path('demo23')
prefix='GreenTD-021-Demo4-Bends'
patch=out/(prefix+'.zip')
sources=out/(prefix+'-Source.zip')
game=Path('app')
new=[];same=[]
def checksum(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def diff(z,name,f):return name not in z.namelist() or z.getinfo(name).CRC!=zlib.crc32(f.read_bytes())
with zipfile.ZipFile(out/'GreenTD-021-Demo4-Patch.zip') as stage1,zipfile.ZipFile(out/'GreenTD-21-Win64.zip') as base,zipfile.ZipFile(patch,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
 for f in sorted(game.rglob('*')):
  if not f.is_file() or f.name in ['vale-soil.webp','vale-relief.webp']:continue
  name='resources/'+str(f)
  if diff(base,'Vale/'+name,f):
   (new if diff(stage1,name,f) else same).append(str(f.relative_to(game)))
   z.write(f,name)
  else:assert not (name in stage1.namelist() and diff(stage1,name,f))
with zipfile.ZipFile(patch) as p,zipfile.ZipFile(out/'GreenTD-21-Win64.zip') as base:
 assert not p.testzip()
 for f in game.rglob('*'):
  if not f.is_file() or f.name in ['vale-soil.webp','vale-relief.webp']:continue
  name='resources/'+str(f)
  contents=p.read(name) if name in p.namelist() else base.read('Vale/'+name)
  assert f.read_bytes()==contents
 for k in ['public/pass.webp','public/vale15.glb','public/realms.mjs','public/protocol.mjs','public/waves.mjs','public/economy.mjs','treasury.mjs','client.mjs']:
  assert k not in new+same
 f=p.read('resources/app/public/valefortune.glb')
 glb=json.loads(f[20:20+struct.unpack_from('<I',f,12)[0]])
 assert set(x['name'] for x in glb['animations'])=={'idle','cast'}
 assert len(glb['skins'])==1
 print([(a['name'],len(a['channels']))for a in glb['animations']])
 print([m['name']for m in glb['images']])
 assert Image.open('app/public/demo.webp').size==(768,648)
with zipfile.ZipFile(sources,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
 for name in ['dealer.py','Fortune.blend','bake.py','materials.py','original.json','routes.json','paths.py','verify.mjs','README.md']:
  z.write(here/name,'demo23/'+name)
with zipfile.ZipFile(sources) as p:assert not p.testzip()
print('checked',len(new),len(same),patch.stat().st_size)
(here/'changes.md').write_text('## Изменения в resources/app относительно первого демо-патча\n\n'+'\n'.join('- `'+name+'`' for name in new)+'\n\n## Повторно использованы из первого демо-патча\n\n'+'\n'.join('- `'+name+'`' for name in same)+'\n\n## SHA-256\n\n'+''.join('- `'+k.name+'` — `'+checksum(k)+'`\n' for k in [patch,sources]))
