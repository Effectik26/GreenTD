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
 if vigil:
  for a in [pi/2,-pi/2]:
   blade(a,[(.18,.68,.114),(.451,.699,.082),(h-.413,.636,.09),(h+.287,.764,.103),(h+.816,.829,.004,.003)],BLUE,.172)
   for i in range(L):
    gem(polar(a,.734,.512+i*.24),.055,.202,CYAN)
  crownRoof(h-.446,.704,.422,BLUE,10)
  for s in [-1,1]:
   for j in range(2+int(L>2)):
    strand([(s*.427,.232,h+.446),(s*.524,.298,h+.823),(s*(.61+.1*j),.38,h+1.268-.134*j)],[.067,.092,.004],MARBLE if j%2 else GOLD)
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
def reliquary(L,c,glow,h,k=STEEL):
 pad(k,COPPER if c==RED else GOLD)
 turn([(.22,.632),(.39,.55),(.46,.459),(h-.328,.36),(h-.12,.516),(h,.636),(h+.08,.517)],[k,GOLD,c,k,GOLD,STEEL],8,a=pi/8)
 for a in angles(4,pi/4):
  blade(a,[(.22,.638,.093,.172),(.423,.582,.129,.134),(h*.61,.506,.102),(h-.192,.524,.076),(h+.137,.676,.044),(h+.266,.68,.004,.003)],k,.084)
  if L>=2:blade(a,[(.315,.751,.014),(.493,.677,.018),(h-.206,.606,.017),(h+.19,.703,.013),(h+.273,.682,.004,.002)],GOLD,.038)
 for a in angles(4):
  arch(a,.424,.243+h*.384,.316,h*.483,GOLD,glow)
  if L>2:badge(a,.536,h-.206,c,glow,.137)
 rim(h+.05,.421,.064,GOLD)
 rim(h+.114,.35,.02,glow)
def rime(L):
 h=.884+.148*L
 reliquary(L,BLUE,CYAN,h,STONE)
 for a in angles(8):
  for j in range(1+(L>=3)):
   p=polar(a+j*.21,.629,.295)
   gem(p,.091,.426+j*.21,ICE,rot(a)@rot(.44,'X'))
 if L>=2:
  for a in angles(6,pi/6):
   p=polar(a,.49,h+.223)
   gem(p,.136,.736 if L<4 else .989,ICE,rot(a)@rot(.588,'X'))
   blade(a,[(h-.182,.48,.05),(h+.076,.522,.036),(h+.38,.647,.004,.002)],MARBLE,.072)
 if L>=4:ringGems(h+.372,.527,CYAN,6)
 obj=part('Winter',(0,0,h+.498))
 z=h+.66
 gem((0,0,z),.307,1.012+.07*L,ICE)
 for a in angles(3 if L<3 else 6):
  gem(polar(a,.246,z-.169),.11,.766,CYAN,rot(a)@rot(.276,'X'))
 for a in angles(6):
  blade(a,[(z-.36,.22,.013,.02),(z-.075,.338,.031,.058),(z+.086,.315,.025),(z+.223,.235,.007,.003)],STEEL,.027)
  gem(polar(a,.339,z-.045),.047,.176,GOLD)
 if L>=3:
  for a in [1.57,-1.57]:
   p=polar(a,.477,z+.238)
   for j in range(3 if L==5 else 1):
    gem(p+V((0,0,.16*j)),.093,.435,ICE,rot(a)@rot(.72,'X'))
 if L==5:
  for a in angles(6):gem(polar(a,.21,z+.512),.064,.39,CYAN,rot(a)@rot(.4,'X'))
  hoop((0,0,z+.495),.263,.041,GOLD)
 hover(obj);surge(obj);socket((0,0,z+.505),obj)
def coil(p,h,r,c,m=None):
 m=m or M.Identity(4)
 turn([(0,r),(.09*h,r*1.16),(.21*h,.628*r),(.83*h,r*.581),(.912*h,r), (h,r*.72)],[GOLD,STEEL,c,GOLD,STEEL],10,p,m)
 for j in range(6):rim((.196+.114*j)*h,r*(1-.046*j),.055*h,COPPER,10,p,m)
 gem(V(p)+m@V((0,0,h+.077)),r*.69,.293,c,m)
def tempest(L):
 h=.806+.105*L
 reliquary(L,STEEL,VIOLET,h)
 coil((0,0,h+.106),.766,.29,VIOLET)
 z=h+1.143
 for a in angles(2 if L<3 else 4, pi/2 if L<3 else pi/4):
  if L>=2:
   strand([polar(a,.416,h-.551),polar(a,.709,h-.306),polar(a,.687,h+.147)],[.132,.098,.134],[STEEL,GOLD])
   coil(polar(a,.686,h+.111),.549,.144,CYAN,rot(a)@rot(-.226,'X'))
  if L>=4:
   blade(a,[(h+.28,.788,.037),(.61+h,.787,.069),(.827+h,.729,.044),(h+1.124,.445,.003,.004)],GOLD,.067)
 if L==5:ringGems(z-.122,.526,VIOLET,4)
 obj=part('Arc',(0,0,z));gem((0,0,z),.194,.496,VIOLET)
 for j in range(2):hoop((0,0,z),.258+.04*j,.042,GOLD,rot(j*pi/2)@rot(1.12,'X'),16)
 for a in angles(3+L):
  strand([polar(a,.145,z),polar(a,.33,z-.109),polar(a+.36,.361,z-.19),polar(a,.514 if L>1 else .361,z-.336)],[.022,.017,.026,.003],CYAN,4)
 spin(obj);surge(obj);socket((0,0,z+.23),obj)
def viper(L):
 h=.745+.14*L;reliquary(L,LEAF,SOUL,h)
 turn([(h,.324),(h+.159,.476),(h+.532,.627),(h+.558,.549),(h+.28,.392),(h+.279,.018)],[COPPER,STEEL,GOLD,BLACK,SOUL],16)
 hoop((0,0,h+.514),.596,.091,COPPER)
 rim(h+.427,.535,.021,SOUL)
 for a in angles(6):
  blade(a,[(h+.009,.372,.021),(h+.153,.511,.045),(h+.55,.633,.02)],GOLD,.038)
  gem(polar(a,.589,h+.352),.081,.197,SOUL)
 if L>=2:
  for s in [-1,1]:
   a=s*pi/2
   strand([polar(a,.405,h),polar(a,.73,h+.116),polar(a,.797,h+.515),polar(a,.701,h+.892),polar(a,.437,h+1.01)],[.132,.089,.065,.087,.051],[COPPER,LEAF,COPPER,GOLD],8)
   gem(polar(a,.44,h+.928),.04,.13,SOUL)
 if L>=3:
  for a in angles(3,pi):
   p=polar(a,.694,h-.303)
   turn([(0,.04),(.058,.13),(.246,.136),(.317,.073),(.432,.087)],[GOLD,SOUL,LEAF,COPPER],8,p)
   rim(.417,.091,.063,WOOD,8,p)
 if L>=4:
  for a in angles(5,pi*.6):
   strand([polar(a,.542,h+.375),polar(a,.721,h+.658),polar(a,.678,h+.942)],[.069,.086,.006],MARBLE)
 if L==5:
  for a in [pi-.6,pi+.6]:
   p=polar(a,.53,h+.438)
   coil(p,.78,.182,SOUL)
 obj=part('Elixir',(0,0,h+.66))
 for j in range(8):
  a=j*tau/8;p=polar(a,.264+.072*sin(j*4),h+.589+(j%4)*.123)
  gem(p,.056+.022*cos(j),.138,SOUL)
 z=h+.844+.05*L
 gem((0,0,z),.213,.48,SOUL);hoop((0,0,z),.204,.044,GOLD,rot(.42,'X'))
 hover(obj,.096);surge(obj);socket((0,0,z+.285),obj)
def dawn(L):
 h=1.039+.149*L
 reliquary(L,BLUE,SUN,h,MARBLE)
 z=h+.666
 for s in [-1,1]:
  for i in range(2+L):
   a=s*pi/2
   blade(a,[(h-.074,.295,.073),(h+.167,.411,.117),(h+.378,.445+i*.053,.068),(z+.511-i*.128,.507+i*.072,.004,.005)],MARBLE if i%2==0 else GOLD,.093,x=(i*.032-.114)*s)
 if L>=2:
  hoop((0,0,z),.395,.077,GOLD,rot(pi/2,'X'))
 if L>=3:
  for a in angles(4):
   blade(a,[(.241,.617,.055),(h-.402,.532,.053),(h-.209,.58,.025),(h+.174,.601,.004,.003)],GOLD,.047)
   kite(a,.61,h-.426,.114,.278,SUN)
 if L>=4:
  ringGems(h+.08,.715,SUN,8)
 if L==5:
  hoop((0,0,z),.62,.032,GOLD,rot(pi/2,'X'))
  for a in angles(12):
   p=rot(pi/2,'X')@polar(a,.641,0)+V((0,0,z));gem(p,.047,.182,SUN,rot(a,'Y'))
 obj=part('Sun',(0,0,z))
 gem((0,0,z),.238,.642,SUN,rot(pi/2,'X'),10)
 for a in angles(8):
  v=rot(a,'Y')@V((0,0,1))
  strand([V((0,0,z))+v*.128,V((0,0,z))+v*(.497 if abs(sin(2*a))<.1 else .309)],[.079,.006],GOLD,5)
 hoop((0,-.124,z),.192,.054,GOLD,rot(pi/2,'X'))
 hover(obj,.033);surge(obj);socket((0,0,z),obj)
def mint(L):
 h=.681+L*.109
 pad();course(.264,.683,.194,10,STONE)
 turn([(.414,.598),(h,.568),(h+.058,.587)], [RED,GOLD],8,a=pi/8)
 arch(0,.573,.572,.485,.616,WOOD,BLACK)
 for a in angles(4,pi/4):
  beam(polar(a,.659,.239),polar(a,.658,h+.697),.112,WOOD)
  for j in [.32,h-.02,h+.482]:rim(j,.118,.069,COPPER,6,polar(a,.659,0))
  if L>=3:lantern(a,.754,h+.136,SUN)
 for a in [0,pi]:
  for s in [-1,1]:
   beam(place(a,.49,h+.49,s*.64),place(a,.49,h+.951,0),.075,WOOD)
 for s in [-1,1]:
  for j in range(4):
   x=(j+.5)*.169*s
   beam((x,-.562,h+.939-abs(x)*.679),(x,.562,h+.939-abs(x)*.679),.125,RED if L>=3 else STEEL)
  if L>=2:
   p=V((s*.654,0,.428))
   turn([(0,.157),(.326,.182),(.432,.204)],[WOOD,COPPER],9,p)
   for j in range(5):gem(p+polar(j*1.26,.088,.476),.077,.289,SUN if j==0 else GOLD,rot(j*1.26)@rot(.47,'X'))
 if L>=3:flag(2.85,.477,h+.601,.941,RED)
 if L>=4:crownRoof(h+.804,.41,.547,RED)
 if L==5:
  for s in [-1,1]:coil((s*.491,.302,h+.595),.744,.112,SUN)
 z=h+.282
 obj=part('Wheel',(0,-.534,z))
 for r in [.335,.244]:hoop((0,-.534,z),r,.071,COPPER,rot(pi/2,'X'),12)
 for a in angles(8):
  v=rot(a,'Y')@V((0,0,1))
  beam((0,-.534,z),V((0,-.534,z))+v*.403,.045,GOLD)
 gem((0,-.568,z),.143,.278,SUN,rot(pi/2,'X'))
 clip(obj,'Idle','rotation_euler',[(1+12*i,(0,i*pi/4,0)) for i in range(9)])
 surge(obj,(0,-.085,0));socket((0,-.732,z),obj)
def crucible(L):
 h=.778+.211*L;reliquary(L,RED,FIRE,h,BLACK)
 turn([(h,.398),(h+.23,.685),(h+.41,.667),(h+.415,.531),(h+.228,.312)], [COPPER,STEEL,GOLD,FIRE])
 rim(h+.376,.555,.036,FIRE)
 for a in angles(8):
  blade(a,[(h-.211,.488,.077),(h+.314,.695,.066),(h+.677,.742,.007,.006)],STEEL,.089)
  kite(a,.757,h+.277,.074,.194,FIRE)
 if L>=2:
  for a in angles(3,pi):
   strand([polar(a,.48,h-.67),polar(a,.71,h-.45),polar(a,.717,h+.27)],[.152,.11,.064],COPPER)
   gem(polar(a,.712,h-.193),.081,.262,FIRE)
 if L==3:ringGems(h+.735,.573,FIRE,6)
 t=part('Flame',(0,0,h+.732))
 for a in angles(5):
  blade(a,[(h+.38,.146,.05),(h+.674,.21,.118),(h+.993,.151,.055),(h+1.195,.283,.003,.004)],FIRE,.117)
 gem((0,0,h+.85),.185,.87,SUN)
 hover(t);surge(t);socket((0,0,h+1.064),t)
def skull(a,r,z,s):
 panel(a,r,z,[(x*s,y*s) for x,y in [(-.39,-.67),(.39,-.67),(.81,.045),(.6,.623),(0,.788),(-.6,.623),(-.81,.045)]],MARBLE,.39*s)
 for sign in [-1,1]:
  kite(a,r+.235*s,z,.63*s,.431*s,BLACK,.335*s*sign)
  kite(a,r+.31*s,z,.32*s,.21*s,SOUL,.335*s*sign)
  strand([place(a,r,z+.34*s,.47*s*sign),place(a,r,z+.603*s,.889*s*sign),place(a,r,z+1.21*s,1.066*s*sign)],[.183*s,.141*s,.009],MARBLE)
 for j in [-1,0,1]:beam(place(a,r+.21*s,z-.41*s,j*.216*s),place(a,r+.21*s,z-.854*s,j*.216*s),s*.109,MARBLE)
def requiem(L):
 h=.93+.19*L;reliquary(L,BLACK,SOUL,h,BLACK)
 for a in angles(4,pi/4):
  strand([polar(a,.428,h),polar(a,.597,h+.33),polar(a,.495,h+.735),polar(a,.341,h+.91)],[.139,.085,.051,.005],MARBLE,7)
  gem(polar(a,.575,h+.326),.127,.255,GOLD)
 if L>=2:
  for a in angles(4):skull(a,.594,h-.188,.176)
 if L==3:
  for a in [pi/2,-pi/2]:
   for j in range(4):
    blade(a,[(h,.381,.094),(h+.328,.62,.083),(h+.766+j*.119,.979-j*.089,.004,.006)],MARBLE if j%2 else STEEL,.078,x=.109*j)
 obj=part('Phylactery',(0,0,h+.632))
 gem((0,0,h+.637),.291,.799,SOUL)
 skull(0,.213,h+.683,.305)
 if L==3:hoop((0,0,h+.738),.447,.041,GOLD,rot(1.52,'X'))
 hover(obj);surge(obj);socket((0,-.31,h+.755),obj)
def wildwood(L):
 pad(STONE);h=1.17+.21*L
 strand([(0,0,.219),(-.104,0,.76),(.088,.013,h-.335),(0,0,h+.16)],[.526,.322,.311,.246],WOOD,11)
 for j,a in enumerate(angles(7)):
  strand([polar(a,.778,.153),polar(a,.466,.453),polar(a+.347,.297,h-.346),polar(a+.749,.406,h+.109),polar(a+1,.493,h+.392+.162*sin(j))],[.04,.166,.097,.09,.021],WOOD)
  if j%2==0:gem(polar(a,.473,.431),.091,.324,SOUL,rot(a)@rot(-.52,'X'))
  for i in range(3+L):
   p=polar(a+1,.534,h+.361+.165*sin(j))
   m=rot(a+i*2.4)@rot(1.09,'X')
   gem(p+m@V((0,0,.135)),.121,.482,LEAF if i%3 else BLUE,m,5)
 if L>=2:
  hoop((0,0,h+.123),.465,.06,GOLD)
  for a in angles(4):lantern(a,.452,h-.192,SOUL)
 if L==3:
  for a in [1.57,-1.57]:
   strand([polar(a,.389,h-.23),polar(a,.748,h+.277),polar(a,.731,h+.622),polar(a,.533,h+1.087)],[.113,.087,.077,.003],GOLD)
  ringGems(h+.824,.457,SOUL)
 obj=part('Seed',(0,0,h+.731));gem((0,0,h+.738),.272,.75,SOUL)
 for a in angles(5):gem(polar(a,.177,h+.573),.125,.551,LEAF,rot(a)@rot(.382,'X'))
 hover(obj);surge(obj);socket((0,0,h+1.08),obj)
def rift(L):
 h=.801+.16*L;reliquary(L,BLACK,VIOLET,h,BLACK)
 z=h+.878
 for s in [-1,1]:
  a=s*pi/2
  blade(a,[(.204,.581,.182),(.843,.548,.101),(z-.093,.679,.139),(z+.287,.523,.087),(z+.839,.338,.007,.008)],BLACK,.173)
  blade(a,[(.339,.752,.012),(z-.12,.829,.032),(z+.233,.631,.029),(z+.789,.36,.006,.005)],VIOLET,.038)
 if L>=2:
  hoop((0,0,z),.549,.096,GOLD,rot(pi/2,'X'))
  for a in angles(8):gem(V((0,0,z))+rot(a,'Y')@V((0,0,.516)),.081,.289,VIOLET,rot(a,'Y'))
 if L==3:ringGems(h+.327,.701,VIOLET,6)
 obj=part('Void',(0,0,z))
 for j in range(3):hoop((0,0,z),.397-j*.067,.041,VIOLET,rot(.801*j)@rot(pi/2,'X'),10)
 gem((0,0,z),.209,.632,BLACK)
 hover(obj);surge(obj);socket((0,-.366,z),obj)
