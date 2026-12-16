"""Package only the reviewed library and the isolated Windows viewer."""
import os, json, zipfile, shutil, hashlib, sys, struct, subprocess, gzip, base64
from pathlib import Path
root=Path.cwd()
lib=root/'next_generation_assets'
out=root/'artifacts'
out.mkdir(exist_ok=True)
stage=Path(os.environ['S'])
web=stage/'web'
runtime=Path(os.environ['GREENTD_RUNTIME'])
exe=runtime/'GreenTD-Atelier.exe'
if sys.argv[1]=='stage':
    registry=json.loads((lib/'documentation/assets.json').read_text())
    assert len(registry)==79 and sum('lod' in i for i in registry)==10
    for item in registry:
        for k in ('mesh','old','lod'):
            if name:=item.get(k):
                text=(web/'bin'/(name+'.js')).read_text()
                data=gzip.decompress(base64.b64decode(text.split('="',1)[1].split('"')[0],validate=True))
                assert data[:4]==b'glTF' and len(data)==int.from_bytes(data[8:12],'little')
                model=json.loads(data[20:20+int.from_bytes(data[12:16],'little')])
                assert all((lib/'textures'/Path(im['uri']).name).is_file() for im in model['images'])
                if k!='old':
                    assert item['animations']==[a['name'] for a in model['animations']]
    (runtime/'electron.exe').rename(exe)
    with exe.open('rb') as f:
        f.seek(60);f.seek(struct.unpack('<I',f.read(4))[0]);assert f.read(6)==b'PE\0\0\x64\x86'
    dest=runtime/'resources/app'
    shutil.copytree(web,dest,ignore=shutil.ignore_patterns('*.glb'))
    shutil.copyfile(lib/'preview/preview.cjs',dest/'preview.cjs')
    (dest/'package.json').write_text(json.dumps(dict(name='greentd-atelier',version='0.1.0',main='preview.cjs')))
    (runtime/'README.txt').write_text('Распакуйте архив целиком и запустите GreenTD-Atelier.exe.\n'+(web/'README.txt').read_text(),encoding='utf-8-sig')
    sys.exit()
common=[root/f for f in ['ASSET_PROGRESS.md','ART_STYLE_GUIDE.md']]+[lib/'README.md']
files=[root/p for p in subprocess.check_output(['git','ls-files','next_generation_assets'],text=True).splitlines()]
for folder,suffix,count in [('renders','.webp',79),('renders','.jpg',18),('', '.blend',34),('', '.glb',89)]:
    assert sum(p.suffix==suffix and (not folder or p.parent.name==folder) for p in files)==count
def pack(name, paths,base=root,prefix=''):
    target=out/('GreenTD_Assets_'+name+'.zip')
    with zipfile.ZipFile(target,'x',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in sorted(set(paths)):
            if p.is_file(): z.write(p,prefix+p.relative_to(base).as_posix())
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        print(target.name,len(z.namelist()),target.stat().st_size)
pack('Preview_Windows_x64',runtime.rglob('*'),runtime,'GreenTD-Atelier/')
pack('GLB',common+[p for p in files if p.suffix in ('.glb','.json') or p.relative_to(lib).parts[0] in ('textures','animations','materials') or p.name=='pack.py'])
pack('Blender_Sources',common+[root/'AGENTS.md']+[p for p in files if p.relative_to(lib).parts[0]!='renders'])
pack('Renders',common+[p for p in files if p.parent.name=='renders'])
