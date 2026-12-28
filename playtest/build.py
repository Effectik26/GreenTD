"""Rebuild Playtest from the published Windows release. Never contacts Steam."""
from pathlib import Path
import hashlib, json, shutil, sys, tarfile, zipfile

root = Path(__file__).resolve().parent
app = root.parent/'pc9'/'app'
full, sdk, out = map(Path, sys.argv[1:])
def digest(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

def check(condition, name):
    if not condition:
        raise ValueError(name)

check(digest(full) == '375014361c391bcca1c3a039ce2a0b5cf86dde70f7f0857fd7a77689848565c8', 'Expected v0.24.1 Win64')
check(digest(sdk) == 'af2aac8ee998b6e98a32fdc40ad9bce15cca4b4cc0559d3942024d1ccaf3c384', 'Expected @hagicode/steamworks.js 0.4.0')
check(not out.exists(), 'Use a new output directory')
shutil.copytree(root/'kit', out)
for path in out.rglob('*'):
    if path.suffix.lower() in {'.cmd','.txt','.ps1'}:
        path.write_bytes(path.read_bytes().replace(b'\r\n',b'\n').replace(b'\n',b'\r\n'))
allow = json.loads((root/'content-list.json').read_text(encoding='utf-8'))
prefix = 'resources/app/'
shared = ['public/'+file for file in (
    'spell-hd.ogg','spell-shaders.mjs','spell-audio.mjs',
    'spell-bank.mjs','battle-stereo.ogg','field-bank.mjs','field-audio.mjs','field-variants.mjs',
    'battle-audio.mjs','boss-effects.mjs','curse-effects.mjs','curse-juice-audio.mjs',
    'merchant-scene.mjs','merchant-site.mjs','merchant-ui.mjs','gear-ui.mjs','i18n.mjs')]
with zipfile.ZipFile(full) as archive:
    for name in allow:
        check(not Path(name).is_absolute() and '..' not in Path(name).parts, name)
        if name == 'README.txt':
            continue
        target = out/'Content'/name
        target.parent.mkdir(parents=True, exist_ok=True)
        source = 'VOIDWARD-TD/'+('VOIDWARD-TD.exe' if name=='VOIDWARD-TD-Playtest.exe' else name)
        rel = name.removeprefix(prefix)
        if rel == 'public/throne-fall.ogg':
            check(digest(app/rel) == '019fc3b060fc0d947a279a70136ff70b5b91f87e2b199e2aed35462c6f5f2fb2', 'Throne sound')
            shutil.copyfile(app/rel,target)
            continue
        if name.startswith(prefix) and target.suffix in {'.mjs','.cjs','.json','.html','.md','.css'}:
            data = (app/rel).read_bytes().replace(b'\r\n',b'\n')
            if source not in archive.namelist() or archive.read(source).replace(b'\r\n',b'\n') != data:
                check(rel not in shared, 'Changed shared module '+rel)
                target.write_bytes(data.replace(b'\n',b'\r\n'))
                continue
        with archive.open(source) as src, target.open('xb') as dst:
            shutil.copyfileobj(src, dst)
    for rel in shared:
        data = (out/'Content'/prefix/rel).read_bytes()
        check(data == archive.read('VOIDWARD-TD/'+prefix+rel),rel)
        if rel.endswith('.ogg'):
            check(data == (app/rel).read_bytes(),rel)
        print(hashlib.sha256(data).hexdigest(),rel)
for file in ('throne-light','throne-motion','world','scene','spell-stage','spell-light','sound'):
    rel='public/'+file+'.mjs'
    check((out/'Content'/prefix/rel).read_bytes().replace(b'\r\n',b'\n')==(app/rel).read_bytes().replace(b'\r\n',b'\n'),rel)
check(sorted(f.relative_to(out/'Content').as_posix() for f in (out/'Content').rglob('*') if f.is_file())==allow,'Content inventory')
with tarfile.open(sdk) as package:
    for name in ('LICENSE','index.js','package.json','dist/win64/steam_api64.dll','dist/win64/steamworksjs.win32-x64-msvc.node'):
        dest = out/'Tools/steam-native'/name
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_bytes(package.extractfile('package/'+name).read())
manifest = [{'file':f.relative_to(out).as_posix(),'sha256':digest(f)}
            for folder in ('Content','Tools/steam-native') for f in sorted((out/folder).rglob('*')) if f.is_file()]
(out/'Tools/files.json').write_text(json.dumps(manifest,indent=1)+'\n',encoding='utf-8')
print(len(allow),'client files.',len(shared),'shared audio and effects files identical to the release.')
