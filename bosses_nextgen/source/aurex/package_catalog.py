from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import hashlib,os,shutil,sys,base64,gzip
b=Path('bosses_nextgen')
viewer=b/'preview/gallery'
runtime=Path(os.environ['GREENTD_RUNTIME'])
package=runtime/'resources/app'
if sys.argv[1]=='stage':
 for idx,name in [(4,'B4'),(6,'Veyron'),(7,'Aurex')]:
  enc=(viewer/f'B{idx}.js').read_text().split('"')[1]
  assert gzip.decompress(base64.b64decode(enc))==(b/f'glb/{name}.glb').read_bytes()
 shutil.copytree(viewer,package)
 shutil.copy2(b/'preview/THREE-LICENSE.txt',package)
 (runtime/'electron.exe').rename(runtime/'GreenTD-Bestiary.exe')
else:
 d=Path('artifacts');d.mkdir(exist_ok=True)
 def archive(filename,root,files):
  path=d/(filename+'.zip')
  with ZipFile(path,'w',ZIP_DEFLATED,compresslevel=5) as z:
   for f in sorted(files):
    if f.is_file():z.write(f,filename+'/'+f.relative_to(root).as_posix())
  with ZipFile(path) as z:assert z.testzip() is None
  print(path,path.stat().st_size)
 assert (runtime/'GreenTD-Bestiary.exe').stat().st_size>100000000
 archive('GreenTD-Bestiary-Windows-x64',runtime,runtime.rglob('*'))
 archive('Aurex-B7-Art',b,[b/'blend/Aurex.blend',b/'glb/Aurex.glb',b/'concepts/Aurex.md',b/'documentation/Aurex.json',b/'animations/Aurex.json',*[p for s in ('textures/Aurex','renders/Aurex','source/aurex')for p in (b/s).rglob('*')]])
