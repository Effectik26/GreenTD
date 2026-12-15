from pathlib import Path
p=Path('public/app.mjs')
s=p.read_text().replace('  const centerGuard = false;\n','').replace('(centerGuard || u.i === i)','u.i === i').replace('''(centerGuard
            ? s.left * s.lanes + s.units.length
            : s.left + s.units.filter((u) => u.i === i).length)''','(s.left + s.units.filter((u) => u.i === i).length)')
p.write_text(s)
p=Path('public/world.mjs')
s=p.read_text().replace('fields, owner, coast','fields, capacity, owner, coast').replace('Math.floor(i/20)','Math.floor(i/capacity)')
p.write_text(s)
p=Path('public/realms.mjs')
s=p.read_text().replace('// One local plan','// Camera entries: center X/Z, overview zoom, elevation radians and pan limits X/Z.\n// One local plan').replace('Два зеркальных рубежа по краям долины. Ведите оборону на своём берегу до слияния дорог у трона.', 'Два зеркальных рубежа. У каждого игрока свой мост через реку и отдельная дорога к трону.')
p.write_text(s)
p=Path('maps-test.mjs')
s=p.read_text().replace('fields,point,capacity,owner','fields,point,capacity,landPrice,owner').replace('Math.round((80+35*s.expanded[0]+4*s.expanded[0]**2)/5)*5','landPrice(s,0)')
p.write_text(s)
p=Path('public/scene.mjs')
s=p.read_text().replace('chosen = [0, 1, 2];','chosen = [...fields[mapName].paths.keys()];')
p.write_text(s)
p=Path('game.mjs')
s=p.read_text().replace('lanes: Math.min(n, fields[map].paths.length)','lanes: n')
p.write_text(s)
p=Path('authority.mjs')
s=p.read_text().replace('m.gate >= fields[r.map].paths.length ||','m.gate >= fields[r.map].paths.length) return error("На этой карте нет такой позиции"); if(').replace('if (i !== 0 || r.s || !validSettings(m.map, m.difficulty))','if (i !== 0 || r.s)').replace('        if (r.map !== m.map || r.difficulty !== m.difficulty) {','''        if(!validSettings(m.map,m.difficulty))return error("Выберите карту для всего отряда и доступную сложность");
        if (r.map !== m.map || r.difficulty !== m.difficulty) {''')
p.write_text(s)
p=Path('public/gear-ui.mjs')
s=p.read_text().replace('<h3>Журнал отряда</h3>', '<h3>${s.n===1?"Журнал":"Журнал отряда"}</h3>')
p.write_text(s)
p=Path('FINAL-SIEGE.md')
s=p.read_text().replace('все три карты с 1–4 игроками', 'все четыре карты с каждым допустимым размером отряда').replace('В отдельной проверке для «Осады» используется усиленная оборона с упором на снайперов и ауры.', 'Тест Solo на сложности «Осада» использует доход пяти шахт. Перед волной 35 он продаёт шахты, а перед финалом меняет состав башен. Для воспроизводимости тест фиксирует погоду в своём процессе. В самой игре её определяет ведущий.')
p.write_text(s)
p=Path('GRAPHICS.md')
s=p.read_text().replace('Над нейтральной лавкой на севере вращается кристалл Грума. Трон стоит на юге карты «Южные врата».','У лавки Грума вращается фиолетовый кристалл. На Squad трон стоит к югу от моста, на Trio он в центре.')
p.write_text(s)
p=Path('../Windows/Vale/README.txt')
s=p.read_text().replace('ЗОЛОТОЙ СФИНКС  ·  0.18.0','''ЮЖНЫЕ ВРАТА  ·  0.18.0

Solo   ·  1 игрок. Один длинный тракт через нагорье.
Duo    ·  2 игрока. Два фланга на противоположных концах долины.
Trio   ·  3 игрока. Два боковых рубежа и северная дорога к цитадели.
Squad  ·  4 игрока. Исходная карта с общим мостом.

Карта подбирается по размеру отряда. Можно выбрать карту большего
размера. На свободных линиях противников нет. Снимите флажок «Схема»,
чтобы рассмотреть карту, или включите его для выбора позиции.
Для сетевой игры обновите все компьютеры до одной версии.

ЗОЛОТОЙ СФИНКС''').replace('На карте «Южные врата» приблизьте мост', 'На карте Squad приблизьте мост').replace('На «Южных воротах»','На Squad').replace('Площадки строительства,\nмаршруты и характеристики башен остались прежними.', 'На карте Squad площадки,\nмаршруты и характеристики башен остались прежними.')
p.write_bytes(s.replace('\n','\r\n').encode())
p=Path('DESKTOP.md')
s=p.read_text().replace('## Главное меню','''## Южные врата

Размер комнаты определяет карту по умолчанию. Ведущий может выбрать любую карту с достаточным числом мест. Снимите флажок «Схема» для просмотра игрового кадра. Плюсом отмечены свободные ворота. При уменьшении карты занятые позиции сохраняются, а игрок получает свободные ворота, если прежней позиции больше нет. После смены карты гостям нужно снова подтвердить готовность.

В public/realms.mjs задаются три новых планировки. Оригинал Squad сохранён в public/data.mjs. Координаты дорог, площадок, воды и берегов используют и игра, и мини-карта. maps-test.mjs сверяет исходную геометрию Squad с контрольной суммой версии 0.17, проверяет сигнал от каждой активной линии на 40 волнах и расстояния между секторами.

## Главное меню''')
p.write_text(s)
