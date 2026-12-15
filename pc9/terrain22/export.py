# Re-export manually edited meshes, without regenerating or rebaking the .blend.
import bpy, sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
expected={'Slate0','Slate1','Slate2','Reed','Fern','Sorrel','Leaves','Aster'}
bpy.ops.object.select_all(action='DESELECT')
for name in sorted(expected):
 obj=bpy.context.scene.objects[name]
 assert obj.type=='MESH' and obj.data.uv_layers and obj.data.color_attributes,name
 obj.select_set(True)
 # Simplify only the export. The editable source retains all bevels and AO.
 factor={'Slate0':.17,'Slate1':.31,'Slate2':.43,'Fern':.48,'Reed':.51,'Sorrel':.64,'Aster':.62,'Leaves':.65}[name]
 modifier=obj.modifiers.new('RTS',type='DECIMATE')
 modifier.ratio=factor
bpy.ops.export_scene.gltf(filepath=str(out/'understory.glb'),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_normals=True,export_texcoords=True,export_yup=True)
