from pathlib import Path
p=Path("haven.mjs");s=p.read_text()
s=s[:s.index('function bank(')]+Path('../../south20').read_text()+s[s.index('// A single particle'):]
s=s.replace('spray and moving light','ash and moving light')
s=s[:s.index('  const lights = [')]+'''  const lights = [[943,637,.76,1.72],[1467,634,.71,1.64],[1212,665,1.03,.45]];
'''+s[s.index('  for (let [x, y, d, h]'):]
s=s[:s.index('  for (let j = 0; j < 150;')]+s[s.index('  for (let j = 0; j < 55;'):]
s=s.replace('686 + rand() * 212','411 + rand() * 569').replace('2.4 + rand() * 5.5','1.8 + rand() * 3.2')
s=s[:s.index('  else if(k==4.)')]+s[s.index('  else{u=fract(seed+t*.093)'):]
s=s.replace('k==6.?2.1:1.65','1.65').replace('k==3.||k==5.', 'k==3.')
s=s.replace('bank(scene, time,','gatehouse(scene, time,').replace('const move = shard(scene, time, environment);','const move=sentinel(scene),weave=standards(scene,time);mist(scene,time);')
s=s.replace('o.geometry?.dispose();','if(!o.userData.borrowed)o.geometry?.dispose();').replace('environment.dispose();','environment.dispose();weave.dispose();')
s=s.replace('soft ? 210 : quality === 0 ? 49 : 32','soft?175:[49.8,33.25,1000/60-.05,1000/60-.05][quality]')
s=s.replace('(W - fw) * 0.62, (H - fh) * 0.48','(W - fw) * 0.70, (H - fh) * 0.54')
s=s.replace('unit.value = scale * renderer.getPixelRatio();\n        renderer.setSize(w, h);','''const ratio=Math.min(renderer.getPixelRatio(),[1280,1672,2048,2560][quality]/w);
        unit.value=scale*ratio;
        const pixelScale=ratio/renderer.getPixelRatio();
        renderer.setSize(Math.round(w*pixelScale),Math.round(h*pixelScale),false);
        renderer.domElement.style.width=w+"px";renderer.domElement.style.height=h+"px";''')
p.write_text(s)
p=Path('eclipse.mjs');s=p.read_text()+'\n// The same sigil appears above the Southern Gates.\nexport {glyphs as wardenRunes};\n';p.write_text(s)
