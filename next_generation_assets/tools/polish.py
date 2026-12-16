"""Derive per-corner tangent frames from the final split UVs and normalize imported attributes."""
import numpy as np,json,struct
from pathlib import Path
def process(file):
 b=file.read_bytes();n=int.from_bytes(b[12:16],'little')
 g=json.loads(b[20:20+n]);binary=bytearray(b[n+28:])
 def channels(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
  off=v.get('byteOffset',0)+a.get('byteOffset',0)
  return np.frombuffer(binary,offset=off,dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],count=a['count']*{'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}[a['type']]).reshape(a['count'],-1)
 def unit(a):
  return a/np.maximum(1e-15,np.linalg.norm(a,axis=1)[:,None])
 for i,nod in enumerate(g['nodes']):
  if 'skin' in nod:
   for parent in g['nodes']:
    if i not in parent.get('children',[]):continue
    assert not set(parent).intersection(['scale','rotation','translation','matrix'])
    parent['children'].remove(i);g['scenes'][0]['nodes'].append(i)
 for mesh in g['meshes']:
  for p in mesh['primitives']:
   ids=p['attributes']
   normals=channels(ids['NORMAL'])
   bad=np.linalg.norm(normals,axis=1)<.01
   normals[bad]=[0,1,0];normals[:]=unit(normals)
   if 'TANGENT' in ids:
    t=channels(ids['TANGENT'])[:,:3]
    t[np.linalg.norm(t,axis=1)<.01]=[1,0,0];t[:]=unit(t)
    continue
   idx=channels(p['indices']).reshape(-1,3)
   pts=channels(ids['POSITION'])[idx]
   uv=channels(ids['TEXCOORD_0'])[idx]
   a=pts[:,1]-pts[:,0];c=pts[:,2]-pts[:,0]
   u=uv[:,1]-uv[:,0];v=uv[:,2]-uv[:,0]
   sign=np.sign((u[:,0]*v[:,1]-v[:,0]*u[:,1])[:,None])
   tg=np.zeros_like(normals);bt=np.zeros_like(normals)
   for j in range(3):
    np.add.at(tg,idx[:,j],unit((a*v[:,1:]-c*u[:,1:])*sign))
    np.add.at(bt,idx[:,j],unit((c*u[:,:1]-a*v[:,:1])*sign))
   tg-=normals*(tg*normals).sum(1)[:,None]
   bad=np.linalg.norm(tg,axis=1)<.0001
   aux=normals[bad]
   tg[bad]=np.cross(aux,np.eye(3)[np.argmin(abs(aux),axis=1)])
   tg=unit(tg);w=np.where((np.cross(normals,tg)*bt).sum(1)<0,-1,1)
   buf=np.column_stack([tg,w]).astype('<f4').tobytes()
   ids['TANGENT']=len(g['accessors'])
   g['accessors'].append(dict(bufferView=len(g['bufferViews']),componentType=5126,count=len(tg),type='VEC4'))
   g['bufferViews'].append(dict(buffer=0,byteOffset=len(binary),byteLength=len(buf),target=34962))
   binary=binary+buf
 g['buffers'][0]['byteLength']=len(binary)
 desc=json.dumps(g,separators=(',',':')).encode();desc+=b' '*(-len(desc)%4)
 file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(binary)+len(desc)+28,len(desc),b'JSON')+desc+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
for f in Path.cwd().glob('**/*.glb'):process(f)
