from status import *
import base64,os,shutil,gzip
from metrics import meta
old=Path(os.environ['G'])
D=Path(os.environ['S'])/'web'
(D/'bin').mkdir(parents=True,exist_ok=True)
def blob(f,k):
 (D/'bin'/(k+'.js')).write_text('window.payload["'+k+'"]="'+base64.b64encode(gzip.compress(f.read_bytes(),compresslevel=6,mtime=0)).decode()+'";')
out=[]
for code,name,cat,path in jobs:
 f=R/cat/(path+'.glb')
 if not f.exists():continue
 rec=meta(f);rec.update(cat=cat,code=code,name=name,level=int(path[-1]) if cat=='towers' else None)
 blob(f,f.stem)
 if cat!='towers':
  lod=f.with_name(f.stem+'_LOD.glb')
  if lod.exists():
   rec.update(lod=lod.stem,lowCount=meta(lod)['triangles']);blob(lod,lod.stem)
  if code!='B7':
   orig='valefortune' if code=='fortune' else 'veyron' if code=='B6' else 'vale'+str(int(code[1])+(9 if code[0]=='B' else 0))
   rec.update(old=orig);path=D/(orig+'.glb')
   if not path.exists():
    from pack import encode
    encode(old/(orig+'.glb'),path,True)
   blob(path,orig)
 out.append(rec)
atlas={p.name:'data:image/'+('png' if p.suffix=='.png' else 'jpeg')+';base64,'+base64.b64encode(p.read_bytes()).decode() for p in (R/'textures').iterdir() if p.is_file()}
(D/'registry.js').write_text('window.payload={};window.registry='+json.dumps(out,ensure_ascii=False)+';window.atlas='+json.dumps(atlas)+';')
shutil.copy(R/'preview/index.html',D)
shutil.copy(R/'preview/README.txt',D)
shutil.copy(old.parent/'THREE-LICENSE.txt',D)
(R/'documentation/assets.json').write_text(json.dumps(out,ensure_ascii=False,indent=1))
for img in old.glob('mossy_rock-*.webp'):shutil.copy(img,D)
