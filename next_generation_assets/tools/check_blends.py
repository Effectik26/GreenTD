import bpy
from pathlib import Path
import json
audit={}
for p in sorted(Path.cwd().glob('**/*.blend')):
 bpy.ops.wm.open_mainfile(filepath=str(p))
 missing=[im.filepath for im in bpy.data.images if im.filepath and not im.packed_file and not Path(bpy.path.abspath(im.filepath,library=im.library)).exists()]
 audit[p.name]=dict(missing=missing,meshes=sum(o.type=='MESH' for o in bpy.context.scene.objects),rigs=sum(o.type=='ARMATURE' for o in bpy.context.scene.objects))
Path('documentation/blender.json').write_text(json.dumps(audit,indent=1))
print('TOTAL',len(audit),'missing',sum(len(r['missing'])for r in audit.values()))
