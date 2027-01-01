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
T=mat('Oak','ffffff',0,.065,.61,'wood')
G=mat('Bullion','ffac00',.98,.15,.33)
D=mat('Honey','c86702',.35,.27,.27)
R=mat('Facet','ffe131',3.2,.23,.24)
P=mat('Geode','a925fd',1.24,.33,.21)
E=mat('Lamp','ffac03',2.3)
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
group='Bedrock'
rng=random.uniform
wood=['a66034','804329','92502c','b26f3f','7c4126','854728']
stones=['736784','645870','4e475e','54485c','776887','655b71']
oak='8b4c26';deep='49241b';iron='554354';steel='91828d';gold='ffbb45'
def bar(m,p,q,w,h=None,c=None,bev=.005):
 p=V(p);q=V(q);d=(q-p).normalized();u=d.cross(V((0,0,1)))
 if u.length<.01:u=V((1,0,0))
 u.normalize();v=d.cross(u);u*=w/2;v*=(h or w)/2
 loft(m,[[s-u-v,s-u+v,s+u+v,s+u-v]for s in [p,q]],c,bev)
def timber(a,b,w,c=None,d=None):
 bar(T,W(*a),W(*b),w,d,c or random.choice(wood),.008)
def rod(a,b,w,c=iron):
 bar(B,W(*a),W(*b),w,None,c,.003)
def ore(x,r,z,w,h,metal=G,lean=0):
 n=5 if low else 6;ang=rng(0,1)
 rows=[[W(x+w*f*sin(a)+lean*w*t,r+w*f*cos(a),z+t*h)for a in [i*tau/n+ang+t*.41 for i in range(n)]]for t,f in [(0,.72),(.35,1),(.72,.78),(1,.018)]]
 if metal==G:
  for j in range(3):
   for k in range(n):
    p=rows[j][k];q=rows[j][(k+1)%n];u=rows[j+1][k];v=rows[j+1][(k+1)%n]
    m=D if (j+k)%4==0 else G
    put(m,[p,q,v],[(0,1,2)])
    put(G if j<2 or k%3 else R,[p,v,u],[(0,1,2)])
  if not low and h>.115:
   for k in range(0,n,2):path(R,[row[k]for row in rows],min(.004,w*.038))
 else:loft(metal,rows)
def rock(x,r,z,w,h,c=None):
 n=5;loft(S,[[W(x+sin(i*tau/n+a)*w*f*rng(.81,1.18),r+cos(i*tau/n+a)*w*f*rng(.8,1.17),z+t*h)for i in range(n)] for t,f,a in [(0,1,0),(.58,.88,.09),(1,.44,.38)]],c or random.choice(stones),.007)
def ring(m,x,r,z,radius,w,c,axis='r'):
 def pt(a,d,t):
  return W(x+d*sin(a),r+t,z+d*cos(a))if axis=='r'else W(x+t,r+d*sin(a),z+d*cos(a))
 loft(m,[[pt(a,radius+u*w,v*w)for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]for a in [j*tau/12 for j in range(12)]],c,.002,True)
def pin(x,r,z,size=.022):
 if not low:line(B,W(x,r,z),W(x,r+.017,z),size,'bf9872',size*.66)
def banner(r,z,w,h,style=0):
 def flag(u,t,front=0):
  return W(u*w,r+.04*t+.016*sin(u*4+t*2)+front,z-h*t)
 n=8 if low else 16
 for j in range(n+1):
  u=j*2/n-1;y=.768+.232*abs(u)
  row=[flag(u,t*y/4)for t in range(5)]
  if j:
   put(C,prev+row,[(v,v+5,v+6,v+1)for v in range(4)],'ebae6d' if j in [1,n]else '7f239d')
   if not low:line(C,prev[-1],row[-1],.007,'f9b765')
  prev=row
 for k in [-1,1]:
  def pt(x,y):return flag(k*x,y,.028)
  bar(B,pt(-.47,.62),pt(.4,.15),w*.138,None,gold,.002)
  path(B,[pt(.062,.12),pt(.341,.19),pt(.552,.289)],w*.094,'ffd977')
  line(B,pt(.552,.289),pt(.64,.373),w*.092,gold,.001)
  line(B,pt(.062,.12),pt(-.097,.119),w*.089,gold,.001)
 timber((-w*1.22,r,z),(w*1.22,r,z),.064,deep)
 for k in [-1,1]:box(B,k*w*1.054,r,z,.047,.085,.086,steel)
def lamp(x,r,z):
 rod((x,r,z+.213),(x,r,z+.106),.016)
 post(B,[(z-.111,x,r,.087,.087),(z-.081,x,r,.103,.103)],iron,.003,4)
 post(E,[(z-.083,x,r,.064,.064),(z+.073,x,r,.073,.073)],None,0,4)
 for j in [-1,1]:
  for k in [-1,1]:rod((x+j*.049,r+k*.049,z-.084),(x+j*.065,r+k*.065,z+.07),.014)
 post(B,[(z+.065,x,r,.122,.122),(z+.119,x,r,.057,.057)],iron,.004,4)
drum(S,.006,.132,1.117,1.076,'4f4654',24)
for i in range(22):
 A=tau*i/22
 sector(S,A,pi/22-.005,.826,rng(1.117,1.173),.012,rng(.116,.16),random.choice(stones),1,-.04,.012)
 if min(i,22-i)>1:
  rock(0,.936,.091,rng(.131,.23),rng(.117,.294))
  if not low:rock(.082,1.068,.107,rng(.04,.098),rng(.058,.147))
for j in [-1,1]:
 for i in range(3):
  A=j*(.661+i*.784)
  rock(0,.919,.121,.156,.203);ore(0,.926,.261,.096,.261,P,j*.51)
  ore(-.086,.946,.212,.049,.131,P,-j*.48)
  if not low:ore(.082,.947,.193,.041,.159,P,.65)
A=0
# Tunnel with a recessed interior, sleeper bed and individually keyed arch stones.
box(S,0,-.286,.676,1.28,.799,1.107,'403441')
for k in [-1,1]:
 box(S,k*.508,.345,.623,.353,.765,1.015,'493945')
 for j in range(3):
  box(S,k*.432,.762,.246+j*.179,.192,.31,.174,random.choice(stones),.014)
  if not low:
   for i in range(3):box(S,k*.328,.157+i*.21,.245+j*.179,.08,.204,.168,'53404a',.006)
 timber((k*.646,.591,.157),(k*.563,.5,1.297),.144)
 timber((k*.716,.57,.201),(k*.716,.57,.878),.121)
 rock(k*.632,.697,.123,.173,.286)
for i in range(9):
 a=(i-4)*pi/9
 def archpoint(t,d,y):return W(sin(t)*d,y,.689+cos(t)*d*.93)
 loft(S,[[archpoint(t,d,y)for d,y in [(.329,.5),(.329,.921),(.539,.911),(.539,.509)]]for t in [a-.17,a+.17]],random.choice(stones),.014)
 if not low:
  loft(T,[[archpoint(t,d,y)for d,y in [(.306,.103),(.306,.801),(.351,.802),(.351,.103)]] for t in [a-.173,a+.173]],deep,.006)
for k in [-1,1]:
 box(T,k*.291,.29,.505,.078,.17,.726,oak)
 timber((k*.286,.375,.702),(k*.139,.375,.88),.064)
box(T,0,.293,.876,.586,.13,.081,oak)
box(T,0,.09,.534,.671,.113,.861,'23121b')
for k in [-1,1]:
 timber((k*.268,.594,.186),(k*.268,.594,.648),.059,deep)
 timber((k*.268,.594,.641),(k*.135,.594,.819),.064,oak)
box(T,0,.594,.82,.317,.074,.073,oak)
for j in range(5):
 ore((j-2)*.065,.509,.192,.055,rng(.084,.216))
for j in range(11):ore(rng(-.22,.22),rng(.184,.327),.158,.081,rng(.074,.34))
for j in range(10):
 r=.234+j*.141
 box(T,0,r,.155,.553,.078,.051,random.choice(wood),.004)
 if not low:
  for k in [-1,1]:box(B,k*.224,r,.184,.027,.032,.012,'988783',.001)
for k in [-1,1]:
 box(B,k*.178,.931,.197,.039,1.429,.047,'88787b',.004)
 if not low:box(B,k*.178,.931,.224,.052,1.43,.012,'bdac99',.002)
# Side galleries and cantilevered awnings.
for i in [1,2,3]:
 A=i*pi/2
 for j in range(4):box(S,0,.647,.294+j*.207,1.153,.163,.199,random.choice(stones),.009)
 for k in [-1,1]:
  pillar(T,[(.184,k*.374,.844,.11,.132),(.928,k*.359,.755,.1,.112)],oak)
  timber((k*.532,.886,.239),(k*.526,.641,1.223),.116)
  box(B,k*.373,.819,.284,.138,.143,.076,iron)
 box(T,0,.742,.459,.59,.045,.559,deep)
 for j in range(6):ore(rng(-.2,.2),.788,.183,.068,rng(.092,.233))
 for j in range(7):
  x=(j-3)*.121
  timber((x,.594,1.257),(x,.973,.946),.118,random.choice(wood),.063)
 for k in [-1,1]:
  timber((k*.394,.568,1.29),(k*.394,1.006,.938),.086)
  box(B,k*.396,.977,.934,.108,.108,.111,iron);pin(k*.396,1.031,.931)
 box(T,0,.963,.928,.826,.092,.081,deep)
 banner(1.041,.94,.204,.474)
 if i==3:lamp(-.417,.966,.717)
A=0
box(T,0,0,1.166,1.24,1.234,.114,deep)
for j in range(4):
 A=j*pi/2
 box(T,0,.599,1.231,1.26,.115,.108,oak)
 box(B,0,.656,1.233,.315,.043,.074,iron);pin(0,.681,1.233)
# Starter pithead with steep double pitched timber roof.
group='Cottage';A=0
for j in [-1,1]:
 for i in range(9):
  r=(i-4)*.153
  timber((0,r,1.719),(j*.773,r,1.209),.149,random.choice(wood),.081)
 for r in [-.698,.698]:timber((0,r,1.758),(j*.787,r,1.241),.095)
timber((0,-.746,1.756),(0,.746,1.756),.09)
for i in range(4):ore(rng(-.146,.146),rng(-.332,.31),1.697,.102,rng(.191,.293))
# Framed ore loft. Short headframe for rank II.
for group,h in [('LowLoft',.32),('HighLoft',.615)]:
 z=1.25+h
 for j in range(4):
  A=j*pi/2
  for k in [-1,1]:
   box(T,k*.456,.457,1.246+h*.5,.129,.166,h+.218,random.choice(wood),.012)
   box(B,k*.456,.461,z-.044,.154,.188,.064,iron)
   pin(k*.456,.565,z-.041)
  if j in [0,2]:
   box(T,0,.434,1.22+h*.5,.808,.11,h+.067,deep)
   banner(.654,z-.038,.195,h+.038)
  else:
   box(T,0,.179,1.24+h*.5,.789,.063,h+.037,'28131a')
   for i in range(9):ore(rng(-.326,.329),rng(.245,.395),1.282,rng(.053,.098),rng(.118,h*.75))
  if j in [0,2]:
   for x in [-.288,.288]:
    box(T,x,.565,z-h/2,.085,.122,h+.046,oak,.008)
    for y in [z-.051,z-h+.067]:
     box(B,x,.621,y,.098,.052,.055,iron);pin(x,.658,y)
  else:
   for x in [-.388,.388]:
    timber((x,.463,1.194),(x,.58,z+.067),.086)
  box(T,0,.494,z,.999,.116,.13,oak,.01)
  box(B,0,.494,z+.074,1.037,.147,.047,steel,.005)
  for x in [-.39,0,.39]:
   box(B,x,.561,z-.006,.087,.06,.174,iron,.005);pin(x,.597,z+.011)
 A=0
 box(T,0,0,z-.009,1.01,1.013,.131,deep)
 for i in range(9):
  a=i*tau/9;ore(sin(a)*.388,cos(a)*.388,z+.018,rng(.109,.151),rng(.23,.398),G,sin(a)*.39)
 ore(-.138,.119,z+.038,.178,.429)
 ore(.109,-.042,z+.032,.199,.568,G,.206)
 ore(.097,.216,z+.043,.12,.315)
# Hoist and suspended load. Beam spans to the right of the front gate.
group='Crane';A=0
timber((.483,.354,1.831),(.483,.354,2.262),.121)
timber((.439,.354,1.955),(1.097,.354,2.439),.095)
timber((.228,.354,2.104),(1.336,.354,2.569),.124)
for x,z in [(.311,2.131),(.507,2.216),(1.271,2.536)]:
 box(B,x,.354,z,.092,.159,.158,iron,.009);pin(x,.44,z,.026)
ring(B,1.267,.354,2.462,.081,.017,steel)
group='Cable'
rod((1.272,.354,2.457),(1.272,.354,2.003),.026,deep)
if not low:
 for i in range(8):ring(B,1.272,.354,2.373-i*.049,.029,.006,iron,'x' if i%2 else 'r')
group='Basket'
ring(B,1.272,.354,2.017,.048,.013,iron)
for j in range(3):
 a=j*tau/3
 rod((1.272,.354,1.989),(1.272+sin(a)*.181,.354+cos(a)*.181,1.736),.019)
def bucket(m,rows,c):
 post(m,[(z,1.272,.354,r,r)for z,r in rows],c,.003,8)
bucket(T,[(1.503,.142),(1.716,.193)],oak)
bucket(B,[(1.486,.147),(1.519,.154)],iron)
bucket(B,[(1.691,.195),(1.739,.201)],steel)
for j in range(6):
 a=j*tau/6
 rod((1.272+sin(a)*.139,.354+cos(a)*.139,1.493),(1.272+sin(a)*.192,.354+cos(a)*.192,1.724),.024,iron)
 ore(1.272+sin(a)*.089,.354+cos(a)*.089,1.71,.068,rng(.081,.143))
ore(1.26,.345,1.72,.081,.171)
group='Cart'
# Cart centered at r=1.228 in its extended pose.
for k in [-1,1]:
 for j in [-1,1]:
  r=1.228+k*.143
  if k==1:line(B,W(-.215,r,.301),W(.215,r,.301),.024,iron)
  ring(B,j*.177,r,.301,.063,.021,iron,'x')
  ring(B,j*.202,r,.301,.057,.008,'cc8b4a','x')
  line(B,W(j*.159,r,.301),W(j*.224,r,.301),.028,'d79e64')
  if not low:
   for ang in [0,pi/3,pi*2/3]:
    bar(B,W(j*.18,r+.061*sin(ang),.301+.061*cos(ang)),W(j*.18,r-.061*sin(ang),.301-.061*cos(ang)),.015,.011,steel)
for j in range(3):
 w=.367+j*.035
 box(T,0,1.228,.362+.062*j,w,w+.073,.061,random.choice(wood))
box(B,0,1.228,.335,.391,.433,.039,iron)
box(B,0,1.228,.537,.47,.529,.047,'a48a75')
for j in [-1,1]:
 for k in [-1,1]:
  rod((j*.165,1.228+k*.214,.332),(j*.212,1.228+k*.25,.552),.042,iron)
  pin(j*.21,1.228+k*.262,.538,.014)
for i in range(13):ore(rng(-.153,.153),rng(1.054,1.402),.559,rng(.046,.082),rng(.061,.151))
ore(.021,1.241,.532,.123,.214)
group='Rich'
for i in range(8):
 a=i*tau/8
 ore(.317*sin(a),.317*cos(a),1.928,.123,rng(.423,.559),G,.433*sin(a))
ore(-.042,.029,1.972,.17,.689,G,-.43)
for j in [-1,1]:
 lamp(j*.578,.719,.935)
 timber((j*.572,.496,1.146),(j*.572,.812,1.146),.058)
for i in range(12):
 a=rng(.54,1.45)*random.choice([-1,1]);ore(sin(a)*.928,cos(a)*.928,.189,.071,rng(.096,.214))
for k in [-1,1]:
 timber((k*.749,.523,.447),(k*.578,.537,1.324),.102)
 box(B,k*.602,.54,1.193,.148,.164,.075,iron);pin(k*.602,.621,1.193)
group='Yield'
for k in [-1,1]:
 for j in range(3):
  x=k*(.473+j*.085)
  post(B,[(.159,x,1.014,.069,.069),(.241+.047*(j%2),x,1.014,.069,.069)],gold,.004)
  ore(x,1.014,.212,.054,.104)
for j in [-1,1]:
 box(B,j*.479,.941,.721,.11,.06,.057,gold)
 ring(B,j*.479,.961,.721,.059,.012,gold)
group='Buyback'
for k in [-1,1]:
 x=k*.445
 box(B,x,.933,.638,.161,.038,.173,'d8a452')
 post(C,[(.496,x,.965,.002,.004),(.625,x,.965,.087,.025),(.711,x,.965,.082,.022)],'66237d',.003,4)
 ore(x,.993,.569,.036,.114,P)
for j in [-1,1]:
 A=j*pi/2
 for k in [-1,1]:
  box(B,k*.338,.841,.705,.067,.071,.182,'be995d')
  post(C,[(.416,k*.338,.867,.003,.003),(.684,k*.338,.872,.073,.035)],'8426a1',.002,4)
  ore(k*.338,.902,.658,.045,.165,P)
 A=0
# Mineral seams and scraps on ledges.
if not low:
 group='Bedrock';A=0
 for i in range(31):
  x=rng(.268,.504)*random.choice([-1,1]);r=rng(.942,1.063)
  rock(x,r,.14,rng(.012,.046),rng(.023,.062))
 for j in range(6):
  x=(.245+.041*j)*random.choice([-1,1])
  ore(x,rng(.962,1.036),.171,.023,.027)
roots={};tris=0
for (g,m),(vs,fs,cs,ws)in batch.items():
 if g not in roots:
  root=b.data.objects.new(g,None);sc.collection.objects.link(root);roots[g]=root
 me=b.data.meshes.new(g+'_'+m.name);me.from_pydata(vs,[],fs);me.update()
 if m in (S,B,C,T):
  attr=me.color_attributes.new(name='Patina',type='BYTE_COLOR',domain='POINT');attr.data.foreach_set('color',[v for c in cs for v in c])
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 if not low:
  groups=defaultdict(list)
  for e in bm.edges:
   w=ws[e.verts[0].index]
   if w and e.is_manifold and e.calc_face_angle(0)>.44:groups[w].append(e)
  for w,es in groups.items():bmesh.ops.bevel(bm,geom=[e for e in es if e.is_valid],offset=w,segments=1,affect='EDGES',profile=.5,loop_slide=False)
 bm.normal_update()
 if m in (S,B,C,T):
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
def show(rank,branch):
 for k,o in roots.items():
  on={'Cottage':rank==1,'LowLoft':rank==2,'HighLoft':rank>=3,'Rich':rank==5,'Yield':rank>=3 and branch==1,'Buyback':rank>=3 and branch==2,'Cart':rank>=2,'Crane':rank>=4,'Cable':rank>=4,'Basket':rank>=4}.get(k,True)
  o.hide_render=o.hide_viewport=not on
  for child in o.children:child.hide_render=child.hide_viewport=not on
def export(name,visible=False):
 b.ops.export_scene.gltf(filepath=str(Path(name).resolve()),export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_apply=True,use_visible=visible)
if 'draft' not in sys.argv and 'icons' not in sys.argv:
 export('vein-field.glb' if low else 'vein.glb')
if low:sys.exit()
show(5,1)
if 'export' in sys.argv:
 export('output/VOIDWARD-Gold-Vein.glb',True)
 sys.exit()
def light(p,c,power,size,aim=None):
 d=b.data.lights.new('Lantern','AREA'if aim else'POINT');d.energy=power;d.color=rgb(c)[:3]
 o=b.data.objects.new('Lantern',d);sc.collection.objects.link(o);o.location=p
 if aim:d.shape='DISK';d.size=size;o.rotation_euler=(V(aim)-V(p)).to_track_quat('-Z','Y').to_euler()
 else:d.shadow_soft_size=size
light((-3,-4.4,5.1),'ffdfbd',568,3,(0,0,1))
light((2.9,-1.9,4.6),'ffe0cf',385,2.8,(0,0,1))
light((1.9,1.9,3.5),'c2acff',746,2.21,(0,0,1.21))
light((-3,.901,3.3),'879fff',319,2.3,(0,0,1.21))
for x,r,z,p in [(0,.794,.535,6.8),(-.539,.041,1.521,8.29),(-.916,.011,.313,3.21),(0,1.262,.69,1.28),(.001,.271,2.169,.92),(1.268,.345,1.84,1.1)]:
 light(W(x,r,z),'ff9a0b',p,.088)
for a in [-.715,.715,1.5,-1.5]:light(W(0,1.063,.313,a),'aa21ff',1.47,.092)
sc.world=b.data.worlds.new('Gloaming');sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.046,.029,.092,1)
light((0,-.429,.394),'ff9708',4.3,.068)
light((-.27,-.93,.549),'ff9708',1.83,.071)
light((-.73,-1.21,1.318),'ebdeff',15,.84,(0,0,1.2))
light((-1.5,-2.8,1.9),'dcdcff',64,2.3,(0,0,.79))
light((1.28,-.58,1.72),'ff910b',1.2,.071)
light((-.939,-.16,.687),'ff9001',2.4,.068)
light((0,-1.46,.549),'ff9101',1.85,.053)
# Studio ground and distant ore clusters.
def groundRock(pos,w,h,m):
 b.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=pos)
 o=b.context.object;o.scale=(w,w*.91,h);o.rotation_euler.z=rng(0,6.28)
 for v in o.data.vertices:v.co*=rng(.83,1.22)
 o.data.materials.append(m)
ground=mat('Slate','372c42',0,.17,.83)
b.ops.mesh.primitive_plane_add(size=36,location=(0,0,-.008));b.context.object.data.materials.append(ground)
for i in range(88):
 a=rng(0,tau);w=rng(.027,.206);r=rng(1.14,1.73)
 if abs(sin(a)*r)<.34 and cos(a)>0:continue
 groundRock(W(0,r,.002,a),w,w*rng(.29,.75),ground)
distant=mat('FarMountains','251d35',.19,.12,.87)
dusk=mat('Dusk','4b1e7c',.19)
for j in range(25):
 x=rng(-7,7);height=rng(.9,3.51)
 groundRock(W(x,-rng(5,10),0,-.678),rng(.61,1.94),height,distant)
for j in [-1,1]:
 for k in range(3):
  pos=W(j*(1.96+k*.237),-2.566,.162,-.678)
  groundRock(pos,.484,.652,distant)
  groundRock((pos[0],pos[1],.889),.135,rng(.286,.56),dusk)
cam=b.data.objects.new('Cover',b.data.cameras.new('Cover'));sc.camera=cam;sc.collection.objects.link(cam)
cam.location=(-4.16,-5.14,1.237);cam.rotation_euler=(V((.088,-.069,1.236))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=64;cam.data.dof.use_dof=True;cam.data.dof.focus_distance=5.996;cam.data.dof.aperture_fstop=1.032
sc.render.engine='CYCLES';sc.cycles.samples=18;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4;sc.cycles.sample_clamp_indirect=1.7
sc.render.resolution_x=640;sc.render.resolution_y=800;sc.render.resolution_percentage=100
sc.view_settings.view_transform='Khronos PBR Neutral';sc.view_settings.exposure=-.73;sc.use_nodes=True;t=sc.node_tree;prev=t.nodes['Render Layers']
draft='draft'in sys.argv
for i in range(2):
 gl=t.nodes.new('CompositorNodeGlare');gl.glare_type='FOG_GLOW';gl.quality='HIGH';gl.threshold=.93 if i else 1.22;gl.size=(7 if draft else 8)+i;gl.mix=-.86 if i else -.46;gl.location=145+i*224,211;t.links.new(prev.outputs[0],gl.inputs[0]);prev=gl
t.links.new(prev.outputs[0],t.nodes['Composite'].inputs[0])
sc.render.resolution_x=720;sc.render.resolution_y=688;sc.render.filepath='/tmp/vein.png'

if 'icons' in sys.argv:
 sc.render.resolution_x=sc.render.resolution_y=320;sc.cycles.samples=22
 cam.location=(-3.96,-5.13,2.94)
 for index,(level,branch) in enumerate([(1,0),(2,0),(3,1),(4,1),(5,1),(3,2),(4,2),(5,2)]):
  show(level,branch)
  cam.rotation_euler=(V((.049,-.1,[.884,1.102,1.194,1.194,1.226][level-1]))-cam.location).to_track_quat('-Z','Y').to_euler()
  cam.data.lens=73 if level<3 else 68
  sc.render.filepath='/tmp/mine%d.png'%index;b.ops.render.render(write_still=True)
 sys.exit()
if not draft:
 sc.render.resolution_x=1440;sc.render.resolution_y=1376;sc.cycles.samples=131;sc.cycles.adaptive_threshold=.021;sc.cycles.adaptive_min_samples=24
 sc.render.filepath='//VOIDWARD-Gold-Vein.png'
 sc.frame_end=120;sc.render.fps=24
 for i in range(1,122,3):
  t=(i-1)/120*tau
  o=roots['Cart'];o.location.y=.396*(1-cos(t));o.keyframe_insert(data_path='location',frame=i)
  z=.156*(cos(t*2)-1)
  o=roots['Basket'];o.location.z=z;o.keyframe_insert(data_path='location',frame=i)
  o=roots['Cable'];o.scale.z=1-z/.454;o.location.z=2.457*(1-o.scale.z);o.keyframe_insert(data_path='location',frame=i);o.keyframe_insert(data_path='scale',frame=i)
 sc.frame_set(1)
 for area in b.context.screen.areas:
  if area.type=='VIEW_3D':
   v=area.spaces.active;v.region_3d.view_perspective='CAMERA';v.overlay.show_overlays=False;v.shading.color_type='VERTEX'
 b.ops.file.pack_all();b.ops.wm.save_as_mainfile(filepath=str(Path('output/VOIDWARD-Gold-Vein.blend').resolve()),compress=True)
b.ops.render.render(write_still=True)
