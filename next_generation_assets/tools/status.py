from pathlib import Path
import json,sys
R=Path(__file__).resolve().parents[1]
d=json.loads((R/'documentation/registry.json').read_text())
families=['Kestrel','Redoubt','Rime','Tempest','Viper','Vigil','Harrier','Dawn','Mint','Meridian','Crucible','Requiem','Wildwood','Rift']
names=d['towers']+['Меридиан','Горнило','Реквием','Древолесье','Разлом']
jobs=[]
for i,F in enumerate(families):
 for l in range(1,6 if i<9 else 4):
  jobs.append([('T'+str(i) if i<9 else 'Эскиз')+' · '+str(l),names[i],'towers',F+'/'+F+'_T'+str(l)])
for k,t,cat in [('E','monsters','enemies'),('B','bosses','bosses')]:
 for i,name in enumerate(d[t]):
  code=k+str(i) if i!=9 else 'E0G'
  jobs.append([code,name,cat,code])
jobs.append(['fortune','Хозяин казино','characters','House'])
def status():
 rows=['# GreenTD · производство','', 'Этапы — Не начато → Моделирование → Текстурирование → Анимация → Оптимизация → Готово к проверке. Замечания отмечаются как «Требует доработки».','', 'T — индекс башни и уровень. E — k противника. B — boss при k=9. E0G — k=0 с мешком. Пять концепций не имеют игровых ID. «Заря» — священная башня поддержки. Игровые развилки с третьего уровня и 9 аур используют общий корпус каждой ступени.','', '| ID | Название | Сценарий | Статус |','|---|---|---|---|']
 for code,name,cat,path in jobs:
  file=R/cat/(path+'.glb');meta=file.with_suffix('.json')
  w=', '.join(str(w)+('⁎' if r['hidden'] else '') for w,r in d['map'].items() if code in r['ids'])
  state='Не начато'
  if file.exists():state='Оптимизация' if meta.exists() else 'Моделирование'
  if (R/'renders'/(file.stem+'.webp')).exists():state='Готово к проверке'
  rows+=['| '+ ' | '.join([code,name,w or file.stem,state])+' |']
 rows+=['','⁎ Невидимость до обнаружения. Аурекс — волна 35. Вейрон — волна 40. Точные составы для 1–4 игроков взяты из kindAt и bossAt. См. documentation/registry.json.','', 'Внешнее сравнение PixelLabs не выполнено.']
 (R.parent/'ASSET_PROGRESS.md').write_text('\n'.join(rows)+'\n')
if __name__=='__main__':status()
