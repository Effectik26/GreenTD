import sys,json,struct
from pathlib import Path
def meta(f):
 b=f.read_bytes()
 g=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
 tri=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
 return {'mesh':f.stem,'triangles':tri,'materials':len(g['materials']),'animations':[a['name']for a in g.get('animations',[])],'skins':len(g.get('skins',[])),'fx':[a['name'] for a in g['nodes'] if 'FX_' in a.get('name','')]}
if __name__=='__main__':
 for f in Path(sys.argv[1]).glob('*.glb'):
  f.with_suffix('.json').write_text(json.dumps(meta(f),indent=2))
