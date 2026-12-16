from pathlib import Path
import sys,bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from status import families,R
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene;sc.frame_end=97
for i,f in enumerate(families):
 file=R/'towers'/f/(f+'.blend')
 with bpy.data.libraries.load(str(file),link=True) as (src,dst):
  assert f in src.collections
  dst.collections=[f]
 inst=bpy.data.objects.new(f,None)
 inst.instance_type='COLLECTION';inst.instance_collection=dst.collections[0]
 sc.collection.objects.link(inst)
 inst.location=(0,(6.5-i)*3.65,0)
bpy.ops.mesh.primitive_plane_add(size=90,location=(0,0,-.004))
tile=bpy.data.materials.new('Slate');tile.diffuse_color=(.033,.048,.077,1)
bpy.context.object.data.materials.append(tile)
for i,d in enumerate([(4,-7,9),(-6,3,6)]):
 data=bpy.data.lights.new('Skylight','SUN');data.energy=[2.25,1.53][i];data.angle=.265
 data.color=[(1,.84,.67),(.61,.79,1)][i]
 lamp=bpy.data.objects.new('Light',data);sc.collection.objects.link(lamp)
 lamp.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.objects.new('Survey',bpy.data.cameras.new('All towers'))
cam.data.type='ORTHO';cam.data.ortho_scale=49
sc.collection.objects.link(cam);sc.camera=cam
cam.location=(0,-29,60);cam.rotation_euler=(-Vector((0,-29,59))).to_track_quat('-Z','Y').to_euler()
sc.render.resolution_x=1024;sc.render.resolution_y=3072
sc.world=bpy.data.worlds.new('Ambient');sc.world.color=(.34,.42,.6)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.overlay.show_overlays=False
  a.spaces.active.region_3d.view_perspective='CAMERA'
  a.spaces.active.shading.color_type='TEXTURE'
  a.spaces.active.shading.show_cavity=True
bpy.ops.wm.save_as_mainfile(filepath=str(R/'preview/Gallery.blend'),compress=True,relative_remap=True)
bpy.ops.file.make_paths_relative();bpy.ops.wm.save_as_mainfile(filepath=str(R/'preview/Gallery.blend'),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(R/'preview/Gallery.blend'))
assert len(bpy.data.libraries)==14 and all(x.filepath.startswith('//') for x in bpy.data.libraries)
print('GALLERY OK',len(bpy.data.libraries))
