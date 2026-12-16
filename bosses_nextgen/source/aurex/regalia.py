# Rigid chased vanes, folded central ridge and luminous inlays.
def vane(p,q,w,index):
 a=V(p);d=V(q)-a;u=d.cross(V((0,-1,0))).normalized()
 profiles=[(0,.37),(.26,.888),(.578,1),(.633,.799),(.648,.93),(.831,.665),(1,.012)]
 rows=[]
 for t,c in profiles:
  base=a+d*t+u*(-.18*sin(pi*t))
  rows.append([point(base+u*w*c*h+V((0,(-.152+.082*abs(h))*(.48+c*.52),.014)),.674+t*.648) for h in [-1,-.75,0,.75,1]])
 for j in range(6):
  for m in range(4):
   poly([rows[j][m],rows[j][m+1],rows[j+1][m+1],rows[j+1][m]],5 if m in (0,3) else (10 if index==0 else 6 if index==1 else 14),[(m/4,1-profiles[j][0]),((m+1)/4,1-profiles[j][0]),((m+1)/4,1-profiles[j+1][0]),(m/4,1-profiles[j+1][0])])
 def path(j,m):
  v=verts[rows[j][m]];return (v.x*s,v.y-.012,v.z)
 cord(5,[path(i,2)for i in [0,1,2,5,6]],.022 if index!=1 else .031,4)
 if index==0:
  for h in (1,3):cord(9,[path(2,h),path(5,2)],.01,3)
for s in [-1,1]:
 k=tag(s)
 joint('Wing'+k,(s*.761,-.69,3.002),'Withers')
 for tier,n in enumerate([8,6,4]):
  for j in range(n):
   t=j/(n-1)
   vane((.743+t*.434,-.448-.237*tier+.28*t,2.906+.409*t), (2.885+1.087*sin(2.25*t)-.553*tier,1.696+.532*t-.562*tier,2.205+2.895*t+.209*tier-.47*tier*t),.264-.025*tier,tier)
 for j in range(2):
  twig(3 if j==0 else 4,(.604,-.673,2.838,.338),(1.351,-.283,3.367,.266),(2.203,.469,3.992-j*.211,.166),(2.791,1.062,4.529-j*.363,.041),n=8,soft=False)
 for j in range(4):
  twig(3,(1.014+j*.226,-.851+j*.19,3.121+j*.148,.052),(1.177+j*.267,-.604+j*.173,3.426+j*.16,.117),(1.447+j*.313,-.26+j*.217,3.852+j*.172,.009),n=5,soft=False)
print('wings',count())
# Foreleg and hind leg use separate elbow / hock pivots.
for s in [-1,1]:
 for front in [True,False]:
  k=('Fore' if front else 'Hind')+tag(s)
  x=.954 if front else .858;y=-1.286 if front else 1.462;z=2.527 if front else 2.382
  joint(k,(s*x,y,z),'Withers' if front else 'Haunch')
  dy= .284 if front else -.404
  twig(0,(x*.863,y,z+.638,.379,.512),(x,y,z+.169,.556,.709),(x,y+.31*dy,z-.264,.551,.688),(x,y+dy,1.666,.472,.464),(x,y+dy,1.406,.336,.37),n=11,rough=.057)
  for j in range(4):
   tuft(1 if j%2 else 0,(x+.347,y+.11*j,2.388),(x+.491,y+.569+j*.139,1.594+.104*j),.163,.034)
  # Segmented saddle with a lateral blue garnet and swept trim
  for j in range(2):
   a=z-.5+.25*j
   tube(3 if j else 4,[(x,y,a,.674,.813),(x,y,a+.11,.701,.837),(x,y,a+.546,.611,.718),(x,y,a+.863,.299,.416)],11,tw=.073,rough=.012)
   band(x,y,a+.124,.72,.842,.102,5,11)
  start=len(groups[part])
  escut(x,y-.817,z+.021,.593,.633,0)
  # Swing the central crest around to the outer face of each plate.
  for i in groups[part][start:]:
   v=verts[i];u=s*v.x-x;w=v.y-y;a=.664 if front else 1.413
   v.x=s*(x+.805*(cos(a)*u-sin(a)*w));v.y=y+sin(a)*u+cos(a)*w
  # engraved lateral lames
  if front:
   for j in range(3):
    x0=x+.713-.019*j
    u=y-.364+j*.285
    twig(4,(x0-.13,u,z+.519,.031),(x0,u,z+.152,.096),(x0-.043,u+.198,z-.324,.024),n=6)
    twig(5,(x0-.096,u,z+.523,.014),(x0+.096,u,z+.152,.036),(x0+.039,u+.195,z-.304,.006),n=5)
   for j in range(2):
    xx=1.399+.175*j;yy=-1.943+.243*j
    coin(xx,yy,2.219,.115)
    # Blue silk with an embroidered split tip
    rows=[]
    for q in range(6):
     t=q/5; rows.append([point((xx+(u-.5)*.286+.128*t,yy+.171*(u-.5)+.09*sin(t*5),2.131-(.986-.21*j)*t+.17*abs(u-.5)*t**5),1+.16*cos(u*9))for u in [0,.25,.5,.75,1]])
    for u in range(4):
     for q in range(5):
      poly([rows[q][u],rows[q+1][u],rows[q+1][u+1],rows[q][u+1]],12,[(u/4,q/5),(u/4,(q+1)/5),((u+1)/4,(q+1)/5),((u+1)/4,q/5)],True)
    for v in rows[-1]:
     a,c,h=verts[v];twig(3,(s*a,c,h,.027),(s*a+.031,c,h-.115,.015),n=4)
  joint('Knee'+k,(s*x,y+dy,1.513),k)
  offset=-.124 if front else .172
  py=y+offset
  twig(1,(x,y+dy,1.693,.314),(x,y+dy,1.342,.371),(x,py+.148,.833,.285),(x,py,.416,.3),n=10)
  for j in range(4):
   tuft(1 if j%2 else 2,(x+.273*cos(j*1.57),py+.236*sin(j*1.57),.941),(x+.441*cos(j*1.57),py+.462*sin(j*1.57),.408),.149,.035)
  band(x,py+.104,.962,.391,.404,.461,13)
  for h in [.745,1.159]:
   band(x,py+.127,h,.43,.46,.137,3)
  diamond(3,x,py-.307,1.005,.31,.37,.095)
  diamond(6,x,py-.365,1.018,.21,.292,.085)
  stud(x,py-.454,1.063,.105)
  joint('Paw'+k,(x*s,py,.434),'Knee'+k)
  twig(1,(x,py-.134,.039,.445,.463),(x,py-.2,.197,.464,.538),(x,py-.16,.415,.343,.45),(x,py,.584,.236,.255),n=10)
  for j in range(4):
   u=x+(j-1.5)*.241;v=py-.597+.052*abs(j-1.5)
   twig(2 if front else 1,(u,v+.117,.034,.125,.216),(u,v,.193,.161,.279),(u,v+.043,.302,.144,.243),(u,py-.194,.397,.07,.086),n=8)
   twig(3,(u,v-.114,.19,.089),(u,v-.234,.223,.105),(u,v-.37,.151,.066),(u+.043*(j-1.5),v-.473,.026,.009),n=7)
  for i in groups[part]:
   if verts[i].z<.061:verts[i].z=.012
s=1
print('legs',count())
# Pectoral and segmented tail
part='Withers'
for s in [-1,1]:
 for j in range(4):
  tuft(1 if j%2 else 0,(.36+.105*j,-1.823,2.327),(.061+.169*j,-1.999,1.056+.073*j),.25,.155)
 cord(3,[(.09,-2.266,1.467),(.473,-2.131,1.729),(.789,-1.93,2.341)],.061)
s=1
inlay(0,-2.279,1.51,.184,.281)
path=[(0,2.084,2.341,.194),(.032,2.587,1.961,.159),(.116,2.92,1.499,.133),(.303,3.322,1.197,.103),(.536,3.834,1.254,.093),(.744,4.253,1.656,.087)]
for j,(p,q)in enumerate(zip(path,path[1:])):
 joint('Tail'+str(j),p[:3],'Tail'+str(j-1) if j else 'Haunch')
 a=V(p[:3]);d=V(q[:3])-a
 twig(0,(*(a-.08*d),p[3]),(*(a+.53*d),p[3]*.978),(*(a+1.069*d),q[3]),n=9)
 twig(3,(*(a+.17*d),p[3]*1.188),(*(a+.224*d),p[3]*1.261),(*(a+.454*d),p[3]*1.262),(*(a+.507*d),p[3]*1.145),n=9)
for i in range(7):
 a=i*2.399
 tuft(5 if i%2 else 3,(.673,4.058,1.451),(.941+.211*sin(a),4.869+.283*cos(a),2.292+.204*sin(a)),.131,.148)
