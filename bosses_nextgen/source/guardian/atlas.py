"""Material authoring for the Hart of the Old Grove. Run from forest_guardian."""
from PIL import Image, ImageDraw
import numpy as np, scipy.ndimage as nd, math
rng=np.random.default_rng(6937)
N=512
y,x=np.mgrid[:N,:N]/N
out=[np.zeros((4*N,4*N,3),dtype='uint8') for _ in range(4)]
def noise(w,h=None):
 a=rng.standard_normal((h or w,w))
 return nd.map_coordinates(a,[(h or w)*y,w*x],order=3,mode='grid-wrap')
def band(t,w):return np.exp(-np.square((t-np.round(t))/w))
def clip(a):return np.clip(a,0,1)
def line(a,w):return np.exp(-(a/w)**2)
def glyph():
 m=Image.new('L',(N,N));d=ImageDraw.Draw(m)
 def stroke(points,w):d.line([(int(a*N),int(b*N)) for a,b in points],fill=255,width=w,joint='curve')
 for side in [1,-1]:
  def p(u,v):return .5+side*u,v
  stroke([p(.018,.8),p(.016,.49),p(0,.198)],6)
  stroke([p(0,.545),p(.17,.418),p(.16,.327),p(.23,.25)],8)
  stroke([p(.164,.404),p(.32,.315),p(.315,.242)],6)
  stroke([p(0,.395),p(.085,.332),p(.082,.248)],5)
  stroke([p(0,.68),p(.186,.528),p(.262,.52),p(.378,.42)],8)
  stroke([p(.249,.516),p(.246,.44)],5)
  stroke([p(.012,.742),p(.177,.641),p(.29,.642)],6)
  stroke([p(0,.709),p(.06,.79),p(.185,.83)],7)
  stroke([p(0,.79),p(.069,.862)],6)
  for u,v in [(.08,.212),(.226,.215),(.315,.204),(.25,.406),(.39,.38),(.32,.63),(.123,.494),(0,.126)]:
   a=p(u,v);dx=.016 if u else .035;dy=.034 if u else .061
   d.polygon([((a[0]+i)*N,(a[1]+j)*N) for i,j in ((0,dy),(-dx,0),(0,-dy),(dx,0))],fill=255)
 return np.array(m)/255.
for i in range(16):
 broad=noise(5);wisp=noise(18,9);dust=noise(128);grain=noise(244)
 detail=.055*wisp+.032*dust+.019*grain
 ao=1.;metal=0;emit=np.array([0,0,0]);power=1;h=detail;r=.65
 if i<4:
  col=[[122,66,35],[182,108,51],[221,186,123],[65,32,23]][i]
  u=x+.041*noise(4,3)+.006*noise(11,4)+.0016*noise(35,9)
  t=u*12+.18*noise(18,4)
  cut=band(t,.064)*clip(.65+.55*noise(15,4))
  rid=band(t+.108,.083)
  fibre=.14*noise(67,7)+.065*noise(158,13)
  split=band(u*33+.17*wisp,.055)*clip(noise(44,8))
  h=.78*detail+fibre+.16*noise(22,5)+.26*rid-.72*cut-.38*split
  brightness=1+.11*broad+.17*noise(12,4)+.19*rid-.58*cut+fibre-.25*split+detail
  ao=1-.39*cut-.24*split;r=.65+.13*cut-.1*fibre;power=2.1
  if i==2:brightness=.6+.47*brightness;r=.46;power=1.2
 elif i==4:
  col=[111,111,111];v=noise(8)+.32*noise(21)+.075*dust
  fissure=line(v,.054)*clip(.48+.57*noise(6))
  h=.18*np.floor(v*1.5)+detail*1.7-.37*fissure+.1*noise(36);ao=1-.41*fissure
  brightness=1+.09*np.floor(v*1.5)+.11*broad+detail+.08*dust-.35*fissure
  r=.69+.09*wisp;power=1.2
 elif i==5:
  col=[235,162,63];scar=band((x+y*.27)*83+.04*wisp,.11)*clip(noise(43,10))
  h=.44*detail-.26*scar;brightness=.96+.07*broad+.046*wisp+.07*noise(66,7)-.21*scar
  metal=.78;r=.32+.055*wisp+.04*grain+.1*scar;power=1
 elif i==6:
  col=[98,124,34];h=.27*broad+.28*wisp+.21*noise(61)+.12*dust+.085*grain
  brightness=.97+h*.61;r=.9;ao=clip(.87+.3*h);power=1.2
 elif i in (7,15):
  col=[16,70,54];silk=np.sin(2*np.pi*x*112)*np.sin(2*np.pi*y*108)
  folds=.13*np.cos(x*32+1.4*broad)+.1*wisp
  h=folds+.08*silk;brightness=1+folds+.11*silk+detail;r=.74
  if i==15:
   gold=glyph()
   h+=gold*.45;metal=.58*gold;r-=.31*gold
 elif i in (8,9,10):
  col=([56,105,32],[135,157,40],[239,220,175])[i-8]
  u=abs(x-.5)
  stem=line(u,.018)
  veins=band((y+u*(.63 if i==10 else .31))*(32 if i==10 else 8)+.06*wisp,.086)
  h=stem*.35+veins*.17+detail*.52
  brightness=.91+.35*(1-y)+.13*broad+.31*stem+.18*veins-.25*u
  r=.49
 elif i in (11,12,14):
  col,emit=[([9,194,77],[0,179,52]),([175,255,77],[133,255,76]),([69,255,98],[35,221,57])][(11,12,14).index(i)]
  brightness=1 if i!=11 else .73+.24*np.sin(x*13)+.23*broad+.27*y
  emit=np.array(emit);r=.18;metal=.24;h=detail*.16
 else:
  col=[23,12,11];brightness=1+.24*broad
 base=brightness*np.array(col) if np.isscalar(brightness) else brightness[:,:,None]*np.array(col)
 if i==15:base=base*(1-gold[:,:,None])+np.array([250,191,81])*gold[:,:,None]
 if i==4:base+=np.array([-3,2,7])*broad[:,:,None]
 dy,dx=np.gradient(h)
 norm=np.stack([-dx*power,dy*power,np.ones_like(x)],axis=-1)
 norm=norm/np.linalg.norm(norm,axis=-1,keepdims=True)
 orm=np.stack([z+x*0 for z in (ao,r,metal)],axis=-1)
 for a,b in zip(out,[base,(norm+1)*127.5,orm*255,emit*brightness if np.isscalar(brightness) else emit*brightness[:,:,None]]):
  j,k=divmod(i,4);a[j*N:j*N+N,k*N:k*N+N]=np.clip(b,0,255)
for a,name in zip(out,['Bark','NormalGL','ORM','Light']):
 Image.fromarray(a).save('textures/'+name+'.jpg',quality=92,subsampling=0,optimize=True)
