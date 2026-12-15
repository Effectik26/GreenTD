from pathlib import Path
p=Path('sculpt.py')
s=p.read_text().replace('V=[];F=[]','T=[];V=[];F=[]').replace('V,N,F,C,U,I,W,bones','V,N,T,F,C,U,I,W,bones')
s=s.replace('tangent=norm(np.gradient(p,axis=0))','''tangent=norm(np.gradient(p,axis=0))
  tangent[0]=tangent[1]
  tangent[-1]=tangent[-2]''').replace('a=norm(np.cross(tangent,ref));z=norm(np.cross(a,tangent))','''a=norm(np.cross(tangent,ref))
  for idx in np.where(np.linalg.norm(a,axis=-1)<.5)[0]:
   a[idx]=norm(np.cross(tangent[idx],[0,1,0]))
  z=norm(np.cross(a,tangent))''')
a=s.index('  normals=norm(np.cross')
b=s.index('  idx=len(V)',a)
s=s[:a]+'''  du=norm((-w[:,None]*si)[:,:,None]*z[:,None,:]+(h[:,None]*co)[:,:,None]*a[:,None,:])
  normals=norm(np.cross(du,np.gradient(ring,axis=0)))
  assert np.min(np.linalg.norm(normals,axis=-1))>.999
''' +s[b:]
s=s.replace('N.append(normals[j,i]);','N.append(normals[j,i]);T.append((*du[j,i],-1));').replace('I.append((b,parents[b],0,0))','I.append((b if weight!=1 else 0,parents[b] if weight else 0,0,0))').replace("NORMAL=add(N),","NORMAL=add(N),TANGENT=add(T,'VEC4'),")
s=s.replace(" mat=dict(emissiveTexture"," for v in views:v['target']=34962\n views[-1]['target']=34963\n mat=dict(emissiveTexture")
p.write_text(s)
