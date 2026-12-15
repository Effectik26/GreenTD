import shutil,pathlib
shutil.copytree('app','look10',dirs_exist_ok=True)
p=pathlib.Path('look10/authority.mjs')
p.write_text(p.read_text().replace('r.s.sync = true;','r.s.countdown=999;r.s.sync=true;'))
p=pathlib.Path('look10/public/scene.mjs')
s=p.read_text().replace('const { s, id, book, selectedUnit } = state();','''const { s:live,id,book,selectedUnit }=state();globalThis.skyWave??=1;
 const s=live&&{...live,w:globalThis.skyWave,phase:"fight",left:0,elapsed:globalThis.skyWave*80,paused:false};
 if(s){document.documentElement.classList.add("panorama");if(globalThis.skyWave===globalThis.captured)return;}''').replace('stats(ms);','if(s) globalThis.captured=globalThis.skyWave;stats(ms);')
p.write_text(s)
