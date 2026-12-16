import bpy, os
from pathlib import Path
r=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(r/'Guardian.blend'))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
m=next(o for o in bpy.context.scene.objects if o.type=='MESH')
print('VERTICES',len(m.data.vertices),'TRIS',len(m.data.loop_triangles),'BONES',len(rig.data.bones))
print('PACKED',[(i.name,i.size[0],bool(i.packed_file))for i in bpy.data.images if i.filepath])
print('NLA',[(a.name,a.mute)for a in rig.animation_data.nla_tracks])
assert len(rig.data.bones)==18 and len(rig.animation_data.nla_tracks)==7
assert all(i.packed_file for i in bpy.data.images if i.filepath)
assert not m.data.validate()
