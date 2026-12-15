import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=bpy.path.abspath('/workspace/work/pc9/app/public/vale15.glb'))
for o in bpy.context.scene.objects:
 print(o.name,o.type,tuple(o.dimensions),tuple(o.location))
 if o.type=='ARMATURE':
  print('bones',[(b.name,tuple(round(a,3) for a in b.head_local)) for b in o.data.bones]);print('anims',[(t.name,t.strips[0].action.name)for t in o.animation_data.nla_tracks])
 if o.type=='MESH':
  print(len(o.data.vertices),len(o.data.polygons),[v.name for v in o.vertex_groups],[c.name for c in o.data.color_attributes])
  for g in o.vertex_groups:
   pts=[v.co for v in o.data.vertices if any(q.group==g.index and q.weight>.49 for q in v.groups)]
   if pts:print(g.name,[(round(min(p[i] for p in pts),3),round(max(p[i] for p in pts),3)) for i in range(3)])
