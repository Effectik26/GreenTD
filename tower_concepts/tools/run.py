import bpy,sys
from pathlib import Path
folder=Path(__file__).resolve().parent
exec(compile((folder/'forge.py').read_text(),str(folder/'forge.py'),'exec'))
def studio():
 sc.render.engine='CYCLES';sc.cycles.samples=6
 sc.cycles.use_denoising=False
 sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=2
 sc.cycles.sample_clamp_indirect=4
 sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=92
 sc.render.resolution_percentage=100
 sc.view_settings.view_transform='AgX'
 sc.view_settings.look='AgX - Medium High Contrast'
 sc.world=bpy.data.worlds.new('Twilight')
 sc.world.color=(.25,.31,.44)
 bpy.ops.mesh.primitive_plane_add(size=120,location=(0,0,-.004))
 floor=bpy.context.object;floor.name='Obsidian'
 tile=bpy.data.materials.new('Midnight slate');tile.use_nodes=True
 p=tile.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(.032,.043,.067,1)
 p.inputs['Roughness'].default_value=.53
 floor.data.materials.append(tile)
 cam=bpy.data.objects.new('Portrait',bpy.data.cameras.new('Orthographic'))
 sc.collection.objects.link(cam)
 sc.camera=cam;cam.data.type='ORTHO'
 for name,p,tint,w,size in [('Softbox',(-3,-4,6),(1,.82,.64),620,4),('Rim',(2,3.2,5),(.42,.66,1),900,3),('Strip',(5,-2,3),(1,.86,.73),240,3)]:
  light=bpy.data.lights.new(name,'AREA');light.energy=w;light.color=tint;light.shape='DISK';light.size=size
  l=bpy.data.objects.new(name,light);sc.collection.objects.link(l);l.location=p;l.rotation_euler=(V((0,0,1))-V(p)).to_track_quat('-Z','Y').to_euler()
def view(az,el,scale,w,h,center=(0,0,1.46)):
 cam=sc.camera;cam.data.ortho_scale=scale
 a=rad(el)
 eye=polar(rad(az),cos(a),sin(a))
 cam.location=V(center)+eye*30;cam.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
 sc.render.resolution_x=w;sc.render.resolution_y=h
def shot(name):
 sc.render.filepath=str(name)+'.jpg'
 bpy.ops.render.render(write_still=True)
def make(idx,draft):
 global root,origins,tag,meshes,base,collection
 blank();material();F=families[idx];dst=ROOT/F;dst.mkdir(exist_ok=True)
 group=bpy.data.collections.new(F);sc.collection.children.link(group)
 for l in range(1,4):
  tag=F+'_T'+str(l);random.seed(100*idx+l)
  collection=bpy.data.collections.new(tag);group.children.link(collection)
  meshes={};origins={}
  root=add('Root');root['family']=F;root['tier']=l
  base=part('Keep')
  globals()[F.lower()](l)
  finish()
  sc.frame_set(1);bpy.context.view_layer.update()
  print(tag,sum(sum(len(p.vertices)-2 for p in ob.data.polygons) for ob in meshes),flush=True)
  if not draft:
   bpy.ops.object.select_all(action='DESELECT')
   for ob in collection.objects:ob.select_set(True)
   bpy.context.view_layer.objects.active=root
   bpy.ops.export_scene.gltf(filepath=str(dst/(tag+'.glb')),use_selection=True,export_extras=True,export_tangents=True,export_animation_mode='NLA_TRACKS',export_force_sampling=False,export_image_format='JPEG',export_jpeg_quality=77,export_frame_range=False,export_optimize_animation_size=True)
   sys.path.insert(0,str(folder));from pack import encode
   file=dst/(tag+'.glb');encode(file,file,True)
  root.location.x=(l-2)*2.48
  root.rotation_euler.z=-.37
 studio();view(0,24,7.68,1680,860)
 if draft:
  sc.cycles.samples=4;sc.render.resolution_percentage=65;shot('/tmp/'+F)
 else:
  sc.frame_end=97
  bpy.ops.wm.save_as_mainfile(filepath=str(dst/(F+'.blend')),compress=True,relative_remap=True)
exec(compile((folder/'studio.py').read_text(),str(folder/'studio.py'),'exec'))
args=sys.argv[sys.argv.index('--')+1:]
for i in map(int,args[1:]):
 if args[0]!='plates':make(i,args[0]=='draft')
 if args[0] in ('plates','all'):plates(i)
