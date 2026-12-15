from pathlib import Path
p=Path("haven.mjs")
s=p.read_text().replace('at(774,706,d)','at(780,698,d)').replace('49*d','36*d').replace('base.rotation.y=.58','base.rotation.y=.46').replace('const ember=new','const ember=new')
s=s.replace('const bronze=new Map();','''const alloy=(color,metalness)=>new T.MeshStandardMaterial({
    color,metalness,roughness:.63,emissive:0x1e1e25,side:T.DoubleSide
 });
 const bronze=new Map();''')
i=s.index('ember:new T.MeshStandardMaterial')
s=s[:i]+'''ember:alloy(gold?0xb79a71:0x626468,gold?.45:.29);
   if(m!==ember){
    m.normalMap=o.material.normalMap||null;
    m.normalScale.setScalar(.38);
   }
'''+s[s.index('   bronze.set',i):]
s=s.replace('const stone=new T.MeshStandardMaterial({color:0x4c4440,roughness:.87});','const stone=alloy(0x423d37,.06);').replace('const edge=new T.MeshStandardMaterial({color:0x8d6136,metalness:.43});','const edge=alloy(0x97704a,.49);')
s=s.replace('[[-.3,1.14,.34,stone],[-.18,1.18,.07,edge],[-.1,1.06,.11,stone],[-.026,1.1,.05,edge]]','[[-.38,1.37,.18,stone],[-.302,1.39,.045,edge],[-.21,1.23,.18,stone],[-.13,1.29,.045,edge],[-.06,1.36,.12,stone]]')
s=s.replace('scene.add(new T.HemisphereLight(0xb2cfff,0x716158,1.32));','''const contact=new T.Mesh(new T.CircleGeometry(1.34,32),new T.ShaderMaterial({
    vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.035,.032,.04,.9*(1.-smoothstep(.27,.88,length(vec2(abs(v.x)-.74,v.y)))));}`,
    transparent:true,depthWrite:false}));
 contact.rotation.x=-Math.PI/2;contact.position.y=.012;base.add(contact);
 scene.add(new T.HemisphereLight(0xb2cfff,0x716158,1.64));
 const skyLight=new T.DirectionalLight(0x9cadd1,1.28);
 skyLight.position.set(-2,5,3);scene.add(skyLight);''').replace('0xffbb73,5.1','0xffc981,4.1').replace('0xff8839,2.6','0xffad68,2.6').replace('2.35+.24','1.57+.24')
s=s.replace('shade=.62+.235*pleat+.15*sin(w)+.13*y','shade=.56+.21*pleat+.15*sin(w)+.13*y').replace('58.*(u-.5)','54.*(u-.5)').replace('1.8*pleat+7.*sway+6.*y','1.1*pleat+3.*sway+3.*y')
s=s.replace('(W - fw) * 0.70, (H - fh) * 0.54','(W - fw) * .475, (H - fh) * 0.69')
s=s.replace('if (!loaded) return;','if (!loaded){renderer.domElement.hidden=true;return;}')
s=s.replace('sway*4.8','sway*6.8')
s=s.replace('soft?175:[49.8,33.25,1000/60-.05,1000/60-.05][quality]','soft?190:[49.8,33.25,1000/60,1000/60][quality]')
s=s.replace('let preference = localStorage.valeBackdrop;', 'let preference = localStorage.valeBackdrop;')
p.write_text(s)
p=Path('app.mjs')
s=p.read_text()
i=s.index('flash).replace(')
s=s[:i]+'flash)'+s[s.index('\n',i):]
p.write_text(s)
p=Path('profile-ui.mjs');s=p.read_text().replace('<button data-a="return">Назад','<button data-a="book">Атлас</button><button data-a="return">Назад');p.write_text(s)
p=Path("profile.css");s=p.read_text();s=s[s.index(".sanctum {"):];p.write_text(s)
