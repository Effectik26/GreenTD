"""Blender 4.3+ CLI: generate editable meshes, bake contact AO and export to GreenTD."""
import bpy, math, random,sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
root=Path(__file__).resolve().parent
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=12
sc.cycles.use_denoising=False
sc.render.bake.target='VERTEX_COLORS'
random.seed(84)
U=random.uniform
def vec(a,d,h):return Vector((cos(a)*d,sin(a)*d,h))
def tint(c,k):return tuple(min(v*k,1.) for v in c)+(1.,)
def init():
 global vertices,colors,uv,faces
 vertices=[];colors=[];uv=[];faces=[]
def add(v,c,u,t):
 vertices.append(tuple(v));colors.append(c);uv.append((u,t));return len(vertices)-1
def finish(name,loc,smooth=False):
 data=bpy.data.meshes.new(name);data.from_pydata(vertices,[],faces);data.update()
 obj=bpy.data.objects.new(name,data);sc.collection.objects.link(obj);obj.location=loc
 for poly in data.polygons:poly.use_smooth=smooth
 tex=data.uv_layers.new(name='UVMap')
 for l in data.loops:tex.data[l.index].uv=uv[l.vertex_index]
 col=data.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
 for i,c in enumerate(colors):col.data[i].color=c
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 bsdf=mat.node_tree.nodes.get('Principled BSDF')
 bsdf.inputs['Roughness'].default_value=.91
 v=mat.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='COLOR_0'
 mat.node_tree.links.new(v.outputs['Color'],bsdf.inputs['Base Color'])
 obj.data.materials.append(mat)
 return obj
def column(pos,r,h,angle,n):
 profile=[(-.34,.79),(0,1),(.38,.94),(.64,.86),(.8,.91),(.92,.72),(1,.52),(1.03,.08)]
 radii=[U(.85,1.19) for _ in range(n)]
 tilt=U(-.25,.25)
 for k,(z,scal) in enumerate(profile):
  ring=[]
  for j in range(n+1):
   idx=j%n
   a=angle+2*pi*idx/n+.16*z
   v=vec(a,scal*r*radii[idx],h*(z+tilt*cos(a)*scal*.61))
   v.y*=.73;v.x+=h*z*.16
   c=(.39,.45,.53) if z<.85 else (.56,.61,.64)
   if z>.87 and sin(a*2+angle)>.12:c=(.48,.63,.29)
   ring.append(add(v+pos,tint(c,.89+.15*sin(4*a+angle)+z*.19),j/n,z*.73+.24))
  if k:
   for j in range(n):faces.append((prev[j],prev[j+1],ring[j+1],ring[j]))
  prev=ring
 faces.append(tuple(ring[:-1]))
for j in range(3):
 init()
 column(vec(0,0,0),.48,.61+j*.19,.8*j,9)
 for k in range(3+j):
  a=U(0,6.28);column(vec(a,U(.2,.42),-.029),U(.14,.28),U(.17,.52),a,7)
 finish('Slate'+str(j),(j*3.,0,0))
def leaf(base,a,length,width,height,curve,c,steps=5):
 for j in range(steps+1):
  t=j/steps
  p=base+vec(a,t*length,height*t+sin(t*pi)*curve)
  w=width*(.023+sin(pi*t)**.73)
  ids=[]
  for r in [-1,0,1]:
   v=p+vec(a+pi/2,r*w,(1-abs(r))*w*.37+r*w*.12)
   ids.append(add(v,tint(c,(.44+.65*t)*(1.3 if not r else 1.07+.17*r)),r*.5+.5,t))
  if j:
   for b in [0,1]:faces.append((last[b],ids[b],ids[b+1],last[b+1]))
  last=ids
for name in ['Reed','Sorrel','Fern','Aster','Leaves']:
 init()
 for k in range({'Reed':17,'Sorrel':10,'Fern':5,'Aster':8,'Leaves':11}[name]):
  a=k*2.399+U(-.45,.45);p=vec(a,U(.01,.105),0)
  if name=='Reed':leaf(p,a,U(.1,.23),U(.008,.019),U(.12,.37),.049,(.33,.48,.069),3)
  if name=='Sorrel':leaf(p,a,U(.14,.32),U(.033,.061),U(.07,.24),.092,(.085,.39,.119))
  if name=='Leaves':leaf(vec(a,U(.06,.31),.011+k*.002),a+.91,U(.11,.19),.042,.013,.015,random.choice([(.76,.25,.035),(.62,.42,.06),(.48,.14,.018)]),3)
  if name=='Fern':
   leaf(p,a,.39,.012,.16,.14,(.22,.44,.065))
   for j in range(1,7):
    t=j/7
    for d in [-1,1]:leaf(p+vec(a,.39*t,t*.16+sin(t*pi)*.14),a+1.15*d,.16-.11*t,.027-t*.014,.032,.017,(.15,.43,.107),2)
  if name=='Aster':
   leaf(p,a,.16,.027,.1,.06,(.19,.34,.072),3)
   if k<4:
    h=U(.19,.33)
    leaf(p,a,.044,.009,h,0,(.11,.31,.04),2)
    for j in range(6):leaf(p+vec(a,.044,h),j*pi/3,.058,.022,.02,.014,(.68,.42,.92) if k%2 else (1,.68,.19),2)
 finish(name,(len(sc.objects)*2.,3,0),True)
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=list(sc.objects)[0]
orig={}
for obj in sc.objects:
 attr=obj.data.color_attributes
 orig[obj.name]=[tuple(d.color) for d in attr[0].data]
 attr.active_color=attr[0]
bpy.ops.object.bake(type='AO',target='VERTEX_COLORS',use_clear=True)
for o in sc.objects:
 data=o.data.color_attributes[0].data
 ao=[max(0,min(1,d.color[0])) for d in data]
 print('AO',o.name,len(ao),min(ao),max(ao))
 assert max(ao)>.01
 for d,c,k in zip(data,orig[o.name],ao):d.color=tint(c[:3],.53+.47*k)
sc.render.engine='BLENDER_EEVEE_NEXT'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Understory.blend'),compress=True)
exec(compile((root/'export.py').read_text(),str(root/'export.py'),'exec'))
