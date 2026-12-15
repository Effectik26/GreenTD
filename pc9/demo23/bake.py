"""Bake masks in world space once. 2 lookups instead of sampling 30 maps in each fragment."""
from materials import names,np,Image,ROOT,OUT,sat,json,save,map_coordinates
from pathlib import Path
import sys,shutil
dst=Path(sys.argv[1]);dst.mkdir(exist_ok=True,parents=True)
field=json.loads((ROOT/'routes.json').read_text())
def smooth(a,b,x):
 t=sat((x-a)/(b-a));return t*t*(3-2*t)
rng=np.random.default_rng(4021)
grids={k:rng.standard_normal((k,k),dtype='f') for k in (7,15,32,71,153,419)}
library=[]
for name in names:
 t=lambda ext:np.asarray(Image.open(OUT/(name+ext+'.webp')).convert('RGB'))
 col,nm,arm=t(''),t('-normal'),t('-arm')
 # AO premultiplied here to preserve high frequency cavities when mipmapped
 col=(col.astype('f')*(.25+.75*arm[:,:,:1]/255)).astype('B')
 library.append(np.concatenate([col,nm[:,:,:2],arm[:,:,1:2]],axis=-1))
size=4096;result=np.empty((size,size,6),'B')
for start in range(0,size,128):
 z,x=np.mgrid[start:start+128,0:size].astype('f')/64-32
 def noise(n):return map_coordinates(grids[n],[(z+32)*(n/64),(x+32)*(n/64)],order=1,mode='grid-wrap')
 a,b,c,d,e,f=[noise(k) for k in grids]
 s=c*.33+d*.22+e*.14+f*.083
 warp=.065*b+.039*c+.025*d+.009*f
 u=x+.32*a+.13*b+warp
 v=z+.38*b+.117*c+.065*d
 terrain=None
 def layer(i,w,scale=8,offset=None):
  global terrain
  xx,zz=offset if offset is not None else (u+.31*v,v-.31*u)
  im=library[i][(zz*(1024/scale)).astype('i')%1024,(xx*(1024/scale)).astype('i')%1024]
  if terrain is None:terrain=im.astype('f')
  else:terrain+=(im-terrain)*w[:,:,None]
 layer(0,1)
 layer(1,smooth(.35,1.4,b*.44+s)*.85,6)
 layer(2,smooth(.3,1.34,-a*.34+s*.92)*.78,5)
 q=np.hypot(x/29,z/23)
 grove=smooth(.23,.78,q+.32*c+.15*a)*smooth(.15,.73,d*.22+.39*a-.23*b+.41)
 layer(8,grove,6.7)
 river=6.66+.4*np.sin(x*.63)*np.minimum(1,abs(x)/5)+.67*np.sin(x*.25)**2
 bank=abs(z-river)
 layer(5,np.maximum(smooth(2.6,.95,bank+s),smooth(.47,1.25,q-.53*c+s)),6)
 layer(6,smooth(.81,1,q+s*.12),9)
 gate=np.minimum.reduce([np.hypot(abs(x)-24,z+1.5),np.hypot(abs(x)-9,z+19),np.hypot(abs(x)-21.12,z+10.05),np.hypot(x,z+16.1),np.hypot(x,z-12.3),np.hypot(np.maximum(abs(x)-11,0),z-4.7)])
 layer(9,smooth(3.95,1.45,gate+s),6.5)
 layer(7,smooth(.45,1.35,a*.14-b*.42+d*.38+f*.21+.21+smooth(2,.8,bank)*.57),4.6)
 # Closest road tangent and signed edge, all lengths from the game data.
 dist=np.full_like(x,80);hor=np.zeros_like(x,dtype=bool)
 along=x.copy();cross=z.copy()
 for idx,road in enumerate(field['roads']):
  run=0.
  for (x1,z1),(x2,z2) in zip(road,road[1:]):
   vx,vz=x2-x1,z2-z1
   length=np.hypot(vx,vz)
   a0=run;run+=length
   r=field['widths'][idx]+1.94
   left=max(0,int((32+min(x1,x2)-r)*64));right=min(size,int((32+max(x1,x2)+r)*64)+1)
   lo=max(0,int((32+min(z1,z2)-r)*64)-start);hi=min(128,int((32+max(z1,z2)+r)*64)+1-start)
   if lo>=hi:continue
   box=np.s_[lo:hi,left:right]
   dx=x[box]-x1;dz=z[box]-z1
   t=sat((dx*vx+dz*vz)/(length*length))
   gap=np.hypot(dx-vx*t,dz-vz*t)-field['widths'][idx]
   mask=gap<dist[box]
   along[box][mask]=(a0+t*length)[mask]
   cross[box][mask]=((dz*vx-dx*vz)/length)[mask]
   hor[box][mask]=abs(vx)>abs(vz)
   dist[box][mask]=gap[mask]
 layer(1,smooth(1.12,.04,dist+.41*s),5.9)
 layer(3,smooth(.69,.03,dist+.29*s),5,(along+warp,cross+warp))
 # Raised chiseled kerb stones and an ochre inlay, softened by crumbled mortar.
 rim=dist+.10*warp+.008*e+.005*f
 paving=smooth(.02,-.055,rim)
 ox=x+.032*d+.064*a+.024*c;oz=z+.065*b+.021*d
 layer(4,paving,5.28,(np.where(hor,ox,oz),np.where(hor,oz,ox)))
 # Rotate tangent axes with the slabs. Leave some light in mortar seams.
 nx=terrain[:,:,3].copy();ny=terrain[:,:,4].copy()
 turn=(~hor)*paving
 terrain[:,:,3]+=turn*(255-ny-nx)
 terrain[:,:,4]+=turn*(255-nx-ny)
 terrain[:,:,:3]+=paving[:,:,None]*(np.maximum(0,118-terrain[:,:,:3])*.42-5)
 col=terrain[:,:,:3]
 col+=((a*.33+b*.22+s)*14)[:,:,None]
 col+=((1-paving)*smooth(.13,1.3,dist))[:,:,None]*np.array([-14,3,6])
 col+=paving[:,:,None]*np.array([0,-3,-4])
 edge=smooth(-.23,-.18,rim)*paving
 joint=abs((along*1.95+warp)%1-.5)
 v1=smooth(.435,.5,joint)
 curb=np.array([161,134,98])+((a*.3+d*.4+f*.24)*27)[:,:,None]
 col+=(curb-col)*edge[:,:,None]*.84
 col-=((v1*edge+np.exp(-((rim+.195)*54)**2)+np.exp(-((rim+.021)*51)**2))*54)[:,:,None]
 col+=np.exp(-((rim+.156)*70)**2)[:,:,None]*np.array([51,34,13])
 terrain[:,:,4]+=edge*36*np.cos(22*rim)
 # Moss on broken edges. Additional granular shadow around each footplate.
 layer(7,smooth(.02,.92,s+.14*d+.13)*smooth(.49,.0,abs(rim))*.98,3.8)
 for pads in field['pads']:
  for px,pz in pads:
   if abs(pz-z[64,0])>2.65:continue
   dr=(x-px)**2+(z-pz)**2
   col*=1-.48*smooth(1.86,.76,dr+.12*s)[:,:,None]
 col*=1-.27*smooth(1.62,.69,bank)[:,:,None]
 result[start:start+128]=terrain.clip(0,255).astype('B')
save(result[:,:,:3],dst/'bend-soil.webp',91)
# RG = tangent normal XY, B = perceptual roughness.
Image.fromarray(result[:,:,3:]).resize((2048,2048),Image.Resampling.LANCZOS).save(dst/'bend-relief.webp',quality=94)
