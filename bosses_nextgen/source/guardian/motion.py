# Check support and the boundaries between the overlapping rigid pieces.
for clip,duration in durations.items():
 low={n:(9,0) for n in pivots}
 for frame in range(0,duration+1,2):
  mats=pose_move(clip,frame/duration)
  for n in pivots:
   if n.startswith(('Trunk','Crown','Bough')):continue
   low[n]=min(low[n],(min((mats[n]@verts[j]).z for j in groups[n]),frame))
 print(clip,[(n,round(p[0],3),p[1]) for n,p in low.items() if p[0]<-.001 or n=='Fist.L'])
for c,t in [('death',.99),('attack',.57),('walk',0),('spawn',0)]:
 m=pose_move(c,t)
 k='Shin.L';j=min(groups[k],key=lambda j:(m[k]@verts[j]).z)
 print(c,'low',verts[j],m[k]@verts[j],'knee',m[k]@pivots[k][0],'fist',m['Fist.L']@pivots['Fist.L'][0])
