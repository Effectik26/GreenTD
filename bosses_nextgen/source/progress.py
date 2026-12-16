from pathlib import Path as P
import json
roster=json.loads(P('documentation/roster.json').read_text())
t=['# Боссы GreenTD • художественная проверка','','Массовая переработка остановлена. Одно демо за раз. Текущий этап — B7. Переход к следующему боссу только после отдельного одобрения. Работа изолирована от игры. Черновые материалы предыдущего подхода не утверждены.','','| ID | Босс | Волны | Статус |','|---|---|---|---|']
for b in roster:
 i=b['boss']
 state={7:'Демо на оценке · [Золотой хранитель](concepts/Aurex.md) · [сравнение](renders/Aurex/comparison.jpg)',4:'Одобренный демо-эталон',6:'В работе · [Падший король](concepts/Veyron.md) · ждёт оценки'}.get(i,'Отложен до отдельного одобрения')
 t.append(f"| B{i} | {b['name']} | {', '.join(map(str,b['waves']))} | {state} |")
P('BOSS_REWORK_PROGRESS.md').write_text('\n'.join(t)+'\n')
