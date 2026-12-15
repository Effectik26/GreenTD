import bpy,collections
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/workspace/work/pc9/app/public/vale15.glb')
m=bpy.data.objects['Vanguard'].data
print([(i.name,i.size[:])for i in bpy.data.images],[(n.type,n.image.name if n.type=='TEX_IMAGE' else None) for n in m.materials[0].node_tree.nodes])
c=m.color_attributes[0]
print(c.domain,c.data_type,collections.Counter(tuple(round(a,3)for a in v.color[:3])for v in c.data).most_common(18))
print(bpy.data.objects['Armature'].animation_data.action)
