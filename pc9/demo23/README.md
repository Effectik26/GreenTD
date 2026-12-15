# GreenTD 0.21 · Демо — 4 игрока

Распакуйте каталог demo23 рядом с каталогом app внутри resources в рабочей копии клиента с установленным патчем. Все команды запускаются из resources. Для игры Blender и Python не требуются.

- Проверка геометрии, волн, репликации, строительства и казино — `node demo23/verify.mjs` (Node.js 22+).
- Исходник огра с упакованными текстурами — Fortune.blend. Для повторной обработки исходного app/public/vale15.glb и экспорта в app/public/valefortune.glb выполните `blender -b -t 2 --factory-startup --python-exit-code 1 -P demo23/dealer.py` в Blender 4.3.2. Скрипт заменит и Fortune.blend. Правки вручную сохраняйте отдельно.
- При изменении формы кривых запустите `python demo23/paths.py` (Python, NumPy и SciPy). Скрипт формирует app/public/demo-curves.mjs и routes.json из исходной геометрии original.json. В игре применяются одни координаты на сервере и клиентах.
- Для нового покрытия нужна библиотека tiles. Скопируйте её из первого комплекта исходников или один раз выполните `python demo23/materials.py` (дополнительно нужен Pillow). Затем запустите `python demo23/bake.py app/public`. Результат — bend-soil.webp и bend-relief.webp. Превью demo.webp в лобби сделано из кадра игрового клиента.
