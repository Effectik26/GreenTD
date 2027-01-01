import os, zipfile, hashlib, json, struct, shutil, re
from pathlib import Path
from package_policy import keep_app_file,APP_FOLDER,EXE_NAME
ci=bool(os.getenv('GREENTD_RUNTIME'))
version=json.loads(Path('app/package.json').read_text(encoding='utf-8'))['version']
out=Path('out' if ci else '/workspace/output')
out.mkdir(exist_ok=True)
public_release=os.getenv('VOIDWARD_PUBLIC_RELEASE')=='1'
dest=out/(f'VOIDWARD-TD-{version}-Win64.zip' if public_release else f'VOIDWARD-TD-{version}-RC15-Win64.zip')
assert not dest.exists()
client=Path('release22')/APP_FOLDER
filelist={p.relative_to(client.parent).as_posix():p for p in client.rglob('*') if p.is_file()}
assert not any('profile.json' in n or 'testenv' in n for n in filelist)
# Compare every runtime file against the source; check excluded files are absent.
prefix=f'{APP_FOLDER}/resources/app/'
for path in Path('app').rglob('*'):
 if path.is_file():
  rel=path.relative_to('app')
  assert (prefix+rel.as_posix() in filelist)==keep_app_file(rel),rel
if ci:
 for path in Path(os.environ['GREENTD_RUNTIME']).rglob('*'):
  rel=path.relative_to(os.environ['GREENTD_RUNTIME'])
  if path.is_file() and rel.parts[0] not in ('resources','electron.exe'):
   assert f'{APP_FOLDER}/'+rel.as_posix() in filelist,rel
with zipfile.ZipFile(dest,'x',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
 for name,p in sorted(filelist.items()):
  z.write(p,name,compress_type=zipfile.ZIP_STORED if p.suffix in ('.webp','.ogg','.jpg','.png','.blend','.woff2') else zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(dest) as z:
 assert len(z.namelist())==len(set(z.namelist()))==len(filelist)
 for name,p in filelist.items():
  with z.open(name) as a, p.open('rb') as b:
   while chunk:=a.read(1048576):assert chunk==b.read(len(chunk))
   assert b.read()==b''
 def read(rel):return z.read(prefix+rel)
 assert json.loads(read('package.json'))['version']==version
 if public_release:
  for asset in ('spell-hd.ogg','battle-stereo.ogg','field-audio.mjs','spell-audio.mjs','spell-light.mjs','spell-stage.mjs','spell-shaders.mjs','throne-fall.ogg','throne-motion.mjs','throne-light.mjs','scene.mjs','sound.mjs','world.mjs'):
   assert read('public/'+asset)==(Path('app/public')/asset).read_bytes()
  assert hashlib.sha256(read('public/throne-fall.ogg')).hexdigest()=='019fc3b060fc0d947a279a70136ff70b5b91f87e2b199e2aed35462c6f5f2fb2'
  assert 'RC 15' not in read('public/index.html').decode('utf-8')
  assert hashlib.sha256(read('public/theme.ogg')).hexdigest()=='2cb9fda2688ad481043e79db9ec01e4b5df658ca815b1f774e613c853801f036'
  assert hashlib.sha256(read('public/combat-hd.ogg')).hexdigest()==hashlib.sha256((Path('app')/'public/combat-hd.ogg').read_bytes()).hexdigest()
  assert json.loads(read('steam-app.json')).get('appId',0) in (0,None,'')
  assert not any(n.endswith('SETUP-STEAM-DEV.ps1') for n in z.namelist())
  for n in ('THIRD-PARTY-NOTICES.txt','licenses/ffmpeg/COPYING.LGPLv2.1','licenses/ffmpeg/CREDITS.chromium','licenses/ffmpeg/LICENSE.md','licenses/ffmpeg/BUILD-SOURCE.md','VOIDWARD-TD-FFmpeg-Source-v45.7.0.zip'):
   assert z.read(APP_FOLDER+'/'+n),n
  assert hashlib.sha256(z.read(APP_FOLDER+'/ffmpeg.dll')).hexdigest()=='4dd4b5d353bd7e9e52b3f8fb14e5e3b3bf3671f24b5f1481cd2c784e4dc300c9'
  import io
  with zipfile.ZipFile(io.BytesIO(z.read(APP_FOLDER+'/VOIDWARD-TD-FFmpeg-Source-v45.7.0.zip'))) as sz:
   assert sz.testzip() is None and 'licenses/ffmpeg/ffmpeg-rc9-corresponding-source.tar.gz' in sz.namelist()

 exe=z.read(f'{APP_FOLDER}/{EXE_NAME}')
 pe=struct.unpack_from('<I',exe,60)[0]
 assert exe[:2]==b'MZ' and exe[pe:pe+6]==b'PE\0\0\x64\x86', 'Expected x64 PE'
 del exe
 assert read('public/map-catalog.mjs') and read('public/sfx.ogg') and read('public/valefortune.glb')
 for name in ('voidward-menu','voidward-logo','voidward-frame','voidward-avatar'):assert read('public/'+name+'.webp')[8:12]==b'WEBP'
 for slug in ('latin-ext','arabic','hindi','thai','ja','ko','zh'):assert read('public/locale-'+slug+'.woff2')[:4]==b'wOF2'
 assert read('NOTO-FONT-LICENSES.txt')
 assert not any('/art-source/' in n or n.endswith('-test.mjs') for n in filelist)
 for rel in ('public/lunar.css','public/lunar-art.mjs','public/lunar-profile.mjs',
             'public/lunar-hud.mjs','public/lunar-shell.mjs','public/lunar-knight.webp','public/lunar-runes.webp',
             'public/audio-bank.mjs','public/sfx.ogg','public/moonfall.mjs','public/lunar-garden.mjs','public/understory.glb','public/abyss-config.mjs','public/abyss-ui.mjs','public/abyss-visuals.mjs',
             'public/merchant-config.mjs','public/merchant-ui.mjs','public/merchant-scene.mjs',
             'public/south-throne.mjs','public/plot-art.mjs','merchant.mjs','abyss.mjs',
             'ABYSS.md','MERCHANT.md','public/atlas-registry.mjs','public/atlas-ui.mjs','public/atlas.css',
             'public/boss-abilities.mjs','public/boss-effects.mjs','boss-engine.mjs'):
  assert read(rel)==(Path('app')/rel).read_bytes(),rel
 for name in ('possessed','possessed-low','brute','lord'):
  data=read('public/abyss-models/'+name+'.glb')
  gltf=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
  assert {'walk','attack','hit','death','idle'}<={c['name'] for c in gltf['animations']},name

 for module in ('main.cjs','preload.cjs','client.mjs','transport.mjs','authority.mjs','public/protocol.mjs','game.mjs'):
  assert read(module)==(Path('app')/module).read_bytes(),module
 print('LAN host, client, protocol and transport verified')
 for name in ('solo','duo','trio','pass','demo','south-study','moonfall'):assert read('public/'+name+'.webp')[8:12]==b'WEBP'
 for name in ('public/vale15.glb','public/pass.webp','public/data.mjs','public/demo-curves.mjs','public/gear-ui.mjs','game.mjs','treasury.mjs','authority.mjs','profile-store.mjs','public/protocol.mjs'):
  assert read(name)==(Path('app')/name).read_bytes()
 for name in filelist:
  if name.endswith('.glb'):
   data=z.read(name)
   assert data[:4]==b'glTF' and struct.unpack_from('<I',data,8)[0]==len(data)
   g=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
   if name.endswith('/valefortune.glb') and version in ('0.23.3', '0.23.4', '0.23.5', '0.23.6'):
    assert len(g['skins'][0]['joints'])==7 and len(g['images'])==7
    assert all('bufferView' in i for i in g['images'])
    assert {'idle','cast','greet','win','jackpot'}==set(a['name'] for a in g['animations'])
    assert all(a['channels'] for a in g['animations'])
    assert read('public/dealer-motion.mjs')
    assert not any('next_generation_assets/' in f or 'tower_concepts/' in f for f in filelist)
    print('Groom: 7 embedded textures, 5 clips, isolated assets OK')
   if name.endswith('/valefortune.glb') and version=='0.22.0':
    assert len(g['skins'][0]['joints'])==7 and len(g['images'])==3
    assert all('bufferView' in i for i in g['images'])
    assert {'idle','cast'}==set(i['name'] for i in g['animations'])
    assert all(len(i['channels'])==21 for i in g['animations'])
    print('verified packed dealer',len(g['meshes']),len(g['images']))
  if name.endswith(('.js','.mjs','.cjs')):
   for rel in re.findall(r'''(?:from\s*|import\(\s*|require\(\s*)["'](\./[-\w./]+\.[cm]?js)["']''',z.read(name).decode()):
    assert (Path(name).parent/rel).as_posix() in filelist,(name,rel)
print(len(filelist),'files, CRC, byte comparison, modules, GLBs, maps OK',dest.stat().st_size)
with dest.open('rb') as f:print(hashlib.file_digest(f,'sha256').hexdigest())
