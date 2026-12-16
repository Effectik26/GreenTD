import numpy as np,scipy.ndimage as nd
from PIL import Image,ImageDraw
from pathlib import Path
N=512
y,x=np.mgrid[0:N,0:N]/N
rng=np.random.default_rng(7053)
def noise(a,b=None):
 b=b or a
 return nd.map_coordinates(rng.normal(size=(b,a)),[y*b,x*a],order=1,mode='grid-wrap')
def rgb(s):return np.array(list(bytes.fromhex(s)))
def line(z,w=.04):return np.exp(-((z-z.round())/w)**2)
cols='282229 776254 d2b99a f0b75b 975023 ffe093 11365a 191215 15afe8 ffb325 f4ca80 772d31 0b4667 714722 c38b3b f9e8bd'.split()
atl=[np.zeros((4*N,4*N,3),dtype='uint8') for _ in range(4)]
for i,c in enumerate(cols):
 n=noise(6);f=noise(54);g=noise(221)
 al=rgb(c);h=.045*g+.041*f;v=1+.056*n+.03*g;ao=1.;r=.61+.033*f;m=0;em=x*0
 if i in (0,1,2,15):
  curl=2*np.sin(7*y+5*x)+.17*noise(7,3)
  tufts=nd.map_coordinates(noise(128,7),[y*N,x*N+curl*6],order=1,mode='grid-wrap')
  fibre=line(111*x+curl+.19*f,.16)
  v+=.134*tufts+.11*fibre+.27*(.5-y)
  h+=.137*tufts+.11*fibre;r+=.1
 if i in (3,4,5,6,10,14):
  scratch=line(12*x+16*y+.057*noise(12),.025)*np.maximum(noise(22),0)
  h+=.056*noise(98,5)-scratch*.28
  v+=.04*f-.38*scratch+.049*noise(121,6)
  m=.91 if i!=6 else .6;r=.299+.05*n+.029*f+.12*scratch
  if i in (10,14):
   flutes=line(13*(y+.46*abs(x-.5)),.113)
   spine=np.exp(-((x-.5)/.053)**2)
   v+=.28*spine-.17*flutes+.26*(.43-y);h+=.39*spine-.11*flutes
   em=.5*spine+.18*flutes+.026 if i==10 else 0*x
 if i in (12,13):
  mask=Image.new('L',(N,N));d=ImageDraw.Draw(mask)
  for q in [-1,1]:
   def path(coords,w=7):d.line([((.5+q*a)*N,b*N) for a,b in coords],fill=255,width=w,joint='curve')
   path([(.05,.08),(.05,.62),(.23,.44),(.11,.315),(.11,.425)],9)
   path([(0,.133),(.174,.233),(0,.37),(0,.83),(.33,.51),(.33,.577),(.411,.464)])
   path([(.425,.02),(.425,.686),(0,.951)],10)
   path([(.371,.016),(.371,.33),(.298,.27),(.298,.189)])
  inlay=nd.gaussian_filter(np.asarray(mask)/255.,1.2)
  al=al*(1-inlay[...,None])+rgb('ffd26c')*inlay[...,None];m=.8*inlay+(.1 if i==12 else .19)
  v+=.14*np.sin(28*x)+.058*noise(184,184)
  h+=.48*inlay+.06*np.cos(x*700)*np.sin(700*y)
  r-=.27*inlay
 if i==8:
  t=np.clip(.7+.58*np.cos(14*x+3*y)+.41*n,0,1)
  v+=.45*t;em=.27+.46*t;r=.16;m=.27
 if i==9:em=.94+.05*n;r=.22
 if i==11:r=.38
 dy,dx=np.gradient(h);norm=np.stack([-1.04*dx,1.04*dy,x*0+1],2)
 orm=np.stack([x*0+t for t in [np.clip(.96+.22*h,.65,1),r,m]],2)
 for atlas,image in zip(atl,[al*v[...,None],127.5*(1+norm/np.linalg.norm(norm,axis=2,keepdims=True)),orm*255,rgb('00bfff' if i==8 else 'ff8204')*em[...,None]]):
  a,b=divmod(i,4);atlas[a*N:a*N+N,b*N:b*N+N]=np.clip(image,0,255)
for buf,name in zip(atl,['BaseColor','NormalGL','ORM','Light']):
 Image.fromarray(buf).save('textures/Aurex/'+name+'.png',compress_level=3)
