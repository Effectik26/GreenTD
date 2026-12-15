from pathlib import Path
p=Path('sculpt.py');s=p.read_text()
s=s.replace(" metallicRoughnessTexture"," metallicRoughnessTexture")
s=s.replace("serialize(k,low,V,N,F,C,U,I,W,bones,pts,parents,wolf)\ndef serialize", """# Character-specific silhouette and heraldic carving
 if k in (4,10,13):
  for d in (-1,1):
   arm=bones.index('Arm'+('L' if d<0 else 'R'))
   for j in range(3):
    x=d*(.56+j*.092)
    tube(arm,skin,[(x,1.13+.055*j,0,.125),(x,1.46+j*.051,-.022,.219),(x,1.66+j*.078,-.089,.116)],0,6)
    tube(arm,glow,[(x,1.31+j*.082,.18,.022),(x+.033,1.454+j*.056,.21,.027),(x,1.57+j*.064,.174,.013)],3,5)
   fore=bones.index('Forearm'+('L' if d<0 else 'R'))
   shape(fore,skin,d*.819,.764,.184,.212,.256,.243,0,7)
  for j in range(3):
   shape(chest,skin,0,.98+.121*j,.228,.326-j*.041,.086,.12,0,7)
 elif k==15:
  for d in (-1,1):
   tube(head,'462135',[(0,hy-.113,hz+.342,.056),(d*.15,hy-.166,hz+.357,.071),(d*.253,hy-.117,hz+.334,.046),(d*.283,hy-.046,hz+.285,.003)],2)
   shape(head,gold,d*.311,hy-.049,hz-.038,.05,.101,.054,1)
   for j in range(6):shape(chest,gold,d*(.081+j*.051),1.136+.04*j,.419-.019*j,.048,.052,.026,1,7)
  for j in range(4):
   shape(head,'632f66' if j%2==0 else '9b3d4d',0,hy+.191+j*.05,hz-.028,.331-.032*j,.082,.281-.025*j,2,12)
  shape(head,gold,0,hy+.251,hz+.244,.093,.132,.041,1,7)
  shape(head,glow,0,hy+.263,hz+.278,.048,.08,.025,3,6)
 elif k in (9,2):
  for d in (-1,1):
   for j in range(4):
    tube(chest,boneC,[(d*.259,1.233-.069*j,.114,.035),(d*.174,1.145-.066*j,.236,.035),(d*.046,1.117-.067*j,.268,.019)],0,7)
   for j in range(3):shape(head,boneC,d*(.02+.04*j),hy-.206,hz+.32,.018,.044,.018,0,6)
   if k==9:
    for j in range(3):
     thorn(head,gold,(d*(.051+.081*j),hy+.177,hz+.175-j*.048),(d*(.089+.107*j),hy+.606-.072*j,hz+.078-j*.049),.069)
    tube(chest,trim,[(d*.28,.172,-.331,.044),(d*.231,.496,-.186,.138),(d*.15,1.077,-.18,.116)],2)
 elif k in (0,7):
  for d in [-1,1]:
   shape(head,gold,d*.366,hy+.04,hz-.086,.042,.083,.035,1)
   if k==7:
    thorn(head,boneC,(d*.146,hy-.202,hz+.236),(d*.347,hy+.116,hz+.402),.076,0)
    for j in range(4):thorn(head,trim,(d*.173,hy+.14,hz-.07),(d*(.28+j*.041),hy+.433-.093*j,hz-.419),.062,2)
 elif k==6:
  for j in range(7):
   a=j*2*pi/7
   tube(hip,'317588',[(.34*cos(a),.04+.073*(j%3),.29*sin(a)-.22,.008),(.3*cos(a),.36,.3*sin(a),.142),(.25*cos(a),.754,.17*sin(a),.122)],2,8)
  shape(head,'365488',0,hy+.013,hz-.073,.339,.353,.271,2,13,-.091)
 elif wolf:
  shape(chest,skin,0,.689,-.025,.256,.272,.701,0,14)
  for j in range(5):thorn(chest,metal,(0,.98,.496-.164*j),(0,1.364-.071*j,.152-.17*j),.128)
 elif k in (1,5,8,12,14):
  for d in [-1,1]:
   if k==1:thorn(head,boneC,(d*.161,hy-.173,hz+.301),(d*.224,hy+.043,hz+.405),.055,0)
   for j in range(3):thorn(chest,trim,(d*.15,1.32,-.206),(d*(.243+.065*j),1.51+.045*j,-.42),.112,2)
 serialize(k,low,V,N,F,C,U,I,W,bones,pts,parents,wolf)
def serialize""")
s=s.replace('return [pack(np.concatenate(z)) for z in [tone,orm,bump]]','return [pack(np.concatenate(z)) for z in [tone,orm,bump]] + [pack(np.repeat(np.array([0.,0.,0.,1.]),256)[:,None,None]*np.ones((1,8,3)))]').replace("mat=dict(pbr","mat=dict(emissiveTexture=dict(index=3),emissiveFactor=rgb(glowColors[k]).tolist(),pbr").replace("for i in range(3)],animations","for i in range(4)],animations")
s=s.replace("tex=texture()","tex=texture()\nglowColors='ffe858 ff8721 56fff2 ff431f 53dafe ffe56d 31ffdc cefe17 ff6723 3ef8ff ff6714 e75cff a4f8ff 97fe55 ff335f ffbf42'.split()")
p.write_text(s)

