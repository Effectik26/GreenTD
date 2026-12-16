from pathlib import Path as P
import json,sys,struct
roster=json.loads(P('documentation/roster.json').read_text())
concepts=P('concepts/brief.md').read_text().splitlines()
notes=['Проверить край мантии при замахе','Проверить зазор между кулаками и землёй','Согласовать темп рыси со скоростью на маршруте','Проверить габариты крыльев над башнями','Проверить стыки древесины при переходах','Проверить края щитов при складывании крыльев','Синхронизировать печать и выпад с таймингом финала','Проверить опору задних лап и радиус опахал']
done=P('documentation/review.json')
ids=json.loads(done.read_text()) if done.exists() else []
for i in sys.argv[1:]:
 if int(i) not in ids:ids.append(int(i))
t=['# Боссы GreenTD • художественная проверка','', 'В игре k=9, B — индекс boss. В скобках отмечены волны с невидимостью. Все боссовые волны проходят под багровой луной. В каталоге персонажи показаны после обнаружения.','', '| Босс | Волны | Статус | Тема | Геометрия | Карты PBR | Клипы | До интеграции |','|---|---|---|---|---|---|---|---|']
for b in roster:
 i=b['boss'];key='B'+str(i)
 theme=next(l for l in concepts if l.startswith('| '+key)).split('|')[3].strip()
 w=', '.join('('+str(j)+')' if j in b['hidden'] else str(j) for j in b['waves'])
 state='Концепт';tri=tex=clips='—'
 if i in ids:
  data=P(f'glb/{key}.glb').read_bytes()
  g=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
  tri=str(sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes']for p in m['primitives']))+' тр.'
  tex='4 × '+('2048²' if i==4 else '1536²')
  clips=', '.join(a['name']for a in g['animations'])
  assert len(g['animations'])==7 and len(g['images'])==4 and P('blend/'+key+'.blend').is_file()
  assert all(P(f'renders/{key}/{n}.jpg').exists() for n in ['front','side','back','angle','game','mask','heart'])
  state='Готово к просмотру'
 t.append('| '+' | '.join([key+' '+b['name'],w,state,theme,tri,tex,clips,notes[i]])+' |')
P('BOSS_REWORK_PROGRESS.md').write_text('\n'.join(t)+'\n')
done.write_text(json.dumps(ids)+'\n')
