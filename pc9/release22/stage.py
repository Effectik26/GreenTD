from pathlib import Path
import os,shutil,zipfile,json
# Extract approved model and portrait overlays. The five classic arenas and original dealer/Veyron assets are retained.
import hashlib,io,re
from package_policy import keep_app_file,APP_FOLDER,EXE_NAME
def model_overlay(stem,pattern,count):
 pack=Path('release22')
 meta=json.loads((pack/(stem+'-manifest.json')).read_text(encoding='utf-8'))
 data=b''.join((pack/f'{stem}.{i:03}.part').read_bytes() for i in range(meta['parts']))
 if len(data)!=meta['bytes'] or hashlib.sha256(data).hexdigest()!=meta['sha256']:
  raise RuntimeError(stem+' checksum mismatch')
 with zipfile.ZipFile(io.BytesIO(data)) as z:
  selected=[n for n in z.namelist() if re.fullmatch(pattern,n)]
  if len(selected)!=count or len(set(selected))!=count:
   raise RuntimeError(stem+': unexpected model inventory')
  for name in selected:
   path=Path('app/public')/name
   path.parent.mkdir(parents=True,exist_ok=True)
   path.write_bytes(z.read(name))

model_overlay('amethyst-assets',r'boss-models/boss-[0-57]\.glb',7)
model_overlay('amethyst-0238',r'npc-[0-8]b?\.glb',18)
for family in range(9):
 count=13 if family==7 else 8
 model_overlay(f'tower-bake-{family}',rf'amethyst-tower-{family}-(?:[0-9]|1[0-2])\.glb',count)

model_overlay('south-study-art',r'(?:south-study\.webp|amethyst-portrait-[0-8]-(?:[0-9]|1[0-2])\.webp)',78)
model_overlay('abyss-roster-02315',r'abyss-models/(?:possessed(?:-low)?|brute|lord)[.]glb',4)

version=json.loads(Path('app/package.json').read_text(encoding='utf-8'))['version']
runtime=os.getenv('GREENTD_RUNTIME')
base=Path('Windows/Vale')
target=Path('release22')/APP_FOLDER
target.mkdir(exist_ok=True)
assert not (target/EXE_NAME).exists()
source=Path(runtime) if runtime else base
for entry in source.rglob('*'):
 name=entry.relative_to(source)
 if not entry.is_file() or name.parts[0] in ['resources','README.txt','Vale.exe','electron.exe']:continue
 dest=target/name;dest.parent.mkdir(parents=True,exist_ok=True)
 os.link(entry,dest)
# A player-facing quick start replaces obsolete changelog fragments from 0.21.
text=(Path('release22')/'PLAYER-README.txt').read_text(encoding='utf-8').replace('{version}',version)
(target/'README.txt').write_text(text,encoding='utf-8-sig',newline='\r\n')
shutil.copy2(Path('release22')/'SETUP-STEAM-DEV.ps1',target/'SETUP-STEAM-DEV.ps1')
dest=target/'resources/app'
def ignore(folder,names):
 root=Path('app').resolve()
 return [n for n in names if not keep_app_file((Path(folder).resolve()/n).relative_to(root))]
shutil.copytree('app',dest,copy_function=os.link,ignore=ignore)
assert json.loads((dest/'package.json').read_text(encoding='utf-8'))['version']==version
