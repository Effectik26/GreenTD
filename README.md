# VOIDWARD TD · Heart Family V14 — полная тестовая ветка

**Только тестовая ветка `test/curse-of-the-abyss`.** Стабильная версия и публичное демо не изменяются.

- [Тестовые сборки](https://github.com/Effectik26/GreenTD/actions/workflows/curse-test-windows.yml?query=branch%3Atest%2Fcurse-of-the-abyss)
- [Стабильная версия v0.24.3](https://github.com/Effectik26/GreenTD/releases/tag/v0.24.3)
- [Отчёт QA](heart-test/QA-REPORT.txt)

## В V14

- Новые игровые карты на 1, 2, 3 и 4 игрока в стиле Heart, с настоящей геометрией и Cycles-атласами. Старые игровые карты недоступны; обучение перенесено на Heart Solo.
- Полные Classical/Curse режимы по 40 волн, 4 сложности, врата Бездны 10/20/30, 50 уровней профиля и 30 талантов.
- Новые модели башен, NPC и боссов, казино и оживлённый мир; старые неиспользуемые ассеты удалены. Иконки и ветви улучшений на актуальном Атласе.
- отдельная тестовая папка сохранений, протокол 196, LAN/VPN без Steam. Для совместной игры используйте одинаковую версию.

## Сборка

`pc9/app/` содержит исходный код и неизменившиеся ресурсы. Новые тяжёлые двоичные ресурсы находятся в частях `heart-test/assets/heart-v14.*.part` с проверяемыми SHA-256 (без потери качества). Скрипт `heart-test/build.py` собирает **точный** runtime manifest, не подставляя старые ресурсы и не модифицируя релизную ветку.

```sh
python heart-test/build.py materialize build/VOIDWARD-TD-Demo/resources/app
node heart-test/qa/map-training.mjs
node heart-test/qa/map-matrix.mjs 1 0 --coverage
node heart-test/qa/map-host.mjs
node heart-test/qa/map-progression.mjs
node heart-test/qa/actor-static-regression.mjs
```

Для Windows-архива workflow скачивает закреплённый стабильный Electron-runtime (SHA-256 из предыдущего релиза), восстанавливает новую версию приложения, проверяет полную матрицу и реальную загрузку всех четырёх карт, затем публикует **отдельный prerelease**, не Latest. Запуск: распаковать весь ZIP, открыть `Play.cmd` либо `VOIDWARD-TD-Playtest.exe`.

Ранее выпущенные демо/полная версия сохраняются в своих ветках и тегах. Исторические тесты старых карт в репозитории оставлены как архив, текущая регрессия находится в `heart-test/qa/`.
