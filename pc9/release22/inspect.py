import bpy,collections
m=bpy.data.objects['High Roller'].data
print(len(m.vertices),len(m.polygons),m.validate(verbose=True))
print(collections.Counter(round(v.co.y,2)for v in m.vertices if v.co.y>.65))
print([(a.name,a.data_type,a.domain) for a in m.attributes])
print([(x.type,x.layer_name if x.type=='VERTEX_COLOR' else '')for x in m.materials[0].node_tree.nodes])
