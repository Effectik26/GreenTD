# Each bay of the keep is a distinct section, designed for the shared 1.65 plot.
def parapet(z,r,k,teeth=8):
 rim(z-.08,r,.1,STEEL,16)
 for a in angles(teeth):
  panel(a,r*.915,z+.107,[(-.13,-.123),(.13,-.123),(.155,.058),(.112,.112),(-.112,.112),(-.155,.058)],k,.158)
  kite(a,r*.915+.098,z+.132,.111,.14,GOLD)
def badge(a,r,z,k,clr,w=.2):
 for j,color in enumerate([GOLD,k]):
  v=w*(1-j*.18)
  panel(a,r+.028*j,z,[(-v,v*.9),(0,v*1.17),(v,v*.9),(.8*v,-v*.49),(0,-1.35*v),(-.8*v,-.49*v)],color,.043)
 kite(a,r+.068,z,.86*w,1.64*w,GOLD)
 kite(a,r+.088,z,.47*w,.99*w,clr)
def keep(L,h,c,trim=GOLD):
 pad(STONE,trim)
 drum(.23,h-.21,.625,STONE,trim)
 if L>1:course(.315,.617,.192,10,STEEL)
 for a in angles(8,pi/8):
  beam(polar(a,.625,.266),polar(a,.5,h-.16),.105 if L<4 else .13,WOOD if L<3 else STEEL)
  if L>=3:blade(a,[(.235,.71,.067),(.4,.66,.077),(h-.29,.548,.043),(h-.14,.588,.055)],trim,.04)
 for a in angles(4):
  arch(a,.49,.26+h*.37,.24,h*.445,STEEL,SUN)
  if L>=4:
   badge(a,.564,h-.39,c,SUN,.163)
 rim(h-.15,.64,.066,trim,12)
 turn([(h-.1,.61),(h+.025,.738),(h+.134,.72)],[WOOD,c],12)
 rim(h+.117,.738,.045,trim)
 if L>1:
  for a in angles(8,pi/8):
   beam(polar(a,.5,h-.44),polar(a,.708,h+.016),.061,WOOD)
 if L>=3:
  for a in angles(4,pi/4):
   lantern(a,.705,h-.195,SUN,.8)
def finial(p,h,c):
 turn([(0,h*.091),(.54*h,h*.065),(.63*h,h*.176),(.78*h,h*.139),(h,.006)],[STEEL,GOLD,c,GOLD],7,p)
def flag(a,r,z,h,c):
 p=polar(a,r,z);strand([p,p+V((0,0,h))],.019,GOLD)
 finial(p+V((0,0,h-.04)),.231,GOLD)
 # Doubled silk with a forked tail.
 for sign in [1,-1]:
  rows=[]
  for t in range(7):
   v=t/6;mid=z+h-.155-.06*sin(pi*v)
   w=.144*(1-.89*v)
   rows.append([place(a,r+.051*sin(8*v)+dr,mid+dz+v*sign*.103,-v*.47) for dr,dz in [(-.006,-w),(.006,-w),(.006,w),(-.006,w)]])
  loft(rows,c)
def crownRoof(z,r,h,c,n=8):
 for j in range(3):
  v=z+j*h*.212;u=r*(1-.254*j)
  turn([(v,u*.93),(v+.034,u),(v+.071,u*.955),(v+h*.365,u*.473)],[GOLD,BLACK,c],n,a=pi/n)
  for a in angles(n,pi/n):beam(polar(a,u,v+.046),polar(a,u*.477,v+h*.366),.023,GOLD)
 finial((0,0,z+h*.688),.359,GOLD)
def yawing(z):
 y=part('Traverse',(0,0,z));rim(-.075,.406,.131,STEEL,12,(0,0,z))
 rim(.01,.387,.058,GOLD,12,(0,0,z))
 clip(y,'Idle','rotation_euler',[(j,(0,0,a)) for j,a in [(1,0),(25,.31),(49,0),(73,-.31),(97,0)]])
 return y
def bow(z,y,w,c,rows):
 for j in range(rows):
  h=z+j*.174
  beam((0,.43,h),(0,y-.19,h),.085,WOOD)
  for s in [-1,1]:
   pts=[(0,y,h),(s*w*.44,y-.126,h+.02),(s*w*.82,y-.038,h+.057),(s*w,y+.184,h+.083)]
   strand(pts,[.092,.084,.059,.019],[c,c,GOLD],6)
   strand([pts[-1],(0,.346,h)],.009,MARBLE,4)
   gem(pts[-1],.039,.135,GOLD)
  beam((0,.28,h+.076),(0,y-.238,h+.076),.023,MARBLE)
  gem((0,y-.266,h+.076),.066,.22,GOLD,rot(pi/2,'X'),4)
def kestrel(L):
 h=.77+.144*L;keep(L,h,BLUE)
 for a in angles(4,pi/4):
  p=polar(a,.545,h+.16)
  beam(p,polar(a,.482,h+.715),.079,WOOD)
  rim(0,.083,.072,GOLD,8,p)
  for s in [-1,1]:beam(polar(a,.52,h+.4),polar(a+s*.42,.512,h+.706),.039,WOOD)
 if L>=2:parapet(h+.206,.655,WOOD if L<4 else STEEL,8)
 if L>=3:flag(2.85,.61,h+.067,.962,RED)
 if L>=4:
  for a in [pi/2,-pi/2]:
   p=polar(a,.64,h+.25)
   turn([(0,.147),(.361,.163),(.41,.187),(.59,.01)],[STONE,GOLD,BLUE],7,p)
   finial(p+V((0,0,.533)),.235,GOLD)
 if L==5:
  for a in angles(4,pi/4):badge(a,.704,h+.02,BLUE,CYAN)
 crownRoof(h+.699,.686+.026*L,.477+.048*L,BLUE if L<5 else RED)
 y=yawing(h+.2)
 mechanism=part('Falcon',(0,0,h+.423),y)
 bow(h+.428,-.564,.45+.052*L,STEEL if L<3 else GOLD,2 if L==5 else 1)
 surge(mechanism,(0,.121,0));socket((0,-.86,h+.506),mechanism)
def barrel(p,r,d,c,angle):
 m=rot(angle,'X')
 # Bell shaped casting with an actual recessed mouth.
 turn([(-.29,r*.57),(-.213,r*1.14),(0,r*1.17),(.47*d,.815*r),(.81*d,r*.72),(.91*d,r*.94),(d,r*.96),(d,r*.59),(.69*d,r*.52),(.68*d,.004)],[COPPER,c,c,c,GOLD,c,GOLD,BLACK,FIRE],14,p,m)
 for t,w in [(-.17,1.2),(.08,1.19),(.74*d,.855),(.968*d,.992)]:
  rim(t,r*w,.04,GOLD,14,p,m)
def artillery(L,vigil):
 h=(1.16 if vigil else .58)+L*.152
 keep(L,h,RED if not vigil else BLUE,COPPER)
 if vigil or L>=2:parapet(h+.158,.66,STEEL,6)
 if L>=3:
  for i in [-1,1]:
   a=i*2.48
   p=polar(a,.576,h+.036)
   turn([(0,.128),(.27,.132),(.33,.083),(.52,.082),(.573,.119),(.635,.119)],[COPPER,BLACK,STEEL,GOLD,STEEL],9,p)
   rim(.641,.077,.019,FIRE,8,p)
 if L>=4:flag(-2.47,.592,h+.32,.92,BLUE if vigil else RED)
 y=yawing(h+.254)
 z=h+.59
 for s in [-1,1]:
  a=s*pi/2
  panel(a,.382,z-.084,[(-.34,-.224),(.313,-.224),(.216,.153),(.018,.285),(-.218,.154)],STEEL,.13)
  for j,(k,r) in enumerate([(GOLD,.192),(RED,.143),(GOLD,.082)]):
   rim(0,r,.055,k,10,polar(a,.451+j*.042,z),rot(a,'Y'))
  if L>=3:
   for j in range(5):
    t=j*.24
    strand([(s*.455,t*.164,z+.063),(s*(.496+t*.063),.24+t*.086,z+.245+t*.169)],[.064,.005],MARBLE if vigil else COPPER)
 m=part('Breech',(0,0,z),y)
 q=pi/2+(.13 if vigil else .422)
 count=1 if L<3 else 2
 for j in range(count):
  x=(j-(count-1)*.5)*.343
  barrel((x,0,z),(.145 if vigil else .246) if count==1 else (.092 if vigil else .143),1 if vigil else .747,STEEL if L!=5 else COPPER,q)
 if vigil:
  barrel((0,.166,z+.194),.077,.522,BLUE,pi/2+.11)
  for a in [0,pi]:gem(polar(a,.373,z+.231),.071,.151,CYAN,rot(pi/2,'X'))
 if L==5:barrel((0,.073,z+.282),.127,.704,GOLD,q)
 if L>=2:badge(pi,.407,z,RED,SUN,.15)
 surge(m,(0,.164,-.045));socket(V((x,0,z))+rot(q,'X')@V((0,0,1 if vigil else .747)),m)
def redoubt(L):artillery(L,False)
def vigil(L):artillery(L,True)
def harrier(L):
 h=.735+.12*L;keep(L,h,RED)
 if L>=2:parapet(h+.18,.644,COPPER,6)
 y=yawing(h+.24);z=h+.68
 for s in [-1,1]:
  beam((s*.13,-.082,h+.263),(s*.255,.14,z),.109,WOOD)
  beam((s*.13,.34,h+.274),(s*.255,.09,z),.088,STEEL)
  for j in range(L+1):
   a=pi/2*s
   blade(a,[(z-.205,.178+j*.03,.063),(z+.14,.39+j*.051,.088),(z+.631-j*.094,.456+j*.093,.005,.006)],MARBLE if j%2 else GOLD,.094,x=.327*s)
  if L>=4:badge(s*pi/2,.528,z-.192,RED,FIRE,.182)
 t=part('Arbalest',(0,0,z),y)
 bow(z,-.36,.725+.028*L,RED,1+(L>=3)+(L==5))
 badge(0,.441,z-.075,RED,FIRE,.146)
 surge(t,(0,.17,0));socket((0,-.72,z+.083),t)
