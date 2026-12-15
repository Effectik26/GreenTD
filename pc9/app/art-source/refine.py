"""Patch v0.14 GLBs in place once. Preserve all materials, UVs, indices, weights and other clips."""
import numpy as np, json, struct,sys
from pathlib import Path
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter1d
root=Path(__file__).resolve().parent.parent/'public'
def smooth(t,a,b):
 x=np.clip((t-a)/(b-a),0,1)
 return x*x*(3-2*x)
def patch(k,low=False):
 warden=k==16
 wolf=k in (3,11)
 p=root/('veyron.glb' if warden else 'vale'+str(k)+('b' if low else '')+'.glb')
 f=p.read_bytes();off=20+struct.unpack_from('<I',f,12)[0]
 g=json.loads(f[20:off]);raw=bytearray(f[off+8:])
 grounded=g['asset'].get('extras',{}).get('grounded')
 g['asset']['extras']={'grounded':True}
 A=g['accessors'];B=g['bufferViews'];nodes=g['nodes']
 def view(i):
  a=A[i];b=B[a['bufferView']]
  return np.ndarray((a['count'],dict(SCALAR=1,VEC3=3,VEC4=4,MAT4=16)[a['type']]),{5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']],raw,offset=b.get('byteOffset',0)+a.get('byteOffset',0))
 def save(extra=b''):
  for i,a in enumerate(A):
   if 'min' in a or 'max' in a:
    data=view(i)
    a.update(min=data.min(0).tolist(),max=data.max(0).tolist())
  g['buffers'][0]['byteLength']=len(raw)+len(extra)
  meta=json.dumps(g,separators=(',',':')).encode();meta+=b' '*(-len(meta)%4)
  p.write_bytes(struct.pack('<5I',0x46546c67,2,len(meta)+len(raw)+len(extra)+28,len(meta),0x4e4f534a)+meta+struct.pack('<II',len(raw)+len(extra),0x004e4942)+raw+extra)
 if grounded:return save()
 skin=g['skins'][0];joints=skin['joints'];names=[nodes[j]['name'] for j in joints]
 bind=view(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
 base=np.linalg.inv(bind)[:,:3,3]
 P=[];J=[];W=[]
 for prim in g['meshes'][0]['primitives']:
  at=prim['attributes'];xyz=view(at['POSITION']);ids=view(at['JOINTS_0']);weights=view(at['WEIGHTS_0'])
  if not warden:
   # Sculpt through the skin partitions in rest space, including the attachments on each bone.
   for j,name in enumerate(names):
    mask=ids[:,0]==j
    v=xyz[mask].copy();x,y,z=v.T;ax=np.abs(x)
    if name=='Head':
     h=1.115 if wolf else 1.655;front=.807 if wolf else .162
     eye=np.exp(-((y-h-.013)/.066)**2)*smooth(z-front,.10,.21)
     jaw=1-smooth(y,h-.23,h-.065)
     x*= ( .91 if wolf else .84 if k in (0,2,5,6,12) else .87 )*(1-.21*jaw)
     z[:]=front+(z-front)*(.80 if not wolf else 1.08)-.033*jaw
     y[:]=h+(y-h)*.95+.032*eye*(ax/.13-1)+.05*smooth(ax,.24,.48)
     # Thin the bridge of the nose; keep the jaw and teeth aligned.
     x*=1-.42*(1-smooth(ax,.072,.116))*(1-smooth(y,h+.02,h+.09))*smooth(y,h-.17,h-.085)*smooth(z-front,.155,.233)
    if name=='Spine' and not wolf:
     x*=.82+.2*smooth(y,.91,1.32);z*=.92+.08*smooth(y,.83,1.25)
    if name.startswith(('Thigh','Shin','Arm','Forearm')):
     scale=(.86 if not wolf else .82)+.16*smooth(y,1.19,1.42)
     x[:]=base[j,0]+(x-base[j,0])*scale
     z[:]=base[j,2]+(z-base[j,2])*scale
     if name.startswith('Arm') and not wolf:y+=.08*smooth(y,1.31,1.61)*smooth(ax,.36,.68)
    if name=='Pelvis' and not wolf:x*=.92
    xyz[mask]=v
   A[at['POSITION']].update(min=xyz.min(0).tolist(),max=xyz.max(0).tolist())
   # Sharper facets while retaining original tangent seams.
   inds=view(prim['indices']).reshape(-1,3)
   a,b,c=xyz[inds].transpose(1,0,2)
   summed=np.zeros_like(xyz);face=np.cross(b-a,c-a)
   for idx in inds.T:np.add.at(summed,idx,face)
   def unit(v):return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-12)
   n=view(at['NORMAL']);n[:]=unit(.44*n+.56*unit(summed))
   tangent=view(at['TANGENT'])[:,:3];tangent[:]=unit(tangent-n*(tangent*n).sum(1,keepdims=True))
  P.append(xyz);J.append(ids);W.append(weights)
 xyz=np.concatenate(P);J=np.concatenate(J);W=np.concatenate(W)
 clip=next(a for a in g['animations'] if a['name']=='death')
 sam=clip['samplers'];time=view(sam[0]['input'])[:,0]
 t=time/time[-1];frames=len(t)
 def S(a,b):return smooth(t,a,b)
 def pulse(a,b,c):return S(a,b)*(1-S(b,c))
 def quat(x=0,y=0,z=0):
  return Rotation.from_euler('xyz',np.column_stack([x+t*0,y+t*0,z+t*0])).as_quat().astype('f')
 channels={(nodes[c['target']['node']]['name'],c['target']['path']):view(sam[c['sampler']]['output']) for c in clip['channels']}
 new={}
 if not warden:
  # Shift the weight, buckle at the knees, then brace with one arm and let the head settle last.
  recoil=pulse(0,.15,.42);kneel=S(.12,.54);bow=S(.36,.82);settle=S(.72,.97)
  side=-1 if k%2 else 1
  for name in names:
   d=-1 if name.endswith('L') else 1
   a=S(.11+.04*d,.56+.04*d)
   r=quat()
   if wolf:
    if name=='Root':r=quat(.055*pulse(.12,.5,.87),0,.53*side*S(.24,.8))
    if name=='Head':r=quat(-.21*recoil+.51*bow,.22*side*settle)
    if name in ['ArmL','ArmR','ThighL','ThighR']:r=quat((-.81 if 'Arm' in name else .89)*a,0,d*.04*bow)
    if 'Shin' in name or 'Forearm' in name:r=quat((-.73 if 'Fore' in name else .78)*a)
    if name=='Pennant':r=quat(-.44*bow)
   else:
    if name=='Root':r=quat(0,0,.1*side*bow)
    if name=='Pelvis':r=quat(.36*bow,.1*side*a)
    if name=='Spine':r=quat(-.21*recoil+.35*kneel+.54*bow+.052*settle,.14*side*bow,.09*side*bow)
    if name=='Head':r=quat(-.18*recoil+.27*kneel-.42*bow+.14*settle,.42*side*bow,.14*side*settle)
    if 'Thigh' in name:r=quat(-.78*a+.06*bow,0,.14*d*a)
    if 'Shin' in name:r=quat(1.91*a-.12*bow)
    if 'Arm' in name:r=quat(.25*recoil-.42*a-.49*bow+.23*settle,0,d*(.12+.75*bow+.1*side*d*a+.19*a))
    if 'Forearm' in name:r=quat(-.2-.6*a+.24*bow,d*.78*bow,d*(.30*bow+(.55*a if k in (2,9,15,6,12) else 0)))
    if 'Wing' in name:r=quat(.31*bow,d*.39*bow,-d*.55*a)
    if name=='Mantle':r=quat(-.02*kneel-.27*bow)
    if name=='Pennant':r=quat(-1.19*a-.38*bow)
   if (name,'rotation') in channels:channels[name,'rotation'][:]=r
   elif np.abs(r[:,:3]).max()>0:new[name]=r
  channels['Root','translation'][:,2]=.24*kneel+.09*bow if not wolf else .08*bow
 else:
  channels['Mantle','rotation'][:]=quat(-.55*S(0,.14)-.27*S(.2,.51)+.50*S(.46,.76))
 # Solve support height over the complete skinned surface once, not on every rendered frame.
 parent={q:i for i,node in enumerate(nodes) for q in node.get('children',[])}
 matrices=[]
 for j,name in zip(joints,names):
  m=np.tile(np.eye(4),(frames,1,1));m[:,:3,3]=nodes[j].get('translation',[0]*3)
  rot=new.get(name,channels.get((name,'rotation')))
  if rot is not None:m[:,:3,:3]=Rotation.from_quat(rot).as_matrix()
  if parent.get(j) in joints:m=matrices[joints.index(parent[j])]@m
  matrices.append(m)
 transforms=(np.stack(matrices,axis=1)@bind)[:,:,1,:]
 ground=[]
 pieces=[]
 for j in range(len(names)):
  ii,jj=np.where((J==j)&(W>0))
  if len(ii):pieces.append((j,ii,np.column_stack((xyz[ii],np.ones(len(ii))))*W[ii,jj,None]))
 for row in transforms:
  heights=np.zeros(len(xyz))
  for j,i,piece in pieces:heights[i]+=piece@row[j]
  ground.append(-heights.min())
 floor=np.array(ground)
 lift=np.maximum(floor,gaussian_filter1d(floor,1.05))+.009
 channels['Root','translation'][:,1]=lift
 print(p.name,'support',lift[::max(1,frames//8)].round(2),'peak step',np.abs(np.diff(lift)).max().round(3))
 # Append only missing joints, sharing the existing timeline.
 extra=b''
 for name,r in new.items():
  B.append(dict(buffer=0,byteOffset=len(raw)+len(extra),byteLength=r.nbytes));extra+=r.tobytes()
  A.append(dict(bufferView=len(B)-1,componentType=5126,count=frames,type='VEC4'))
  sam.append(dict(input=sam[0]['input'],output=len(A)-1,interpolation='LINEAR'))
  clip['channels'].append(dict(sampler=len(sam)-1,target=dict(node=joints[names.index(name)],path='rotation')))
 save(extra)
for k in map(int,sys.argv[1:] or range(17)):
 patch(k)
 if k!=16:patch(k,True)
