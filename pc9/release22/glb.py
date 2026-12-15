import struct,json,numpy as np
f=open('app/public/valefortune.glb','rb');f.seek(12);n,t=struct.unpack('<II',f.read(8));g=json.loads(f.read(n));f.read(8);b=f.read()
print([(a['name'],len(a['channels']))for a in g['animations']])
print(g['materials'])
print(g['meshes'][0]['primitives'][0]['attributes'])
for k,i in g['meshes'][0]['primitives'][0]['attributes'].items():
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];data=np.frombuffer(b[v.get('byteOffset',0):][:v['byteLength']],{5126:'<f',5121:'B',5123:'<H'}[a['componentType']]).reshape(a['count'],-1)
 print(k,a['count'],data.min(0),data.max(0))
