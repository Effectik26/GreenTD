"""Offline loft, rig, UV atlas and GLB animation compiler for Vale."""
import sys,math,json,struct,io
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial.transform import Rotation
from PIL import Image
from math import pi,cos,sin
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'public'
rgb=lambda s:np.array(list(bytes.fromhex(s)))/255.
def texture():
 rng=np.random.default_rng(294)
 y,x=np.mgrid[:384,:384]/384
 a=rng.normal(0,1,x.shape)
 noise=a*.034+gaussian_filter(a,2)*.22+gaussian_filter(a,8)*.86
 bevel=np.exp(-((abs(y-.5)-.425)*80)**2)
 def pack(m):
  b=io.BytesIO();Image.fromarray(np.uint8(np.clip(m,0,1)*255)).save(b,'JPEG',quality=89);return b.getvalue()
 tone=[];orm=[];bump=[]
 for j in range(4):
  d=(x*12%1-.5)**2+(y*8%1-.5)**2
  emboss=(np.exp(-((d-.115)*38)**2)*.4+bevel)*(j==1)+np.sin(x*130)*.1*(j==2)
  # Woven twill, hammered pits, chased gold and irregular scratches.
  weave=np.sin(x*2*pi*97)*np.cos(y*2*pi*107)
  etch=np.exp(-((np.abs(np.sin(x*pi*14))-.64-.25*np.cos(y*pi*18))*16)**2)
  scratches=np.exp(-((np.sin((x+.22*y+.004*np.sin(y*17))*130))*23)**2)*(a>-.7)
  emboss+=.29*etch*(j==1)+.154*weave*(j==2)-.57*scratches*(j==1)
  h=noise*.061+emboss*.014
  dy,dx=np.gradient(h)
  tone.append(np.stack([.99-.24*y+noise+emboss*.18+.018*cosine for cosine in [1.,0.,-1.]],axis=2))
  bump.append(np.stack([.5-dx*32,.5+dy*32,.99+dx*0],axis=2))
  orm.append(np.stack([.96-.27*y+noise,[.71,.31,.63,.4][j]+noise*1.6,0*x+[0,.79,.08,.25][j]],axis=2))
 return [pack(np.concatenate(z)) for z in [tone,orm,bump]] + [pack(np.repeat(np.array([0.,0.,0.,1.]),384)[:,None,None]*np.ones((1,8,3)))]
tex=texture()
glowColors='ffe858 ff8721 56fff2 ff431f 53dafe ffe56d 31ffdc cefe17 ff6723 3ef8ff ff6714 e75cff a4f8ff 97fe55 ff335f ffbf42'.split()
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-7)
def compile(k,low=False):
 T=[];V=[];F=[];C=[];U=[];I=[];W=[];N=[];bones=[];pts=[];parents=[]
 def bone(name,p,parent=0):
  bones.append(name);pts.append(np.array(p,dtype=float));parents.append(parent);return len(bones)-1
 wolf=k in (3,11)
 big=k in (4,10,13,15)
 wing=k in (5,8,12,14)
 og=k==15;skull=k in (2,9)
 root=bone('Root',(0,0,0))
 hip=bone('Pelvis',(0,.7,0));chest=bone('Spine',(0,.9,0),hip)
 head=bone('Head',(0,1.39,.16 if not wolf else .62),chest)
 gold='f3ad43';bronze='986335';silver='afc8d2';dark='212038';boneC='f3dcaa'
 skin='83bc42 5d9a55 e1d4b6 5d6c84 677581 c47c64 5092ac 359999 a83846 e6dfcc 5a3a4a 3d3659 8ccbea 755038 8f263e d98451'.split()[k]
 trim='b63425 93352d 385674 384166 427386 9a2c36 214264 93334c 372142 58308f 691f28 4f3279 2d54a0 274e36 451b44 802756'.split()[k]
 glow='ffe858 ff8721 56fff2 ff431f 53dafe ffe56d 31ffdc cefe17 ff6723 3ef8ff ff6714 e75cff a4f8ff 97fe55 ff335f ffbf42'.split()[k]
 metal='485567' if k not in (8,9,11,14) else '403552'
 def sweep(b,c,path,mat=0,n=10,blend=None,ref=None):
  # Each path station gives centre, transverse radius and optional axial depth.
  if low:n=max(4,n//2)
  p=np.array([r[:3] for r in path],float);w=np.array([r[3] for r in path]);h=np.array([r[4] if len(r)>4 else r[3] for r in path])
  tangent=norm(np.gradient(p,axis=0))
  tangent[0]=tangent[1]
  tangent[-1]=tangent[-2]
  if ref is None:ref=[1,0,0] if abs(tangent[len(path)//2,0])<.81 else [0,0,1]
  a=norm(np.cross(tangent,ref))
  for idx in np.where(np.linalg.norm(a,axis=-1)<.5)[0]:
   a[idx]=norm(np.cross(tangent[idx],[0,1,0]))
  z=norm(np.cross(a,tangent))
  count=len(path)
  angles=np.arange(n+1)*2*pi/n;co=np.cos(angles);si=np.sin(angles)
  ring=p[:,None,:]+((w[:,None]*co)[:,:,None]*z[:,None,:]+(h[:,None]*si)[:,:,None]*a[:,None,:])
  du=norm((-w[:,None]*si)[:,:,None]*z[:,None,:]+(h[:,None]*co)[:,:,None]*a[:,None,:])
  normals=norm(np.cross(du,np.gradient(ring,axis=0)))
  assert np.min(np.linalg.norm(normals,axis=-1))>.999
  idx=len(V)
  col=np.power(rgb(c),2.2)
  for j,row in enumerate(ring):
   weight=blend[j] if blend else 0
   for i,v in enumerate(row):
    V.append(v);N.append(normals[j,i]);T.append((*du[j,i],-1));C.append(col);U.append((.008+.984*i/n,(mat+.025+.95*(1-j/(count-1)))/4));I.append((b if weight!=1 else 0,parents[b] if weight else 0,0,0));W.append((1-weight,weight,0,0))
    if i and j:
     q=idx+j*(n+1)+i
     F.extend([q-n-2,q-n-1,q,q-n-2,q,q-1])
 def tube(b,c,path,m=0,n=9,blend=None):
  # Recessed end caps share a narrow bevel with adjoining loops.
  sweep(b,c,[(*path[0][:3],.001),*path,(*path[-1][:3],.001)],m,n,[blend[0],*blend,blend[-1]] if blend else None)
 def shape(b,c,x,y,z,w,h,d,m=0,n=10,lean=0):
  tube(b,c,[(x,y+h*a,z+lean*a,w*f,d*f) for a,f in [(-1,.31),(-.62,.83),(.06,1),(.72,.81),(1,.38)]],m,n)
 def band(b,c,x,y,z,w,h,d,m=1):
  tube(b,c,[(x,y+h*a,z,w*f,d*f) for a,f in [(-1,.86),(-.72,1),(.68,1),(1,.89)]],m,12)
 def thorn(b,c,a,e,r,m=1):
  tube(b,c,[(*a,r),(*(.55*np.array(a)+.45*np.array(e)),r*.73),(*e,.002)],m,7)
 if not wolf:
  wide=1.26 if big else .82 if k in (0,2,5,6,12) else 1
  torso=skin if k in (1,4,7,8,10,13,15) else metal
  tube(chest,torso,[(0,.67,0,.265,.19),(0,.85,0,.24*wide,.21),(0,1.02,0,.3*wide,.26),(0,1.24,.02,.447*wide,.274),(0,1.4,0,.41*wide,.224),(0,1.5,0,.188,.152)],0 if torso==skin else 1,16,[1,.7,.24,0,0,0])
  tube(hip,trim,[(0,.34 if k in (6,9,12) else .55,-.057,.42*wide,.26),(0,.64,0,.34*wide,.23),(0,.85,0,.285*wide,.201)],2,14)
  band(hip,'4f3029',0,.8,0,.325*wide,.092,.24,2)
  shape(hip,gold,0,.8,.25,.117,.111,.051,1,7)
  shape(hip,glow,0,.8,.296,.061,.064,.02,3,6)
  # Cape, mail edging and centre clasp
  if k not in (4,10,13):
   cape=bone('Mantle',(0,1.41,-.18),chest)
   tube(cape,trim,[(0,.28,-.415,.481*wide,.06),(0,.85,-.29,.37*wide,.076),(0,1.38,-.19,.377*wide,.089),(0,1.51,-.125,.21,.122)],2,12)
   band(chest,trim,0,1.423,.019,.34*wide,.089,.252,2)
  shape(chest,gold,0,1.243,.287,.123,.14,.045,1,6)
  shape(chest,glow,0,1.255,.33,.067,.084,.027,3,6)
  if og:shape(chest,skin,0,1.02,.104,.44,.313,.32)
  for d in [-1,1]:
   s='L' if d<0 else 'R'
   x=.17*d*wide; leg=bone('Thigh'+s,(x,.716,0),hip);knee=bone('Shin'+s,(x,.36,.066),leg)
   tube(leg,skin if skull else '473346',[(x,.267,.03,.092),(x,.38,.04,.121),(x,.55,-.024,.15),(x*.84,.723,-.026,.12)],2)
   tube(knee,metal,[(x,.084,-.04,.093),(x,.21,-.047,.128),(x,.31,.022,.155),(x,.397,.044,.139)],1,10,[0,0,.12,.39])
   band(knee,gold,x,.322,.039,.158,.029,.153)
   shape(knee,'412837',x,.106,.058,.146,.096,.226,2,10,-.072)
   x=.407*wide*d
   arm=bone('Arm'+s,(x,1.334,0),chest);fore=bone('Forearm'+s,(x*1.3,.99,.03),arm)
   tube(arm,skin,[(x*1.28,.914,.086,.114),(x*1.36,1.04,.019,.124),(x*1.25,1.19,0,.159),(x,1.38,0,.168)],0,10,[0,0,.12,.31])
   tube(fore,metal,[(x*1.21,.74,.241,.109),(x*1.32,.857,.163,.162),(x*1.31,.944,.088,.169),(x*1.3,1.04,.03,.127)],1,10,[0,0,.09,.51])
   band(fore,gold,x*1.25,.795,.218,.147,.042,.135)
   shape(fore,skin,x*1.21,.69,.265,.136,.148,.135)
   if not low:
    for j in range(3):shape(fore,skin,x*1.21+d*(j-1)*.064,.661,.37,.04,.078,.052,0,6)
   # Layered pauldrons
   band(arm,gold,x*1.127,1.312,0,.258,.047,.26)
   shape(arm,trim if k in (0,5,7,15) else metal,x*1.106,1.39,0,.25,.151,.244,1,12)
   if k!=0:
    for j in ([-1,0,1] if not low else [0]):
     thorn(arm,boneC if k in (1,7,13) else gold,(x*1.31,1.425,j*.121),(x*1.59,1.72-abs(j)*.1,j*.207),.079)
   if not low:
    tube(chest,gold,[(0,1.246,.3,.025),(d*.207,1.306,.249,.025),(x,1.423,.157,.036)],1,7)
   if wing:
    wingbone=bone('Wing'+s,(x*.7,1.34,-.178),chest)
    for j in range(7 if not low else 4):
     f=j/(6 if not low else 3)
     tube(wingbone,metal if j%2 else trim,[(x*.75,1.32,-.18,.071),(d*(.675+.11*f),1.38+.41*f,-.315,.14,.075),(d*(.87+.22*f),1.02+.86*f,-.49,.116,.056),(d*(1.14+.26*f),.52+1.32*f,-.793,.004)],2,8)
    tube(wingbone,gold,[(x*.75,1.32,-.18,.065),(d*.775,1.85,-.287,.071),(d*1.38,1.875,-.794,.012)],1,7)
 else:
  tube(chest,skin,[(0,.675,-.835,.186,.2),(0,.626,-.574,.266,.32),(0,.67,-.14,.211,.247),(0,.769,.34,.337,.446),(0,.93,.65,.314,.349),(0,1.04,.746,.176,.196)],0,14)
  for d in [-1,1]:
   for side in [-1,1]:
    s=('L' if d<0 else 'R');x=.202*d;z=.49*side
    leg=bone(('Thigh' if side<0 else 'Arm')+s,(x,.741,z),chest)
    knee=bone(('Shin' if side<0 else 'Forearm')+s,(x,.329,z-.06),leg)
    shape(leg,skin,x,.553,z,.132,.272,.187,0,9,-.045)
    tube(knee,skin,[(x,.091,z,.072),(x,.22,z-.071,.092),(x,.39,z,.101)],0,8)
    band(knee,gold,x,.248,z-.055,.091,.039,.097)
    shape(knee,metal,x,.086,z+.047,.102,.079,.151)
   for j in range(4):thorn(chest,trim,(d*.19,.9,.59-.16*j),(d*.36,1.31-j*.07,.303-.179*j),.145,2)
  tube(hip,skin,[(0,.79,-.706,.084),(0,.861,-1.01,.182),(0,1.027,-1.32,.121),(0,1.3,-1.54,.002)],0,10)
  pts[head]=np.array([0,.997,.741])
 # Sculpted facial planes, inset eyes and swept crests
 hy=1.115 if wolf else 1.655;hz=.807 if wolf else .162
 tone=boneC if skull else skin
 tube(head,tone,[(0,hy+y,hz+z,w,h) for y,z,w,h in [(-.261,.061,.147,.119),(-.216,.073,.22,.178),(-.108,.032,.21,.191),(-.047,.017,.242,.222),(.081,.007,.258,.204),(.215,-.023,.201,.186),(.251,-.041,.113,.117)]],0,16)
 nose=.299 if wolf else .211
 shape(head,tone,0,hy-.144,hz+nose,.173,.099,.219 if wolf else .128)
 shape(head,'211c2f' if wolf or skull else skin,0,hy-.041,hz+nose+.082,.1,.086,.15 if wolf else .082,0,9,-.034)
 for d in [-1,1]:
  shape(head,dark,d*.107,hy+.012,hz+.195,.106,.069,.064)
  shape(head,glow,d*.112,hy+.016,hz+.244,.068,.034,.031,3,9)
  tube(head,metal if skull else skin,[(d*.011,hy+.038,hz+.233,.041),(d*.131,hy+.087,hz+.212,.064),(d*.253,hy+.114,hz+.102,.028)],0,9)
  if not skull:
   thorn(head,boneC,(d*.127,hy-.194,hz+nose+.081),(d*.187,hy+.004,hz+nose+.154),.048,0)
   thorn(head,skin,(d*.18,hy+.025,hz),(d*(.27 if wolf else .501),hy+(.379 if wolf else .167),hz-.127),.112,0)
  if k in (8,9,10,11,13,14):
   tube(head,boneC if k in (13,8) else gold,[(d*.186,hy+.146,hz,.094),(d*.332,hy+.258,hz-.07,.081),(d*.386,hy+.432,hz-.145,.046),(d*.317,hy+.585,hz-.112,.002)],1)
   if k==13:thorn(head,skin,(d*.337,hy+.279,hz-.091),(d*.59,hy+.44,hz-.125),.056)
 if not wolf:
  band(head,gold if k>=9 else metal,0,hy+.146,hz-.025,.278,.037,.246)
  if k in (0,5,7,12,15):
   for j in range(-2,3):
    tube(head,trim if not og else '42304c',[(j*.069,hy+.163,hz,.081),(j*.088,hy+.32-.027*abs(j),hz-.178,.108),(j*.096,hy+.372-.065*abs(j),hz-.494,.005)],2,8)
  else:
   shape(head,metal,0,hy+.213,hz-.021,.272,.137,.227,1,14)
   thorn(head,gold,(0,hy+.181,hz+.187),(0,hy+(.552 if k>=9 else .386),hz-.024),.092)
  shape(head,glow,0,hy+.151,hz+.225,.058,.089,.042,3,6)
 # Character-specific silhouette and heraldic carving
 if k in (4,10,13):
  for d in (-1,1):
   arm=bones.index('Arm'+('L' if d<0 else 'R'))
   for j in range(3):
    x=d*(.56+j*.092)
    tube(arm,skin,[(x,1.13+.055*j,0,.125),(x,1.46+j*.051,-.022,.219),(x,1.66+j*.078,-.089,.116)],0,6)
    tube(arm,glow,[(x,1.31+j*.082,.18,.022),(x+.033,1.454+j*.056,.21,.027),(x,1.57+j*.064,.174,.013)],3,5)
   fore=bones.index('Forearm'+('L' if d<0 else 'R'))
   shape(fore,skin,d*.819,.764,.184,.212,.256,.243,0,7)
  for j in range(3):
   shape(chest,skin,0,.98+.121*j,.228,.326-j*.041,.086,.12,0,7)
 elif k==15:
  for d in (-1,1):
   tube(head,'462135',[(0,hy-.113,hz+.342,.056),(d*.15,hy-.166,hz+.357,.071),(d*.253,hy-.117,hz+.334,.046),(d*.283,hy-.046,hz+.285,.003)],2)
   shape(head,gold,d*.311,hy-.049,hz-.038,.05,.101,.054,1)
   for j in range(6):shape(chest,gold,d*(.081+j*.051),1.136+.04*j,.419-.019*j,.048,.052,.026,1,7)
  for j in range(4):
   shape(head,'632f66' if j%2==0 else '9b3d4d',0,hy+.191+j*.05,hz-.028,.331-.032*j,.082,.281-.025*j,2,12)
  shape(head,gold,0,hy+.251,hz+.244,.093,.132,.041,1,7)
  shape(head,glow,0,hy+.263,hz+.278,.048,.08,.025,3,6)
 elif k in (9,2):
  for d in (-1,1):
   for j in range(4):
    tube(chest,boneC,[(d*.259,1.233-.069*j,.114,.035),(d*.174,1.145-.066*j,.236,.035),(d*.046,1.117-.067*j,.268,.019)],0,7)
   for j in range(3):shape(head,boneC,d*(.02+.04*j),hy-.206,hz+.32,.018,.044,.018,0,6)
   if k==9:
    for j in range(3):
     thorn(head,gold,(d*(.051+.081*j),hy+.177,hz+.175-j*.048),(d*(.089+.107*j),hy+.606-.072*j,hz+.078-j*.049),.069)
    tube(chest,trim,[(d*.28,.172,-.331,.044),(d*.231,.496,-.186,.138),(d*.15,1.077,-.18,.116)],2)
 elif k in (0,7):
  for d in [-1,1]:
   shape(head,gold,d*.366,hy+.04,hz-.086,.042,.083,.035,1)
   if k==7:
    thorn(head,boneC,(d*.146,hy-.202,hz+.236),(d*.347,hy+.116,hz+.402),.076,0)
    for j in range(4):thorn(head,trim,(d*.173,hy+.14,hz-.07),(d*(.28+j*.041),hy+.433-.093*j,hz-.419),.062,2)
 elif k==6:
  for j in range(7):
   a=j*2*pi/7
   tube(hip,'317588',[(.34*cos(a),.04+.073*(j%3),.29*sin(a)-.22,.008),(.3*cos(a),.36,.3*sin(a),.142),(.25*cos(a),.754,.17*sin(a),.122)],2,8)
  shape(head,'365488',0,hy+.013,hz-.073,.339,.353,.271,2,13,-.091)
 elif wolf:
  shape(chest,skin,0,.689,-.025,.256,.272,.701,0,14)
  for j in range(5):thorn(chest,metal,(0,.98,.496-.164*j),(0,1.364-.071*j,.152-.17*j),.128)
 elif k in (1,5,8,12,14):
  for d in [-1,1]:
   if k==1:thorn(head,boneC,(d*.161,hy-.173,hz+.301),(d*.224,hy+.043,hz+.405),.055,0)
   for j in range(3):thorn(chest,trim,(d*.15,1.32,-.206),(d*(.243+.065*j),1.51+.045*j,-.42),.112,2)
 # Atelier. Metallic borders, layered heraldry and mobile secondary details.
 boss=9<=k<=14
 gild=['d49b46','b4905b','a8bcca','969dad','e3a44e','dcaa6a','88c8d5','c09b61','d69268','ffd977','e2883c','c9a4e7','bbdbff','deae57','ffb166','ffc24f'][k]
 steel=['394555','3b423e','35445d','323751','2c3b51','6e3849','1e3451','51394a','3a1839','332044','351b28','281d38','344469','463435','340f21','4e193d'][k]
 def inlay(b,c,K,w=.012,m=1):
  tube(b,c,[(*p,w) for p in K],m,6)
 def brooch(b,x,y,z,w,h,c=glow):
  # raised bezel with a miniature beveled glass core
  for col,m,r,depth in [(gild,1,1,0),(dark,1,.81,.016),(c,3,.58,.031)]:
   if low and m==1 and r<1:continue
   tube(b,col,[(x,y+r*h*v,z+depth,r*w*f,.033*f) for v,f in [(-1,.035),(-.13,.97),(.04,1),(1,.035)]],m,6)
 def plate(b,x,y,z,w,h,c=steel):
  tube(b,c,[(x,y+h*v,z+o,w*t,.061*t) for v,t,o in [(-1,.08,.028),(-.4,.69,.022),(.28,1,0),(.65,.87,-.01),(1,.25,-.03)]],1,9)
  for d in [-1,1]:
   inlay(b,gild,[(x,y-h,z+.044),(x+d*w*.935,y+h*.28,z+.031),(x+d*w*.81,y+h*.65,z+.017),(x,y+h,z-.011)],.012)
  if not low:inlay(b,silver,[(x,y-h*.918,z+.048),(x,y,z+.071),(x,y+.91*h,z+.006)],.009)
 def chain(b,K,count):
  path=np.array(K)
  if low:inlay(b,gild,K,.017);return
  for i in range(count):
   x,y,z=[np.interp((i+.5)/count,np.linspace(0,1,len(path)),row) for row in path.T]
   # Interlocked links use two alternating planes.
   ring=[(x+.031*cos(t),y+.022*sin(t),z+(.013 if i%2 else -.013)*sin(t)) for t in np.linspace(0,2*pi,10)]
   inlay(b,gild if i%2 else bronze,ring,.0075)
 def plume(b,C,xyz,end,w):
  a,e=np.array(xyz),np.array(end);p=.58*a+.42*e
  tube(b,C,[(*a,w*.38),(*(p+[0,.047,0]),w,w*.64),(*(.26*a+.74*e),w*.68,w*.52),(*e,.002)],2,7)
 def curl(b,c,K,width,m=0):
  tube(b,c,[(*p,r*width) for p,r in zip(K,[1,.88,.56,.018])],m,10)
 if not low:
  # Dark mouth seam, individual teeth, recessed brows, brow ornament.
  front=hz+nose+(.207 if wolf else .117)
  inlay(head,'210f20',[(-.139,hy-.157,front-.038),(0,hy-.178,front),(.139,hy-.157,front-.038)],.017,0)
  for j in [-3,-2,-1,1,2,3]:
   x=j*.029;z=front+.018-.02*abs(j)/3
   thorn(head,boneC,(x,hy-.164,z),(x*.98,hy-.198-.018*(abs(j)==3),z+.011),.012,0)
  for d in [-1,1]:
   inlay(head,dark,[(d*.04,hy+.038,hz+.26),(d*.155,hy+.064,hz+.251),(d*.243,hy+.089,hz+.133)],.018,0)
   thorn(head,gild if not wolf else trim,(d*.202,hy+.004,hz+.196),(d*.281,hy-.093,hz+.185),.035)
   if not wolf and not skull:
    inlay(head,trim,[(d*.21,hy+.04,hz+.059),(d*.308,hy+.084,hz-.006),(d*.456,hy+.147,hz-.097)],.019,2)
   if skull:
    curl(head,boneC,[(d*.08,hy-.053,hz+.25),(d*.205,hy-.04,hz+.23),(d*.208,hy-.112,hz+.19),(d*.123,hy-.217,hz+.208)],.042)
 brooch(head,0,hy+.167,hz+.249,.053,.098 if not wolf else .072)
 if wolf:
  # Jointed tail and full ruff of swept guard hairs.
  tail=bone('Pennant',(0,.776,-.704),hip)
  for d in [-1,1]:
   for j in range(3 if low else 8):
    a=j/(2 if low else 7)
    plume(head,skin if j%2 else steel,(d*.185,hy+.134-.216*a,hz+.025),(d*(.32+.102*a),hy+.232-.512*a,hz-.322),.088)
   inlay(head,gild,[(d*.06,hy+.106,hz+.25),(d*.211,hy+.154,hz+.08),(d*.23,hy+.023,hz-.056)],.019)
   for j in range(2 if low else 4):
    plume(tail,trim if j%2 else skin,(d*.036,.84,-.84-j*.078),(d*.108,1.133+.037*j,-1.413-.087*j),.104)
   for foot,z in [('Shin',-.49),('Forearm',.49)]:
    leg=bones.index(foot+('L' if d<0 else 'R'))
    for j in [-1,0,1]:
     x=d*.201+j*.061
     thorn(leg,boneC,(x,.094,z+.153),(x,.027,z+.284),.032,0)
   if k==11:
    for j in range(4):
     curve=[(d*.224,.92,.55-j*.167),(d*.386,1.098,.411-j*.167),(d*.451,1.372-j*.055,.218-j*.167),(d*.41,1.593-j*.08,.072-j*.167)]
     curl(chest,glow if j%2 else silver,curve,.099,3 if j%2 else 1)
   else:chain(chest,[(0,.577,.744),(d*.271,.646,.592),(d*.348,.898,.318)],9)
  brooch(chest,0,.638,.822,.091,.133)
 else:
  # A skinned, folded surcoat. The crest, central clasp and hem move with it.
  apron=bone('Pennant',(0,.791,.214),hip)
  width=.178*wide
  for j in range(-2,3):
   u=j/2;x=u*width;y=.211+abs(u)*.152
   tube(apron,trim if j%2 else steel,[(x*1.33,y,.344,.026,.012),(x*1.17,y+.092,.331,.086,.032),(x,.686,.294,.074,.037),(x,.822,.211,.044,.032)],2,7)
   if not low:inlay(apron,gild,[(x*1.31,y,.359),(x*1.16,y+.092,.368),(x,.697,.335)],.007)
  brooch(apron,0,.612,.365,.073,.147)
  if not low:
   for d in [-1,1]:
    inlay(apron,gild,[(0,.297,.388),(d*.094,.524,.384),(d*.141,.701,.344)],.008)
  if k not in (4,10,13):
   for j in range(-3,4):
    if low and j%2:continue
    x=j*.134*wide
    tube(cape,trim if j%2 else steel,[(x*1.32,.137+.064*abs(j),-.529,.025,.018),(x*1.16,.36,-.482,.112,.056),(x,.911,-.328,.107,.076),(x*.73,1.408,-.198,.09,.038)],2,8)
    if not low and abs(j)==3:inlay(cape,gild,[(x*1.32,.329,-.556),(x,1.048,-.36),(x*.75,1.381,-.241)],.014)
  for d in [-1,1]:
   side='L' if d<0 else 'R'
   arm,fore,knee=[bones.index(n+side) for n in ['Arm','Forearm','Shin']]
   x=d*.45*wide
   # Layered lateral guards, wrist clasps and greaves
   plate(arm,x,1.357,.235,.195,.196)
   brooch(arm,x,1.372,.306,.061,.094)
   plate(fore,d*.529*wide,.915,.285,.104,.133)
   if not low:
    plate(knee,d*.17*wide,.323,.166,.107,.138)
    for j in range(3):
     shape(arm,gild,x+d*(.073*j-.07),1.452,.291,.014,.014,.013,1,6)
     thorn(fore,boneC if k in (5,8,12,14) else gild,(d*(.49*wide+(j-1)*.067),.668,.408),(d*(.506*wide+(j-1)*.074),.543,.398),.023,0)
   if k not in (4,10,13,15):
    for j in range(2 if low else 3):
     y=.923+j*.099
     inlay(chest,gild if j%2==0 else silver,[(0,y,.266),(d*.161*wide,y+.072,.239),(d*.298*wide,y+.143,.174)],.021)
    chain(chest,[(0,1.212,.395),(d*.149*wide,1.246,.363),(x*.715,1.409,.31)],9)
   if wing:
    wb=bones.index('Wing'+side)
    for j in range(5 if low else 12):
     f=j/(4 if low else 11)
     a=(d*(.54+.21*f),1.334+.432*f,-.311)
     e=(d*(1.17+.254*f),.403+1.413*f,-.786)
     plume(wb,[trim,steel,gild if k in (5,12) else '731c42'][j%3],a,e,.076)
     if not low:inlay(wb,glow if j%3==1 else gild,[a,(d*(.909+.113*f),1.056+.819*f,-.423),e],.006,3 if j%3==1 else 1)
   if k in (1,2,8,9,14):
    plate(head,d*.216,hy-.026,hz+.144,.072,.206)
    for j in range(3):
     inlay(head,gild,[(d*.021,hy+.168+j*.037,hz+.226),(d*.149,hy+.165+j*.031,hz+.209),(d*.245,hy+.159+j*.026,hz+.092)],.01)
   if k in (0,7,15):
    # Coin hoops, pendant and individual strands
    hoop=[(d*.353+.046*cos(a),hy-.035+.081*sin(a),hz-.044) for a in np.linspace(0,2*pi,14)]
    inlay(head,gild,hoop,.013)
    brooch(head,d*.354,hy-.128,hz-.037,.035,.056)
    if not low:
     for j in range(4):
      plume(head,'402339' if j%2 else trim,(d*.155,hy+.154,hz-.029*j),(d*(.227+.026*j),hy-.251+.024*j,hz-.193),.047)
   if k==0:
    # Scout's bronze goggles and shoulder satchel
    inlay(head,bronze,[(d*.105+.091*cos(a),hy+.011+.066*sin(a),hz+.248) for a in np.linspace(0,2*pi,15)],.012)
    shape(hip,'77381e',d*.323,.678,.123,.102,.127,.102,2)
    band(hip,gild,d*.323,.693,.123,.106,.014,.103)
   if k in (2,9,6):
    for j in range(3 if not low else 1):
     plume(apron,steel if j%2 else trim,(d*(.177+.037*j),.784,.119),(d*(.25+.072*j),.05+.09*j,.24),.091)
    if k==6:
     for j in range(4):
      curl(head,glow if j==1 else '5a9cc0',[(d*.176,hy+.161,hz+.147),(d*.287,hy+.253,hz+.039),(d*.206,hy+.431,hz-.072),(d*.321,hy+.553,hz-.219)],.041+j*.012,3 if j==1 else 2)
   if k in (4,10,13):
    # Broken armour, branching luminous veins and root crests
    for j in range(3 if not low else 2):
     y=.952+.134*j
     inlay(chest,glow,[(0,y,.357),(d*.095,y+.046,.35),(d*.147,y+.014,.334),(d*.226,y+.091,.292)],.009,3)
     inlay(fore,glow,[(d*.784,.621+j*.096,.379),(d*.845,.677+j*.095,.427),(d*.901,.655+j*.094,.391)],.01,3)
     if k==13:
      curl(arm,'7c5533',[(d*.533,1.47,-.064),(d*.642,1.764,-.073),(d*(.529+.12*j),1.995,-.13),(d*(.698+.14*j),2.206-.092*j,-.191)],.076)
      for i in range(3):plume(arm,'84b647' if i%2 else '346348',(d*(.561+.132*j),1.932,-.1),(d*(.68+.146*j),2.07+i*.085,-.1+i*.064),.051)
     if k==10:
      thorn(arm,glow,(d*(.486+j*.096),1.754,.022),(d*(.576+j*.131),2.023+.085*j,-.101),.069,3)
   if k in (1,7,8,14):
    for i in range(3):
     plume(head,trim if i%2 else gild,(d*.097,hy+.208,hz-.091),(d*(.144+i*.097),hy+.538-i*.079,hz-.315),.063)
   if k==15:
    chain(chest,[(0,.985,.424),(d*.296,1.16,.381),(d*.421,1.384,.203)],13)
    for j in range(3):band(fore,gild,d*.625,.767+j*.056,.224,.151,.017,.153)
  brooch(chest,0,1.233,.451 if og else .369,.111,.161)
  if k in (2,6,9,12,15):
   # Reliquary, bound to the casting hand.
   x=.497*wide;hand=bones.index('ForearmR')
   tube(hand,bronze,[(x,.13,.422,.015),(x,.332,.422,.039),(x,1.241,.422,.031),(x,1.34,.422,.081)],1)
   for j in [.33,.509,.934,1.27]:band(hand,gild,x,j,.422,.061,.021,.061)
   for d in [-1,1]:curl(hand,gild,[(x,1.28,.422),(x+d*.158,1.431,.422),(x+d*.147,1.578,.422),(x,1.724,.422)],.044,1)
   brooch(hand,x,1.509,.421,.084,.138)
  if k in (1,2,9):
   x=-.497*wide;hand=bones.index('ForearmL')
   plate(hand,x,.735,.436,.282,.388,trim)
   brooch(hand,x,.751,.529,.111,.184)
 serialize(k,low,V,N,T,F,C,U,I,W,bones,pts,parents,wolf)

def serialize(k,low,V,N,T,F,C,U,I,W,bones,pts,parents,wolf):
 data=bytearray();views=[];acc=[]
 def buf(b):
  views.append(dict(buffer=0,byteOffset=len(data),byteLength=len(b)))
  data.extend(b);data.extend(bytes(-len(data)%4));return len(views)-1
 def add(arr,typ='VEC3',fmt='f'):
  a=np.array(arr,dtype=fmt);d=dict(bufferView=buf(a.tobytes()),count=len(a),type=typ,componentType={'f':5126,'H':5123,'B':5121}[fmt])
  if typ in ['SCALAR','VEC3']:d.update(min=np.atleast_1d(a.min(axis=0)).tolist(),max=np.atleast_1d(a.max(axis=0)).tolist())
  acc.append(d);return len(acc)-1
 nodes=[];ib=[]
 for i,name in enumerate(bones):
  node=dict(name=name,translation=(pts[i]-pts[parents[i]]).tolist())
  if i:nodes[parents[i]].setdefault('children',[]).append(i)
  nodes.append(node);m=np.eye(4);m[3,:3]=-pts[i];ib.append(m.ravel())
 nodes.append(dict(mesh=0,skin=0,name='Vanguard'))
 attrs=dict(POSITION=add(V),NORMAL=add(N),TANGENT=add(T,'VEC4'),TEXCOORD_0=add(U,'VEC2'),COLOR_0=add(C),JOINTS_0=add(I,'VEC4','B'),WEIGHTS_0=add(W,'VEC4'))
 prim=dict(attributes=attrs,indices=add(F,'SCALAR','H'),material=0)
 for v in views:v['target']=34962
 views[-1]['target']=34963
 mat=dict(emissiveTexture=dict(index=3),emissiveFactor=rgb(glowColors[k]).tolist(),pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicRoughnessTexture=dict(index=1)),occlusionTexture=dict(index=1),normalTexture=dict(index=2,scale=.49))
 animations=[]
 for mood,length in [('idle',2.65),('walk',.824),('run',.51),('attack',.65),('cast',1.38),('stun',1.15),('death',.69),('fly',.83),('hit',.355)]:
  channels=[];samples=[];time=np.linspace(0,1,19 if low else 29);tim=add(time*length,'SCALAR')
  def chan(node,seq,path='rotation'):
   channels.append(dict(sampler=len(samples),target=dict(node=node,path=path)))
   values=Rotation.from_euler('xyz',seq).as_quat() if path=='rotation' else seq
   samples.append(dict(input=tim,output=add(values,'VEC4' if path=='rotation' else 'VEC3')))
  offsets=[]
  for i,name in enumerate(bones):
   poses=[]
   for f in time:
    a=2*pi*f;v=sin(a);wave=cos(a);d=1 if name.endswith('L') else -1
    run=mood=='run';move=1 if run else .68 if mood=='walk' else 0
    hit=sin(pi*f)**2 if mood=='attack' else 0
    cast=sin(pi*f)**2 if mood=='cast' else 0
    dead=f*f*(3-2*f) if mood=='death' else 0
    stun=1 if mood=='stun' else 0
    x=y=z=0
    if i==0:
     x=-1.49*dead;z=dead*.2
     offsets.append((0,.038*move*(1-cos(2*a))+.054*wave*(mood=='fly')+.24*dead,.59*dead))
    if name=='Spine':x=.058*v+.143*move+.28*stun-.14*cast+.34*hit;y=.15*v*move+.37*v*hit
    if name=='Head':y=.112*v*(1-move);x=-.09*move+.07*wave+.31*stun+.22*dead
    if name=='Mantle':x=.14+.21*move+.105*v
    if 'Wing' in name:z=d*(.7*v+.1);y=d*.17*wave
    if 'Arm' in name:
     x=d*v*.71*move+.073*v-1.94*cast-2.12*hit*(.9+v*.43)+.43*dead
     z=-d*(.094+.13*stun+.64*cast+.31*dead)
    if 'Forearm' in name:x=-.26-.17*d*wave*move-.34*cast-.72*hit
    if 'Thigh' in name:x=-d*v*.84*move+.062*dead
    if 'Shin' in name:x=move*(.11+.86*max(0,-wave*d))
    # Distinct movement signatures and phase lag at each joint.
    recoil=sin(pi*f)**2 if mood=='hit' else 0
    if name=='Pennant':
     x=.13*sin(a-.66)-.27*move-.18*cast-.1*recoil
     y=.2*sin(a-.41)*(1+move)
     z=.104*wave
    if name=='Mantle':x=-.109-.229*move-.087*sin(a-.41)-.17*cast;y=.092*v
    if name=='Head':x+=-.37*recoil+.091*dead;y+=.18*recoil+.063*sin(a+.87*k)
    if name=='Spine':
     z=.11*recoil+.075*move*wave
     x+=-.267*recoil+(.117*move if k in (4,10,13,15) else 0)
     y+=.114*move*sin(a+.8)
    if name.startswith('Arm'):
     x+=.28*recoil-.16*hit*d
     if wolf:x=d*.741*v*move-.88*hit+.12*wave
    if name.startswith('Forearm') and wolf:x=.14+.67*move*max(0,-d*wave)
    if name.startswith('Thigh') and wolf:x=d*.849*v*move
    if name.startswith('Wing'):
     z=d*(.648*v+.153*sin(a*2-.64)+.129+.237*cast+.23*recoil)
     x=.162*sin(a-.65)-.29*dead
    poses.append((x,y,z))
   if np.abs(poses).max()>0:chan(i,poses)
  chan(0,offsets,'translation')
  animations.append(dict(name=mood,samplers=samples,channels=channels))
 doc=dict(asset=dict(version="2.0",generator="Vale / sculpt"),scene=0,scenes=[dict(nodes=[0,len(bones)])],nodes=nodes,skins=[dict(inverseBindMatrices=add(ib,'MAT4'),joints=list(range(len(bones))),skeleton=0)],meshes=[dict(primitives=[prim])],materials=[mat],images=[dict(bufferView=buf(b),mimeType='image/jpeg') for b in tex],textures=[dict(source=i) for i in range(4)],animations=animations,bufferViews=views,accessors=acc,buffers=[dict(byteLength=len(data))])
 j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
 (out/f"vale{k}{'b' if low else ''}.glb").write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(data),len(j),0x4E4F534A)+j+struct.pack('<II',len(data),0x004e4942)+data)
 print(k,low,len(V),len(F)//3)
for k in map(int,sys.argv[1:] or range(16)):
 for lod in [False,True]:compile(k,lod)

