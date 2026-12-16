"""GreenTD | Atelier. Blender 4.3. Run from tower_concepts/."""
import bpy, math, random, os, sys, json, struct
from math import sin, cos, pi, tau, radians as rad
from mathutils import Vector as V, Matrix as M
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
families=['Kestrel','Meridian','Redoubt','Rime','Crucible','Tempest','Requiem','Wildwood','Dawn','Rift']
titles=['Соколиный дозор','Меридиан','Редут','Иней','Горнило','Буря','Реквием','Древолесье','Заря','Разлом']
STEEL,GOLD,STONE,MARBLE,WOOD,BLUE,RED,COPPER,CYAN,FIRE,VIOLET,SOUL,SUN,ICE,LEAF,BLACK=range(16)
def blank():
 global sc
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.context.preferences.filepaths.save_version=0
 sc=bpy.context.scene
 sc.render.fps=24;sc.frame_end=96
 sc.unit_settings.system='METRIC'
def material():
 global mat
 mat=bpy.data.materials.new('Vesper | gilded masonry')
 mat.use_nodes=True;mat.use_backface_culling=True
 t=mat.node_tree;N=t.nodes;link=t.links.new
 p=N.get('Principled BSDF')
 def node(kind,x,y):
  n=N.new(kind);n.location=(x,y);return n
 def tex(name,y,raw=False):
  n=node('ShaderNodeTexImage',-990,y)
  n.image=bpy.data.images.load(str(ROOT/'textures'/(name+'.jpg')))
  if raw:n.image.colorspace_settings.name='Non-Color'
  return n.outputs[0]
 link(tex('Albedo',450),p.inputs['Base Color'])
 sep=node('ShaderNodeSeparateColor',-520,60)
 link(tex('ORM',60,True),sep.inputs[0])
 link(sep.outputs[1],p.inputs['Roughness']);link(sep.outputs[2],p.inputs['Metallic'])
 group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
 group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
 group.nodes.new('NodeGroupInput')
 out=node('ShaderNodeGroup',-240,265);out.node_tree=group
 link(sep.outputs[0],out.inputs[0])
 n=node('ShaderNodeNormalMap',-500,-335)
 n.inputs[0].default_value=.72
 link(tex('NormalGL',-330,True),n.inputs['Color']);link(n.outputs[0],p.inputs['Normal'])
 link(tex('Radiance',-735),p.inputs['Emission Color'])
 p.inputs['Emission Strength'].default_value=1.6

def polar(a,r,z):return V((sin(a)*r,-cos(a)*r,z))
def place(a,r,z,x=0):return polar(a,r,z)+V((cos(a)*x,sin(a)*x,0))
def angles(n,off=0):return [tau*i/n+off for i in range(n)]
def tr(p):return M.Translation(V(p))
def rot(a,axis='Z'):return M.Rotation(a,4,axis)
def add(name,mesh=None,p=(0,0,0),parent=None):
 ob=bpy.data.objects.new(tag+'_'+name,mesh);collection.objects.link(ob)
 if parent:ob.parent=parent;ob.location=V(p)-origins[parent]
 else:ob.location=p
 origins[ob]=V(p)
 return ob
def part(name,p=(0,0,0),parent=None):
 global current
 current=add(name,bpy.data.meshes.new(tag+'_'+name),p,parent or root)
 meshes[current]=([],[],[])
 return current
def select(obj):
 global current
 current=obj
def finish():
 for ob,(vs,fs,uv) in meshes.items():
  mesh=ob.data;mesh.from_pydata(vs,[],fs);mesh.update()
  if mesh.validate():raise ValueError(ob.name)
  mesh.materials.append(mat)
  layer=mesh.uv_layers.new(name='Atlas')
  layer.data.foreach_set('uv',uv)
  mesh.update()
def solid(vertices,facets):
 vs,fs,uv=meshes[current];offset=len(vs)
 p=origins[current]
 vs.extend([tuple(V(v)-p) for v in vertices])
 for indices,k in facets:
  ids=list(indices);fs.append([i+offset for i in ids])
  # Planar islands in a padded material cell. World up follows the grain.
  pts=[V(vertices[i]) for i in ids]
  norm=(pts[1]-pts[0]).cross(pts[-1]-pts[0]).normalized()
  u=V((0,0,1)).cross(norm)
  if u.length<.08:u=V((1,0,0))
  u.normalize();v=norm.cross(u)
  xx=[pt.dot(u) for pt in pts];yy=[pt.dot(v) for pt in pts]
  x=min(xx);y=min(yy);w=max(xx)-x;h=max(yy)-y
  W=max(w,.065);H=max(h,.065)
  if k not in (5,6,7,8,9,10,11,12,13):
   W=max(W,H*.6,.38);H=max(W*.6,H,.38)
  ox=(k%4+.5-random.uniform(.15,.85)*(1-w/W)*.68-w/W*.466)
  oy=(3-k//4+.5-random.uniform(.15,.85)*(1-h/H)*.68-h/H*.466)
  # Recenter the usable interval before jittering.
  ox+=.34*(1-w/W);oy+=.34*(1-h/H)
  for a,b in zip(xx,yy):uv.extend(((ox+.932*(a-x)/W)*.25,(oy+.932*(b-y)/H)*.25))
def loft(rows,k,close=False):
 n=len(rows[0]);m=len(rows);f=[]
 if type(k)==int:k=[k]*m
 for j in range(m if close else m-1):
  for i in range(n):
   l=(i+1)%n;a=j*n;b=((j+1)%m)*n
   f.append(((a+i,a+l,b+l,b+i),k[j]))
 if not close:f.extend([(range(n-1,-1,-1),k[0]),(range((m-1)*n,m*n),k[-1])])
 solid(sum(rows,[]),f)
def turn(profile,k,n=12,p=(0,0,0),m=None,a=0,loop=False):
 T=tr(p)@(m or M.Identity(4))
 rows=[[T@polar(t,r,z) for t in angles(n,a)] for z,r in profile]
 loft(rows,k,loop)
def rim(z,r,h,k=GOLD,n=12,p=(0,0,0),m=None,a=0):
 b=min(h*.24,.021,r*.16)
 turn([(z,r-b),(z+b,r),(z+h-b,r),(z+h,r-b)],k,n,p,m,a)
def hoop(p,r,w,k,m=None,n=20):
 # Hexagonal rolled band with a true open center.
 h=w*.54
 turn([(-h,r-w*.39),(-h,r+w*.32),(0,r+w*.56),(h,r+w*.32),(h,r-w*.39),(0,r-w*.58)],k,n,p,m,loop=True)
def strand(points,width,k,n=6,roll=0):
 pts=list(map(V,points));rows=[]
 if type(width) in (int,float):width=[width]*len(pts)
 up=None
 for j,p in enumerate(pts):
  d=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
  if up is None:up=V((0,0,1)) if abs(d.z)<.91 else V((0,1,0))
  side=up.cross(d).normalized();up=d.cross(side)
  rows.append([p+width[j]*(side*cos(a)+up*sin(a)) for a in angles(n,roll)])
 loft(rows,k)
def beam(a,b,w,k):strand([a,b],w,k,4,pi/4)
def gem(p,r,h,k,m=None,n=6):
 turn([(-h*.5,r*.06),(-h*.16,r*.88),(h*.11,r),(h*.5,r*.038)],k,n,p,m,pi/n)
def blade(a,rz,k,width,x=0):
 # Sculpted radial cross sections with a central knife edge.
 rows=[]
 for item in rz:
  z,r,d=item[:3];half=item[3] if len(item)>3 else width
  rows.append([place(a,r+y,z,x+u) for u,y in [(0,d),(half,0),(0,-d),(-half,0)]])
 loft(rows,k)
def panel(a,r,z,shape,k,d=.04,x=0,bevel=.012):
 # Convex architectural escutcheon; points ordered CCW on the facade.
 if sum(t[0]*u[1]-t[1]*u[0] for t,u in zip(shape,shape[1:]+shape[:1]))<0:shape=shape[::-1]
 cx=sum(u for u,v in shape)/len(shape);cy=sum(v for u,v in shape)/len(shape)
 rows=[]
 for depth,s in [(-d*.5,1),(d*.5,1),(d*.5+bevel,.89)]:
  rows.append([place(a,r+depth,z+cy+(v-cy)*s,x+cx+(u-cx)*s) for u,v in shape])
 loft(rows,k)
def kite(a,r,z,w,h,k,x=0):
 panel(a,r,z,[(0,-h/2),(w/2,0),(0,h/2),(-w/2,0)],k,.015,x,.009)
def arch(a,r,z,w,h,k,light,x=0):
 for q,depth,c in [(1,0,k),(.79,.021,BLACK),(.49,.044,light)]:
  u=w*q/2;v=h*q
  panel(a,r+depth,z, [(-u,-v*.42),(u,-v*.42),(u,v*.14),(.68*u,v*.34),(0,.57*v),(-.68*u,.34*v),(-u,.14*v)],c,.028,x,.007)
def course(z,r,h,n,k,off=0):
 # Individually chamfered ashlar voussoirs.
 for a in angles(n,off):
  w=pi/n-.014;b=min(.016,h*.19)
  rows=[]
  for u,t in [(0,b),(b,0),(h-b,0),(h,b)]:
   rows.append([polar(a+j*(w-t/r),R,z+u) for j,R in [(-1,r-t),(1,r-t),(1,r*.81),(-1,r*.81)]])
  loft(rows,k)
def pad(k=STONE,trim=GOLD,n=12):
 turn([(0,.755),(.025,.81),(.09,.81),(.13,.77),(.23,.7),(.28,.61)],[BLACK,STEEL,BLACK,k,trim],n,a=pi/n)
 course(.108,.8,.134,n,k,pi/n)
 rim(.233,.735,.037,trim,n,a=pi/n)
def drum(z,h,r,k=STONE,t=GOLD,n=8):
 turn([(z,r),(z+h*.18,r*.82),(z+h*.74,r*.73),(z+h*.92,r*.94),(z+h,r*.96)], [k,k,k,t],n,a=pi/n)
 rim(z+.04,r*.937,.049,t,n,a=pi/n)
def lantern(a,r,z,k,size=1):
 p=polar(a,r,z);gem(p,.069*size,.29*size,k)
 for j in [-1,1]:rim(-.018,.073*size,.044,COPPER,6,p+V((0,0,j*.088*size)))
def socket(p,parent,fx=None):
 add('FX_Projectile',None,p,parent)
 add('FX_Impact',None,fx or (0,0,.3),root)
def clip(ob,name,track,values):
 # Tracks share names for glTF's NLA_TRACKS merge mode.
 sc.frame_set(1)
 ob.animation_data_create()
 action=bpy.data.actions.new(ob.name+'__'+name)
 ob.animation_data.action=action
 start=getattr(ob,track).copy()
 for frame,delta in values:
  setattr(ob,track,[v+u for v,u in zip(start,delta)])
  ob.keyframe_insert(data_path=track,frame=frame)
 ob.animation_data.action=None
 setattr(ob,track,start)
 layer=ob.animation_data.nla_tracks.new();layer.name=name
 strip=layer.strips.new(name,1,action);strip.extrapolation='NOTHING'
 layer.mute=name=='Attack'
def hover(ob,height=.065):
 clip(ob,'Idle','location',[(1,(0,0,0)),(25,(0,0,height)),(49,(0,0,0)),(73,(0,0,-height)),(97,(0,0,0))])
def spin(ob,sign=1):
 clip(ob,'Idle','rotation_euler',[(1+i*12,(0,0,tau*i/8*sign)) for i in range(9)])
 for curve in ob.animation_data.nla_tracks[-1].strips[0].action.fcurves:
  for key in curve.keyframe_points:key.interpolation='LINEAR'
def surge(ob,v=(0,0,.18)):
 clip(ob,'Attack','location',[(1,(0,0,0)),(8,-.48*V(v)),(12,V(v)),(17,-.13*V(v)),(25,(0,0,0))])
def ringGems(z,r,k,n=4):
 gear=part('Orrery',(0,0,z))
 hoop((0,0,z),r,.045,GOLD)
 for a in angles(n):
  p=polar(a,r,z)
  gem(p,.102,.343,GOLD);gem(p,.113,.265,k)
 spin(gear)
 return gear
def meridian(L):
 h=1.1+.26*L
 pad(STONE)
 drum(.245,h-.245,.64,BLUE,GOLD)
 for a in angles(8,pi/8):
  blade(a,[(.22,.61,.1,.138),(.34,.6,.095,.145),(.49,.54,.085),(.82,.47,.068),(h-.22,.48,.086),(h+.1,.63,.083),(h+.22,.672,.006,.005)],STEEL,.075)
  blade(a,[(.29,.68,.03),(.42,.64,.028),(.85,.524,.021),(h-.21,.55,.02),(h+.12,.699,.023),(h+.23,.673,.002,.002)],GOLD,.025)
  if L>=2:gem(polar(a,.708,h+.095),.051,.17,CYAN)
 for a in angles(8):
  arch(a,.474,.68,.265,.565,GOLD,CYAN)
  kite(a,.5,h-.28,.117,.184,GOLD)
  if L==3:kite(a,.514,h-.28,.078,.122,CYAN)
 rim(h-.12,.617,.054,GOLD,16)
 turn([(h-.072,.61),(h,.664),(h+.058,.65),(h+.13,.52),(h+.21,.404),(h+.24,.405)],[STEEL,GOLD,BLUE,BLACK,GOLD],16)
 rim(h+.24,.31,.04,CYAN)
 for a in angles(16,pi/16):
  kite(a,.66,h+.012,.085,.088,CYAN)
 for a in angles(4,pi/4):
  blade(a,[(h+.08,.43,.095,.105),(h+.24,.46,.093,.095),(h+.42,.44,.05,.052),(h+.57,.355,.004,.004)],GOLD,.1)
 z=h+.747
 if L>=2:
  for a in [pi/2,-pi/2]:
   blade(a,[(.18,.685,.088,.17),(.51,.677,.1,.118),(.94,.56,.065,.075),(h-.12,.648,.13,.13),(h+.18,.70,.116,.159),(z-.1,.82,.106,.12),(z+.24,.8,.071,.09),(z+.51,.63,.005,.006)],STEEL,.09)
   blade(a,[(h-.12,.757,.027),(h+.26,.843,.026),(z-.05,.916,.026),(z+.23,.856,.023),(z+.52,.627,.004,.002)],GOLD,.046)
   gem(polar(a,.81,z-.007),.113,.5,CYAN)
  ringGems(z-.165,.558,VIOLET,5)
 if L==3:
  halo=part('Ecliptic',(0,0,z))
  for i in [-1,1]:
   m=rot(i*.67,'Y')@rot(.75,'X')
   hoop((0,0,z),.728,.035,GOLD,m,24)
   for a in angles(4):
    gem(V((0,0,z))+m@polar(a,.729,0),.047,.147,SUN,m)
  spin(halo,-1)
  select(base)
  for a in [0,pi]:
   panel(a,.715,h-.414,[(-.17,.36),(.17,.36),(.16,-.14),(0,-.398),(-.16,-.14)],STEEL)
   kite(a,.75,h-.456,.295,.576,GOLD)
   kite(a,.768,h-.456,.202,.43,BLACK)
   kite(a,.79,h-.456,.137,.32,VIOLET)
 core=part('Heart',(0,0,z))
 gem((0,0,z),.27+.027*L,.938+.07*L,CYAN,n=7)
 for a in angles(7,pi/7):
  blade(a,[(z-.52,.015,.009,.004),(z-.17,.223+L*.024,.021),(z+.03,.3+L*.024,.023),(z+.15,.278+L*.024,.002,.003)],GOLD,.027)
 gem((0,0,z+.655),.057,.154,SUN)
 hover(core);surge(core);socket((0,0,z+.54),core)
