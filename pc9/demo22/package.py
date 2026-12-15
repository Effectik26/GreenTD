from pathlib import Path
import zipfile,hashlib,json,shutil,filecmp,os
from PIL import Image
out=Path('/workspace/output')
sources=Path('terrain22')
game=Path('app');backup=Path('demo22/backup21')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
changed=[]
with zipfile.ZipFile(out/'GreenTD-021-Demo4-Patch.zip','w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
 for f in sorted(game.rglob('*')):
  if not f.is_file():continue
  name=f.relative_to(game);base=backup/name
  if base.exists() and filecmp.cmp(base,f,shallow=False):continue
  changed.append(str(name));z.write(f,'resources/app/'+str(name))
assert len(changed)==15,changed
with zipfile.ZipFile(out/'GreenTD-021-Demo4-Patch.zip') as p, zipfile.ZipFile(out/'GreenTD-21-Win64.zip') as a:
 assert p.testzip()==None
 for f in game.rglob('*'):
  if not f.is_file():continue
  name='resources/app/'+str(f.relative_to(game))
  expected=(p.read(name) if name in p.namelist() else a.read('Vale/'+name))
  assert expected==f.read_bytes(),name
for k in ['public/data.mjs','public/realms.mjs','game.mjs','public/biome.mjs','public/towers.mjs','public/sound.mjs','public/sky.mjs','public/dusk.mjs','public/protocol.mjs']:
 assert sha(game/k)==sha(backup/k),k
for p in (sources/'tiles').glob('*.webp'):assert Image.open(p).size==(1024,1024)
with zipfile.ZipFile(out/'GreenTD-Demo4-Blender.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in sorted(sources.rglob('*')):
  if f.is_file() and '__pycache__' not in str(f):z.write(f,'Terrain/'+str(f.relative_to(sources)))
with zipfile.ZipFile(out/'GreenTD-Demo4-Blender.zip') as z:assert z.testzip()==None
print('Verified overlay against published build and source bundle')
Path('demo22/changes.txt').write_text('\n'.join(changed))
