from pathlib import Path
p=Path('../demo22/compare.py')
template=p.read_text().split("(out/'GreenTD-Demo4-Compare.html')")[0]
exec(template)
views=[('demo-wide','demo-after'),('demo-detail','demo-close'),('ogre-before','ogre-after')]
page=page.replace('Южные врата','Демо — 4 игрока').replace('Вблизи</button>','Дороги</button><button aria-pressed="false">Огр-казино</button>').replace('Оригинал · Squad','Демо до обновления').replace('<span>Демо — 4 игрока</span>','<span>Демо после обновления</span>').replace('Оба ракурса сняты','Все ракурсы сняты').replace('alt="Демо"','alt="После обновления"').replace('alt="Исходная карта"','alt="До обновления"')
page=page.replace('VIEWS',json.dumps([[data(a),data(b)] for a,b in views]))
(out/'GreenTD-Demo4-Bends-Compare.html').write_text(page)
for a,b in views:
 for name in (a,b):shutil.copyfile(name+'.jpg',out/('GT4-'+name+'.jpg'))
