import bpy,math,json
from pathlib import Path
from mathutils import Vector
audit={}
for p in sorted(Path.cwd().glob('*/*.blend')):
 bpy.ops.wm.open_mainfile(filepath=str(p))
 arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
 body=next(o for o in bpy.context.scene.objects if o.name.endswith('_Body'))
 tracks=arm.animation_data.nla_tracks
 if 'death' not in tracks:continue
 for t in tracks:t.mute=t.name!='death'
 end=tracks['death'].strips[0].frame_end
 a=[]
 for j in range(11):
  bpy.context.scene.frame_set(round(1+(end-1)*j/10))
  e=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
  z=[(e.matrix_world@Vector(v)).z for v in e.bound_box]
  a.append([round(min(z),3),round(max(z),3)])
 audit[p.stem]=a
Path('documentation/death.json').write_text(json.dumps(audit,indent=2))
