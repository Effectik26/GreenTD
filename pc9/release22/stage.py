from pathlib import Path
import os,shutil,zipfile,json
version=json.loads(Path('app/package.json').read_text(encoding='utf-8'))['version']
runtime=os.getenv('GREENTD_RUNTIME')
base=Path('Windows/Vale')
target=Path('release22/Vale')
target.mkdir(exist_ok=True)
assert not (target/'Vale.exe').exists()
source=Path(runtime) if runtime else base
for entry in source.rglob('*'):
 name=entry.relative_to(source)
 if not entry.is_file() or name.parts[0] in ['resources','README.txt','Vale.exe','electron.exe']:continue
 dest=target/name;dest.parent.mkdir(parents=True,exist_ok=True)
 os.link(entry,dest)
text=(base/'README.txt').read_text(encoding='utf-8-sig').replace('0.21.0','0.22.0')
header='''ДЕМО — 4 ИГРОКА  ·  0.22.0

Новая модель хозяина казино доступна на отдельной карте «Демо — 4 игрока».
Выберите «Кооператив» → «Вчетвером» → «Создать комнату», затем карту.
Щёлкните по огру или нажмите R для открытия казино.
Исходник Blender включён в resources/app/art-source. Для запуска достаточно
распаковать архив полностью и открыть Vale.exe. Отдельно устанавливать
Blender, Node.js и предыдущие версии игры не нужно.

'''
text=text.replace('ЗВУК  ·  0.22.0',header+'ЗВУК')
(target/'README.txt').write_text(text.replace('0.22.0',version),encoding='utf-8-sig',newline='\r\n')
dest=target/'resources/app'
shutil.copytree('app',dest,copy_function=os.link)
assert json.loads((dest/'package.json').read_text(encoding='utf-8'))['version']==version
