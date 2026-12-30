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

check(digest(full) == '368604f24b11ed801fcec96751133ce528e1ed4539cc0771084a60d8822f3d83', 'Expected v0.24.3 Win64')
check(digest(sdk) == 'af2aac8ee998b6e98a32fdc40ad9bce15cca4b4cc0559d3942024d1ccaf3c384', 'Expected @hagicode/steamworks.js 0.4.0')
check(not out.exists(), 'Use a new output directory')
shutil.copytree(root/'kit', out)
for path in out.rglob('*'):
    if path.suffix.lower() in {'.cmd','.txt','.ps1'}:
        path.write_bytes(path.read_bytes().replace(b'\r\n',b'\n').replace(b'\n',b'\r\n'))
allow = json.loads((root/'content-list.json').read_text(encoding='utf-8'))
prefix = 'resources/app/'
shared = ['public/'+file for file in (
    'crystal.flac','crystal.mjs','boot.mjs','throne-fall.ogg','throne-motion.mjs','throne-light.mjs','world.mjs',
    'spell-stage.mjs','spell-light.mjs',
    'spell-hd.ogg','spell-shaders.mjs','spell-audio.mjs',
    'spell-bank.mjs','battle-stereo.ogg','field-bank.mjs','field-variants.mjs',
    'boss-effects.mjs','curse-effects.mjs','curse-juice-audio.mjs',
    'merchant-scene.mjs','merchant-site.mjs','merchant-ui.mjs')]
# The demo extends these specific components. Verify their packaged bytes
# against the checkout. Unmodified audio banks and VFX stay release-pinned.
extended = ['public/'+file for file in (
    'scene.mjs','gear-ui.mjs','i18n.mjs','sound.mjs','field-audio.mjs','battle-audio.mjs',
    'chaos-audio.mjs','chaos-fx.mjs','chaos-model.mjs','chaos-ui.mjs','chaos.mjs')]
citadel_files = {
    "public/chaos.webp": "0771b2c77b0c278b09fcd589851f4057a1865f66e8b712d213569925ce43fd3b",
    "public/chaos-citadel.glb": "f750c7cf02caa1bf6b26a9d194602430f220e656172c86b21aa6993c4ffe9a3f",
    "public/chaos-field.glb": "f98655599f2bfed98c64f284490274ae7b9647a0ca15cc9179f527e9fe7707ab"
}
with zipfile.ZipFile(full) as archive:
    for name in allow:
        check(not Path(name).is_absolute() and '..' not in Path(name).parts, name)
        if name == 'README.txt':
            continue
        target = out/'Content'/name
        target.parent.mkdir(parents=True, exist_ok=True)
        source = 'VOIDWARD-TD/'+('VOIDWARD-TD.exe' if name=='VOIDWARD-TD-Playtest.exe' else name)
        rel = name.removeprefix(prefix)
        if name.startswith(prefix) and rel in citadel_files:
            check(digest(app/rel)==citadel_files[rel],rel)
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
    for rel in extended:
        data = (out/'Content'/prefix/rel).read_bytes().replace(b'\r\n',b'\n')
        check(data == (app/rel).read_bytes().replace(b'\r\n',b'\n'),rel)
    for rel in shared:
        data = (out/'Content'/prefix/rel).read_bytes()
        check(data == archive.read('VOIDWARD-TD/'+prefix+rel),rel)
        if rel.endswith(('.ogg','.flac')):
            check(data == (app/rel).read_bytes(),rel)
        print(hashlib.sha256(data).hexdigest(),rel)
check(digest(out/'Content'/prefix/'public/crystal.flac') == '1234952a21a7520249dfdccf537efda67416dcc6ed4e6db9b07b3f2a3ba0fc5b', 'Crystal sound')
check(digest(out/'Content'/prefix/'public/throne-fall.ogg') == '019fc3b060fc0d947a279a70136ff70b5b91f87e2b199e2aed35462c6f5f2fb2', 'Throne sound')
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
