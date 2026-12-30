import bpy as b,bmesh,random,sys
from math import *
from mathutils import Vector as V,Matrix
from pathlib import Path
from collections import defaultdict
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
low='low' in sys.argv
random.seed(53)
def rgb(c):return tuple((i/255)**2.2 for i in bytes.fromhex(c))+(1,)
def mat(name,col,p=0,metal=.12,rough=.47,tex=None):
 m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=rgb(col)
 t=m.node_tree;bs=t.nodes.get('Principled BSDF');inp=bs.inputs
 inp['Base Color'].default_value=rgb(col);inp['Metallic'].default_value=metal;inp['Roughness'].default_value=rough
 inp['Emission Color'].default_value=rgb(col);inp['Emission Strength'].default_value=p
 def node(s,x,y):
  n=t.nodes.new('ShaderNode'+s);n.location=x,y;return n
 def link(a,i,d,j):t.links.new(a.outputs[i],d.inputs[j])
 if tex:
  im=node('TexImage',-800,300);im.image=b.data.images.load(str(Path('tex',tex+'.jpg').resolve()))
  vc=node('VertexColor',-740,0);vc.layer_name='Patina'
  mix=node('MixRGB',-373,300);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
  link(im,0,mix,1);link(vc,0,mix,2);link(mix,0,bs,0)
  if not low:
   nm=node('TexImage',-800,-235);nm.image=b.data.images.load(str(Path('tex',tex+'-n.jpg').resolve()));nm.image.colorspace_settings.name='Non-Color'
   n=node('NormalMap',-355,-173);n.inputs[0].default_value=.45
   link(nm,0,n,1);link(n,0,bs,'Normal')
 return m
S=mat('Basalt','ffffff',0,.12,.72,'stone')
B=mat('AntiqueBrass','ffffff',0,.62,.38,'brass')
C=mat('Velvet','ffffff',0,.05,.85,'cloth')
R=mat('Sigils','ae0cff',1.98)
G=mat('Gemlight','8612f4',1.36,.26,.21)
D=mat('Amethyst','57079e',.74,.24,.2)
E=mat('Singularity','58059d',.63,.22,.23)
batch=defaultdict(lambda:[[],[],[],[]])
group='Fortress';A=0
def W(x,r,z,a=None):
 if a==None:a=A
 return (x*cos(a)+r*sin(a),x*sin(a)-r*cos(a),z)
def put(m,v,f,c=None,w=0):
 vs,fs,cs,ws=batch[group,m];n=len(vs)
 vs.extend(v);fs.extend([[i+n for i in q]for q in f]);ws.extend([w]*len(v))
 cs.extend([rgb(c or ('ecaf72' if m==B else '736981'))]*len(v))
def loft(m,rows,c=None,w=0,loop=False):
 n=len(rows[0]);k=len(rows)
 faces=[(i*n+j,i*n+(j+1)%n,((i+1)%k)*n+(j+1)%n,((i+1)%k)*n+j)for i in range(k if loop else k-1)for j in range(n)]
 if not loop:faces.extend([tuple(reversed(range(n))),tuple(range((k-1)*n,k*n))])
 put(m,sum(rows,[]),faces,c,w)
def post(m,rows,c=None,w=.006,n=8):
 loft(m,[[W(x+u*sin(a),r+d*cos(a),z)for a in [(i+.5)*tau/n for i in range(n)]]for z,x,r,u,d in rows],c,w)
def pillar(m,rows,c=None,w=.008):
 loft(m,[[W(x+i*u/2,r+j*d/2,z)for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]]for z,x,r,u,d in rows],c,w)
def box(m,x,r,z,u,d,h,c=None,w=.005):pillar(m,[(z+t*h/2,x,r,u,d)for t in [-1,1]],c,w)
def drum(m,z,h,r,s=None,c=None,n=20):post(m,[(z,0,0,r,r),(z+h,0,0,s or r,s or r)],c,.006,n)
def sector(m,a,l,r,s,z,h,c=None,n=1,v=0,w=.006):
 loft(m,[[W(0,d,y,t)for d,y in [(r,z),(s,z),(s+v,z+h),(r+v,z+h)]]for t in [a-l+2*l*i/n for i in range(n+1)]],c,w)
def line(m,p,q,w,c=None,end=None):
 p=V(p);q=V(q);k=(p-q).normalized();i=k.orthogonal().normalized();j=i.cross(k)
 loft(m,[[v+d*u for d in [i,j,-i,-j]]for v,u in [(p,w),(q,end or w)]],c)
def path(m,ps,w,c=None):
 for p,q in zip(ps,ps[1:]):line(m,p,q,w,c)
def sign(x,r,z,u,h,k=0):
 shapes=[[(0,1),(-1,0),(0,-1),(1,0),(0,1)],[(-.73,1),(.77,.35),(-.73,-.32),(.68,-1)],[(-.7,-1),(-.7,1),(.74,.27),(-.7,-.26),(.63,-1)],[(-.77,.48),(0,.99),(.61,.58),(.61,-.26),(-.54,-1),(-.54,-.27),(.61,.19)]]
 path(R,[W(x+a*u,r,z+b*h)for a,b in shapes[k%4]],u*.129)
def eye(m,mapper,u,h,c=None):
 def at(a,b):return mapper(a*u,b*h)
 n=12 if low else 26
 path(m,[at(.76*cos(i*tau/n),.38*sin(i*tau/n))for i in range(n+1)],u*.101,c)
 for j in [-1,1]:
  line(m,at(0,.15*j),at(0,j),u*.147,c,.001);line(m,at(.7*j,0),at(j,0),u*.146,c,.001)
def gem(m,x,r,z,w,h):
 rows=[[W(x+w*s*sin(i*tau/6+t),r+w*s*cos(i*tau/6+t),z+h*t)for i in range(6)]for t,s in [(-.5,.05),(-.27,.81),(.09,1),(.29,.63),(.55,.014)]]
 loft(m,rows,'634776')
 if not low and m==G:
  for k in [0,2,4]:
   path(R,[row[k]for row in rows],.002)
   line(R,rows[2][k],rows[3][(k+1)%6],.002)
def badge(r,z,s):
 for d,t,c in [(1,0,'c17c52'),(.82,.031,'ffce88'),(.61,.058,'de9d64')]:
  loft(B,[[W(x,r+t,y)for x,y in [(-.14*s*d,z),(0,z+.155*s*d),(.14*s*d,z),(0,z-.192*s*d)]]for t in [t-.027,t]]+[ [W(x,r+t+.039,z+y)for x,y in [(-.001,0),(0,.004),(.001,0),(0,-.004)]]],c)
def arch(r,z,w,h):
 def shape(x):
  k=z+h-w*1.21
  return [(x,z),(x,k),(.93*x,k+w*.37),(.701*x,k+w*.69),(.417*x,k+w*.94),(0,z+h+.86*(abs(x)-w))]
 loft(S,[[W(x,d,y)for x,y in shape(-w)+shape(w)[-2::-1]]for d in [r-.07,r+.009]],'27152f')
 for j in [-1,1]:
  for m,u,t in [(S,.079,.045),(B,.034,.068)]:
   loft(m,[[W(x,r+d,y)for (x,y),d in [(a,-.065),(b,-.065),(b,t),(a,t)]]for a,b in zip(shape(w*j),shape((w+u)*j))],None,.004)
  box(B,j*(w+.017),r+.059,z+h-w*1.21,.048,.038,.023)
 post(B,[(z+h-.059,0,r+.074,.001,.001),(z+h,0,r+.071,.052,.03),(z+h+.062,0,r+.071,.003,.003)],None,0,4)
ink='38334a';stone=['837891','776b86','605770','645d75','72677c']
def blocks(n,z,h,r,v=0,off=0):
 for i in range(n):
  sector(S,(i+off)*tau/n,pi/n-.002,r-.185,r,z,h,random.choice(stone),1 if low else 2,v,.009)
drum(S,.006,.176,1.382,None,ink,32);blocks(28,.015,.182,1.462,-.046)
drum(S,.151,.363,1.107,1.009,ink);blocks(24,.186,.237,1.148,-.076);blocks(24,.426,.067,1.098,-.013,.5)
drum(S,.481,.145,1.037,.94,ink)
drum(S,.593,1.153,.878,.752,ink)
for i in range(4):blocks(16,.588+i*.276,.273,.905-i*.033,-.031,.5*(i%2))
drum(S,1.673,.151,.855,.831,ink);drum(B,1.713,.057,.886);drum(S,1.774,.119,.854,.689);drum(B,1.887,.032,.711)
for i in range(8):
 A=(i+.5)*pi/4
 sector(B,A,.024,1.22,1.479,.02,.184,None,1,-.043)
 pillar(S,[(.34,0,.989,.32,.342),(.61,0,.959,.29,.299),(1.02,0,.847,.211,.213),(1.585,0,.792,.169,.18),(1.819,0,.791,.211,.204)],random.choice(stone),.011)
 pillar(B,[(.18,0,1.222,.192,.178),(.238,0,1.21,.175,.182),(.543,0,1.127,.159,.167),(.731,0,.967,.148,.135)],'d59662',.012)
 box(B,0,1.216,.223,.228,.227,.068)
 box(B,0,.863,1.006,.22,.206,.061)
 for j in [-1,1]:line(B,W(j*.111,.978,1.039),W(0,.978,1.123),.017)
 sign(0,.961,1.264,.033,.082,1+i%3)
 box(B,0,.831,1.469,.207,.223,.063)
 pillar(S,[(1.49,0,.841,.26,.25),(1.789,0,.793,.192,.201)],None,.012)
 box(B,0,.801,1.811,.214,.221,.058)
 post(S,[(1.837,0,.799,.139,.136),(2.01,0,.799,.004,.004)],ink,0,4)
for i in range(4):
 A=i*pi/2-.283
 post(S,[(.19,0,1.24,.217,.182),(.291,0,1.24,.173,.167),(.556,0,1.24,.128,.118),(.639,0,1.24,.121,.113)],None,.008,6)
 post(B,[(.568,0,1.24,.133,.13),(.61,0,1.24,.164,.157),(.642,0,1.24,.144,.138)])
 for j in [-1,1]:post(B,[(.623,j*.098,1.24,.038,.061),(.733,j*.135,1.24,.002,.001)],None,0,4)
 gem(G,0,1.24,.762,.082,.271);sign(0,1.386,.406,.024,.069,1)
 A=i*pi/2
 for k in range(5):
  box(S,0,1.177-.069*k,.228+.086*k,.454-.013*k,.171,.088,random.choice(stone))
  if not low:box(B,0,1.258-.069*k,.261+.086*k,.433-.012*k,.016,.012,None,0)
 arch(.915,.622,.141,.616);eye(R,lambda x,y:W(x,.942,.964+y),.101,.171)
 for j in range(-2,3):gem(G,.041*j,.937,.656,.031,.095)
 box(S,0,.819,1.401,.219,.109,.421,'43284e');sign(0,.881,1.389,.061,.102,1);badge(.887,1.715,1.13)
 A+=pi/4
 def flag(x,z,d=0):
  t=(1.714-z)/.91
  return W(x-.093*t*t,.938+.128*t*t+(.012+.025*t)*sin(x*31+z*6)+.019*sin(t*6)+d,z)
 nx=10 if low else 27;ny=7 if low else 16
 for k in range(nx+1):
  u=k/nx*2-1;x=.196*u
  y=.977+.144*u+.064*sin(7*u)+random.uniform(-.029,.029)+(.135 if k in [3,nx-3]else 0)
  row=[flag(x,y+(1.713-y)*j/ny)for j in range(ny+1)]
  if k:
   put(C,prev+row,[(j,j+ny+1,j+ny+2,j+1)for j in range(ny)],'e0a675' if k in (1,nx) else '82307c')
   if not low:line(B,prev[0],row[0],.005)
  prev=row
 eye(C,lambda x,y:flag(x,1.406+y,.012),.116,.199,'ffd592')
 box(B,0,.935,1.72,.443,.063,.057);badge(.979,1.724,.418)
A=0
drum(S,1.84,.76,.546,.49,ink);drum(B,1.912,.055,.597,.574);drum(S,1.957,.048,.588)
for i in range(4):
 A=i*pi/2
 arch(.539,1.984,.143,.482)
 gem(G,0,.549,2.191,.132,.463)
 if not low:
  gem(D,.048,.624,2.159,.074,.317);gem(R,-.068,.6,2.1,.061,.231)
 for j in [-1,1]:
  A=i*pi/2+.532*j
  box(S,0,.501,2.247,.17,.134,.58,'564964')
  sign(0,.58,2.429,.046,.056)
  for k in range(2 if low else 4):sign(0,.578,2.038+k*.09,.028,.036,1+(k+i)%3)
 A=(i+.5)*pi/2
 pillar(S,[(1.948,0,.53,.151,.134),(2.409,0,.493,.125,.127),(2.577,0,.585,.203,.219)])
 box(B,0,.598,2.477,.144,.135,.096)
drum(S,2.511,.143,.58,.735,ink);drum(B,2.601,.041,.723,.752);blocks(20,2.632,.103,.784)
drum(S,2.709,.054,.742,.68,ink)
for i in range(8):
 A=i*pi/4
 pillar(B,[(2.451,0,.582,.073,.117),(2.565,0,.681,.142,.147),(2.665,0,.688,.204,.168)],'be804f')
 box(B,0,.691,2.568,.184,.191,.05)
group='Turret';A=0
drum(S,2.743,.271,.654,.624,ink);drum(B,2.948,.046,.656);drum(S,2.966,.096,.548,.503);drum(B,3.037,.045,.492,.426);drum(S,3.065,.059,.403,.306)
for i in range(5):
 A=(i+.5)*tau/5
 for j in [-1,1]:
  sector(S,A+j*.14,.143,.493,.69,2.749,.249,'564960',2)
  sector(B,A+j*.14,.143,.612,.697,2.963,.043,None,2)
 box(B,0,.669,2.888,.054,.103,.29)
 post(S,[(3,0,.604,.123,.114),(3.076,0,.604,.076,.071)])
 post(B,[(3.042,0,.604,.066,.066),(3.209,0,.604,.033,.033),(3.237,0,.604,.061,.061),(3.557,0,.604,.002,.002)],None,0,6)
 A=i*tau/5
 t=.26 if i else -.328;z=2.689 if i else 3.092
 def barrelpoint(r,x,y):return W(x,r*cos(t)-y*sin(t),z+r*sin(t)+y*cos(t))
 def barrel(m,p,c=None):
  loft(m,[[barrelpoint(r,w*sin(a),w*cos(a))for a in [(k+.5)*pi/4 for k in range(8)]]for r,w in p],c,.004)
 barrel(S,[(.413,.155),(.562,.231),(.711,.215),(.776,.161)],ink)
 barrel(B,[(.643,.232),(.699,.235),(.759,.2),(.776,.16)])
 barrel(S,[(.712,.149),(.947,.108),(1.151,.089)],'594864')
 barrel(B,[(.814,.165),(.833,.178),(.905,.161),(.924,.135)],'d89b64')
 barrel(R,[(.917,.148),(1.134,.121)])
 barrel(B,[(1.11,.13),(1.159,.135),(1.189,.116),(1.189,.084),(1.138,.074)],'bf8a69')
 barrel(D,[(1.131,.077),(1.159,.077)])
 barrel(R,[(1.154,.072),(1.166,.064),(1.166,.052),(1.159,.053)])
 if not low:
  barrel(G,[(1.162,.039),(1.183,.019),(1.19,.002)])
  for r in [.933,1.097]:barrel(R,[(r,.149-(r-.93)*.14),(r+.009,.149-(r-.93)*.14)])
 for j in range(4):
  a=j*pi/2
  loft(S,[[barrelpoint(r,sin(a)*(w+v)-cos(a)*x,cos(a)*(w+v)+sin(a)*x)for x,v in [(-.037,0),(-.037,.037),(.037,.037),(.037,0)]]for r,w in [(.917,.123),(1.106,.102),(1.193,.096)]],'625872',.005)
 post(B,[(3.053,0,.691,.075,.063),(3.191,0,.638,.004,.004)],None,0,4)
group='Runestones'
for i in range(2):
 a=i*pi+pi/2-.22
 sector(S,a,.381,1.059,1.154,2.114,.136,'716180',5 if low else 10)
 for j in [-1,1]:
  A=a+j*.38;box(B,0,1.108,2.181,.019,.106,.14,'b47f69')
  A=a+j*.68;gem(S,0,1.034,2.129,.054,.195)
  if not low:gem(G,0,1.034,2.118,.055,.143)
 for j in range(-2,3):
  A=a+j*.14;sign(0,1.163,2.181,.036,.042,i+j)
  if not low:sign(0,1.054,2.181,.036,.042,i+j)
 if not low:sector(G,a+pi/2,1.194,1.092,1.096,2.174,.003,None,31,0,0)
group='Meridian';Z=3.546;A=0
def arc(l,h,r,s,d,m,c,n=6,y=0):
 loft(m,[[W(sin(a)*u,t+y,Z+cos(a)*u)for u,t in [(r,-d),(s,-d),(s,d),(r,d)]]for a in [l+(h-l)*i/n for i in range(n+1)]],c,.004)
for j in [-1,1]:
 l=.349 if j<0 else .293
 arc(j*l,j*pi,.398,.467,.07,S,'53424e',24)
 for i in range(5):
  q=l+(pi-l)*i/5
  arc(j*q,j*(q+(pi-l)/5-.01),.392,.452,.013,B,'e8ac72',5,.07)
 if not low:arc(j*l,j*pi,.396,.461,.012,B,'b37e59',22,-.07)
 for a in [l+.028,1.917,2.952]:
  d=.048 if a<1 else .113
  arc(j*(a-d),j*(a+d),.376,.501,.094,B,'daa271',2)
  if a>1:arc(j*(a-.06),j*(a+.06),.369,.507,.105,B,'ffd694',2)
group='Equator'
def tilt(x,y,z):
 v=Matrix.Rotation(.104,3,'X')@Matrix.Rotation(-.291,3,'Y')@V((x,-y,z))
 return(v.x,v.y,v.z+Z)
for m,r,s,h,c in [(B,.474,.524,.031,'efb479'),(S,.471,.528,.013,'66425c'),(R,.467,.471,.004,None)]:
 loft(m,[[tilt(sin(a)*u,cos(a)*u,t)for u,t in [(r,-h),(s,-h),(s,h),(r,h)]]for a in [i*tau/48 for i in range(48)]],c,0,True)
for i in range(6):
 a=i*pi/3
 loft(B,[[tilt(x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z)for x,y in [(0,.493-d),(w,.506),(0,.51+d),(-w,.506)]]for z,w,d in [(-.074,.001,.011),(-.003,.044,.045),(.057,.003,.005)]])
group='Pole'
post(B,[(3.773,0,0,.002,.002),(3.888,0,0,.037,.037),(3.977,0,0,.027,.027),(4.01,0,0,.073,.073),(4.21,0,0,.001,.001)],'ffcc90',0,6)
group='Iris'
n=24 if low else 44
loft(E,[[W(sin(i*tau/n)*sin(a)*.214,cos(i*tau/n)*sin(a)*.214,Z+.214*cos(a))for i in range(n)]for a in [j*tau/n for j in range(1,n//2)]])
group='Stream'
for j in range(3):
 def thread(t,s):
  a=t*4.73+j*tau/3;r=.216+.351*t**3;w=.007*sin(pi*t)+.0002
  return W(sin(a)*(r+w*s),cos(a)*(r+w*s),Z+.208*t+.054*sin(a*1.49)+s*w*.29)
 put(R,[thread(i/44,s)for i in range(45)for s in (1,-1)],[(2*i,2*i+1,2*i+3,2*i+2)for i in range(44)])
roots={};tris=0
for (g,m),(vs,fs,cs,ws)in batch.items():
 if g not in roots:
  root=b.data.objects.new(g,None);sc.collection.objects.link(root);roots[g]=root
 me=b.data.meshes.new(g+'_'+m.name);me.from_pydata(vs,[],fs);me.update()
 if m in (S,B,C):
  attr=me.color_attributes.new(name='Patina',type='BYTE_COLOR',domain='POINT');attr.data.foreach_set('color',[v for c in cs for v in c])
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 if not low:
  groups=defaultdict(list)
  for e in bm.edges:
   w=ws[e.verts[0].index]
   if w and e.is_manifold and e.calc_face_angle(0)>.44:groups[w].append(e)
  for w,es in groups.items():bmesh.ops.bevel(bm,geom=[e for e in es if e.is_valid],offset=w,segments=1,affect='EDGES',profile=.5,loop_slide=False)
 bm.normal_update()
 if m in (S,B,C):
  uv=bm.loops.layers.uv.new('UVMap')
  for f in bm.faces:
   l,k,h=map(abs,f.normal)
   for o in f.loops:
    x,y,z=o.vert.co;u,v=(x,y)if h>max(l,k)else((y,z)if l>k else(x,z));o[uv].uv=(u*1.31,v*1.31)
 for f in bm.faces:f.smooth=m==E
 bm.to_mesh(me);bm.free();me.update()
 o=b.data.objects.new(me.name,me);sc.collection.objects.link(o);me.materials.append(m);o.parent=roots[g]
 tris+=sum(len(f.vertices)-2 for f in me.polygons)
print('Triangles',tris,flush=True)
if 'draft' not in sys.argv:
 b.ops.export_scene.gltf(filepath=str(Path('chaos-field.glb' if low else 'chaos-citadel.glb').resolve()),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_apply=True)
if low or 'export' in sys.argv:sys.exit()
# Studio, excluded from glTF
def node(t,name,x,y):
 n=t.nodes.new('ShaderNode'+name);n.location=x,y;return n
def gradient(t,p,colors):
 n=node(t,'ValToRGB',-313,410);t.links.new(p,n.inputs[0]);r=n.color_ramp;r.elements.remove(r.elements[1])
 for i,(a,c) in enumerate(colors):
  q=r.elements.new(a)if i else r.elements[0];q.position=a;q.color=rgb(c)
 return n.outputs[0]
for m in [G,D,E]:
 t=m.node_tree;inp=t.nodes['Principled BSDF'].inputs
 noise=node(t,'TexNoise',-1040,30);noise.inputs['Scale'].default_value=3.65 if m==E else 27;noise.inputs['Detail'].default_value=4;noise.inputs['Distortion'].default_value=.56
 lw=node(t,'LayerWeight',-1012,401);lw.inputs[0].default_value=.35
 op=node(t,'Math',-640,202);op.operation='ADD';t.links.new(noise.outputs[0],op.inputs[0]);t.links.new(lw.outputs[1],op.inputs[1])
 c=gradient(t,op.outputs[0],[(.416,'170123'),(.62,'420566'),(.782,'890bdf'),(.859,'ce2aff'),(.93,'7f07b2'),(1.283,'bb12fd'),(1.434,'e334ff')])
 for k in ['Base Color','Emission Color']:t.links.new(c,inp[k])
 inp['Emission Strength'].default_value=1.84 if m==E else 1.14;inp['Roughness'].default_value=.29;inp['Metallic'].default_value=.048;inp['Specular IOR Level'].default_value=.1
def light(p,c,power,size,aim=None):
 d=b.data.lights.new('Lantern','AREA'if aim else'POINT');d.energy=power;d.color=rgb(c)[:3]
 o=b.data.objects.new('Lantern',d);sc.collection.objects.link(o);o.location=p
 if aim:d.shape='DISK';d.size=size;o.rotation_euler=(V(aim)-V(p)).to_track_quat('-Z','Y').to_euler()
 else:d.shadow_soft_size=size
light((-3.6,-4.1,6.5),'fff0da',501,3,(0,0,2))
light((3.2,-2.7,4.6),'ffd6ac',338,2.3,(0,0,2.56))
light((1.9,1.5,5.2),'ecb8ff',685,2.5,(0,0,2.6))
light((-2.3,2.1,3.9),'b385ff',508,2.7,(0,0,2.35))
for i in range(4):
 A=i*pi/2
 for r,z,p in [(.738,2.081,4.32),(1.009,.691,2.34),(1.218,.799,1.75),(.28,3.49,1.75)]:light(W(0,r,z),'c321ff',p,.104)
sc.world=b.data.worlds.new('Beyond');sc.world.use_nodes=True
t=sc.world.node_tree;link=t.links.new;bg=t.nodes['Background']
def math(op,a,d):
 n=node(t,'Math',-560,-300);n.operation=op
 for j,u in enumerate([a,d]):
  if hasattr(u,'node'):link(u,n.inputs[j])
  else:n.inputs[j].default_value=u
 return n.outputs[0]
def cloud(p,s):
 n=node(t,'TexNoise',-850,100);link(p,n.inputs[0]);n.inputs['Scale'].default_value=s;n.inputs['Distortion'].default_value=.49;n.inputs['Detail'].default_value=5
 return n.outputs[0]
scr=node(t,'TexCoord',-1500,0).outputs['Window'];xy=node(t,'SeparateXYZ',-1090,100);link(scr,xy.inputs[0])
p=math('ADD',math('MULTIPLY',.42,cloud(scr,5)),math('MULTIPLY',.82,xy.outputs[1]))
base=gradient(t,p,[(0,'351247'),(.26,'885098'),(.468,'bc9bdc'),(.621,'73578f'),(.84,'342948'),(.98,'20192c')])
off=node(t,'VectorMath',0,0);off.operation='SUBTRACT';link(scr,off.inputs[0]);off.inputs[1].default_value=(.881,.87,0)
mag=node(t,'VectorMath',0,0);mag.operation='LENGTH';link(off.outputs[0],mag.inputs[0]);v=mag.outputs[1]
rot=node(t,'VectorRotate',0,0);link(off.outputs[0],rot.inputs[0]);link(math('MULTIPLY',v,22),rot.inputs['Angle'])
sw=math('ADD',math('MULTIPLY',4.01,v),math('MULTIPLY',cloud(rot.outputs[0],13),.43))
fire=gradient(t,sw,[(.28,'000000'),(.49,'120827'),(.55,'591992'),(.584,'ee5aff'),(.608,'6c1394'),(.751,'19003c'),(.954,'000000')])
mix=node(t,'MixRGB',0,0);mix.blend_type='ADD';mix.inputs[0].default_value=1;link(base,mix.inputs[1]);link(fire,mix.inputs[2])
vis=node(t,'MixRGB',0,0);vis.inputs[1].default_value=(.125,.08,.23,1)
link(node(t,'LightPath',0,0).outputs[0],vis.inputs[0]);link(mix.outputs[0],vis.inputs[2]);link(vis.outputs[0],bg.inputs[0])
for i,n in enumerate(t.nodes):n.location=i//5*349-1700,-(i%5)*340
def rock(pos,size,m,n=1):
 b.ops.mesh.primitive_ico_sphere_add(subdivisions=n,radius=1,location=pos);o=b.context.object;o.scale=size;o.rotation_euler.z=random.random()*3
 for v in o.data.vertices:v.co*=random.uniform(.78,1.16)
 o.data.materials.append(m)
grit=mat('Scree','4b4057',.025,.21,.69);far=mat('Ruins','433555',1)
rock((0,0,-.206),(2.21,2.06,.21),grit,3)
for i in range(32):rock(W(0,1.576,-.147,i*tau/32),(.306,.366,.174),grit,2)
for i in range(62):
 s=random.uniform(.016,.093);rock(W(0,1.326,.18,random.random()*tau),(s,s*.81,s*.612),grit)
for j in [-1,1]:
 for i in range(5):
  a=-.25+j*(.384+i*.124);h=1.79+.55*i+random.uniform(-.24,.39)
  for z,w,d in [(h/2-1,.222,h+2),(h,.301,.137),(h+.16,.204,.211)]:
   b.ops.mesh.primitive_cube_add(location=W(0,-9,z,a));o=b.context.object;o.scale=(w,w,d/2);o.rotation_euler.z=a;o.data.materials.append(far)
  if i%3!=1:
   b.ops.mesh.primitive_torus_add(major_radius=.563,minor_radius=.118,major_segments=12,minor_segments=4,location=W(0,-9,h-.41,a+j*.062),rotation=(pi/2,0,a));b.context.object.data.materials.append(far)
 for x,z,w in [(2.81,4.68,.312),(2.09,3.38,.164),(3.37,5.98,.186)]:
  pos=W(j*x,-6,z-j*.29,-.25);rock(pos,(w,w,.56*w),far,2)
  b.ops.mesh.primitive_cone_add(vertices=7,radius1=0,radius2=.92*w,depth=2*w,location=(pos[0],pos[1],pos[2]-.93*w));b.context.object.data.materials.append(far)
cam=b.data.objects.new('Cover',b.data.cameras.new('Cover'));sc.camera=cam;sc.collection.objects.link(cam)
cam.location=(-1.51,-5.906,.946);cam.rotation_euler=(V((-.022,0,1.919))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=31.45;cam.data.sensor_fit='VERTICAL';cam.data.dof.use_dof=True;cam.data.dof.focus_distance=5.73;cam.data.dof.aperture_fstop=.68
for k,r in [('Runestones',-.204),('Meridian',.07),('Equator',-.17),('Turret',-.029)]:roots[k].rotation_euler.z=r
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4;sc.cycles.sample_clamp_indirect=1.7
sc.render.resolution_x=640;sc.render.resolution_y=800;sc.render.resolution_percentage=100
sc.view_settings.look='AgX - Medium High Contrast';sc.use_nodes=True;t=sc.node_tree;prev=t.nodes['Render Layers']
draft='draft'in sys.argv
for i in range(2):
 gl=t.nodes.new('CompositorNodeGlare');gl.glare_type='FOG_GLOW';gl.quality='HIGH';gl.threshold=.634 if i else .86;gl.size=(7 if draft else 8)+i;gl.mix=-.68 if i else 0;gl.location=145+i*224,211;t.links.new(prev.outputs[0],gl.inputs[0]);prev=gl
t.links.new(prev.outputs[0],t.nodes['Composite'].inputs[0])
sc.render.filepath='/tmp/draft.png'
if not draft:
 sc.render.resolution_x=1280;sc.render.resolution_y=1600;sc.cycles.samples=124;sc.cycles.adaptive_threshold=.022;sc.cycles.adaptive_min_samples=24
 sc.frame_end=240;sc.render.fps=24
 for k,r in [('Equator',-1),('Runestones',.5),('Stream',-2),('Iris',1)]:
  o=roots[k];o.keyframe_insert(data_path='rotation_euler',index=2,frame=1);o.rotation_euler.z+=tau*r;o.keyframe_insert(data_path='rotation_euler',index=2,frame=241)
  for curve in o.animation_data.action.fcurves:
   for key in curve.keyframe_points:key.interpolation='LINEAR'
 sc.frame_set(1)
 for a in b.context.screen.areas:
  if a.type=='VIEW_3D':
   v=a.spaces.active;v.region_3d.view_perspective='CAMERA';v.overlay.show_overlays=False;v.shading.color_type='VERTEX'
 b.ops.file.pack_all();sc.render.filepath='//VOIDWARD-Citadel.png'
 b.ops.wm.save_as_mainfile(filepath=str(Path('output/VOIDWARD-Citadel.blend').resolve()),compress=True)
b.ops.render.render(write_still=True)
