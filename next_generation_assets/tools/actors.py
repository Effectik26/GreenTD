"""Anatomy passes, hand-authored mantle shapes and masked regalia on the GreenTD rigs."""
from pathlib import Path
import bpy,sys,hashlib,bmesh
folder=Path(__file__).resolve().parent
sys.path.insert(0,str(folder))
exec(compile((folder/'forge.py').read_text(),str(folder/'forge.py'),'exec'))
exec(compile((folder/'tower.py').read_text(),str(folder/'tower.py'),'exec'))
from pack import encode
def weight(b):
 global active
 if b not in slots:slots[b]=part(b)
 active=slots[b];select(active)
def paired(path,r,c,sides=6):
 for s in [-1,1]:strand([(s*x,y,z)for x,y,z in path],r,c,sides)
def brow(z,y,w,c,eye):
 for s in [-1,1]:
  strand([(0,y-.034,z),(.56*s*w,y,z+.037),(s*w,y+.096,z+.113)],[.031,.047,.009],c,5)
  gem((.46*s*w,y-.017,z-.034),.029,.113,eye,rot(s*1.229,'Y'),5)
def horns(z,y,w,h,c,curve):
 for s in [-1,1]:
  pts=[(s*w*xx,y+dy*h,z+zz*h) for xx,dy,zz in curve]
  strand(pts,[w*.39,w*.31,w*.214,w*.117,.005],[GOLD,c,c,c],7)
def feathers(x,y,z,count,scale,c,up=1):
 for s in [-1,1]:
  for j in range(count):
   t=j/(count-1)
   v=[(s*(x+scale*u),y+scale*r,z+scale*h*up) for u,r,h in [(.01,.015,0),(.27,.045,.28-.2*t),(.61,.114,.452-.423*t),(.77+.25*(1-t),.176,.865-1.04*t)]]
   strand(v,[.073*scale,.124*scale,.078*scale,.003],[GOLD,c if j%2==0 else STEEL,c],4,pi/4)
def plateArm(boss,c,k,h):
 for s in [-1,1]:
  name='ArmL' if s<0 else 'ArmR'
  weight(name)
  x=abs(arm.data.bones[name].head_local.x)+.087
  for j in range(3 if boss else 2):
   p=(s*(x+.037*j),-.029,1.401-.079*j)
   m=rot(s*(.294+.081*j),'Y')
   r=.295-.021*j if boss else .237-.023*j
   turn([(-.047,r),(.003,r*1.05),(.096,r*.855),(.144,r*.363)],[GOLD if j%2==0 else COPPER,c,c],7,p,m)
  for j in range(h):
   strand([(s*(x+.062*j),-.061,1.461),(s*(x+.145+j*.066),-.04,1.65-j*.065),(s*(x+.211+.083*j),.014,1.831-.094*j)],[.069,.044,.004],[GOLD,k],6)
def hound(n):
 weight('Head')
 brow(1.236,-1.064,.261,GOLD if n else STEEL,SUN if n==2 else CYAN)
 for s in [-1,1]:
  strand([(s*.118,-1.21,1.086),(s*.197,-1.069,1.092),(s*.344,-.832,1.204),(s*.337,-.669,1.363)],[.019,.074,.081,.006],GOLD if n==2 else STEEL)
  strand([(s*.106,-1.205,1.024),(s*.117,-1.228,.907),(s*.093,-1.256,.786)],[.042,.031,.004],MARBLE,6)
 if n==1:
  horns(1.298,-.83,.28,.58,BLACK,[(.64,0,0),(1.1,.07,.16),(1.44,.33,.53),(1.37,.66,.836),(1.119,.868,1)])
  gem((0,-1.019,1.307),.097,.322,VIOLET,rot(.74,'X'))
 if n==2:
  # Royal diadem, brows and articulated cheek guards.
  for j in range(4):
   turn([(1.278+j*.063,.36-j*.028),(1.344+j*.063,.342-j*.028)],BLUE if j%2 else GOLD,12,(0,-.806,0))
  for a in angles(9):
   gem(polar(a,.216,1.51)+V((0,-.779,0)),.081,.412 if cos(a)>.9 else .259,GOLD,rot(a)@rot(.383,'X'))
  kite(0,1.184,1.398,.176,.318,GOLD)
  kite(0,1.211,1.398,.106,.22,CYAN)
  for s in [-1,1]:
   strand([(s*.217,-1.03,1.245),(s*.259,-1.091,1.103),(s*.165,-1.154,.898)],[.072,.079,.008],GOLD)
   gem((s*.12,-1.119,1.196),.042,.158,CYAN,rot(s*1.18,'Y'))
  hoop((0,-.695,1.576),.419,.046,GOLD,rot(pi/2,'X'))
  for s in [-1,1]:
   for j in range(6):
    strand([(s*.252,-.784,1.309),(s*.453,-.689,1.111-j*.046),(s*.539,-.632,.63+.075*j)],[.109,.092,.021],GOLD if j%2 else BLUE)
 weight('Spine')
 for j in range(4+n):
  y=-.57+.211*j
  for s in [-1,1]:
   strand([(0,y,1.24),(s*.217,y+.054,1.204),(s*.342,y+.135,1.045),(s*.389,y+.193,.805)],[.066,.104,.085,.004],[GOLD,BLUE if n==2 else STEEL,GOLD if n==2 else BLACK],5)
 if n==2:
  for j in range(2):feathers(.206,-.27+j*.22,1.193,8,1.035-.127*j,GOLD if not j else BLUE)
  for s in [-1,1]:
   for j in range(6):
    a=pi/2*s
    badge(a,.346,.976+.064*sin(j),BLUE,SUN,.113) if j==0 else None
    strand([(s*.192,-.456+j*.176,1.184),(s*.397,-.481+j*.176,.939),(s*.437,-.436+j*.176,.613)],[.073,.091,.007],[GOLD,BLUE if j%2 else GOLD])
   for j in range(4):
    strand([(s*.171,-.403,1.268),(s*.409,-.466,1.418),(s*(.675+j*.118),-.491,1.906-j*.138)],[.091,.069,.002],[BLUE,GOLD])
  badge(0,.855,.851,BLUE,CYAN,.157)
  for s in [-1,1]:
   for j in range(3):
    hoop((s*.269,j*.3-.334,1.21),.116,.043,GOLD,rot(pi/2,'Y'),10)
 elif n==1:
  for s in [-1,1]:
   for j in range(5):
    strand([(s*.172,-.333+j*.163,1.153),(s*.352,-.293+j*.163,.986),(s*.43,-.139+j*.163,.655)],[.091,.086,.005],[STEEL,BLACK])
    gem((s*.38,-.249+j*.163,.954),.044,.145,VIOLET)
  for j in range(6):
   strand([(0,-.514+j*.156,1.159),(0,-.419+j*.156,1.424),(0,-.257+j*.156,1.568-j*.051)],[.123,.079,.006],[STEEL,VIOLET])
def hero(code):
 if code in ('E3','B2','B7'):return hound({'E3':0,'B2':1,'B7':2}[code])
 if code=='House':
  weight('Body')
  for j in range(17):
   t=j/8-1;x=.576*t;y=-.714+.341*t*t;z=1.078+.373*t*t
   hoop((x,y,z),.061,.023,GOLD,rot(1.58 if j%2 else .895,'X'),9)
   if j%4==0:gem((x,y-.01,z-.075),.053,.152,SOUL if j==8 else GOLD)
  badge(0,.737,1.045,RED,SOUL,.145)
  weight('Head')
  turn([(1.958,.308),(2.015,.321),(2.15,.223),(2.217,.125)],[GOLD,RED,RED],12,(0,-.259,0))
  rim(2.014,.321,.052,GOLD,12,(0,-.259,0))
  for j in range(3):
   strand([(.117,-.194,2.118),(.351,-.173,2.245),(.544,-.102,2.331-j*.113),(.667,-.041,2.406-j*.189)],[.028,.076,.059,.005],SOUL if j==1 else BLUE)
  for i in [-1,1]:hoop((i*.476,-.361,1.653),.117,.032,GOLD,rot(pi/2,'X'),12)
  return
 if code=='B6':
  weight('Chest')
  for j in range(2):
   feathers(1.12,.21+j*.22,3.859,8,1.498-j*.347,BLUE if j else GOLD,1 if not j else -1)
  badge(0,1.105,3.262,BLACK,CYAN,.39)
  weight('Crown')
  for j in range(2):hoop((0,.31,4.695),1.146+j*.159,.066,GOLD if j==0 else CYAN,rot(pi/2,'X'),32)
  for a in angles(12):
   p=V((0,.31,4.695))+rot(a,'Y')@V((0,0,1.216))
   gem(p,.124,.511,GOLD,rot(a,'Y'))
   gem(p+V((0,-.073,0)),.089,.383,CYAN,rot(a,'Y'))
  return
 boss=code.startswith('B')
 k={'E0':BLUE,'E0G':RED,'E1':RED,'E2':BLACK,'E4':STONE,'E5':BLUE,'E6':BLACK,'E7':LEAF,'E8':COPPER,'B0':RED,'B1':BLACK,'B3':BLUE,'B4':LEAF,'B5':BLACK}[code]
 fx={'E0':CYAN,'E0G':SUN,'E1':FIRE,'E2':SOUL,'E4':CYAN,'E5':SUN,'E6':SOUL,'E7':SUN,'E8':FIRE,'B0':FIRE,'B1':FIRE,'B3':CYAN,'B4':SOUL,'B5':VIOLET}[code]
 weight('Head')
 if code in ['E0','E0G']:
  for s in [-1,1]:
   strand([(s*.154,-.14,1.68),(s*.33,-.102,1.817),(s*.523,.016,1.968)],[.089,.066,.005],LEAF,5)
   hoop((s*.333,-.125,1.794),.066,.016,GOLD,rot(pi/2,'X'),8)
  brow(1.746,-.433,.225,COPPER,fx)
  if code=='E0G':
   weight('Spine')
   turn([(.716,.078),(.817,.321),(1.073,.391),(1.324,.285),(1.418,.17),(1.557,.286)],[COPPER,WOOD,WOOD,GOLD,WOOD],10,(0,.357,0))
   hoop((0,.357,1.39),.213,.046,GOLD, n=10)
   for a in angles(6):
    strand([V((0,.357,z))+polar(a,r,0) for z,r in [(.766,.232),(1.078,.386),(1.393,.203)]],.018,COPPER,4)
   for j in range(11):
    rim(0,.09,.032,SUN if j%4==0 else GOLD,8,V((0,.357,1.576))+polar(j*2.39,.192*(j%4)/3,.106*j/11),rot(j)@rot(.44,'Y'))
   for s in [-1,1]:
    strand([(s*.293,.304,1.328),(s*.272,-.143,1.42),(s*.179,-.326,1.193)],[.045,.045,.034],GOLD)
    gem((s*.253,-.332,1.391),.087,.195,SUN)
 elif code in ['E1','B0']:
  horns(1.806,-.193,.263,.496 if boss else .337,MARBLE,[(.69,0,0),(1.39,.031,.16),(1.581,.04,.48),(1.398,0,.778),(1.166,-.31,1)])
  for s in [-1,1]:strand([(s*.138,-.389,1.458),(s*.194,-.498,1.571),(s*.176,-.547,1.699)],[.06,.037,.005],MARBLE)
  if boss:
   hoop((0,.088,1.903),.449,.054,GOLD,rot(pi/2,'X'))
   for a in angles(9):gem(polar(a,.301,2.11),.081,.556,FIRE if abs(a)<.4 else GOLD,rot(a)@rot(.376,'X'))
 elif code in ['E4','B1']:
  for a in angles(7):gem(polar(a,.293,1.884)+V((0,-.111,0)),.132,.531 if boss else .292,fx if cos(a)<0 else STEEL,rot(a)@rot(.463,'X'))
  brow(1.748,-.453,.235,STEEL,fx)
 elif code in ['E2','E6']:
  for s in [-1,1]:
   for j in range(3):
    strand([(s*.138,-.208,1.726),(s*.286,-.182,1.836),(s*(.38+j*.033),-.085,2.19-j*.14)],[.052,.068,.004],MARBLE if code=='E2' else BLUE)
  if code=='E6':
   for j in range(2):hoop((0,.096,1.841),.424+j*.093,.035,SOUL if j else GOLD,rot(1.5,'X'))
 elif code in ('E5','B3'):
  feathers(.111,-.175,1.784,4,.414 if boss else .294,MARBLE)
  gem((0,-.432,1.876),.074,.323,fx)
  if boss:
   for j in [-1,1]:
    hoop((0,.214,1.876),.587,.037,GOLD,rot(j*.73,'Y')@rot(1.32,'X'))
 elif code in ['E7','B4']:
  for s in [-1,1]:
   for j in range(4 if boss else 2):
    strand([(s*.139,-.084,1.865),(s*(.278+j*.079),-.036,2.035),(s*(.186+j*.165),.089,2.403-j*.081)],[.083,.063,.005],WOOD if boss else MARBLE)
    gem((s*(.241+j*.101),.007,2.23-j*.044),.051,.204,LEAF,rot(s*.77,'Y'))
  if not boss:paired([(.133,-.396,1.463),(.259,-.539,1.572),(.298,-.53,1.793)],[.061,.05,.004],MARBLE)
 else:
  horns(1.805,-.122,.28,.664 if boss else .422,BLACK,[(.581,0,0),(1.27,.113,.102),(1.624,.32,.52),(1.319,.391,.803),(.853,.275,1)])
  if boss:
   for a in angles(6):gem(polar(a,.357,2.19),.083,.405,VIOLET,rot(a)@rot(.664,'X'))
 weight('Spine')
 if code not in ['E3','E5','E0','E0G']:badge(0,.386,1.21,k,fx,.172 if boss else .124)
 if boss:
  for j in [-1,1]:
   for i in range(4):
    strand([(j*.124,.136,1.414),(j*(.35+i*.067),.354,1.604),(j*(.663+i*.086),.475,2.338-i*.193)],[.12,.126,.005],[k,fx if i%2 else GOLD],7)
  if code=='B5':hoop((0,.342,1.639),.987,.052,GOLD,rot(1.54,'X'),22)
 if code in ('E1','E4','E8','B0','B1','B4','B5'):plateArm(boss,k,fx,3 if boss else 1)
 if code in ['E5','B3','E8','B5']:
  weight('Spine');feathers(.217,.178,1.295,5,.983 if boss else .726,MARBLE if code in ['E5','B3'] else RED)
 if code in ['E0','E0G','E2','E7']:
  weight('ForearmL')
  x=arm.data.bones['ForearmL'].head_local.x
  badge(0,.39,.854,k,fx,.177)
  vs=meshes[active][0]
  for i,(u,v,z) in enumerate(vs):vs[i]=(u+x,v,z)
 if code=='E5':
  weight('Head')
  strand([(0,-.37,1.7),(0,-.512,1.623),(0,-.553,1.511)],[.099,.077,.004],GOLD,5)
 if code in ['E6','B1','B4']:
  weight('Pelvis')
  for a in angles(8):
   blade(a,[(.106,.433,.006,.005),(.35,.377,.051),(.722,.263,.071),(.882,.252,.043)],fx if code=='E6' and cos(a)>.31 else k,.091)
def sculpt(obj,code):
 # Proportional editing of the imported rest mesh around rig landmarks.
 import math
 wolf=code in ['E3','B2','B7']
 shoulder={'E0':.92,'E0G':.91,'E1':1.17,'E2':.88,'E4':1.15,'E5':.91,'E6':.88,'E7':1.09,'E8':1.1,'B0':1.18,'B1':1.23,'B3':.95,'B4':1.14,'B5':1.11,'B6':1.064,'House':1.061}.get(code,1)
 for v in obj.data.vertices:
  x,y,z=v.co
  if wolf:
   stretch={'E3':1.04,'B2':1.136,'B7':1.21}[code]
   v.co.x*=1+(stretch-1)*math.exp(-((y+.31)/.7)**2)
   v.co.z+=.091*math.exp(-((y+.34)/.371)**2)*max(z-.66,0)
   if code=='B7' and y<-.991:v.co.y=-.991+(y+.991)*.84
  else:
   q=2.91 if code=='B6' else 1
   fall=math.exp(-((z/q-1.318)/.231)**2)
   v.co.x*=1+(shoulder-1)*fall
   v.co.y*=1+.34*(shoulder-1)*fall
   if code in ('E0','E0G','E7','B0','E1') and z>1.41 and y<-.29:
    v.co.y-=.048*math.exp(-((z-1.559)/.088)**2)*math.exp(-(x/.155)**2)
   if code in ('E6','B3'):v.co.z+=max(0,z-.682)*.038
 obj.data.update()
def simplify(obj,target):
 bpy.ops.object.select_all(action='DESELECT')
 obj.select_set(True);bpy.context.view_layer.objects.active=obj
 mesh=obj.data
 if mesh.has_custom_normals:bpy.ops.mesh.customdata_custom_splitnormals_clear()
 m=bmesh.new();m.from_mesh(mesh)
 bmesh.ops.remove_doubles(m,verts=m.verts[:],dist=.000015)
 m.to_mesh(mesh);m.free();mesh.update();mesh.calc_loop_triangles()
 total=len(mesh.loop_triangles)
 if total>target:
  mod=obj.modifiers.new('Silhouette','DECIMATE');mod.ratio=target/total;mod.use_collapse_triangulate=True
  bpy.ops.object.modifier_move_to_index(modifier=mod.name,index=0)
  bpy.ops.object.modifier_apply(modifier=mod.name)
def emit(path):
 bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_tangents=True,export_image_format='AUTO',export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_frame_range=False,export_anim_slide_to_zero=True,export_optimize_animation_size=True)
 encode(path,path,True)
def main(code):
 global slots,arm,root,collection,meshes,origins,tag,mat
 tag=code;blank()
 category='characters' if code=='House' else 'bosses' if code[0]=='B' else 'enemies'
 beast=category=='enemies'
 source={'House':'valefortune','B6':'veyron','B7':'vale3','E0G':'vale0'}.get(code)
 if not source:source='vale'+str(int(code[1])+(0 if beast else 9))
 bpy.ops.import_scene.gltf(filepath=str(Path(os.environ['G'])/(source+'.glb')))
 obj=max((o for o in sc.objects if o.type=='MESH'),key=lambda m:len(m.data.vertices))
 obj.name=code+'_Body';arm=obj.parent
 for im in bpy.data.images:
  if not im.packed_file:continue
  b=im.packed_file.data;file=ROOT/'textures'/(hashlib.sha256(b).hexdigest()[:16]+('.png' if b[:4]==b'\x89PNG' else '.jpg'))
  if not file.exists():file.write_bytes(b)
  im.name=file.stem;im.filepath=str(file);im.unpack(method='REMOVE');im.filepath=str(file)
 material();slots={};meshes={};origins={arm:V((0,0,0))};root=arm;collection=sc.collection
 arm.animation_data.action=None
 for layer in arm.animation_data.nla_tracks:
  layer.mute=layer.name!='idle'
  if layer.name=='death' and code!='B6':
   layer.strips[0].scale=1.54 if beast else 2.02
 sc.frame_set(1)
 sculpt(obj,code)
 hero(code);finish()
 bpy.ops.object.select_all(action='DESELECT')
 for bone,p in slots.items():
  p.vertex_groups.new(name=bone).add(list(range(len(p.data.vertices))),1,'REPLACE')
  p.select_set(True)
 bpy.context.view_layer.objects.active=active
 if len(slots)>1:bpy.ops.object.join()
 bm=bmesh.new();bm.from_mesh(active.data);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(active.data);bm.free();active.data.update()
 active.name=code+'_Regalia';mod=active.modifiers.new('Rig','ARMATURE');mod.object=arm
 dst=ROOT/category;dst.mkdir(exist_ok=True)
 target=6300 if beast and code!='E8' else 10700 if beast else 25600 if code=='B6' else 41400 if code=='House' else 17200
 simplify(obj,target)
 def choose():
  bpy.ops.object.select_all(action='DESELECT')
  for o in [arm,obj,active]:o.select_set(True)
  bpy.context.view_layer.objects.active=arm
  sc.frame_set(1);bpy.context.view_layer.update()
 choose();sc.frame_end=max(int(t.strips[0].frame_end+.999) for t in arm.animation_data.nla_tracks)
 bpy.ops.wm.save_as_mainfile(filepath=str(dst/(code+'.blend')),compress=True,relative_remap=True)
 emit(dst/(code+'.glb'))
 if beast:
  simplify(obj,2780);simplify(active,701);choose()
  emit(dst/(code+'_LOD.glb'))
for code in sys.argv[sys.argv.index('--')+1:]:main(code)
