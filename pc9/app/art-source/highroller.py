"""GreenTD · The House Master. Blender 4.3.2 -b --factory-startup -P highroller.py"""
from pathlib import Path
import bpy,bmesh,numpy as np
from math import *
from mathutils import Matrix,Vector as V
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
ctx=bpy.context
scene=ctx.scene
scene.render.fps=30
# Modelling space Y up, positive Z towards the player
def world(p):return (p[0],-p[2],p[1])
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
SKIN,GILT,CLOTH,BONE,HIDE,IRON,JADE,HAIR=range(8)
skin='89a85d';light='abb96c';shadow='536635';brass='ae692b';gold='edb952';edge='ffdc85'
velvet='9b202a';oxblood='541a25';leather='492930';steel='354453';ink='14151d';ivory='ffeac5';jade='16bf97';hair='321e21'
bone='Head'
tilt=Matrix.Rotation(-.89,3,'X')
head=V((0,1.71,.295))
pts=[];polys=[];info=[];weights=[]
def add(v):
 pts.append(head+tilt@V(v) if bone=='Head' else V(v));weights.append(bone)
def surface(rows,c,m,smooth=True,closed=False):
 n=len(rows[0]);base=len(pts)
 for row in rows:
  for a in row:add(a)
 h=len(rows)-1+closed
 for j in range(h):
  a=base+j*n;b=base+((j+1)%len(rows))*n
  for k in range(n):
   i=(k+1)%n
   polys.append((a+k,a+i,b+i,b+k))
   info.append((c,m,smooth,[(k/n,j/h),((k+1)/n,j/h),((k+1)/n,(j+1)/h),(k/n,(j+1)/h)]))
def basis(axis):
 z=V(axis).normalized()
 a=(X if abs(z.x)<.86 else Y)
 u=(a-z*z.dot(a)).normalized()
 return u,z.cross(u)
def turn(n):return [tau*k/n for k in range(n)]
def orb(p,scale,c=skin,m=SKIN,n=16,slant=0,flat=False):
 a,b,d=scale
 rot=Matrix.Rotation(slant,3,'Z')
 rows=[[V(p)+rot@V((a*cos(v)*cos(u),b*sin(v),-d*cos(v)*sin(u))) for u in turn(n)]for v in np.linspace(-pi*.4999,pi*.4999,max(5,n//2+1))]
 surface(rows,c,m,not flat)
def path(P,c,m,n=10,flat=False):
 centers=[V(p[:3])for p in P];rows=[]
 for i,p in enumerate(centers):
  axis=(centers[min(i+1,len(P)-1)]-centers[max(i-1,0)]).normalized()
  if not i:u,v=basis(axis)
  else:
   u=(u-u.dot(axis)*axis).normalized()
   v=axis.cross(u)
  r=P[i][3];s=P[i][-1]
  rows.append([p+r*cos(t)*u+s*sin(t)*v for t in turn(n)])
 surface(rows,c,m,not flat)
def disk(p,axis,r,h,c=gold,m=GILT,n=18):
 p=V(p);a=V(axis).normalized()
 path([(*(p+a*(b*h)),w*r)for b,w in [(-.51,.001),(-.5,.88),(-.33,1),(.3,1),(.5,.88),(.51,.001)]],c,m,n)
def ring(p,axis,r,s,c=gold,m=GILT,n=24):
 a=V(axis).normalized();u,v=basis(a)
 rows=[]
 for t in turn(n):
  b=u*cos(t)+v*sin(t)
  rows.append([V(p)+b*(r+s*cos(k))-a*s*sin(k) for k in turn(7)])
 surface(rows,c,m,True,True)
def ribbon(p,r,d,th,slant,c=gold,m=GILT):
 a=Matrix.Rotation(slant,3,'Z')
 surface([[V(p)+a@V(((r+th*cos(k))*cos(t),th*sin(k),(d+th*cos(k))*sin(t))) for k in turn(8)]for t in turn(40)],c,m,True,True)
def stone(p,a,r):
 a=V(a).normalized()
 disk(p,a,r*1.19,r*.35,brass,GILT,10)
 ring(V(p)+a*.15*r,a,r,.12*r,edge,GILT,10)
 path([(*(V(p)+a*r*h),w*r) for h,w in [(0,.91),(.33,.9),(.7,.51),(.73,.001)]],jade,JADE,8,True)
def fuse(start,face,step,tint=skin,mat=SKIN):
 # Unify the anatomical masses and smooth the junctions before UV projection.
 points=pts[start:];tri=[tuple(i-start for i in f) for f in polys[face:]]
 del pts[start:];del weights[start:];del polys[face:];del info[face:]
 data=bpy.data.meshes.new('Sculpt')
 data.from_pydata(points,[],tri);data.update()
 o=bpy.data.objects.new('Sculpt',data);ctx.collection.objects.link(o);ctx.view_layer.objects.active=o
 data.remesh_voxel_size=step;data.use_remesh_preserve_volume=False
 bpy.ops.object.voxel_remesh()
 mod=o.modifiers.new('Broad planes','SMOOTH');mod.factor=.72;mod.iterations=4
 bpy.ops.object.modifier_apply(modifier=mod.name)
 mod=o.modifiers.new('Adaptive','DECIMATE');mod.ratio=.22
 bpy.ops.object.modifier_apply(modifier=mod.name)
 v=[a.co.copy()for a in o.data.vertices]
 print(bone,len(v),min(t.z for t in points),min(t.z for t in v),max(t.z for t in v))
 pts.extend(v);weights.extend([bone]*len(v))
 loc=[tilt.transposed()@(p-head) if bone=='Head' else p for p in v]
 low=min(p.y for p in loc);high=max(p.y for p in loc)
 for f in o.data.polygons:
  polys.append(tuple(start+k for k in f.vertices))
  corners=[loc[q] for q in f.vertices]
  coords=[(.5+atan2(p.x,p.z)/tau if bone=='Head' else p.x*.4+.5,(p.y-low)/(high-low))for p in corners]
  if max(u for u,b in coords)-min(u for u,b in coords)>.5:coords=[(u+(u<.5),b)for u,b in coords]
  color=tint
  if bone=='Head':
   x,y,z=sum(corners,V())/len(corners)
   if z>.275 and -.103<y<.055 and abs(x)<.116:color='a6a561'
  info.append((color,mat,True,coords))
 bpy.data.objects.remove(o,do_unlink=True)
# Cranium, mandibular arch, upper lip, jowls, brow ridges and crooked nose.
orb((0,.052,-.027),(.328,.364,.281),n=28)
orb((0,-.194,.099),(.292,.219,.266),n=24)
orb((0,-.291,.173),(.239,.142,.221),n=22)
orb((0,-.123,.259),(.21,.091,.137))
orb((.012,.038,.245),(.084,.158,.092))
orb((.008,-.031,.344),(.126,.097,.114))
for d in (-1,1):
 orb((.228*d,-.04,.15),(.126,.144,.141),slant=.28*d)
 orb((.09*d,-.059,.336),(.064,.053,.062))
 orb((.144*d,.152,.213),(.176,.07,.083),slant=d*(.21 if d==1 else .33))
 path([(.252*d,-.043,.012,.065),(.34*d,.028,0,.119),(.441*d,.098,-.051,.072),(.56*d,.192,-.086,.004)],skin,SKIN,14)
fuse(0,0,.011)
for d in (-1,1):
 orb((d*.405,.076,.046),(.103,.036,.036),'786340',SKIN,14,.64*d)
 # Deep eye sockets, eyelids and a narrowed amber gaze
 orb((d*.142,.058,.255),(.108,.065,.043),'293421',SKIN,18,.24*d)
 orb((d*.142,.054,.281),(.073,.037,.038),'ffc959',BONE,16,.24*d)
 orb((d*.13,.052,.315),(.025,.028,.012),'522209',HIDE,14)
 orb((d*.13,.05,.325),(.011,.021,.006),'170c06',HAIR,12)
 orb((d*.12,.062,.329),(.007,.007,.005),ivory,BONE,8)
 path([(d*.064,.036,.283,.008),(d*.13,.009,.306,.015),(d*.19,.024,.28,.016),(d*.251,.045,.215,.004)],light,SKIN)
 path([(d*.032,.122,.309,.014),(d*.085,.123,.315,.042),(d*.163,.159,.285,.049),(d*.254,.189,.226,.033),(d*.324,.22,.138,.001)],hair,HAIR,12)
 orb((.082*d,-.075,.389),(.037,.019,.013),'342921',HAIR,12,d*.32)
 ring((d*.388,-.075,.067),Z,.089,.015,gold,GILT)
 disk((d*.388,-.162,.079),Z,.051,.022,brass)
 stone((d*.388,-.16,.099),Z,.028)
# Asymmetric grin cut into the folds of the mouth.
path([(-.228,-.139,.267,.004),(-.167,-.184,.334,.024),(-.079,-.197,.362,.032),(.024,-.194,.372,.038),(.14,-.172,.349,.031),(.222,-.115,.28,.003)],'24131a',HAIR,12)
for j in range(-2,3):
 x=j*.043
 orb((x,-.178+x*.07,.399-1.25*x*x),(.019,.017,.009),ivory,BONE,10)
path([(-.191,-.198,.309,.002),(-.09,-.229,.355,.022),(0,-.232,.377,.028),(.115,-.209,.36,.018),(.21,-.138,.289,.003)],'727d45',SKIN)
for d in (-1,1):
 path([(d*.155,-.272,.285,.032),(d*.189,-.224,.347,.066),(d*.224,-.147,.375,.053),(d*.24,-.067,.384,.035),(d*.237,.006,.383,.013),(d*.226,.045,.36,.001)],ivory,BONE,18)
 ring((d*.21,-.18,.365),(d*.41,.9,.22),.059,.008,brass)
 for j in range(3):
  x=d*(.032+.061*j)
  path([(x,-.306,.359-j*.021,.035),(1.1*x,-.389,.335-j*.025,.057),(x*.88,-.473+.017*j,.301-j*.02,.034),(x*.84,-.537+j*.03,.281-j*.02,.001)],hair,HAIR)
ring((0,-.113,.45),Z,.045,.01)
# Wound velvet headdress with twisted bands and gold piping.
for j,(y,w,h,r) in enumerate([(.269,.358,.298,-.085),(.334,.351,.285,.123),(.405,.293,.225,-.12),(.46,.196,.164,.04)]):
 orb((0,y,-.055),(w,.11,h),[oxblood,velvet,'761e29',velvet][j],CLOTH,28,r)
 ribbon((0,y-.015,-.055),w,h,.012,r,edge if j==0 else brass)
stone((0,.305,.262),(0,.17,1),.085)
for d in [-1,1]:
 for j in range(1,5):
  t=d*j*.307
  disk((.36*sin(t),.268-.033*sin(t),-.05+.302*cos(t)),(sin(t),.2,cos(t)),.024,.016,edge,GILT,10)
bone='Mantle'
# Layered tunic, wide belt, reinforced leather and large, slotted betting tokens.
orb((0,.83,.01),(.587,.67,.426),oxblood,CLOTH,28)
for d in [-1,1]:
 orb((.267*d,.276,.031),(.228,.31,.268),leather,HIDE)
 orb((.278*d,.109,.139),(.225,.119,.308),steel,IRON)
 for y in [.215,.328]:ribbon((d*.267,y,.039),.214,.26,.021,0,brass)
ribbon((0,.652,.015),.552,.448,.106,0,leather,HIDE)
for y in [.58,.716]:ribbon((0,y,.015),.605,.486,.018,0)
stone((0,.653,.566),Z,.113)
for d in (-1,1):
 for j in range(3):
  t=d*(j+1)*.391
  disk((.653*sin(t),.661,.534*cos(t)),(sin(t),0,cos(t)),.059,.023,brass)
bone='Body'
orb((0,1.212,.009),(.743,.541,.445),'711625',CLOTH,28)
orb((0,1.36,.086),(.612,.421,.443),skin,SKIN,26)
for d in (-1,1):
 orb((d*.473,1.214,.26),(.181,.488,.17),velvet,CLOTH,18,-.3*d)
 path([(d*.29,.71,.432,.07),(d*.425,.971,.408,.074),(d*.52,1.27,.438,.091),(d*.478,1.55,.189,.08)],leather,HIDE,14)
 for j in range(7):
  t=(j+1)/8
  p=(.51*d*t,.877+.4*t*t,.56-.128*t*t)
  disk(p,(.4*d*t,.54,1),.062,.033,gold if j%2 else brass,GILT,14)
  disk((p[0],p[1]+.017,p[2]+.022),(.4*d*t,.54,1),.036,.013,edge,GILT,8)
stone((0,.861,.598),(0,.67,1),.107)
# Wide arms with elbows driven outwards and knuckles over the table.
for d in (-1,1):
 side='L' if d<0 else 'R'
 bone='Arm'+side
 orb((d*.774,1.18,.05),(.303,.455,.32),skin,SKIN,20,d*.25)
 orb((d*.844,1.138,.149),(.218,.31,.251),light,SKIN,16,d*.24)
 # High, flared pauldrons in three concentric layers
 for k in range(3):
  h=1.348+k*.095;r=.394-.047*k
  orb((d*.766,h,-.024),(r,.185,r*.95),[leather,steel,'5b2632'][k],[HIDE,IRON,CLOTH][k],24,-d*.18)
  ribbon((d*.766,h-.018,-.024),r,.95*r,.02,-d*.18,[brass,gold,edge][k])
 for i in range(6):
  t=pi*(i+.45)/6
  orb((d*.766+.39*d*cos(t),1.337-.069*cos(t),-.024+.38*sin(t)),(.028,.028,.029),gold,GILT,9)
 # Casino roundel on each shoulder, recessed concentric bands, emerald bezel
 c=V((.793*d,1.687,.026));a=V((d*.278,1,.32)).normalized()
 disk(c,a,.247,.078,brass,GILT,32)
 disk(c+a*.042,a,.211,.021,ink,IRON,32)
 u,v=basis(a)
 for i in range(14):
  t=tau*i/14
  b=u*cos(t)+v*sin(t)
  disk(c+a*.059+.16*b,a,.032,.016,edge if i%2 else velvet,GILT if i%2 else CLOTH,8)
 ring(c+a*.044,a,.219,.014)
 stone(c+a*.063,a,.095)
 for j in range(2):
  x=d*(1.047-.102*j);z=-.042-.144*j
  path([(x,1.471,z,.096),(x+d*.088,1.59,z-.035,.074),(x+d*.149,1.729,z-.083,.034),(x+d*.174,1.858,z-.114,.001)],ivory,BONE,14)
  ring((x+d*.084,1.588,z-.036),(d*.5,1,-.29),.077,.014)
 bone='Hand'+side
 start=len(pts);face=len(polys)
 # Fold the forearms toward the wheel
 y=.91 if d<0 else 1.004
 path([(d*.792,.956,.008,.03),(d*.875,.927,.177,.231),(d*.854,.935,.353,.245),(d*.751,y,.589,.196),(d*.662,y,.715,.139),(d*.604,y,.759,.003)],skin,SKIN,20)
 orb((d*.657,y,.78),(.209,.147,.187),skin,SKIN,18)
 for j in range(4):
  x=.516+j*.09;z=.946-.017*abs(j-1)
  path([(x*d,y+.012,.775,.049),((x+.012)*d,y+.023,z-.036,.066),(x*d,y-.039,z+.046,.061),((x-.023)*d,y-.157+.013*j,z+.062,.048),((x-.049)*d,y-.185+.014*j,z+.027,.012)],skin,SKIN,12)
 path([(d*.555,y-.037,.748,.077),(d*.47,y-.061,.805,.083),(d*.411,y-.151,.883,.058),(d*.42,y-.186,.91,.018)],skin,SKIN,12)
 fuse(start,face,.0125)
 for j in range(4):
  x=.516+.09*j;z=.946-.017*abs(j-1)
  orb(((x-.027)*d,y-.12+.012*j,z+.107),(.033,.042,.011),'c8b884',BONE,10,-.21*d)
 p=V((.804*d,y,.48));a=V((-.467*d,0,.884))
 disk(p,a,.246,.265,leather,HIDE,18)
 for w in [-.131,-.078,.079,.131]:disk(p+a*w,a,.26-.012*(w>0),.037,gold if abs(w)>.09 else brass,GILT,18)
 stone((.8*d,y+.226,.513),(0,1,.13),.092)
 ring((d*.702,y+.001,.935),(.2*d,-.4,1),.064,.016)
 stone((d*.697,y+.063,.954),Y,.037)
# Skin and armour share a packed, local material atlas.
def atlas():
 W=1024;H=256
 y,x=(np.arange(H)[:,None]/H,np.arange(W)[None,:]/W)
 rng=np.random.default_rng(121)
 noise=rng.standard_normal((H,W))
 mote=sum(np.sin(tau*(x*i+y*j)+i*j)*np.cos(tau*(x*j-y*i)) for i,j in [(2,1),(5,3),(11,4),(23,7),(57,9)])/5
 twill=np.sin(tau*(x*157+y*54))*np.sin(tau*(x*147-y*64))
 thread=np.exp(-((abs((x*14)%1-.5)+abs((y*4)%1-.5)-.38)*24)**2)
 marks=np.exp(-((np.sin(x*44*pi+1.2*np.sin(y*6*pi))-.33)*11)**2)
 relief=[mote*.5+noise*.049,marks*.36+noise*.045+mote*.35,thread*.32+twill*.17+mote*.35, .2*np.sin(170*x+4*mote)+noise*.035, .42*mote+noise*.14, marks*.22+mote*.3+noise*.071,mote*.25+noise*.03, np.cos(x*305+mote*3)*.24+noise*.04]
 layers=[[],[],[]]
 for j,b in enumerate(relief):
  rough=[.82,.39,.79,.54,.66,.48,.23,.86][j];metal=[0,.85,.025,0,.02,.74,.26,0][j]
  gy,gx=np.gradient(b)
  tint=.845+.09*mote+.209*b+.025*noise
  if j==SKIN:tint+=.096*np.sin(pi*y)-.035*np.cos(8*pi*x)
  layers[0].append(np.stack([tint+.024,tint,tint-.012],2))
  layers[1].append(np.stack([.921+.083*b,rough+.097*b,metal+.017*noise],2))
  layers[2].append(np.stack([.5-.37*gx,.5-.4*gy,.99-.02*abs(b)],2))
 mat=bpy.data.materials.new('Brass, brocade and jade');mat.use_nodes=True
 nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');new=nt.nodes.new;link=nt.links.new
 def node(kind,x,y):
  a=new(kind);a.location=(x,y);return a
 for j,name in enumerate(['HouseColor','HouseAO-Roughness-Metal','HouseRelief']):
  a=np.concatenate(layers[j]);image=bpy.data.images.new(name,width=W,height=8*H,alpha=False)
  if j:image.colorspace_settings.name='Non-Color'
  rgba=np.ones((8*H,W,4),'f');rgba[:,:,:3]=a.clip(0,1)
  image.pixels.foreach_set(rgba.ravel());image.update();image.pack()
  tex=node('ShaderNodeTexImage',-975,500-390*j);tex.image=image
  if j==0:
   mix=node('ShaderNodeMixRGB',-441,465);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
   vc=node('ShaderNodeVertexColor',-915,690);vc.layer_name='Color'
   link(tex.outputs[0],mix.inputs[1]);link(vc.outputs[0],mix.inputs[2]);link(mix.outputs[0],bs.inputs['Base Color'])
  if j==1:
   sep=node('ShaderNodeSeparateColor',-589,97);link(tex.outputs[0],sep.inputs[0])
   link(sep.outputs[1],bs.inputs['Roughness']);link(sep.outputs[2],bs.inputs['Metallic'])
   group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
   group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
   ao=node('ShaderNodeGroup',-385,-167);ao.node_tree=group;link(sep.outputs[0],ao.inputs[0])
  if j==2:
   normal=node('ShaderNodeNormalMap',-593,-336);normal.inputs[0].default_value=.38
   link(tex.outputs[0],normal.inputs['Color']);link(normal.outputs[0],bs.inputs['Normal'])
 return mat
# One skinned draw, with continuous UVs per sweep and a second AO source in the packed map.
mesh=bpy.data.meshes.new('The House Master')
print('limits',min((p.z,i,weights[i])for i,p in enumerate(pts)))
mesh.from_pydata([world(p) for p in pts],[],polys);mesh.update()
uv=mesh.uv_layers.new(name='UVMap');col=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
palette={}
for poly,(c,m,smooth,coords) in zip(mesh.polygons,info):
 poly.use_smooth=smooth
 if c not in palette:palette[c]=[int(c[i:i+2],16)/255 for i in [0,2,4]]
 for idx,(u,v) in zip(poly.loop_indices,coords):
  uv.data[idx].uv=(u,(m+.036+.928*v)/8)
  p=pts[mesh.loops[idx].vertex_index]
  ao=min(1,.81+.23*p.y+.07*p.z)
  if weights[mesh.loops[idx].vertex_index]=='Head':
   x,y,z=tilt.transposed()@(p-head)
   ao=min(1,.86+.32*z+.22*y)
   if m==SKIN:ao*=1-.23*exp(-((abs(x)-.14)**2+(y-.045)**2)*124)
  col.data[idx].color_srgb=(*[t*ao for t in palette[c]],1)
mesh.validate()
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(mesh);bm.free();mesh.update()
# Bake short-range contact occlusion into vertex colour in the rest pose.
from mathutils.bvhtree import BVHTree
mesh.update()
tree=BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
samples=[]
for k in range(18):
 r=sqrt((k+.5)/18)
 samples.append(V((r*cos(k*2.39996),r*sin(k*2.39996),sqrt(1-r*r))))
visibility=[]
for v in mesh.vertices:
 n=v.normal.normalized()
 frame=V((0,0,1)).rotation_difference(n)
 origin=v.co+n*.003
 occlusion=0
 for t in samples:
  hit=tree.ray_cast(origin,frame@t,.188)[3]
  if hit!=None:occlusion+=(1-hit/.188)
 visibility.append(1-.68*occlusion/len(samples))
# A second smoothing pass keeps the small contact shadows soft.
lightmap=np.array(visibility)
edges=np.array([e.vertices[:] for e in mesh.edges])
a,b=np.vstack((edges,edges[:,::-1])).T
for _ in range(2):
 lightmap=(np.bincount(a,weights=lightmap[b],minlength=len(pts))+3*lightmap)/(np.bincount(a,minlength=len(pts))+3)
attr=mesh.color_attributes['Color']
for loop in mesh.loops:
 idx=loop.vertex_index
 shade=lightmap[idx]
 color=attr.data[loop.index]
 color.color_srgb=(*[min(1,chan*shade*1.08) for chan in color.color_srgb[:3]],1)
mesh.materials.append(atlas())
body=bpy.data.objects.new('High Roller',mesh);ctx.collection.objects.link(body)
data=bpy.data.armatures.new('Dealer')
rig=bpy.data.objects.new('House',data);ctx.collection.objects.link(rig);ctx.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
origins={'Mantle':(None,(0,0,0)),'Body':('Mantle',(0,.77,0)),'Head':('Body',(0,1.47,.22))}
for d,side in [(-1,'L'),(1,'R')]:
 origins['Arm'+side]=('Body',(d*.615,1.327,0))
 origins['Hand'+side]=('Arm'+side,(d*.855,.952,.103))
for name,(parent,p) in origins.items():
 b=data.edit_bones.new(name);b.head=world(p);b.tail=b.head+V((0,.16,0))
 if parent:b.parent=data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
for name in origins:
 group=body.vertex_groups.new(name=name)
 group.add([k for k,n in enumerate(weights) if n==name],1,'REPLACE')
body.parent=rig;body.modifiers.new('Dealer pose','ARMATURE').object=rig
ad=rig.animation_data_create()
for clip,length in [('idle',108),('cast',84)]:
 act=bpy.data.actions.new(clip);ad.action=act
 for frame in range(0,length+1,3):
  u=frame/length;phase=tau*u;breath=sin(phase);lift=sin(pi*u)**2 if clip=='cast' else 0
  nod=sin(phase*2)*lift
  for name,b in rig.pose.bones.items():
   d=1 if name.endswith('R') else -1
   b.rotation_mode='XYZ'
   b.rotation_euler=(0,0,0)
   if name=='Body':
    b.rotation_euler=(.026*breath-.042*lift,.013*cos(phase),.022*sin(phase))
    b.location=(0,0,.018*breath)
   if name=='Head':b.rotation_euler=(.042*sin(phase+.3)+.109*nod,.037*cos(phase),.101*breath+.167*nod)
   if name.startswith('Arm'):b.rotation_euler=(.028*breath-d*.02*cos(phase)-.225*lift,0,.043*d*lift)
   if name.startswith('Hand'):b.rotation_euler=(-.047*breath-.037*d*cos(phase)-lift*(.31 if d<0 else .52)+.18*d*nod,d*.16*lift,d*.12*lift)
   b.keyframe_insert(data_path='rotation_euler',frame=frame)
   if name=='Body':b.keyframe_insert(data_path='location',frame=frame)
 ad.action=None
 t=ad.nla_tracks.new();t.name=clip;t.strips.new(clip,0,act);t.mute=True
scene.frame_set(0);scene.frame_end=108
ctx.preferences.filepaths.save_version=0
ad.nla_tracks[0].mute=False
scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'HouseMaster.blend'),compress=True)
for t in ad.nla_tracks:t.mute=False
bpy.ops.export_scene.gltf(filepath=str(root.parent/'public/valefortune.glb'),export_vertex_color="ACTIVE",export_all_vertex_colors=False,export_format='GLB',export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=93,export_force_sampling=True)
print('High Roller',len(pts),'vertices',len(polys),'faces')
