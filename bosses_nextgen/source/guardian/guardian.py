import bpy, os, math, random, json,sys
from math import sin,cos,pi,sqrt,atan2
from mathutils import Vector as V, Matrix, Euler
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1]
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
def jewel(x,y,z,w,h):
 diamond(3,x,y+.075,z,w*1.48,h*1.38,.18)
 diamond(5,x,y,z,w*1.35,h*1.27,.105,1.35)
 diamond(13,x,y-.064,z,w*1.08,h*1.06,.069)
 diamond(11,x,y-.117,z,w,h,.129)
 cord(12,[(0+x,y-.2,z+h*.7),(x+w*.78,y-.197,z),(x,y-.2,z-h*.68)],.012,4)
def leaf(k,start,tip,w,bow=.05,tone=1,normal=(0,-1,.1)):
 a,b=V(start),V(tip);t=(b-a).normalized();u=t.cross(V(normal)).normalized()
 if u.length<.02:u=t.cross(V((1,.05,.5))).normalized()
 p=u.cross(t).normalized()
 mid=a.lerp(b,.44)+p*bow*.55
 vs=[point(a,tone*.55),point(mid+u*w,tone),point(mid+p*(w*.45+.015),tone*1.23),point(mid-u*w,tone*.86),point(b,tone*1.32)]
 for tri in [(0,1,2),(0,2,3),(2,1,4),(2,4,3)]:
  poly([vs[i]for i in tri],k,[(.5,.99),(1,.54),(.5,.54),(0,.54),(.5,0)][0:0]+[[(.5,.99),(1,.54),(.5,.54),(0,.54),(.5,0)][i]for i in tri])
def spray(x,y,z,m=1,count=11,back=False):
 for i in range(count):
  a=i*2.399+rand(-.24,.24);w=m*rand(.25,.57);dy=1 if back else -1
  leaf(8 if i%3 else 9,(x,y,z),(x+cos(a)*w,y+dy*w*(.4+.65*sin(a)),z+w*rand(-.92,.4)),w*rand(.21,.36),.14,tone=rand(.79,1.12),normal=(0,dy,.65))
def shroud(x,y,z,w,h,flare,k=7):
 grid=[]
 for j in range(4):
  row=[];v=j/3
  for i in range(7):
   u=i/3-1
   row.append(point((x+flare*v+w*u*(1-.14*v),y-.19*sin(v*2.3)+.12*u*u+.043*cos(u*pi*3),z-h*v+.395*abs(u)*v**4),.78+.23*sin(2.1*i)))
  grid.append(row)
 for j in range(3):
  for i in range(6):
   p=[grid[j][i],grid[j+1][i],grid[j+1][i+1],grid[j][i+1]]
   poly(p,k,[(i/6,j/3),(i/6,(j+1)/3),((i+1)/6,(j+1)/3),((i+1)/6,j/3)],True)
 for indices in [[row[i]for row in grid] for i in [0,-1]]+[grid[-1]]:
  cord(5,[(verts[m].x*s,verts[m].y-.026,verts[m].z)for m in indices],.023,4,tone=1.22)
def count():
 return sum(len(f)-2 for f in faces)
# Central trunk, branching pectorals, heart
part='Hips'
twig(3,(0,0,2.26,.56),(0,.04,2.66,1.03),(0,.04,3.26,.88),(0,0,3.61,.69),n=12,flat=.73,rough=.11)
part='Trunk'
twig(3,(0,0,3.06,.86,.68),(0,.02,3.66,.89,.69),(0,.01,4.23,1.39,.83),(0,.05,4.94,1.81,.93),(0,.11,5.32,1.53,.77),(0,.06,5.57,.67,.52),n=14,tw=.42,rough=.08)
for s in [-1,1]:
 for j in range(3):
  twig(0,(.23+j*.16,-.39,3.14,.21),(.56+j*.14,-.53,3.65,.21),(.89+j*.11,-.49,3.88,.21),(1.24+j*.13,-.43,4.42,.24),(1.65+j*.09,-.15,4.84,.11),n=7,tw=1.2,rough=.12)
 for j in range(3):
  z=3.68+j*.31
  plate(4,.44,-.73-.065*j,z,[(-.33,-.16),(-.38,.17),(-.05,.27),(.34,.12),(.27,-.12),(-.02,-.29)],.18,.72,.36,tone=.54,facet=.04)
  cord(14,[(.16,-.938-.064*j,z+.19),(.3,-.924-.064*j,z+.06),(.47,-.837-.064*j,z+.07),(.59,-.791-.064*j,z-.09)],.014,4)
 for j in range(2):
  dz=.32*j
  twig(0,(.04,-.94,4.02+dz,.069),(.32,-1,4.38+dz,.198),(.64,-.94,4.55+dz,.21),(1.12,-.77,4.52+dz,.24),(1.54,-.6,4.78+dz,.19),(1.83,-.18,5.15+dz,.09),n=9,tw=.69,rough=.12)
  twig(1,(.13,-1.05,4.18+dz,.025),(.42,-1.15,4.54+dz,.067),(.71,-1.105,4.64+dz,.071),(1.21,-.924,4.65+dz,.062),(1.57,-.729,4.91+dz,.014),n=5)
 twig(0,(.14,-.94,4.85,.15),(.61,-.88,5.19,.21),(.97,-.56,5.36,.19),(1.57,-.37,5.43,.09),n=8,tw=.86)
 twig(5,(.02,-1.15,4.25,.02),(.33,-1.176,4.65,.064),(.61,-1.129,4.84,.07),(.87,-1.02,4.95,.012),n=5,soft=False)
 for j in range(4):
  twig(0,(.16+j*.18,.41,3.04,.21),(.41+j*.12,.61,3.74,.19),(.74+j*.23,.63,4.35,.24),(.9+j*.23,.53,4.86,.27),(.55+j*.33,.35,5.38,.14),n=7,rough=.14,tw=1.7)
 for j in range(8):
  a=j*.48
  leaf(8 if j%3 else 9,(.45,.63,5.39),(1.34*cos(a)+.46,1.01,5.31-.47*sin(a)-.56),.22,.24,normal=(0,1,.2))
 spray(.73,-.62,5.31,1.07,12)
 spray(1.19,-.68,5.25,.92,9)
s=1
jewel(0,-1.158,4.71,.259,.42)
twig(0,(0,.59,3.11,.19),(0,.87,4.06,.23),(0,.95,4.99,.34),(0,.4,5.55,.21),n=8,rough=.09)
for j in range(4):spray(0,.85,5.46-j*.25,1.27-.1*j,14,True)
print('Trunk',count())
# The wooden death mask, inset eyes and layered antlers
part='Crown'
twig(3,(0,-.42,5.29,.41,.35),(0,-.62,5.64,.58,.49),(0,-.71,6.04,.63,.52),(0,-.59,6.39,.52,.5),(0,-.51,6.55,.29,.25),n=11,rough=.065)
plate(13,0,-1.145,5.701,[(-.4,-.12),(-.29,.13),(.29,.13),(.41,-.12),(0,-.07)],.044)
for s in [-1,1]:
 # Brow sweeps to ears
 twig(0,(.05,-1.19,6.00,.104),(.29,-1.17,6.18,.149),(.62,-.94,6.22,.163),(.88,-.78,6.2,.103),(1.16,-.73,6.34,.012),n=7,flat=.8,tw=.56,rough=.075)
 twig(1,(.025,-1.347,6.031,.029),(.256,-1.299,6.17,.064),(.55,-1.17,6.24,.053),(.84,-.96,6.31,.021),n=5,soft=False)
 plate(13,.263,-1.195,6.039,[(-.18,-.073),(.013,.094),(.29,.088),(.125,-.07),(-.027,-.084)],.054,.85,.4)
 plate(12,.257,-1.241,6.026,[(-.128,-.033),(-.011,.036),(.143,.059),(.045,-.025),(-.027,-.046)],.033,.83,.38,facet=.014,tone=1.3)
 twig(1,(.12,-1.187,5.927,.056),(.31,-1.129,5.947,.062),(.56,-.997,6.02,.055),(.77,-.874,6.06,.017),n=5,soft=False)
 plate(0,.414,-1.038,5.797,[(-.193,.105),(.15,.201),(.254,.14),(.094,-.026),(.231,-.17),(-.009,-.128),(-.146,-.27),(-.103,-.029)],.127,.68,.57,facet=.103)
 for j in range(3):
  twig(2,(.36+j*.045,-1.02+.13*j,5.88,.09),(.496+j*.071,-1.03+.13*j,5.674+.039*j,.126),(.78+j*.084,-.945+.075*j,5.542+j*.135,.012),n=5,flat=.68,soft=False)
  twig(2,(.056+j*.101,-1.17,5.567,.065),(.08+j*.112,-1.243,5.465,.082),(.107+j*.16,-1.154,5.217+j*.063,.007),n=6,flat=.72)
  twig(2,(.115+j*.071,-1.235,5.846,.038),(.105+j*.087,-1.253,5.731-j*.03,.006),n=5)
  twig(2,(.064+j*.076,-1.235,5.529,.043),(.061+j*.078,-1.247,5.637+j*.014,.007),n=5)
 twig(0,(.42,-.67,6.09,.17),(.639,-.72,5.965,.143),(.985,-.69,6.077,.016),n=6,flat=.56)
 # Pale forks rise behind mask
 twig(2,(.35,-.55,6.079,.203),(.672,-.521,6.112,.203),(1.029,-.49,6.286,.181),(1.135,-.41,6.591,.136),(1.03,-.323,6.843,.094),(.809,-.26,7.067,.066),(.763,-.214,7.277,.007),n=8,rough=.1,tw=.97)
 twig(2,(1.003,-.474,6.391,.139),(1.278,-.447,6.651,.127),(1.376,-.405,6.867,.078),(1.346,-.38,7.047,.006),n=6,tw=.62)
 twig(2,(1.095,-.423,6.664,.09),(1.023,-.38,6.971,.068),(1.069,-.39,7.139,.006),n=6)
 twig(0,(.346,-.75,6.198,.126),(.591,-.83,6.3,.117),(.861,-.812,6.504,.074),(.926,-.81,6.745,.009),n=6)
 twig(5,(.102,-1.317,6.101,.061),(.29,-1.216,6.299,.091),(.46,-1.119,6.488,.071),(.512,-1.025,6.693,.009),n=6,soft=False)
 twig(5,(.29,-1.178,6.289,.066),(.689,-1.112,6.405,.067),(.903,-.943,6.54,.009),n=5,soft=False)
 twig(1,(.153,-.982,6.208,.12),(.25,-.96,6.49,.11),(.22,-.81,6.75,.058),(.16,-.686,6.972,.005),n=6)
 spray(.6,-.34,5.764,.73,8)
s=1
plate(0,0,-1.23,5.92,[(-.15,-.054),(-.1,.186),(.1,.186),(.15,-.054),(0,-.163)],.123,.66,facet=.108)
plate(1,0,-1.177,5.527,[(-.28,.056),(0,.033),(.28,.056),(.117,-.106),(0,-.188),(-.129,-.11)],.087,.79,facet=.07)
jewel(0,-1.224,6.372,.135,.242)
print('Crown',count())
def tag(s):return '.L' if s==1 else '.R'
def rune(x,y,z,f=1,sl=.25):
 shape=[(-.126,-.19),(-.154,.062),(0,.224),(.172,.097),(.058,-.055),(-.038,.023),(.042,.094)]
 for k,r,o in [(13,.047,0),(14,.022,-.034)]:
  cord(k,[(x+u*f,y+sl*u*f+o,z+v*f)for u,v in shape],r*f,5)
def boughs():
 # Twisting live branches rise from behind the shoulder.
 twig(0,(1.035,.365,4.859,.36),(1.41,.472,5.301,.32),(1.623,.504,5.783,.216),(1.668,.48,6.119,.19),(1.968,.45,6.448,.14),(2.335,.38,6.588,.101),(2.572,.324,6.914,.019),n=8,tw=1.62,rough=.16)
 twig(1,(1.455,.248,5.467,.09),(1.546,.259,5.903,.07),(1.654,.251,6.154,.056),(2.003,.287,6.481,.024),n=5)
 twig(0,(1.649,.449,6.038,.13),(1.511,.539,6.397,.095),(1.452,.539,6.716,.046),(1.564,.56,6.88,.012),n=6)
 twig(0,(1.844,.457,6.338,.118),(2.263,.435,6.295,.111),(2.61,.4,6.431,.079),(2.861,.358,6.351,.059),(3.158,.249,6.554,.015),n=6)
 twig(0,(2.579,.411,6.415,.056),(2.778,.26,6.159,.042),(2.989,.19,6.116,.011),n=5)
 twig(0,(2.027,.391,6.5,.091),(1.946,.299,6.831,.069),(2.076,.337,7.09,.009),n=6)
 twig(0,(2.333,.338,6.545,.069),(2.601,.326,6.809,.048),(2.846,.273,6.811,.012),n=5)
 for x,y,z,m in [(1.96,.26,6.93,.83),(2.58,.32,6.828,.88),(3.137,.269,6.574,.9),(2.95,.135,6.151,.69),(2.18,.414,6.386,.76)]:
  spray(x,y,z,m,10)
def amulet(x,y,z):
 ring(5,x,y,z,.091,.163,.026,9)
 cord(1,[(x,y,z-.15),(x-.028,y,z-.31)],.048)
 plate(5,x,y,z-.49,[(.203*sin(j*pi/6),.213*cos(j*pi/6))for j in range(12)],.054,.82,tone=1.15)
 ring(3,x,y-.036,z-.49,.144,.152,.014)
 cord(3,[(x,y-.053,z-.621),(x,y-.053,z-.414)],.018,4)
 for q in [-1,1]:
  cord(3,[(x,y-.053,z-.5),(x+q*.089,y-.053,z-.457),(x+q*.092,y-.053,z-.412)],.013,4)
  leaf(10,(x+q*.047,y,z-.702),(x+q*.115,y-.052,z-1.078),.065)
for s in [-1,1]:
 part='Trunk'
 boughs()
 part='Bough'+tag(s)
 # Upper arms interlaced
 twig(3,(1.497,0,5.176,.461),(1.981,-.008,4.919,.701),(2.121,-.016,4.399,.64),(2.344,-.049,3.806,.502),(2.458,-.062,3.571,.382),n=10,flat=.97,rough=.118)
 for j in range(6):
  pts=[]
  for i,(x,y,z,r) in enumerate([(1.848,0,5.021,.37),(2.045,.02,4.684,.56),(2.163,-.015,4.231,.585),(2.336,-.067,3.855,.395),(2.433,-.05,3.558,.31)]):
   a=j*1.047+.43*i
   pts.append((x+r*sin(a),y+r*cos(a),z,.189 if i in (1,2) else .115))
  tube(1 if j==1 else 0,pts,n=7,rough=.114,tw=1.12)
 # Layered pauldrons
 twig(3,(1.289,.055,5.138,.395),(1.752,.069,5.255,.78),(2.151,.061,5.18,.874),(2.536,.07,4.998,.707),(2.894,.077,4.812,.34),n=10,tw=.5,flat=.81)
 shroud(2.299,-.666,5.139,.363,1.151,.127)
 for j in range(4):
  x=1.466+j*.346;z=5.596+.275*sin(j*.99)-.122*j
  twig(4,(x,.488,z-.317,.257),(x,.297,z+.11,.42),(x-.09,-.158,z+.19,.385),(x-.144,-.427,z+.109,.214),n=6,tw=.81,rough=.113,soft=False)
 # Tiered stone shields with slanting brass mounts
 contour=[(-.592,-.079),(-.572,.195),(-.303,.586),(.136,.62),(.473,.35),(.561,-.082),(.344,-.433),(-.019,-.649),(-.443,-.291)]
 plate(5,2.076,-.638,5.384,[(a*1.068,b*1.09-.062) for a,b in contour],.286,.865,.29,.124)
 plate(4,2.071,-.711,5.427,contour,.318,.753,.29,.126,facet=.041)
 rune(2.068,-.943,5.444,1.108,.29)
 plate(5,2.815,-.176,5.027,[(-.357,.393),(-.284,.716),(.077,.537),(.329,.077),(.19,-.553),(-.178,-.366)],.22,.74,1.177)
 plate(4,2.865,-.202,5.052,[(-.3,.346),(-.268,.559),(.048,.462),(.24,.077),(.146,-.394),(-.138,-.313)],.217,.78,1.154,facet=.066)
 # Decorative gold gorget w/ barbs and collars
 twig(5,(1.034,-.58,5.265,.057),(1.441,-.807,5.052,.144),(1.741,-.925,5.04,.097),(2.034,-.948,4.754,.097),(2.664,-.647,5.044,.121),(2.91,-.316,5.249,.026),n=6,tw=.46,soft=False)
 diamond(5,1.408,-.898,5.133,.19,.296,.13)
 diamond(11,1.408,-1.011,5.135,.074,.152,.075)
 for j in range(2):
  twig(6,(1.416+j*.653,-.407,5.557,.127),(1.624+j*.639,-.459,5.873,.136),(1.812+j*.616,-.382,5.874,.166),n=6,rough=.22)
 spray(1.619,-.56,5.806,.764,9)
 spray(2.498,-.553,5.576,.69,9)
 spray(2.544,-.343,4.844,.76,9)
 for j in range(3):spray(1.33+j*.428,.68,5.498-.068*j,1.27,11,True)
 amulet(1.724,-.962,4.98)
 for j in range(2):
  x=1.237+j*.201
  cord(5,[(x,-.819,5.05),(x,-.949,4.68+j*.067)],.023,4)
  twig(2 if j%2==0 else 5,(x,-.962,4.86,.022),(x,-.97,4.787,.067),(x,-.973,4.692,.022),n=6)
  leaf(10,(x,-.961,4.727),(x-.026,-1.064,4.006+.2*j),.103,.15)
  cord(0,[(x,-.988,4.7),(x-.017,-1.086,4.247+.165*j)],.009,4)
 # Bracers and clenched hands
 part='Burl'+tag(s)
 twig(3,(2.404,-.024,3.779,.374),(2.562,-.165,3.507,.564),(2.69,-.397,3.029,.651),(2.739,-.593,2.529,.438),n=10,tw=.789,rough=.14)
 for j in range(5):
  a=j*1.257
  twig(0,(2.395+.388*sin(a),-.132+.37*cos(a),3.806,.13),(2.595+.492*sin(a+.58),-.185+.5*cos(a+.58),3.384,.214),(2.683+.532*sin(a+.95),-.434+.51*cos(a+.95),2.984,.139),(2.721+.29*sin(a+1.2),-.571+.295*cos(a+1.2),2.594,.065),n=6,tw=1.35,rough=.131)
 for j in range(2):
  z=2.715+j*.707;x=2.745-.179*j;y=-.534+.324*j
  twig(5,(x+.012,y-.029,z-.098,.58),(x,y,z,.708),(x-.023,y+.058,z+.123,.647),n=11,soft=False)
  twig(3,(x,y,z,.712),(x-.006,y+.03,z+.05,.704),n=11,soft=False)
 for j in [-1,1]:
  cord(1,[(2.155,-.491,3.266+j*.153),(2.36,-.819,3.329+j*.062),(2.943,-.732,3.43-j*.09),(3.137,-.178,3.48-j*.091)],.063)
 plate(5,2.761,-.822,3.25,[(-.571,.09),(-.28,.494),(.181,.49),(.539,.205),(.51,-.327),(.18,-.624),(-.342,-.291)],.219,.864,.398,.29)
 plate(4,2.799,-.854,3.382,[(-.498,.031),(-.273,.514),(.128,.631),(.436,.526),(.51,-.198),(.154,-.605),(-.279,-.336)],.262,.718,.396,.29,facet=.03)
 rune(2.844,-1.059,3.381,.97,.396)
 plate(4,3.113,-.164,3.331,[(-.24,.437),(.037,.651),(.265,.284),(.187,-.264),(.018,-.484),(-.28,-.353)],.184,.63,1.19,.42,facet=.076)
 spray(2.969,-.29,3.803,.77,10)
 spray(2.373,-.831,3.379,.501,7)
 part='Fist'+tag(s)
 twig(0,(2.736,-.48,2.809,.353),(2.73,-.627,2.488,.503),(2.74,-.629,2.188,.555),(2.765,-.65,1.979,.49),n=9,rough=.116)
 for j in range(4):
  x=2.39+j*.274;z=2.201-.088*abs(j-1.5)
  y=-1.243+.046*(j-1.2)**2
  twig(0,(x+.027,y+.197,z+.234,.158),(x,y,z+.124,.192),(x-.014,y-.016,z-.157,.163),(x-.05,y+.164,z-.343,.151),(x-.083,y+.383,z-.283,.126),n=7,rough=.102,tw=.63,soft=False)
  plate(5 if j in (0,3) else 1,x,y-.208,z+.031,[(-.112,-.066),(-.134,.064),(.025,.156),(.124,.078),(.117,-.063),(.007,-.129)],.055,.694,facet=.037)
 twig(0,(2.48,-.688,2.511,.209),(2.274,-.797,2.465,.247),(2.159,-1.152,2.329,.235),(2.219,-1.328,2.067,.164),n=7,tw=.7,rough=.098)
 diamond(5,2.211,-1.49,2.165,.129,.171,.083)
print('Arms',count())
for s in [-1,1]:
 part='Hips'
 twig(0,(.03,-.837,3.209,.156),(.52,-.809,3.193,.182),(.951,-.477,3.195,.183),(1.069,.179,3.128,.183),(.736,.651,3.091,.164),(0,.73,3.077,.149),n=8)
 twig(5,(.084,-.996,3.168,.045),(.603,-.942,3.102,.06),(.979,-.558,3.084,.053),(1.147,.082,3.019,.042),(.756,.761,2.972,.047),(0,.846,2.991,.04),n=6)
 for i in range(2):
  x=.532+.305*i;y=-.914+.139*i
  diamond(5,x,y,3.203,.128,.207,.075)
  leaf(10,(x,y,3.037),(x+.067,y-.23,2.43+i*.125),.097,.09)
  ring(5,x,y-.027,3.01,.062,.084,.018,7)
 spray(.916,-.497,3.056,.94,11)
 spray(.916,.497,3.056,1.121,11,True)
 part='Tassel'+tag(s)
 shroud(.454,-.858,3.058,.29,1.517,.203)
 part='Thigh'+tag(s)
 twig(3,(.633,.027,2.798,.531),(.825,-.159,2.482,.67),(1.013,-.299,2.013,.63),(1.129,-.276,1.574,.447),n=10,rough=.142)
 for j in range(5):
  a=j*1.257
  twig(0,(.663+.418*sin(a),.015+.399*cos(a),2.875,.159),(.883+.47*sin(a-.477),-.198+.458*cos(a-.477),2.438,.229),(1.098+.477*sin(a-.929),-.246+.469*cos(a-.929),1.989,.192),(1.137+.269*sin(a-1.285),-.239+.297*cos(a-1.285),1.647,.085),n=7,tw=1.203,rough=.116)
 part='Shin'+tag(s)
 twig(0,(1.104,-.286,1.873,.445),(1.238,-.064,1.486,.526),(1.358,.073,.871,.49),(1.486,.032,.263,.535),n=9,tw=1.014,rough=.167)
 for j in range(6):
  a=j*1.047
  twig(1 if j==2 else 0,(1.113+.36*sin(a),-.217+.354*cos(a),1.809,.104),(1.226+.46*sin(a-.557),-.06+.475*cos(a-.557),1.36,.138),(1.394+.398*sin(a-.798),.06+.39*cos(a-.798),.855,.209),(1.456+.599*sin(a-1.115),.071+.556*cos(a-1.115),.188,.133),n=6,rough=.123,tw=1.07)
 plate(5,1.106,-.857,1.831,[(-.376,.186),(.039,.496),(.423,.241),(.356,-.102),(-.049,-.424),(-.325,-.229)],.214,.79,.178)
 diamond(4,1.147,-.939,1.856,.352,.422,.156)
 diamond(5,1.165,-1.096,1.881,.086,.147,.064)
 spray(1.562,-.362,1.892,1.019,13)
 spray(1.246,.327,1.646,.893,8,True)
 part='Root'+tag(s)
 twig(3,(1.48,-.263,.042,.63,.835),(1.481,-.197,.213,.647,.902),(1.489,.024,.545,.557,.666),(1.411,.061,.829,.38,.509),n=10,rough=.097)
 for j in range(4):
  x=1.072+j*.32; y=-1.309+.076*(j-1.32)**2
  twig(0,(x,y+.22,.049,.234,.38),(x,y+.233,.226,.232,.375),(x-.047,y+.273,.439,.191,.277),(x-.15,y+.687,.656,.113,.179),n=7,rough=.13,tw=.51,soft=False)
 for j in range(3):
  x=1.143+j*.45
  plate(4,x,-.853+.088*j,.279+.071*j,[(-.282,-.208),(-.241,.155),(.023,.387),(.231,.224),(.301,-.126),(.215,-.215)],.274,.671,.289,.523,facet=.048)
 for j in range(2):
  twig(0,(1.577,.186,.719,.146),(1.938,.374-j*.47,.369,.191),(2.13,.719-j*.99,.128,.158),(2.436,.793-j*1.3,.048,.036),n=6,tw=.86,rough=.048)
 spray(1.842,-.319,.594,.742,9)
s=1
part='Tassel'
shroud(0,-1.041,3.035,.427,1.741,0,15)
part='Hips'
plate(4,0,-1.026,3.204,[(-.586,.093),(-.431,.341),(0,.268),(.434,.329),(.567,.13),(.276,-.284),(0,-.515),(-.309,-.287)],.201,.794,facet=.115)
jewel(0,-1.245,3.148,.159,.245)
diamond(5,0,.874,3.096,.302,.307,.177)
print('Geometry',count(),len(verts),flush=True)
exec((root/'source/detail.py').read_text())
for side in (-1,1):
 for idx in groups['Shin'+tag(side)]:
  v=verts[idx]
  if v.z<.65:v.z=.65+(v.z-.65)*.31
# Concavity and short-range contact information in linear vertex colour
mesh=bpy.data.meshes.new('Hollow oak | L0')
mesh.from_pydata(verts,[],faces)
mesh.update()
uv=mesh.uv_layers.new(name='Grove')
for p,uvs,soft in zip(mesh.polygons,maps,smooth):
 p.use_smooth=soft
 for l,xy in zip(p.loop_indices,uvs):uv.data[l].uv=xy
obj=bpy.data.objects.new('Hartwood • Sentinel',mesh)
sc.collection.objects.link(obj)
for name,items in groups.items():
 obj.vertex_groups.new(name=name).add(items,1,'REPLACE')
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
mat=bpy.data.materials.new('Heartwood • gilded bark & nephrite')
mesh.materials.append(mat);mat.use_nodes=True
nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
def node(typ,x,y):
 o=nodes.new(typ);o.location=(x,y);return o
def image(name,y,srgb=False):
 tex=node('ShaderNodeTexImage',-1120,y)
 im=bpy.data.images.load(str(root/('textures/'+name+'.jpg')))
 im.colorspace_settings.name='sRGB' if srgb else 'Non-Color'
 tex.image=im
 return tex.outputs[0]
p=nodes.get('Principled BSDF')
base=image('Bark',670,True)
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
link(image('Light',-630,True),p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=3.7
mat.use_backface_culling=False
if (root/'source/rig.py').exists():exec((root/'source/rig.py').read_text())
if not quick:
 bpy.context.preferences.filepaths.save_version=0
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    area.spaces.active.region_3d.view_location=(0,0,3.65);area.spaces.active.region_3d.view_distance=12.1
    area.spaces.active.region_3d.view_rotation=Euler((1.438,0,.358)).to_quaternion();area.spaces.active.overlay.show_overlays=False
    area.spaces.active.shading.color_type='TEXTURE'
 bpy.context.view_layer.objects.active=rig
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'Guardian.blend'),compress=True)
# Studio setup isn't included in GLB.
sc.render.engine='CYCLES'
sc.cycles.samples=4 if quick else 24
sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=2
sc.cycles.use_denoising=False
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=96
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('Twilight');sc.world=world;world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.162,.211,.305,1);bg.inputs[1].default_value=.41
def face(obj,target):
 obj.rotation_euler=(V(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,target,energy,size,colour,kind='AREA'):
 d=bpy.data.lights.new(name,kind);d.energy=energy;d.color=colour
 if kind=='AREA':d.shape='DISK';d.size=size
 else:d.shadow_soft_size=size
 ob=bpy.data.objects.new(name,d);sc.collection.objects.link(ob);ob.location=loc;face(ob,target)
 return ob
lamp('Pale sun',(-4,-6,10),(0,0,4),1150,4,(1,.802,.584))
lamp('Winter',(5,-4,6),(0,0,4),640,4,(.596,.789,1))
lamp('Halo',(2,3,9),(0,0,5),1710,3.4,(1,.888,.609))
lamp('Contour',(-5,2,5),(0,0,4),880,3,(.353,.691,1))
lamp('Sap',(0,-1.662,4.73),(0,0,4.71),13,.2,(.043,1,.214),'POINT')
for j in range(2):lamp('Gaze',((-1)**j*.266,-1.374,6.04),(0,0,6.03),1.2,.066,(.084,1,.34),'POINT')
bpy.ops.mesh.primitive_plane_add(size=270,location=(0,0,-.009))
floor=bpy.context.object;floor.name='Basalt | studio'
tile=bpy.data.materials.new('Stage • charcoal');tile.use_nodes=True
floor.data.materials.append(tile)
q=tile.node_tree.nodes.get('Principled BSDF')
q.inputs[0].default_value=(.018,.025,.032,1);q.inputs['Roughness'].default_value=.74
q.inputs['Emission Color'].default_value=(.009,.017,.029,1);q.inputs['Emission Strength'].default_value=1
camera=bpy.data.objects.new('Portrait',bpy.data.cameras.new('Portrait'));sc.collection.objects.link(camera);sc.camera=camera
camera.data.type='ORTHO'
views={'front':(0,5,3.65,8.02,1,0),'side':(90,5,3.65,8.02,.82,0),'back':(180,5,3.65,8.02,1,0),'three-quarter':(45,8,3.65,8.02,1,0),'mask':(14,4,6.16,2.48,1.315,-.73),'heart':(-16,7,4.694,2.49,1.294,-.8),'hero':(26,7,3.61,7.888,1.096,0),'game':(23,53,3.62,7.97,1.14,0)}
def render(name,angle,e,z,height,aspect,y):
 a=math.radians(angle);b=math.radians(e)
 c=V((0,y,z));camera.location=c+V((sin(a)*cos(b),-cos(a)*cos(b),sin(b)))*24;face(camera,c)
 camera.data.ortho_scale=height*max(1,aspect)
 res=int(os.getenv('SIZE',784 if quick else 1440))
 sc.render.resolution_x=int(aspect*res);sc.render.resolution_y=res
 sc.render.filepath=str(root/'renders'/(name+'.jpg'))
 bpy.ops.render.render(write_still=True)
for name in os.getenv('VIEWS','front' if quick else ','.join(views)).split(','):
 if name in views:render(name,*views[name])
