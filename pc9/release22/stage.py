from pathlib import Path
import os,shutil,zipfile,json
# Extract approved model and portrait overlays. The five classic arenas and original dealer/Veyron assets are retained.
import hashlib,io,re
def model_overlay(stem,pattern,count):
 pack=Path('release22')
 meta=json.loads((pack/(stem+'-manifest.json')).read_text(encoding='utf-8'))
 data=b''.join((pack/f'{stem}.{i:03}.part').read_bytes() for i in range(meta['parts']))
 if len(data)!=meta['bytes'] or hashlib.sha256(data).hexdigest()!=meta['sha256']:
  raise RuntimeError(stem+' checksum mismatch')
 with zipfile.ZipFile(io.BytesIO(data)) as z:
  selected=[n for n in z.namelist() if re.fullmatch(pattern,n)]
  if len(selected)!=count or len(set(selected))!=count:
   raise RuntimeError(stem+': unexpected model inventory')
  for name in selected:
   path=Path('app/public')/name
   path.parent.mkdir(parents=True,exist_ok=True)
   path.write_bytes(z.read(name))

model_overlay('amethyst-assets',r'boss-models/boss-[0-57]\.glb',7)
model_overlay('amethyst-0238',r'npc-[0-8]b?\.glb',18)
for family in range(9):
 count=13 if family==7 else 8
 model_overlay(f'tower-bake-{family}',rf'amethyst-tower-{family}-(?:[0-9]|1[0-2])\.glb',count)

model_overlay('south-study-art',r'(?:south-study\.webp|amethyst-portrait-[0-8]-(?:[0-9]|1[0-2])\.webp)',78)
model_overlay('abyss-roster-02315',r'abyss-models/(?:possessed(?:-low)?|brute|lord)[.]glb',4)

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
header=f'''GREENTD · ПРОКЛЯТИЕ БЕЗДНЫ · TEST 10 · {version}
P — профиль, T — таланты, B — сумка, C — строительство. Нажмите название карты для перехода в Атлас.
Выберите башню для сравнения, затем нажмите «Построить». Быстрая постройка — Q W E / A S D / Z X F. Пауза — Pause или шестерёнка.
Звуки наведения и выбора регулируются в настройках звука «Интерфейс».
Одиночная игра → Карта → Лунный водопад. Тестовый профиль ValeTD-CurseTest отдельно от стабильной версии.

Выберите «Южные врата · новый маршрут» в одиночной игре или кооперативном лобби.
Четыре извилистых тракта без баррикад, 15 лунок на сектор, Грум в центре.
Все пять классических карт, в том числе прежние «Южные врата», остаются доступны.
Новые портреты, подсказки по целям, свечение башен и анонсы внизу по центру.
Врата бездны предлагают три сложности после 10-й, 20-й и 30-й волн.
В кооперативе нужно единогласие; в одиночке бой запускается без голосования.
Торговец приходит после волн 5–35 с шагом 5. Видны товары и цены до покупки.
Лавка не занимает трон Вейрона; пять предложений меняются от визита к визиту.
Места игроков и сохранённый профиль работают как прежде.
Атлас мира доступен из меню и во время боя. У восьми боссов свои способности.
Версия сетевого протокола 21: для новых эффектов в кооперативе у всех должна быть TEST 10.
Качество боевых эффектов, цифры урона, тряска и музыка настраиваются отдельно.
TEST 10: новый спокойный MMO-интерфейс талантов и достижений. 30 талантов, прогресс и правила сохранены.
Старые профили автоматически мигрируют с резервной копией. Все игроки должны использовать TEST 10.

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
