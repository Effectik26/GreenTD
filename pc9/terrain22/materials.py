"""Original periodic terrain library. Python 3, numpy, scipy, Pillow."""
from pathlib import Path
import numpy as np, json, math, random, sys
from scipy.ndimage import gaussian_filter as blur, map_coordinates, distance_transform_edt
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'tiles'
OUT.mkdir(exist_ok=True)
N=1024
names=['meadow','trodden','earth','track','flagstone','scree','cliff','moss','litter','gate']
random.seed(8721)
rng=np.random.default_rng(822)
def sat(x):return x.clip(0,1)
def noise(n,x,y):
 grid=rng.standard_normal((n,n),dtype='f')
 return map_coordinates(grid,[y*n,x*n],order=1,mode='grid-wrap')
def soften(x,r):return blur(x,r,mode='wrap')
def save(x,path,q=92):
 Image.fromarray(x.clip(0,255).astype('B')).save(path,quality=q,method=4)
def tile(j):
 y,x=np.indices((N,N),dtype='f')/N
 def f(k):return noise(k,x,y)
 a,b,c,d,e=f(5),f(16),f(38),f(105),f(350)
 grit=f(935)
 grain=a*.48+b*.48+c*.43+d*.28+e*.17+grit*.075
 bases=[[86,116,54],[123,117,68],[122,86,59],[161,119,75],[163,142,113],[100,99,89],[91,100,114],[90,124,52],[93,67,45],[116,99,80]]
 intensity=grain*25+grit*8+e*7
 rgb=np.array(bases[j],'f')+intensity[:,:,None]+(b+c)[:,:,None]*[6,1,-5]
 h=grain*2.4+e*.56+grit*.36
 # Brush layers wrap at tile boundaries. RGBA stores pigment and local elevation.
 paint=Image.new("RGBA",(N,N));pen=ImageDraw.Draw(paint)
 def mark(pts,color):
  x0,y0=pts[0]
  for u in ([0,N] if x0<85 else [0,-N] if x0>N-85 else [0]):
   for v in ([0,N] if y0<85 else [0,-N] if y0>N-85 else [0]):
    pen.polygon([(round(m+u),round(n+v)) for m,n in pts],color)
 r=random.random
 for _ in range([20500,10300,1800,1800,0,3900,0,12400,5100,2400][j]):
  xx,yy=random.randrange(N),random.randrange(N)
  phi=r()*6.283 if j not in [0,1] else 2.1*float(b[yy,xx])+r()*2.35
  u,v=math.cos(phi),math.sin(phi)
  if j in [0,1,7,8]:
   l,w=[(20,2.6),(15,2),(0,0),(0,0),(0,0),(0,0),(0,0),(6,3.5),(19,6)][j]
   l*=.29+r();w*=.43+r()*.78
   color=random.choice({0:[(112,149,61),(59,88,39),(152,161,73),(73,128,51)],1:[(159,137,70),(124,126,48),(98,96,43)],7:[(84,127,43),(143,166,65),(53,86,38)],8:[(151,74,32),(180,111,49),(109,64,38),(103,90,36),(198,139,59)]}[j])
   def pt(t,k):return (xx+u*t*l-v*k*w,yy+v*t*l+u*k*w)
   mark([pt(0,0),pt(.4,-1),pt(1,.24),pt(.63,.8)],(*color,66))
   mark([pt(.07,0),pt(.58,-.52),pt(1,.24)],tuple(min(255,c+26) for c in color)+(91,))
  else:
   size=1+r()**4*(19 if j==5 else 7)
   t=random.randrange(74,174)
   pts=[(xx+size*(.7+r()*.42)*math.sin(i*.898),yy+size*.74*math.cos(i*.898)) for i in range(7)]
   mark(pts,(t+5,t,t-8,int(62+size*5)))
 p=np.asarray(paint).astype('f')
 m=(p[:,:,3]>0).astype('f');h+=p[:,:,3]/36.
 rgb+=m[:,:,None]*((p[:,:,:3]-bases[j])*.74-6)
 if j==7:h+=2*c+abs(e)
 if j==3:
  track=np.cos(2*np.pi*(y*8+.045*a))
  h+=track*1.8;rgb+=track[:,:,None]*9
 if j in (4,6):
  # Staggered hand-hewn pavers and folded slate. Chamfered corners, worn
  # fracture lines, independent joint colour and shallow erosion.
  pen=ImageDraw.Draw(Image.new("L",(1,1)))
  ids=Image.new('I',(N,N));pen=ImageDraw.Draw(ids)
  cracks=Image.new('L',(N,N));fract=ImageDraw.Draw(cracks)
  bw,bh=(128,64) if j==4 else (256,128)
  for row in range(N//bh):
   v=row*bh;offset=random.randint(0,bw)
   cuts=[int(i*bw+offset+random.uniform(-.21,.21)*bw) for i in range(N//bw)]
   for ix,left in enumerate(cuts):
    right=cuts[ix+1] if ix+1<len(cuts) else cuts[0]+N
    w=right-left
    t=random.randint(65,178);k=random.randint(5,16)
    pts=[(3,k),(k,3),(w-2*k,2),(w-3,k//2),(w-2,bh-8),(w-12,bh-3),(k,bh-2),(3,bh-k)]
    line=[(random.randint(12,w-12),2)]
    if r()<.33:
     for a1 in range(random.randint(4,10)):line.append((line[-1][0]+random.randint(-10,10),line[-1][1]+random.randint(3,10)))
    for z in (left,left-N):
     pen.polygon([(z+u,v+b0) for u,b0 in pts],t)
     if len(line)>1:fract.line([(z+u,v+b0) for u,b0 in line],255,width=2)
  alpha=(3 if j==4 else 18)
  coords=[y*N+alpha*(.58*c+.18*d+.12*e+b)+(np.sin(x*12.56637)*52 if j==6 else 0),x*N+alpha*(c+.56*b+.22*d)]
  ids=map_coordinates(np.asarray(ids).astype('f'),coords,order=0,mode='grid-wrap')
  fracture=map_coordinates(np.asarray(cracks).astype('f'),coords,order=1,mode='grid-wrap')/255
  edge=distance_transform_edt(np.pad(ids>0,32,mode='wrap'))[32:-32,32:-32].astype('f')
  bevel=sat(edge/(9 if j==4 else 18))**.55
  h=bevel*(11+ids*.042)+h*.74-fracture*3.6
  shade=(ids-121)*.36+(bevel-1)*44-fracture*58
  rgb+=shade[:,:,None]+(b*.4+e*.8)[:,:,None]*[4,4,6]
  if j==6:
   h+=grain*5;rgb+=np.sin(89*y+8*a+3*c)[:,:,None]*12
 h=soften(h,.89)
 dx=(np.roll(h,1,1)-np.roll(h,-1,1))*.32
 dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.32
 inv=1/np.sqrt(1+dx*dx+dy*dy)
 normal=np.stack([dx*inv,dy*inv,inv],2)
 ao=np.clip(1+(h-soften(h,6))*.068+(h-soften(h,22))*.03,.32,1)
 rough=np.clip(.89+grain*.045+grit*.025-(.11 if j==4 else 0),.66,.99)
 rgb+=(dx+dy)[:,:,None]*8
 pre=str(OUT/names[j])
 save(rgb,pre+'.webp')
 save(127.5*(normal+1),pre+'-normal.webp',94)
 save(np.stack([ao,rough,h*0],2)*255,pre+'-arm.webp',93)
 print(names[j],flush=True)
if __name__=='__main__':
 for i in range(10):tile(i)
