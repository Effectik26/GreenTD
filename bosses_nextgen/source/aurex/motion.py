durations=dict(idle=108,walk=49,attack=33,hit=21,spawn=68,death=79,aura=88)
def pose_move(clip,t):
 u=2*pi*t
 def pulse(which,a,b,c,d):return (gate(t,a,b)-gate(t,c,d)) if clip==which else 0
 walk=int(clip=='walk')
 drop=gate(t,.22,.821) if clip=='death' else 1-gate(t,.046,.718) if clip=='spawn' else 0
 slump=gate(drop,.29,.963)
 breath=sin(u)*(1-drop)
 lean=walk*sin(2*u)
 step=walk*cos(u)
 wind=pulse('attack',0,.33,.331,.559)
 bite=pulse('attack',.321,.56,.628,1)
 roar=pulse('aura',.056,.339,.692,.983)+pulse('spawn',.364,.707,.81,1)
 recoil=pulse('hit',0,.21,.308,1)+pulse('death',0,.151,.182,.456)
 mats={}
 def put(name,rot,d=(0,0,0)):
  v,par=pivots[name];p=mats[par]@v if par else v
  mats[name]=Matrix.Translation(p+V(d))@rot@Matrix.Translation(-v)
 pitch=1.42*breath+1.74*lean-6*wind+11*bite-6*recoil-5*roar+4*slump
 rot=xyz(pitch,2.177*step+4*slump+4*recoil,-3.6*step-5*wind+5*bite)
 put('Withers',rot,(.075*step+.079*drop,.137*wind-.378*bite+.145*recoil-.102*slump,.039*breath-.118-.047*lean-.121*bite-.051*recoil-.746*drop+.074*roar))
 put('Haunch',xyz(.86*breath,-3*step,-2.8*lean+3.7*step))
 put('Head',xyz(1.38*breath-16*wind+12*bite-12*recoil+8*slump-17*roar,2*breath+8*recoil+14*slump,4.3*breath+9*wind-8*bite+18*slump),(0,-.273*bite,.063*wind+.08*roar+.051*slump))
 put('Jaw',mats['Head'].to_quaternion().to_matrix().to_4x4()@xyz(-5+3*breath+13*wind-17*bite+12*roar-6*slump))
 put('Nimbus',rot@xyz(2*breath+14*slump,5*breath+45*roar+15*drop,0),(0,0,.042*sin(2*u)+.192*roar))
 for side in [-1,1]:
  put('Wing'+tag(side),xyz(-4*breath-10*wind+9*bite-17*slump+11*roar,side*(3.2*breath-6*wind+9*bite-12*roar+6*recoil+14*slump),side*(3.2*breath+4*wind-5*bite+20*slump-11*roar)))
  for fore in [True,False]:
   k=('Fore' if fore else 'Hind')+tag(side)
   h=pivots[k][0];j=pivots['Knee'+k][0];a=pivots['Paw'+k][0]
   hip=mats[pivots[k][1]]@h
   phase=(t+(.5 if side==1 else 0)+(.17 if fore else 0))%1
   stride=.46
   if phase<.629:offset=stride*(2*phase/.629-1);lift=0
   else:
    r=(phase-.629)/.371
    offset=stride*cos(pi*r);lift=.273*sin(pi*r)**2
   dy=a.y+walk*offset+(-1.156 if fore else .787)*drop-hip.y
   dz=hip.z-a.z-lift*walk
   l1=(j-h).length;l2=(a-j).length
   dist=max(abs(l1-l2)+.01,min(l1+l2-.001,math.hypot(dy,dz)))
   sign=1 if fore else -1
   alpha=atan2(dy,dz)
   upstream=alpha+sign*math.acos((dist*dist+l1*l1-l2*l2)/(2*l1*dist))
   distal=alpha-sign*math.acos((dist*dist+l2*l2-l1*l1)/(2*l2*dist))
   put(k,xyz(math.degrees(upstream-atan2(j.y-h.y,h.z-j.z))))
   put('Knee'+k,xyz(math.degrees(distal-atan2(a.y-j.y,j.z-a.z))))
   put('Paw'+k,xyz(-lift*walk*22,0,side*(6+11*drop)))
 for j in range(5):
  put('Tail'+str(j),xyz(5*sin(u-.68*j)+3*step+9*roar+2.4*drop,0,14*sin(u-.52*j)+9*wind-9*bite+5*recoil+3*slump))
 return mats
probe={name:[verts[j] for j in ids] for name,ids in groups.items()}
levels={}
def support(mats,t,clip):
 # Floor contact from the actual sole points. Also check the jaw, wing tips and tail.
 def bottom(name):
  x,y,z,h=mats[name][2]
  return min(x*a+y*b+z*c+h for a,b,c in probe[name])
 feet=min(bottom(n) for n in probe if n.startswith('Paw'))
 if clip=='death' and t==1:print('low',sorted((round(bottom(n),3),n)for n in probe)[:14])
 low=min(bottom(n) for n in probe if not n.startswith('Paw'))
 diff=.007-min(feet,low)
 levels.setdefault(clip,[]).append((feet,low))
 if t==1:
  print('contact',clip,tuple((round(min(v),3),round(max(v),3))for v in zip(*levels[clip])))
 off=Matrix.Translation((0,0,diff))
 return {k:off@v for k,v in mats.items()}
