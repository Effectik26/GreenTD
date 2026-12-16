import sys,os,struct,json,math,copy
from pathlib import Path
# Run with the preview library path as argument to reproduce the standalone GLB.
A=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(A/'tools'))
from pack import encode
dest=Path(__file__).resolve().parents[1]/'app/public/valefortune.glb'
encode(A/'characters/House.glb',dest,False)
raw=dest.read_bytes()
n=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+n]);data=bytearray(raw[28+n:])
def accessor(values,kind):
 idx=len(g['accessors'])
 a=dict(bufferView=len(g['bufferViews']),componentType=5126,count=len(values),type=kind)
 if kind=='SCALAR':a.update(min=[0],max=[values[-1]])
 b=b''.join(struct.pack('<4f',*v) if kind=='VEC4' else struct.pack('<f',v) for v in values)
 g['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(b)))
 data.extend(b)
 g['accessors'].append(a)
 return idx
# Local joint rotations. The bind pose uses +Z up and -Y forward, in skeleton space.
def rotation(x,y,z):
 a,b,c=[math.sin(j/2) for j in (x,y,z)]
 d,e,f=[math.cos(j/2) for j in (x,y,z)]
 return (a*e*f-d*b*c,d*b*f+a*e*c,d*e*c-a*b*f,d*e*f+a*b*c)
for name,duration in [('greet',.9),('win',1.1),('jackpot',1.8)]:
 length=round(duration*30)
 times=accessor([duration*i/length for i in range(length+1)],'SCALAR')
 clip=copy.deepcopy(next(a for a in g['animations'] if a['name']=='idle'))
 clip['name']=name
 for channel in clip['channels']:
  target=channel['target'];joint=g['nodes'][target['node']]['name']
  if joint=='Mantle' or target['path']!='rotation':continue
  keys=[]
  for j in range(length+1):
   t=j/length
   def pulse(delay,width):
    return math.sin(math.pi*max(0,min(1,(t-delay)/width)))**2
   p=pulse(0,1);nod=pulse(.06,.53);wave=pulse(.12,.81)
   sign=-1 if joint.endswith('L') else 1
   hand=joint.startswith('Hand')
   if name=='greet':
    angles=(.24*nod,0,-.16*p) if joint=='Head' else (.085*p,0,.04*p) if joint=='Body' else ((-.22*wave,sign*.09*p,.19*wave) if hand else (-.31*p,sign*.08*p,0)) if sign==1 else (0,0,0)
   elif name=='win':
    angles=(.17*nod,.065*p,.19*wave) if joint=='Head' else (.105*nod,0,.11*p) if joint=='Body' else (-.26*wave,sign*.18*p,sign*.12*wave) if hand else (-p*(.55 if sign<0 else .14),sign*.14*wave,0)
   else:
    lift=pulse(.09,.89)
    angles=(.18*pulse(0,.28)-.21*lift,.09*wave,0) if joint=='Head' else (.1*nod-.13*wave,0,.045*math.sin(t*math.tau)*p) if joint=='Body' else (-.36*lift,sign*.22*lift,sign*.25*math.sin(t*math.tau*2)*lift) if hand else (-.91*lift,-sign*.35*lift,0)
   keys.append(rotation(*angles))
  clip['samplers'][channel['sampler']]=dict(input=times,output=accessor(keys,'VEC4'),interpolation='LINEAR')
 # Keep constant translations, scales and root at their bind values.
 clip['channels']=[c for c in clip['channels'] if c['target']['path']=='rotation' and c['target']['node']!=6]
 clip['samplers']=[clip['samplers'][c['sampler']] for c in clip['channels']]
 for i,c in enumerate(clip['channels']):c['sampler']=i
 g['animations'].append(clip)
g['buffers'][0]['byteLength']=len(data)
d=json.dumps(g,separators=(',',':')).encode();d+=b' '*(-len(d)%4)
dest.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(data)+len(d)+28,len(d),b'JSON')+d+struct.pack('<I4s',len(data),b'BIN\0')+data)
