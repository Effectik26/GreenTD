"""Blender 4.3, run with -b --factory-startup --python-exit-code 1 -P dealer.py."""
from pathlib import Path
import bpy, numpy as np
from mathutils import Matrix,Vector
from math import sin, cos, pi, tau
root=Path(__file__).resolve().parent
assets=root.parent/'app/public'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(assets/'vale15.glb'))
rig=bpy.data.objects['Armature']
actor=bpy.data.objects['Vanguard']
mesh=actor.data
for track in list(rig.animation_data.nla_tracks):
 if track.name not in ('idle','cast'):rig.animation_data.nla_tracks.remove(track)
rig.animation_data.action=None
bpy.context.scene.frame_set(0)
# Repaint the dealer's shared UV regions. Blender pixels start at bottom left.
y,x=np.mgrid[:384,:384]/384
A=np.abs((x*7)%1-.5);B=np.abs((y*4)%1-.5)
stitch=np.exp(-((A+B-.43)*28)**2)+.8*np.exp(-((A+B-.24)*34)**2)
border=np.exp(-((abs(y-.5)-.38)*66)**2)
filigree=np.exp(-((np.sin(8*pi*x+2*np.sin(y*4*pi))-.3)*7)**2)
rng=np.random.default_rng(153)
for i in (0,1,2):
 img=bpy.data.images['Image_'+str(i)]
 data=np.array(img.pixels[:],dtype=np.float32).reshape(1536,384,4)
 for row,motif in ((1,stitch+border),(2,filigree+.9*border)):
  part=data[row*384:row*384+384,:,:3]
  if i==0:
   part*=.84+.1*np.sin(x*24*pi)[:,:,None]+.06*rng.normal(size=(*x.shape,1))
   part[:]+=motif[...,None]*np.array([.3,.21,.08])
  elif i==1:
   part[:,:,1]=(.73 if row==1 else .41)-.16*motif+.03*rng.normal(size=x.shape)
   part[:,:,2]=.11+.47*motif if row==1 else .81
  else:
   dy,dx=np.gradient(motif)
   part[:,:,0]-=.17*dx;part[:,:,1]-=.17*dy
 img.pixels.foreach_set(data.clip(0,1).ravel())
 img.filepath_raw='//Fortune_'+['Damask','Alloy','Engraving'][i]+'.png'
 img.file_format='PNG'
 img.update();img.pack()
def rgb(code):
 return tuple(int(code[i:i+2],16)/255 for i in [0,2,4])+(1,)
palette={'da8550':'73a965','812255':'832129','632f66':'662023','9b3d4d':'bc3431','462135':'321b18','f3ae41':'cf8a33','ffc34e':'efb14d','ffbf42':'59ffce','485567':'28404c','212038':'1b1820','996332':'754222'}
paint=mesh.color_attributes[0]
for e in paint.data:
 k=''.join('%02x'%round(t*255)for t in e.color_srgb[:3])
 if k in palette:e.color_srgb=rgb(palette[k])
center=Vector((0,-.162,1.655))
tilt=Matrix.Rotation(-.73,3,'X')
def head(p):return center+Vector((0,-.084,.10))+1.22*(tilt@(Vector(p)-center))
for v in mesh.vertices:
 bone=actor.vertex_groups[max(v.groups,key=lambda g:g.weight).group].name
 if bone=='Head':v.co=head(v.co)
 elif bone in ('Spine','ArmL','ArmR','ForearmL','ForearmR'):v.co.x*=1.09
# All jewellery bound to Head using the original UV atlas, as a single batch.
points=[];faces=[];attrs=[]
def loft(rows,n,c,region=1,closed=False):
 start=len(points)
 for j,(p,a,b) in enumerate(rows):
  for k in range(n):
   ang=tau*k/n
   points.append(head(Vector(p)+Vector(a)*cos(ang)+Vector(b)*sin(ang)))
   if j==0 and not closed:continue
   u=start+((j-1)%len(rows))*n;v=start+j*n
   faces.append((u+k,u+(k+1)%n,v+(k+1)%n,v+k))
   attrs.append((rgb(c),region,k/n,(k+1)/n,((j-1)%len(rows))/len(rows),(j or len(rows))/len(rows)))
def lathe(p,rx,ry,h,c,reg=1,n=16):
 x,y,z=p
 loft([((x,y,z+h*sin(v)),(rx*cos(v),0,0),(0,ry*cos(v),0)) for v in np.linspace(-pi/2,pi/2,7)],n,c,reg)
def hoop(p,rx,ry,r,vertical=False,c='e7a642'):
 x,y,z=p
 rows=[]
 for t in np.linspace(0,tau,28,endpoint=False):
  if vertical:rows.append(((x+rx*cos(t),y,z+ry*sin(t)),(r*cos(t),0,r*sin(t)),(0,r,0)))
  else:rows.append(((x+rx*cos(t),y+ry*sin(t),z),(r*cos(t),r*sin(t),0),(0,0,-r)))
 loft(rows,7,c,1,True)
for d in (-1,1):
 # Tapered prongs of carved ivory and gold collars.
 rows=[]
 for u in np.linspace(0,1,14):
  r=.058*(1-u**1.65)+.0001
  rows.append(((d*(.137+.095*u+.014*sin(pi*u)),-.471-.105*sin(u*2.2),1.45+.286*u),(r,0,0),(0,r,0)))
 loft(rows,14,'fff1c1',0)
 for j in (3,5):hoop(rows[j][0],rows[j][1][0],rows[j][1][0],.009)
 hoop((d*.335,-.177,1.56),.065,.096,.014,True)
 lathe((d*.335,-.177,1.456),.03,.026,.043,'1ac9a4',3,7)
 lathe((d*.106,-.434,1.677),.013,.008,.025,'142431',0,8)
 # Dark arched brows and side locks.
 loft([((d*x,y,z),(0,r,0),(0,0,r*.75)) for x,y,z,r in [(.012,-.385,1.697,.018),(.12,-.41,1.73,.039),(.204,-.36,1.75,.027),(.27,-.305,1.773,.001)]],10,'392224',2)
for z,rx,ry in [(1.842,.331,.281),(1.91,.29,.249),(1.967,.246,.212)]:
 hoop((0,-.134,z),rx,ry,.012)
for i in range(1,8):
 for d in (-1,1):
  t=d*i*.213
  lathe((.32*sin(t),-.134-.276*cos(t),1.873),.017,.018,.023,'fbd681',1,8)
lathe((0,-.462,1.921),.055,.034,.076,'17c992',3,6)
hoop((0,-.544,1.561),.038,.039,.009,True)
extra=bpy.data.meshes.new('Goldsmith')
extra.from_pydata(points,[],faces)
extra.materials.append(mesh.materials[0])
extra.update()
uv=extra.uv_layers.new(name=mesh.uv_layers[0].name)
col=extra.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
for p,(color,t,u,v,s,e) in zip(extra.polygons,attrs):
 p.use_smooth=True
 for idx,(a,b) in zip(p.loop_indices,[(u,s),(v,s),(v,e),(u,e)]):
  col.data[idx].color_srgb=color
  uv.data[idx].uv=(a,1-(t+.06+.87*b)/4)
obj=bpy.data.objects.new('Court jeweller',extra)
bpy.context.collection.objects.link(obj)
obj.vertex_groups.new(name='Head').add(list(range(len(points))),1,'REPLACE')
obj.modifiers.new('Armature','ARMATURE').object=rig
obj.parent=rig
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True);actor.select_set(True)
bpy.context.view_layer.objects.active=actor
bpy.ops.object.join()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Fortune.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(assets/'valefortune.glb'),export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=93,export_force_sampling=True)
