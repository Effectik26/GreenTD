<div align="center">
  <img src="https://raw.githubusercontent.com/Effectik26/GreenTD/d071c3de95bcd9c1a32f314b493b9261c545fa05/pc9/app/public/voidward-logo.webp" alt="VOIDWARD TD" width="600">
  <h1>VOIDWARD TD</h1>
  <p>Фэнтезийная 3D Tower Defense для 1–4 игроков<br>A tactical fantasy 3D tower defense for 1–4 players</p>
  <p><b>0.24.3 · Кристалл / Crystal</b> · Windows x64 · Solo / LAN / VPN</p>
  <p><a href="https://github.com/Effectik26/GreenTD/releases/tag/v0.24.3"><b>⬇ Скачать игру / Download</b></a> · <a href="https://github.com/Effectik26/GreenTD/releases">Все версии / All releases</a></p>
  <img src="https://raw.githubusercontent.com/Effectik26/GreenTD/v0.24.3/docs/release-024/menu.webp" alt="Главное меню / VOIDWARD TD main menu" width="100%">
</div>

[Русский](#русский) · [English](#english) · [Изменения / Release notes](https://github.com/Effectik26/GreenTD/releases/tag/v0.24.3)

## Русский

**[Обновление 0.24.3 · Кристалл](https://github.com/Effectik26/GreenTD/releases/tag/v0.24.3)**

При запуске звучит стереотема «Кристалл». В одиночной игре Хранитель даёт советы по выбранному режиму, а в кооперативе на схеме видны занятые ворота и маршруты к трону. Нажмите **→** для следующего совета или **Esc**, чтобы пропустить заставку после загрузки.

![Кристалл при запуске / Crystal at startup](https://raw.githubusercontent.com/Effectik26/GreenTD/v0.24.3/docs/release-0243/crystal.jpg)

<table><tr><td><img src="https://raw.githubusercontent.com/Effectik26/GreenTD/v0.24.3/docs/release-0243/guardian.jpg" alt="Советы Хранителя / Guardian tips"></td><td><img src="https://raw.githubusercontent.com/Effectik26/GreenTD/v0.24.3/docs/release-0243/gates.jpg" alt="Карта отряда / Team routes"></td></tr></table>

**[Падение трона](docs/releases/0.24.2.md)** · Кристалл раскалывается, ударная волна расходится по земле, башни рушатся по очереди. Исправлен повтор звука при поражении.

![Падение трона в четырёх кадрах](docs/release-0242/throne.webp)

**[Магия и звук боя](docs/releases/0.24.1.md)** · 12 обновлённых эффектов заклинаний, стереозвук башен, существ и боссов, отдельные настройки громкости.

![Эффекты на демонстрационной сцене](docs/release-0241/spells.webp)

**VOIDWARD TD** (ранее GreenTD) — тактическая игра, где каждый игрок развивает свои башни и вместе с союзниками защищает общий трон. Выбирайте специализацию, комбинируйте заклинания, используйте торговца и отражайте 40 волн противников.

| Система | Возможности |
|---|---|
| Бой | 40 волн, 9 семейств башен, 77 вариантов моделей, боссы с уникальными способностями |
| Карты | 7 карт для 1–4 игроков + отдельное обучение |
| Режимы | Классика и **Проклятие Бездны** |
| Заклинания | 12 обычных + 6 ультимативных, 71 улучшение, 5 синергий |
| Прогресс | 50 уровней, 30 талантов, три специализации и пресета, 121 достижение |
| Испытания | Врата Бездны на 10/20/30-й волнах, торговец, казино Грума, артефакты |
| Кооператив | Авторитетный ведущий, локальная сеть / VPN, переподключение |

<table>
<tr><td><img src="https://raw.githubusercontent.com/Effectik26/GreenTD/v0.24.3/docs/release-024/gameplay.webp" alt="Gameplay — Moonfall"></td><td><img src="https://raw.githubusercontent.com/Effectik26/GreenTD/v0.24.3/docs/release-024/talents.webp" alt="Talent tree"></td></tr>
<tr><td align="center">Игровая карта / Gameplay</td><td align="center">Древо талантов / Talent tree</td></tr>
</table>
<sub>Реальные кадры релиз-кандидата RC15; в 0.24.1 обновлены эффекты заклинаний и звук.</sub>

### Карты / Maps
| Карта / Map | Игроки / Players |
|---|:---:|
| Каменный тракт / Stone Road | 1 |
| Лунный водопад / Moonfall | 1 |
| Двойная застава / Twin Outpost | 1–2 |
| Три перевала / Three Passes | 1–3 |
| Южные врата / South Gates | 1–4 |
| Сумеречная переправа / Twilight Crossing | 1–4 |
| Аметистовый рубеж / Amethyst Frontier | 1–4 |
| Учебный рубеж / Training Grounds | 1 |

### Запуск
1. Скачайте полный Windows x64 ZIP из [релиза 0.24.3](https://github.com/Effectik26/GreenTD/releases/tag/v0.24.3).
2. Распакуйте в **новую папку** и откройте <code>VOIDWARD-TD/VOIDWARD-TD.exe</code>. Не устанавливайте поверх старой игры. Для одиночной игры не нужны интернет, Node.js или Blender.
3. Кооператив: все игроки используют одинаковую сборку; хост создаёт комнату, друзья подключаются по IP-приглашению. Локальная сеть или VPN; порт 3070.

Профиль: <code>%APPDATA%\ValeTD-CurseTest</code>. Сделайте резервную копию профиля при закрытой игре. [GreenTD 0.23.17](https://github.com/Effectik26/GreenTD/releases/tag/v0.23.17) сохранена отдельно.

### Управление
| Действие | Клавиши |
|---|---|
| Камера | Стрелки, колесо, ПКМ, пробел — свой сектор |
| Башни и золото | Q W E / A S D / Z X F, C — строительство, G — передача |
| Панели | P/T — профиль/таланты, B/I — сумка, R — Грум, V — разведка |
| Система | Pause, M — звук, F8 — GPU/SW, F9 — HUD, F11 — полноэкранный режим |

В Проклятии клавиши заклинаний переназначаются. 21 язык основного интерфейса; непереведённые длинные описания показываются на английском или русском.

## English

**[New in 0.24.3 · Crystal](https://github.com/Effectik26/GreenTD/releases/tag/v0.24.3)** · Animated startup, lossless stereo music, tips for your chosen mode and a co-op map with each occupied gate. Press **→** for the next tip or **Esc** to skip when ready.
VOIDWARD TD is a fantasy tower defense game combining tactical combat and RPG progression. Defend the throne solo or in a group of up to four. Choose Classic or Curse of the Abyss, build nine tower families, develop talents, cast spells and survive forty waves.

- Seven maps plus a separate two-wave tutorial.
- 30 talents, three specializations, 121 local achievements and a level 50 cap.
- Curse mode introduces spells, curses, elite enemies, boss mutations and mandatory Abyss Gates.
- Windows x64 standalone ZIP. Offline solo and LAN/VPN co-op; same version for all players. Download from [Releases](https://github.com/Effectik26/GreenTD/releases), extract into a fresh folder and run <code>VOIDWARD-TD.exe</code>.
- Controls: arrows, mouse wheel, RMB, Space; Q W E / A S D / Z X F towers; C build, G transfer gold; P/T profile/talents, B/I inventory, R Gruum, V scouting; Pause, M, F8/F9/F11.

## Steam status / Подготовка Steam
Steam lobby, invites, relay transport, separate SteamID profiles and initial achievement mapping have been prepared and tested with a simulated SDK. Live Steam is **not included** in the regular GitHub client; a real AppID and tests with Steam accounts are still required. This is a GitHub release, not a Steam publication.

## Документация / Documentation
- [История релизов / Release history](https://github.com/Effectik26/GreenTD/releases)
- [Steam developer setup](https://github.com/Effectik26/GreenTD/blob/v0.24.3/pc9/app/STEAM.md)
- [Audio credits and licenses](https://github.com/Effectik26/GreenTD/blob/v0.24.3/pc9/app/AUDIO_LICENSES.md)
- [Graphics and sources](https://github.com/Effectik26/GreenTD/blob/v0.24.3/pc9/app/GRAPHICS.md)
- [Report an issue / Сообщить об ошибке](https://github.com/Effectik26/GreenTD/issues)

Original, AI-assisted and documented third-party resources are used. The Windows package contains applicable notices and corresponding FFmpeg source. Full commercial clearance and Steam review remain separate steps. Source access is not a blanket license to redistribute game art or code.
