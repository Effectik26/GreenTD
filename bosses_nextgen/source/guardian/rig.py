# Pose channels use world-oriented, parallel rest bones.
arm=bpy.data.armatures.new('Elder • articulated heartwood')
rig=bpy.data.objects.new('Forest Guardian',arm);sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
pivots={}
def bone(name,loc,parent=None,h=.42):
 b=arm.edit_bones.new(name);b.head=loc;b.tail=V(loc)+V((0,0,h))
 pivots[name]=(V(loc),parent)
 if parent:b.parent=arm.edit_bones[parent]
bone('Hips',(0,0,2.77),None,.58)
bone('Trunk',(0,0,3.22),'Hips',1.91)
bone('Crown',(0,-.501,5.45),'Trunk',.81)
bone('Tassel',(0,-1,3.04),'Hips')
for side in (-1,1):
 k=tag(side)
 bone('Bough'+k,(1.875*side,0,5.091),'Trunk')
 bone('Burl'+k,(2.408*side,-.109,3.68),'Bough'+k)
 bone('Fist'+k,(2.741*side,-.527,2.694),'Burl'+k)
 bone('Thigh'+k,(.676*side,.026,2.788),'Hips')
 bone('Shin'+k,(1.119*side,-.253,1.777),'Thigh'+k)
 bone('Root'+k,(1.46*side,.014,.5),'Shin'+k)
 bone('Tassel'+k,(.47*side,-.867,3.062),'Hips')
bpy.ops.object.mode_set(mode='OBJECT');arm.display_type='STICK'
obj.parent=rig;mod=obj.modifiers.new('Sacred joints','ARMATURE');mod.object=rig
rig.animation_data_create()
R=Matrix.Rotation(pi/2,4,'X');Ri=R.inverted()
def xyz(x=0,y=0,z=0):
 return Euler(tuple(math.radians(a) for a in (x,y,z)),'XYZ').to_matrix().to_4x4()
def gate(t,a,b):
 t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t)
def pose_move(clip,t):
 u=t*pi*2;w=sin(u);breathe=sin(u-.46);phase=cos(u)
 walk=clip=='walk'
 sway=.122*w if walk else .024*w
 h=.034*breathe-.028;forward=.017*w;roll=-1.1*w;yaw=1.53*w;lean=4.2+1.9*phase
 chin=2.7*breathe;neck=3.4*w;opening=.8*w
 blow=windup=collapse=fall=shock=spell=rise=0
 if walk:
  h=-.11-.085*cos(u*2);yaw=-7.3*phase;lean=5+2.1*sin(2*u);roll=-3.3*w
  chin=-4+2.6*sin(u*2-.63)
 if clip=='attack':
  windup=gate(t,0,.32)-gate(t,.32,.516)
  blow=gate(t,.327,.53)-gate(t,.63,1)
  shock=sin((t-.53)*41)*max(0,1-(t-.53)*6) if t>.53 else 0
  h=.166*windup-.638*blow-.081*shock;forward=-.409*blow
  lean=-17*windup+42*blow;roll=7*windup+12*blow;yaw=22*windup-21*blow
  neck=-yaw*.67;chin=-lean*.57;sway=.17*windup-.104*blow
 if clip=='hit':
  shock=gate(t,0,.216)-gate(t,.216,1)
  lean=-15*shock;chin=-9*shock+10*sin(pi*t)**2
  roll=7*shock;yaw=-16*shock
  h=-.211*shock;forward=.195*shock
 if clip=='death':
  shock=gate(t,0,.167)-gate(t,.167,.32)
  collapse=gate(t,.122,.51)
  fall=gate(t,.391,.755)
  end=gate(t,.741,1)
  lean=-9*shock+26*collapse+54*fall+4*end;roll=7*collapse-5*fall;yaw=5*shock-6*collapse
  h=-.924*collapse-.037*fall;forward=-.452*collapse-.137*fall
  chin=-14*shock+14*collapse+23*end;neck=13*end
 if clip=='spawn':
  rise=1-gate(t,.085,.828);spell=.72*math.sin(pi*t)**4
  lean=46*rise-12*spell;chin=16*rise-8*spell;h=-.922*rise;forward=-.293*rise
 if clip=='cast':
  spell=gate(t,.12,.43)-gate(t,.71,1)
  windup=gate(t,0,.18)-gate(t,.19,.43)
  h=.127*spell-.278*windup;lean=-11*spell+15*windup;chin=-16*spell+11*windup
 mats={}
 def put(key,rot,shift=None,absolute=False):
  v,par=pivots[key];p=V(v)
  if par:p=mats[par]@p
  if shift is not None:p=V(shift) if absolute else p+V(shift)
  mats[key]=Matrix.Translation(p)@rot@Matrix.Translation(-v)
 put('Hips',xyz(0,roll*.13,-yaw*.28),(sway,forward,h))
 torso=xyz(lean,roll,yaw)
 put('Trunk',torso)
 put('Crown',torso@xyz(chin,.57*opening,neck))
 flap=min(0,h)*40
 put('Tassel',xyz(flap-2+3*w if not walk else -17-11*cos(u*2),1.2*w,0))
 for side in (-1,1):
  k=tag(side)
  ax=3+1.85*w;ay=-side*(1.47+1.2*phase);az=yaw*.5
  bx=-14-3*phase;by=side*4;bz=-side*9+2*w
  if walk:ax=side*phase*24;bx=-13+22*side*cos(u-.43);ay-=side*4.5
  if clip=='attack':
   if side==1:
    ax=-138*windup-30*blow+shock*4;ay=-24*windup+6*blow;az=-11*blow
    bx=-188*windup-23*blow;bz=-44*blow;by=28*blow
   else:
    ax=26*blow-27*windup;ay=29*blow+17*windup;bx=-14*windup+11*blow
  if clip=='hit':ax=19*shock;bx=-27*shock
  if clip=='death':
   ax=3*shock-19*collapse+46*fall;bx=-44*collapse-14*fall;ay=-side*9*collapse;by=side*12*fall
  if clip in ('spawn','cast'):
   ax=-54*spell-2*rise;ay=-side*(59*spell+15*rise);bx=-117*spell-27*rise;by=-side*(39*spell);bz=side*22*spell
  put('Bough'+k,xyz(ax,ay,az))
  put('Burl'+k,xyz(bx,by,bz))
  wrist=xyz(bx*.83+32*fall+3.3*w,by,bz+side*3*phase)
  put('Fist'+k,wrist)
  # Floor support at the end of the fall.
  minimum=min((mats['Fist'+k]@verts[j]).z for j in groups['Fist'+k])
  if minimum<.018:mats['Fist'+k]=Matrix.Translation((0,0,.018-minimum))@mats['Fist'+k]
  # Solve a two-link leg in the sagittal plane for a planted ankle and a raised toe.
  step=(.585*phase*side if walk else 0)
  up=(.318*max(0,w*side)**2 if walk else 0)
  hip=mats['Hips']@pivots['Thigh'+k][0]
  ankle=V((1.46*side,.014+step,.483+up+.93*fall))
  delta=ankle-hip
  l1=math.hypot(.279,1.011);l2=math.hypot(.267,1.277)
  dist=min(l1+l2-.00001,max(.45,math.hypot(delta.y,delta.z)))
  ang=atan2(delta.y,-delta.z)
  a1=math.acos((l1*l1+dist*dist-l2*l2)/(2*l1*dist))
  a2=math.acos((l2*l2+dist*dist-l1*l1)/(2*l2*dist))
  thigh=math.degrees(ang-a1+math.atan2(.279,1.011))
  shin=math.degrees(ang+a2-math.atan2(.267,1.277))
  put('Thigh'+k,xyz(thigh))
  put('Shin'+k,xyz(shin))
  foot=xyz((6*w*side if walk and up>.01 else 0)+54*fall)
  put('Root'+k,foot,ankle,True)
  low=min((mats['Root'+k]@verts[j]).z for j in groups['Root'+k])
  mats['Root'+k]=Matrix.Translation((0,0,.006+up-low))@mats['Root'+k]
  put('Tassel'+k,xyz(min(-2,thigh*.953-5+side*2*phase),-side*.5*flap,-side*4*phase))
 return mats
durations={'idle':96,'walk':40,'attack':38,'hit':19,'death':68,'spawn':52,'cast':64}
if not quick or os.getenv('RIG'):
 for clip,duration in durations.items():
  action=bpy.data.actions.new(clip)
  rig.animation_data.action=action
  prev={}
  for frame in range(duration+1):
   mats=pose_move(clip,frame/duration)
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
 sc.frame_start=1;sc.frame_end=97;sc.render.fps=24;sc.frame_set(1)
 obj.select_set(True)
 bpy.context.view_layer.update()
 if not quick:
  # Export the node maps and the occlusion attribute independently.
  link(base,p.inputs['Base Color'])
  obj.parent=None; bpy.context.view_layer.update()
  bpy.ops.export_scene.gltf(filepath=str(root/'Guardian.glb'),export_format='GLB',use_selection=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_anim_slide_to_zero=True,export_image_format='AUTO',export_tangents=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_optimize_animation_size=True)
  obj.parent=rig
  link(mix.outputs[0],p.inputs['Base Color'])
  bpy.ops.file.pack_all()
 rig.animation_data.nla_tracks['idle'].mute=False
 sc.frame_set(1)
 print('Action names',list(durations),flush=True)
if os.getenv('MOTION'):exec((root/'source/motion.py').read_text())
