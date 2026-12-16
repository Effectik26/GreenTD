"""Share atlas images in the library. python tools/pack.py OUTPUT creates self-contained files."""
import json,struct,sys
from pathlib import Path

def encode(path,target,shared):
 raw=path.read_bytes();size=struct.unpack_from('<I',raw,12)[0]
 data=json.loads(raw[20:20+size]); binary=raw[28+size:]
 views=data['bufferViews']; blobs=[binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]for v in views]
 if shared:
  drop=set()
  for im in data['images']:
   i=im.pop('bufferView');drop.add(i)
   if path.parent.parent.name=='towers':im['uri']='../../textures/'+im['name']+'.jpg'
   else:
    import hashlib
    b=blobs[i];ext='.png' if im['mimeType']=='image/png' else '.jpg'
    name=hashlib.sha256(b).hexdigest()[:16]+ext;root=Path(__file__).resolve().parents[1]/'textures'
    if not (root/name).exists():(root/name).write_bytes(b)
    im['uri']='../textures/'+name
  for a in data['accessors']:
   i=a['bufferView'];a['bufferView']=i-sum(j<i for j in drop)
  views=data['bufferViews']=[v for i,v in enumerate(views) if i not in drop]
  blobs=[b for i,b in enumerate(blobs) if i not in drop]
 else:
  for im in data['images']:
   im['bufferView']=len(views)
   blobs.append((path.parent/im.pop('uri')).read_bytes())
   views.append({'buffer':0,'byteLength':len(blobs[-1])})
 result=bytearray()
 for v,b in zip(views,blobs):
  v['byteOffset']=len(result);result+=b;result+=b'\0'*(-len(result)%4)
 data['buffers'][0]['byteLength']=len(result)
 desc=json.dumps(data,separators=(',',':')).encode();desc+=b' '*(-len(desc)%4)
 target.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(result)+len(desc)+28,len(desc),b'JSON')+desc+struct.pack('<I4s',len(result),b'BIN\0')+result)

if __name__=='__main__':
 dest=Path(sys.argv[1]);dest.mkdir(exist_ok=True,parents=True)
 for src in Path(__file__).resolve().parents[1].glob('towers/*/*_T?.glb'):
  target=dest/src.name
  if target.exists():raise FileExistsError(target)
  encode(src,target,False)
