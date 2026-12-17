from pathlib import Path
import os,shutil,zipfile,json

# Reassemble checked-in binary asset pieces before copying the desktop app.
pack=Path('release22')
def extract_assets(stem, allowed, required=False):
 import hashlib,io,re
 mf=pack/(stem+'-manifest.json')
 if not mf.is_file():
  if required: raise RuntimeError('Missing '+stem+' manifest')
  return
 meta=json.loads(mf.read_text(encoding='utf-8'))
 data=b''.join((pack/f'{stem}.{i:03}.part').read_bytes() for i in range(meta['parts']))
 if len(data)!=meta['bytes'] or hashlib.sha256(data).hexdigest()!=meta['sha256']:
  raise RuntimeError(stem+' checksum mismatch')
 with zipfile.ZipFile(io.BytesIO(data)) as z:
  for file in z.infolist():
   name=file.filename
   if not re.fullmatch(allowed,name):
    raise RuntimeError('Unexpected asset in '+stem+': '+name)
   path=Path('app/public')/name
   path.parent.mkdir(parents=True,exist_ok=True)
   path.write_bytes(z.read(file))

extract_assets('amethyst-assets',r'(?:amethyst(?:-[a-z0-9-]+)?\.(?:glb|webp|svg)|npc-[0-8]b?\.glb|veyron-amethyst\.glb|boss-models/boss-[0-7]\.glb)',True)
extract_assets('amethyst-0238',r'(?:npc-[0-8]b?\.glb|amethyst-portrait-[0-8]-(?:[0-9]|1[0-2])\.webp|amethyst-casino\.glb)',True)

# Use the previous build’s ogre and casino, not the unused Amethyst pavilion.
Path('app/public/amethyst-casino.glb').unlink(missing_ok=True)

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
header=f'''АМЕТИСТОВЫЙ ПРЕДРЕЛИЗ · {version}

Сумеречные материалы карты и читаемые площадки. Исправлены засвет NPC
и деформация суставов; башни получили подвижные эффекты и новые карточки.
Возвращены Грум и казино из версии 0.23.6.
Аметистовый перевал можно выбрать в настройках комнаты.
Сетевая игра как прежде — напрямую по доступному VPN/LAN-адресу.
Установите одну версию на всех компьютерах; используйте отдельную папку.

СОВМЕСТНАЯ ОБОРОНА  ·  0.22.0

Дальность атакующих башен уменьшена на 20%. Радиусы аур без изменений.
Трофейное золото получает владелец исходной линии врага, в том числе при добивании союзником.
Для кооператива обновите клиент у всех игроков.

СЕМЬ НОВЫХ МОДЕЛЕЙ БОССОВ

Король пепла, Сердце вулкана, Ночной клык, Хозяйка бурь,
Страж чащи, Князь затмения и Аурекс. Вейрон сохранён без изменений.

ГРУМ · ХОЗЯИН КАЗИНО

Новая модель хозяина казино доступна на всех пяти картах.
Выберите карту в одиночном режиме или в кооперативном лобби. Поддерживается от 1 до 4 игроков.
Щёлкните по огру или нажмите R для открытия казино.
Исходник Blender включён в resources/app/art-source. Для запуска достаточно
распаковать архив полностью и открыть Vale.exe. Отдельно устанавливать
Blender, Node.js и предыдущие версии игры не нужно.

'''
text=text.replace("Кристаллы профиля расходуются только на таланты. У огра своя валюта.",
"""60 уровней, 4 главы и 20 талантов. Кристаллы уникальности расходуются
на таланты. Кристаллы фарта действуют только в казино в текущем матче.
При переходе со старой ветки очки и потраченные кристаллы возвращаются
один раз. В папке профиля сохраняется отдельная копия profile.v1-*.json.
Башни и улучшения засчитываются после трёх секунд участия в бою.""")
text=text.replace("«Вдвоём», «Втроём» или «Вчетвером»","«До двух», «До трёх» или «До четырёх»")
text=text.replace("Нажмите «Играть»","Нажмите «Одиночная игра»")
text=text.replace('ЗВУК  ·  0.22.0',header+'ЗВУК')
(target/'README.txt').write_text(text.replace('0.22.0',version),encoding='utf-8-sig',newline='\r\n')
dest=target/'resources/app'
shutil.copytree('app',dest,copy_function=os.link)
assert json.loads((dest/'package.json').read_text(encoding='utf-8'))['version']==version
