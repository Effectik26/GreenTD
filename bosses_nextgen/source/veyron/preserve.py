from pathlib import Path
import bpy
from mathutils import Euler
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=30
bpy.ops.import_scene.gltf(filepath=str(root/'glb/Veyron.glb'),bone_heuristic='BLENDER',import_pack_images=True)
rig=next(o for o in sc.objects if o.type=='ARMATURE')
print('ARM',len(rig.data.bones),'ACT',[a.name for a in bpy.data.actions],flush=True)
assert len(rig.data.bones)>=24 and len(bpy.data.actions)==7
bpy.ops.file.pack_all()
assert len([im for im in bpy.data.images if im.packed_file])>=6
for a in bpy.data.actions:a.use_fake_user=True
for t in rig.animation_data.nla_tracks:t.mute=True
rig.animation_data.action=next(a for a in bpy.data.actions if a.name.startswith('idle'))
sc.frame_start=0;sc.frame_end=120;sc.frame_set(0)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   a=area.spaces.active
   a.region_3d.view_location=(.66,0,3.12)
   a.region_3d.view_distance=10.9
   a.region_3d.view_rotation=Euler((1.478,0,-.204)).to_quaternion()
   a.overlay.show_overlays=False
   a.shading.color_type='MATERIAL'
   a.shading.type='MATERIAL'
bpy.context.view_layer.objects.active=rig
bpy.context.preferences.filepaths.save_version=0
dest=str(root/'blend/Veyron.blend')
bpy.ops.wm.save_as_mainfile(filepath=dest,compress=True)
bpy.ops.wm.open_mainfile(filepath=dest)
assert len(bpy.data.actions)==7 and len([im for im in bpy.data.images if im.packed_file])>=6
print('Packed source verified')
