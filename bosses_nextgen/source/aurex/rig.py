# Pose channels use world-oriented, parallel rest bones.
arm=bpy.data.armatures.new('Aurex')
rig=bpy.data.objects.new('Aurex '+ID+'',arm);sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,loc,parent=None,h=.42):
 b=arm.edit_bones.new(name);b.head=loc;b.tail=V(loc)+V((0,0,h))
 pivots[name]=(V(loc),parent)
 if parent:b.parent=arm.edit_bones[parent]
for name,(loc,par) in list(pivots.items()):bone(name,loc,par)
bpy.ops.object.mode_set(mode='OBJECT');arm.display_type='STICK'
obj.parent=rig;mod=obj.modifiers.new('Sacred joints','ARMATURE');mod.object=rig
rig.animation_data_create()
R=Matrix.Rotation(pi/2,4,'X');Ri=R.inverted()
def xyz(x=0,y=0,z=0):
 return Euler(tuple(math.radians(a) for a in (x,y,z)),'XYZ').to_matrix().to_4x4()
def gate(t,a,b):
 t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t)
run('motion')
if not quick or os.getenv('RIG'):
 for clip,duration in durations.items():
  action=bpy.data.actions.new(clip)
  rig.animation_data.action=action
  prev={}
  for frame in range(duration+1):
   mats=support(pose_move(clip,frame/duration),frame/duration,clip)
   for name,(v,par) in pivots.items():
    pb=rig.pose.bones[name];rest=pb.bone.matrix_local
    delta=rest.inverted()@(mats[par].inverted()@mats[name] if par else mats[name])@rest
    loc,quat,_=delta.decompose()
    if name in prev:quat.make_compatible(prev[name])
    prev[name]=quat
    pb.rotation_quaternion=quat;pb.location=loc
    for key in ['rotation_quaternion','location']:pb.keyframe_insert(data_path=key,frame=1+frame,group=name)
  rig.animation_data.action=None
  track=rig.animation_data.nla_tracks.new();track.name=clip;track.strips.new(clip,1,action);track.mute=True
 for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
 sc.frame_start=1;sc.frame_end=durations['idle']+1;sc.render.fps=24;sc.frame_set(1)
 obj.select_set(True)
 bpy.context.view_layer.update()
 if not quick:
  # Export the node maps and the occlusion attribute independently.
  link(base,p.inputs['Base Color'])
  obj.parent=None; bpy.context.view_layer.update()
  bpy.ops.export_scene.gltf(filepath=str(root/'glb'/(ID+'.glb')),export_format='GLB',use_selection=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_anim_slide_to_zero=True,export_image_format='AUTO',export_tangents=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_optimize_animation_size=True)
  obj.parent=rig
  link(mix.outputs[0],p.inputs['Base Color'])
  bpy.ops.file.pack_all()
 rig.animation_data.nla_tracks['idle'].mute=False
 sc.frame_set(1)
 print('Action names',list(durations),flush=True)
