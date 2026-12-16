"""Original surface studies. Run with Python, numpy and Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from math import pi
dst=Path(__file__).resolve().parents[1]/'textures'
dst.mkdir(exist_ok=True)
rng=np.random.default_rng(95)
s=256
y,x=np.mgrid[0:s,0:s]/s
def noise(n,m=None):
 a=rng.standard_normal((n,m or n)).astype('float32')
 return np.asarray(Image.fromarray(a).resize((s,s),Image.Resampling.BICUBIC))
def stack():
 return noise(5)*.44+noise(13)*.24+noise(31)*.15+noise(90)*.11+noise(s)*.06
base=np.zeros((1024,1024,3))
normal,orm,lit=[base.copy() for _ in range(3)]
# patinated steel, gilding, graphite stone, ivory, oak, teal, crimson, carved bronze
colors=['39465b','ecac52','596078','e9d5ac','884320','116981','a52531','ad5932',
        '4de2fb','ff6516','9861ff','64ef94','ffdc72','b1eaff','407443','162033']
for k,c in enumerate(colors):
 rgb=np.array(list(bytes.fromhex(c)),float)
 a,b=stack(),stack()
 h=a*3
 p=1+a*.14+b*.1
 rough,met=160,0
 glow=0
 edge=np.minimum(np.minimum(x,1-x),np.minimum(y,1-y))
 wear=np.clip(1-edge*22+a*.3,0,1)
 if k in [0,1,7]:
  rough,met=[(96,206),(78,223),(120,185)][[0,1,7].index(k)]
  pits=np.maximum(0,a-.57)
  scratch=noise(176,4)
  h=1.4*b-pits*3+scratch*.32
  p+=wear*.38-pits*.8+scratch*.055+.09*np.sin(13*x+3*y+a*.42)
 if k in [2,3,15]:
  vein=abs(.75*a+.35*b+.65*np.sin(4*x+3*y))
  cut=np.clip((.051-vein)*26,0,1)
  h=6*a+1.5*b-cut*2
  p+=wear*.3-cut*.24+.1*np.sin(17*x+8*y+3*a)
  rough=190 if k!=3 else 124
 if k==4:
  w=x+.014*noise(5)+.035*np.sin(5*y+9*x)
  grain=np.sin(w*135+noise(5,34)*.6)+.45*noise(6,112)
  h=grain*1.6+noise(12,60)
  p+=grain*.19-.28*(grain<-1.2)
 if k in (5,6,14):
  h=noise(72,12)*.62+b
  p+=.14*np.sin(16*x+2*b)+.13*np.cos(12*y+6*x)+wear*.2
 if 8<=k<=13:
  rough,met=45,45
  r=np.hypot(x-.46,y-.42)
  p=.55+.68*np.clip(1.24-r*2,0,1)+.12*b+.12*np.cos(19*x+9*y+a)
  h=b*.62
  glow=.35+.61*np.clip(1.1-r*2,0,1)
  if k==13:glow*=.25
 # inlaid meander with little chiselled lozenges on the woven and bronze panels
 if k in [5,6,7]:
  u=np.abs((x*4)%1-.5)
  v=np.abs(y-.5)
  d=np.minimum(np.abs(v-.36),np.abs(u*.5+v-.285))
  line=np.clip(1.6-d*99,0,1)
  h+=line*2
 else:line=np.zeros_like(x)
 j=np.s_[k//4*s:k//4*s+s,k%4*s:k%4*s+s,:]
 col=(p[:,:,None]*rgb)*(1-line[:,:,None])+line[:,:,None]*[245,175,82]
 base[j]=col
 lit[j]=col*np.asarray(glow)[...,None]
 dy,dx=np.gradient(h)
 n=np.stack([-dx,dy,np.full_like(x,5.)],2)
 normal[j]=127.5*(1+n/np.linalg.norm(n,axis=2,keepdims=True))
 orm[j]=np.stack([247-49*wear+np.minimum(h,0)*7,rough-a*22+wear*16,met+x*0],2)
for key,data,q in [('Albedo',base,91),('NormalGL',normal,87),('ORM',orm,88),('Radiance',lit,90)]:
 Image.fromarray(data.clip(0,255).astype('uint8')).save(dst/(key+'.jpg'),quality=q,optimize=True,subsampling=0)
