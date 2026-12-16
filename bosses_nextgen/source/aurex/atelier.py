import bpy, os, math, random, json,sys
from math import sin,cos,pi,sqrt,atan2
from mathutils import Vector as V, Matrix, Euler
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[2]
quick=bool(os.getenv('DRAFT'))
random.seed(492)
rand=random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
verts=[];faces=[];maps=[];tones=[];groups={};smooth=[];kinds=[]
s=1;part='Trunk'
def point(v,t=1):
 p=V(v); p.x*=s
 groups.setdefault(part,[]).append(len(verts));verts.append(p);tones.append(t)
 return len(verts)-1
def poly(ids,k,uv,soft=False):
 if s<0:ids=ids[::-1];uv=uv[::-1]
 faces.append(tuple(ids));smooth.append(soft);kinds.append(k)
 a,b=k%4,k//4
 maps.append([((a+.018+.964*u)/4,1-(b+.018+.964*v)/4) for u,v in uv])
def span(A,B,k,v0,v1,soft=False):
 n=len(A)
 for j in range(n):
  l=(j+1)%n
  poly([A[j],A[l],B[l],B[j]],k,[(j/n,v0),((j+1)/n,v0),((j+1)/n,v1),(j/n,v1)],soft)
def cap(A,k,reverse=False):
 n=len(A)
 uvs=[(.5+.43*cos(j*2*pi/n),.5-.43*sin(j*2*pi/n)) for j in range(n)]
 poly(A[::-1] if reverse else A,k,uvs[::-1] if reverse else uvs)
def tube(k,pts,n=7,flat=1,tw=.15,rough=.05,soft=True,tone=1,closed=False):
 path=[V(p[:3]) for p in pts]
 lens=[0]
 for p,q in zip(path,path[1:]):lens.append(lens[-1]+(p-q).length)
 U=None;prev=None
 for i,(p,pt) in enumerate(zip(path,pts)):
  t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
  if U is None:U=V((1,0,0)) if abs(t.x)<.82 else V((0,1,0))
  U=(U-U.dot(t)*t).normalized();W=t.cross(U)
  frac=lens[i]/lens[-1]
  a=frac*tw+(pi/n)
  r=pt[3];w=pt[4] if len(pt)>4 else r*flat
  A=[]
  for j in range(n):
   h=j*2*pi/n+a
   f=1+rough*(sin(13*j+1.1*i)+.53*cos(2.5*j+i*.3))
   A.append(point(p+f*(U*cos(h)*r+W*sin(h)*w),tone*(1+rough*1.6*sin(9*j+i*.5))))
  if prev:span(prev,A,k,1-last,1-frac,soft)
  else:cap(A,k,True)
  last=frac;prev=A
 cap(A,k)
def twig(k,*p,**kw):tube(k,p,**kw)
def cord(k,points,r,n=5,**kw):tube(k,[(*p,r) for p in points],n,rough=.015,**kw)
def ring(k,x,y,z,rx,rz,r,n=10):
 cord(k,[(x+rx*sin(2*pi*j/n),y,z+rz*cos(2*pi*j/n)) for j in range(n+1)],r,5)
def plate(k,x,y,z,xy,d=.12,bevel=.78,slope=0,tilt=0,tone=1,facet=0):
 if sum(a*f-b*e for (a,b),(e,f) in zip(xy,xy[1:]+xy[:1]))<0:xy=xy[::-1]
 uv=[];A=[];B=[];C=[]
 rad=max(max(abs(a),abs(b))for a,b in xy)
 for i,(a,b) in enumerate(xy):
  Y=slope*a+tilt*b
  A.append(point((x+.89*a,y+d+.89*Y,z+.89*b),tone*.69))
  B.append(point((x+a,y+Y,z+b),tone))
  C.append(point((x+a*bevel,y+Y*bevel-.53*d,z+b*bevel),tone*(1.24 if b>0 else .95)))
  uv.append((.5+.45*a/rad,.5-.45*b/rad))
 cap(A,k,True);span(A,B,k,.93,.6);span(B,C,k,.6,.08)
 if facet:
  c=point((x,y-.53*d-facet,z),tone*1.15)
  for j in range(len(C)):poly([C[j-1],C[j],c],k,[uv[j-1],uv[j],(.5,.5)])
 else:poly(C,k,uv)
def diamond(k,x,y,z,w,h,d,tone=1):
 plate(k,x,y,z,[(0,h),(w,.035*h),(0,-h),(-w,.035*h)],d,.77,tone=tone,facet=d*.74)
def count():
 return sum(len(f)-2 for f in faces)

ID='Aurex'
pivots={}
def tag(v):return '.L' if v>0 else '.R'
def joint(name,loc,parent=None):
 global part
 part=name;pivots[name]=(V(loc),parent)
def run(f):exec((root/'source/aurex'/(f+'.py')).read_text(),globals())
run('lion')
s=1
print(ID, count(), len(pivots),flush=True)
# Concavity and short-range contact information in linear vertex colour
mesh=bpy.data.meshes.new('Aurex | L0')
mesh.from_pydata(verts,[],faces)
mesh.update()
uv=mesh.uv_layers.new(name='Treasury')
for p,uvs,soft in zip(mesh.polygons,maps,smooth):
 p.use_smooth=soft
 for l,xy in zip(p.loop_indices,uvs):uv.data[l].uv=xy
obj=bpy.data.objects.new('Aurex',mesh)
sc.collection.objects.link(obj)
for name,items in groups.items():
 obj.vertex_groups.new(name=name).add(items,1,'REPLACE')
# Blend the two sets of vertices across the rib cage.
for i in groups['Withers']:
 y=verts[i].y
 w=min(1,max(0,(y+.484)/1.35))
 if w:
  obj.vertex_groups['Withers'].add([i],1-w,'REPLACE')
  obj.vertex_groups['Haunch'].add([i],w,'REPLACE')
import bmesh
bm=bmesh.new();bm.from_mesh(mesh)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
bm.to_mesh(mesh);bm.free();mesh.update()
col=mesh.color_attributes.new(name='Patina',type='FLOAT_COLOR',domain='POINT')
if not quick:
 tree=BVHTree.FromPolygons(verts,faces)
 rays=[]
 for i in range(44):
  z=2*(i+.5)/44-1
  rays.append(V((sqrt(1-z*z)*sin(2.39996*i),sqrt(1-z*z)*cos(2.39996*i),z)))
for j,v in enumerate(mesh.vertices):
 val=tones[j]
 if not quick:
  origin=v.co+v.normal*.008
  occl=0
  for ray in rays:
   dot=v.normal.dot(ray)
   if dot<=0:continue
   d=tree.ray_cast(origin,ray,.62)[3]
   if d!=None:occl+=dot*(1-d/.62)**1.5
  val*=max(.32,1-.074*occl)
 col.data[j].color=(val,val,val,1)
mat=bpy.data.materials.new('Treasury gold • '+ID+'')
mesh.materials.append(mat);mat.use_nodes=True
nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
def node(typ,x,y):
 o=nodes.new(typ);o.location=(x,y);return o
def image(name,y,srgb=False):
 tex=node('ShaderNodeTexImage',-1120,y)
 im=bpy.data.images.load(str(root/('textures/'+ID+'/'+name+'.png')))
 im.colorspace_settings.name='sRGB' if srgb else 'Non-Color'
 tex.image=im
 return tex.outputs[0]
p=nodes.get('Principled BSDF')
base=image('BaseColor',670,True)
mix=node('ShaderNodeMixRGB',-464,601);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
vc=node('ShaderNodeVertexColor',-814,383);vc.layer_name='Patina'
link(base,mix.inputs[1]);link(vc.outputs[0],mix.inputs[2]);link(mix.outputs[0],p.inputs['Base Color'])
norm=node('ShaderNodeNormalMap',-614,-250);norm.inputs['Strength'].default_value=.74
link(image('NormalGL',-256),norm.inputs['Color']);link(norm.outputs[0],p.inputs['Normal'])
channels=node('ShaderNodeSeparateColor',-706,119);link(image('ORM',195),channels.inputs[0])
link(channels.outputs[1],p.inputs['Roughness']);link(channels.outputs[2],p.inputs['Metallic'])
oc=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
oc.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
group=node('ShaderNodeGroup',-426,96);group.node_tree=oc
link(channels.outputs[0],group.inputs[0])
link(image('Light',-630,True),p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=2.6
mat.use_backface_culling=False
if (root/'source/aurex/rig.py').exists():exec((root/'source/aurex/rig.py').read_text())
if not quick:
 bpy.context.preferences.filepaths.save_version=0
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    area.spaces.active.region_3d.view_location=(0,0,2.37);area.spaces.active.region_3d.view_distance=10.9
    area.spaces.active.region_3d.view_rotation=Euler((1.438,0,.358)).to_quaternion();area.spaces.active.overlay.show_overlays=False
    area.spaces.active.shading.type='MATERIAL'
 bpy.context.view_layer.objects.active=rig
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'blend'/(ID+'.blend')),compress=True)
