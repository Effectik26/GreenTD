from pathlib import Path
p=Path('art-source/sculpt.py')
s=p.read_text().replace(' serialize(k,low,V,N,T,F,C,U,I,W,bones,pts,parents,wolf)\n',Path('../atelier14.txt').read_text()+' serialize(k,low,V,N,T,F,C,U,I,W,bones,pts,parents,wolf)\n')
s=s.replace('[:256,:256]/256','[:384,:384]/384').replace('1.]),256)','1.]),384)').replace('noise=a*.026','noise=a*.034')
s=s.replace('  h=noise*.042+emboss*.008','''  # Woven twill, hammered pits, chased gold and irregular scratches.
  weave=np.sin(x*2*pi*97)*np.cos(y*2*pi*107)
  etch=np.exp(-((np.abs(np.sin(x*pi*14))-.64-.25*np.cos(y*pi*18))*16)**2)
  scratches=np.exp(-((np.sin((x+.22*y+.004*np.sin(y*17))*130))*23)**2)*(a>-.7)
  emboss+=.29*etch*(j==1)+.154*weave*(j==2)-.57*scratches*(j==1)
  h=noise*.061+emboss*.014''')
s=s.replace("('fly',.83)","('fly',.83),('hit',.355)").replace('time=np.linspace(0,1,13)','time=np.linspace(0,1,19 if low else 29)')
s=s.replace('    poses.append((x,y,z))','''    # Distinct movement signatures and phase lag at each joint.
    recoil=sin(pi*f)**2 if mood=='hit' else 0
    if name=='Pennant':
     x=.13*sin(a-.66)-.27*move-.18*cast-.1*recoil
     y=.2*sin(a-.41)*(1+move)
     z=.104*wave
    if name=='Mantle':x=-.109-.229*move-.087*sin(a-.41)-.17*cast;y=.092*v
    if name=='Head':x+=-.37*recoil+.091*dead;y+=.18*recoil+.063*sin(a+.87*k)
    if name=='Spine':
     z=.11*recoil+.075*move*wave
     x+=-.267*recoil+(.117*move if k in (4,10,13,15) else 0)
     y+=.114*move*sin(a+.8)
    if name.startswith('Arm'):
     x+=.28*recoil-.16*hit*d
     if wolf:x=d*.741*v*move-.88*hit+.12*wave
    if name.startswith('Forearm') and wolf:x=.14+.67*move*max(0,-d*wave)
    if name.startswith('Thigh') and wolf:x=d*.849*v*move
    if name.startswith('Wing'):
     z=d*(.648*v+.153*sin(a*2-.64)+.129+.237*cast+.23*recoil)
     x=.162*sin(a-.65)-.29*dead
    poses.append((x,y,z))''')
p.write_text(s)
