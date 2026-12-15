from pathlib import Path
p=Path('public/eclipse.mjs');s=p.read_text()
def sub(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
sub('let salt=','let salt=')
sub('model.updateMatrixWorld(true)','''model.updateMatrixWorld(true)
 // Refresh the bone texture when a paused seek also toggles the shadow pass.
 if(paused)model.traverse(o=>{if(o.skeleton)skeletons.add(o.skeleton)})
 if(paused)for(const skeleton of skeletons)skeleton.update()''')
sub('const parts={},luminous=[]','const skeletons=new Set(),parts={},luminous=[]')
sub('if(o.isBone)parts[o.name]=o','if(o.isBone)parts[o.name]=o; if(o.skeleton)skeletons.add(o.skeleton)')
sub('if(paused)model.traverse(o=>{if(o.skeleton)skeletons.add(o.skeleton)})\n if(paused)for','for')
sub('0x20354c,.041','0x0c1927,.040')
sub('0x243c52','0x0a1624')
sub("0x59667a,.21,.57","0x263446,.48,.73")
sub('const stone=lit(0x3b4759,.5,.73),gilt=lit(0xc38c54,.89,.46),ink=lit(0x121828,.52,.74)', '''const stone=lit(0x243143,.56,.78,{map:rock.map,normalMap:rock.normalMap}),gilt=lit(0x947347,.89,.56),ink=lit(0x101828,.52,.74,{map:rock.map,normalMap:rock.normalMap})
 const banner=lit(0x570d22,.21,.94,{map:rock.map}),glass=new T.MeshBasicMaterial({color:0x448fb5})
 const haloMat=energy(0x208caf,blob)''')
sub('part(cyl,stone,0,5,0,.615,11,.615)','''part(cyl,stone,0,5,0,.615,11,.615)
 for(let q=-2;q<=2;q++){
 part(cyl,ink,q*.134,3.5,-.749,.084,5.8,.094)
 part(tip,gilt,q*.134,6.73,-.749,.104,.77,.094)
 }
 for(let m of [-1,1]){
 part(cyl,ink,.72*m,2.35,-.256,.216,5.12,.216)
 part(tip,stone,.72*m,5.66,-.256,.215,1.58,.215)
 part(cyl,gilt,.72*m,4.64,-.256,.249,.084,.249)
 }
 // Draped standards, lancet windows, recessed capitals
 part(box,banner,0,5.754,-.949,.961,4.3,.072)
 for(let m of [-1,1]){
 part(box,gilt,m*.42,5.754,-.998,.031,4.3,.034)
 part(box,gilt,m*.207,3.376,-.998,.036,.662,.034,-m*.674)
 part(box,banner,m*.151,3.546,-.955,.325,.581,.034,-m*.674)
 for(let h of [-1,1])part(box,gilt,m*.149,4.892+h*.249,-1.027,.069,.646,.052,h*m*.536)
 }
 for(let q=-2;q<=2;q++){
 let x=2.74+q*.296,y=6.53-.59*abs(q)
 part(box,ink,x,4.22,3.71,.574,9.72,1)
 part(box,glass,x,2.86+.421*y,3.118,.102,y*.676,.063)
 for(let k=0;k<5;k++)part(box,ink,x,4+k*.744,3.023,.726,.078,.088)
 }
 const frost=mesh(plane,haloMat,15.3*sin(a+.174),5.24,15.3*cos(a+.174))
 frost.rotation.y=a+.174+PI;frost.scale.set(5,11,1);haloMat.opacity=.45''')
sub('part(tip,stone,0,3.671,-.54,.513,2.9,.491)','''part(tip,stone,0,2.414,-.54,.413,1.06,.4)''')
sub('let f=flare(0xff6719,3.4,.99,X,2.5,Z)','''for(let i=0;i<9;i++){
 let dx=X+.339*sin(i*TAU/9),dz=Z+.339*cos(i*TAU/9)
 block(cyl,ink,dx,1.14,dz,.085,1.64,.08)
 block(tip,gilt,dx,1.81,dz,.091,.45,.091)
 }
 for(let [y,d] of [[.06,.865],[.29,.72],[.508,.497],[.64,.434],[1.625,.466],[1.836,.55],[2.035,.611]]){
 block(cyl,stone,X,y,Z,d,.14,d)
 block(cyl,gilt,X,y+.08,Z,d,.031,d)
 }
 let f=flare(0xff6719,4.17,.99,X,2.5,Z)
 let ember=mesh(plane,energy(0xff5a10,blob),X,-.12,Z)
 ember.rotation.x=-PI/2;ember.scale.set(6.64,6.64,1);ember.material.opacity=.614
 const smoky=flare(0xb44012,5,.26,X,3.45,Z);smoky.scale.y=6.51''')
sub('f.scale.set(.57+.11*n,1.64+.58*n,1)','f.scale.set(.484+.116*n,1.39+.65*n,1)')
sub('b.material.opacity=1.18+.09*n','b.material.opacity=1.31+.12*n')
sub('let rad=(12.82/zoom)','let rad=(13.53/zoom)')
sub('alt=2.46','alt=2.322')
sub('zoom=2.11','zoom=2.17')
sub('world.environmentIntensity=.49','world.environmentIntensity=.348')
sub('0x7294e5,.88','0x7294e5,.69')
sub('0xffdfb4,3.35','0xffdeb4,3.11')
sub('0x77cfff,5.7','0x70dbff,5.19')
sub('0x452431,1.03','0x452431,.795')
sub('V(.05,.58,2.97)','waypoints[55][1].clone()')
sub('0x27d9eb','0x3bf6ff')
sub('.35+sin(t*2)*.076+.23*cast','.65+sin(t*2)*.126+.23*cast')
sub('haze.material.opacity=.51','haze.material.opacity=.59')
sub('rgb.push(.26*b,b*.85,b)','rgb.push(.16*b,b*.85,b)')
sub('let i=0;i<=24;i++)for(let j=0;j<3;j++){\n let k=i*3+j,b=pow(1-i/24,2)*[.055,.31,.94][j]', 'let i=0;i<=24;i++)for(let j=0;j<9;j++){\n let k=i*9+j,b=pow(1-i/24,2.1)*[0,.021,.075,.12,.4,.084,.14,.81,0][j]')
sub('idx.push(k-4,k-1,k,k-4,k,k-3)','idx.push(k-10,k-1,k,k-10,k,k-9)')
sub('for(let h=0;h<3;h++)a.setXYZ(i*3+h,...waypoints[j][h].clone().lerp(waypoints[j+1][h],k-j))','''for(let h=0;h<9;h++){
 const b=h<4?0:1,w=(h-b*4)/4
 const at=n=>waypoints[n][b].clone().lerp(waypoints[n][b+1],w)
 a.setXYZ(i*9+h,...at(j).lerp(at(j+1),k-j))
 }''')
sub('q=rest.y*.159+.056','q=rest.y*.159+.037')
sub("float q=rest.y","float q=rest.y")
sub('vec3(.01,3.,5.)','vec3(.01,1.52,2.91)')
sub('1.-smoothstep(.0,.045','1.-smoothstep(.0,.022')
sub('hand.visible=alive>.28','hand.visible=alive>.62')
sub('head.visible=heart.visible=blade.visible=alive>.195','head.visible=alive>.29;heart.visible=blade.visible=alive>.48')
sub('trail.visible=mode', 'trail.visible=mode')
p.write_text(s)
