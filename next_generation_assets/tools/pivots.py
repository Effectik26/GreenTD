from pathlib import Path
import json,struct
def rest(f):
 b=f.read_bytes();n=int.from_bytes(b[12:16],'little');g=json.loads(b[20:20+n]);binary=b[28+n:]
 for clip in g['animations']:
  for ch in clip['channels']:
   if ch['target']['path']!='translation':continue
   node=g['nodes'][ch['target']['node']]
   if 'translation' in node:continue
   a=g['accessors'][clip['samplers'][ch['sampler']]['output']]
   v=g['bufferViews'][a['bufferView']]
   pos=struct.unpack_from('<3f',binary,v.get('byteOffset',0)+a.get('byteOffset',0))
   if max(map(abs,pos))>.0001:node['translation']=pos
 desc=json.dumps(g,separators=(',',':')).encode();desc+=b' '*(-len(desc)%4)
 f.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(binary)+len(desc)+28,len(desc),b'JSON')+desc+b[20+n:])
if __name__=='__main__':
 for f in Path('towers').glob('*/*.glb'):rest(f)
