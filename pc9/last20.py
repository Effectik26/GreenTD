from pathlib import Path
p=Path('public/haven.mjs')
s=p.read_text().replace('const move=sentinel(scene),weave=standards(scene,time);mist(scene,time);','const move=sentinel(scene),weave=standards(scene,time);mist(scene,time);')
s=s.replace('time.value += dt','time.value += Math.min(1, Math.max(0, gap/1000))')
s=s.replace('const dt = last < 0 ? 0 : Math.min(0.27, (ms - last) * 0.001);','const gap = last < 0 ? 0 : ms-last, dt=Math.min(.27,gap*.001);')
s=s.replace('rune.material.opacity=.58*pulse;','rune.visible=pulse>.004;rune.material.opacity=.85*pulse;')
s=s.replace('if (!loaded){renderer.domElement.hidden=true;return;}','if (!loaded){renderer.domElement.hidden=true;return;}')
p.write_text(s)
p=Path('public/app.mjs')
s=p.read_text().replace('if (sessionStorage.valeMessage) {\n    note(sessionStorage.valeMessage);\n    delete sessionStorage.valeMessage;\n  }','')
s=s.replace('page = sessionStorage.openProfile ? "profile" : "",','page="", postMatch="",').replace('delete sessionStorage.openProfile;\nfunction menuPage','function menuPage')
s=s.replace('const next=sessionStorage.openProfile?"profile":"";\n  delete sessionStorage.openProfile;','const next=postMatch;postMatch="";')
s=s.replace('sessionStorage.openProfile = "1"','postMatch="profile"')
s=s.replace('  delete sessionStorage.vale;','')
p.write_text(s)
p=Path('public/sound.mjs')
s=p.read_text().replace('ctx = new AudioContext();','ctx = new AudioContext({latencyHint:"balanced"});')
p.write_text(s)
p=Path('public/front.css')
s=p.read_text().replace('gap:6.9%','gap:8.2%').replace('.haven .gateway {gap:8.2%}','').replace('left:-2.5em','left:-2.9em').replace('0 3.75em;','0 3.9em;').replace('.haven .captain .insignia{left:-2.9em}\n.haven button.captain,.haven button.captain:hover:not(:disabled){padding-left:3.9em}','')
p.write_text(s)
p=Path('DESKTOP.md')
s=p.read_text().replace('0.19.0','0.20.0')
a=s.index('Сцена haven.mjs');b=s.index('## Вейрон',a)
s=s[:a]+'''Сцена haven.mjs использует рендерер Three.js матча. В ней совмещены проекция оригинальной панорамы south.png на рельеф, скульптура из геометрии Вейрона, анимированные полотнища, свет и частицы. Каждые 40 секунд появляется знак его печати. Пресеты ограничивают ширину буфера и частоту рендера. Статичный режим останавливает перерисовку до смены размера или настроек. При запуске матча сцена освобождает собственные ресурсы. Общие буферы модели и руны остаются в игровом кэше.

Камерная тема и треск огня синтезируются локально через Web Audio в sound.mjs. Они подключены к существующему регулятору громкости и затихают при переходе в бой.

'''+s[b:]
p.write_text(s)
p=Path('../Windows/Vale/README.txt')
s=p.read_text().replace('0.19.0','0.20.0').replace('«Башни» → «Боссы»','«Профиль и таланты» → «Атлас» → «Боссы»').replace('в разделе «Башни» → «Враги» или «Боссы»','в профиле, открыв «Атлас» → «Враги» или «Боссы»')
a=s.index('Выберите профиль справа');b=s.index('ЗОЛОТО И ТЕНИ',a)
s=s[:a]+'''Выберите профиль справа вверху или нажмите «Профиль и таланты».
В профиле есть атлас башен и врагов. Для перемещения по меню используйте
стрелки, Enter и Esc. Откройте «Настройки», чтобы изменить качество
графики, громкость, скорость камеры или остановить анимацию фона.
Клавиша M переключает звук. F11 переключает полноэкранный режим.

Присмотритесь к статуе на мосту. Каждые 40 секунд на Южных вратах
вспыхивает «Печать тишины» Вейрона.

'''+s[b:]
p.write_bytes(s.replace('\n','\r\n').encode())
