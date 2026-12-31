# 📜 Изменения / Changelog

Здесь — что меняется на странице и в репозитории. Даты по UTC.
What changes on the page and in the repository. Dates are UTC.

## Не выпущено / Unreleased

## v1.17.0 — 2026-12-31

### По-русски

- «Путешествие» показывает Землю от рассвета до ночных огней. «Обсерватория» следует за спутниками. По прямой ссылке карта дожидается нужного номера NORAD. Можно изменить плотность облаков и скрыть панель управления.
- «Надо мной» показывает время максимума, азимут, высоту и полноту прогноза. Уточнены границы пролётов, в том числе у края расчётного интервала. Напоминания и календарь доступны для полных пролётов.
- «Экспедиция» связывает семь лунных остановок. После ручного поворота можно продолжить путь с тем же освещением. При отказе детального снимка остаётся общий вид и кнопка повтора.
- На телефоне появился быстрый вход. В горизонтальном положении кнопки зума размещены в ряд. При экономии трафика загружаются облегчённые текстуры.
- Земля появляется раньше подписей. Быстрые шаги колеса складываются. Первое приближение использует общую программу WebGL для глобуса и рельефа. [Результаты измерений](docs/performance.md).
- На фоне Земли и Луны видны 17 889 звёзд и пылевые полосы Млечного Пути. Разрешение карты подбирается под устройство. [Источники и обработка](docs/sky-sources.md).

### English

- Journey takes you from sunrise to the night side of Earth. The observatory follows satellites and waits for the requested NORAD ID when opened by a direct link. Cloud opacity and idle controls are adjustable.
- The overhead view shows peak time, bearing, elevation and forecast completeness. Pass boundaries are refined. Partial passes stay visible, and complete passes support reminders and calendar export.
- The seven-stop lunar expedition resumes at the same stop with your lighting settings. If a detailed image fails, the overview remains available with a retry button.
- Mobile users get quick access to Earth, a city search and the Moon. Zoom buttons fit in one row on short screens. Data saver limits the size of fallback imagery.
- Earth appears before labels. Rapid wheel steps add up, and terrain shares the globe’s WebGL program. [Measurements](docs/performance.md).
- The sky around Earth and the Moon includes 17,889 stars and a Milky Way panorama adapted to the display. [Sources and processing](docs/sky-sources.md).

## v1.16.0 — 2026-12-12

- У Земли и Луны появились маршруты для спокойного наблюдения. На фоне видны Млечный Путь и 6 114 звёзд из каталога HYG. Для сравнения орбит включите «Высоты в масштабе».
- При приближении Земли загружаются видимые фрагменты мозаики NASA Blue Marble до 16 384 × 8 192 пикселей. На Луне освещение склонов учитывает данные высотомера LOLA.
- В просмотрщике аппаратов можно изолировать детали, включать студийный свет и запускать 72-секундный облёт. Для 14 модулей МКС доступны крупные планы с текстурами NASA.
- На медленной сети детализация ограничена. При сбое HD остаётся базовая модель. В обычном режиме Земля загружается независимо от облаков.

- Follow the sunrise on Earth or explore the lunar far side. The sky combines the Milky Way with 6,114 HYG stars. Compare orbital altitudes at true scale.
- Earth streams nearby tiles from a 16,384 × 8,192 Blue Marble mosaic. Lunar shading uses LOLA elevation data.
- Isolate parts, switch on studio lighting and take a 72-second flyby. Fourteen ISS modules have textured close-ups from NASA geometry.
- Slow connections use lighter assets. HD downloads are optional and the basic model remains available if a request fails.

- В хронологии и на глобусе добавлены траектории всех 16 аппаратов третьей серийной партии «Рассвета» (2026-275). Партию можно выбрать отдельно. Орбитальные элементы OMM взяты из [CelesTrak](https://celestrak.org/NORAD/elements/gp.php?INTDES=2026-275&FORMAT=JSON); наличие орбиты не означает, что спутник оказывает услуги связи.
- Added tracks for all 16 satellites from Rassvet’s third serial batch (2026-275). Select the batch in the timeline to view it separately. The OMM orbital elements come from [CelesTrak](https://celestrak.org/NORAD/elements/gp.php?INTDES=2026-275&FORMAT=JSON); an orbit does not imply active broadband service.

- Облака по умолчанию выключены. При включении отсутствующий свежий снимок заменяется запасным и не мешает загрузке Земли. При приближении в 2D теперь подгружаются детальные спутниковые снимки.
- Clouds are opt-in. A missing live cloud image falls back without blocking the Earth surface. Zooming in on the 2D map now loads detailed satellite imagery.

- В хронологию добавлено сообщение о третьем серийном пуске «Рассвета». Обновлены элементы 30 спутников предыдущих партий.
- Added the third serial Rassvet launch announcement to the timeline and refreshed elements for 30 spacecraft from earlier batches.

## 2026-11-21 · Лунный атлас / Lunar atlas

- Снимки LROC WAC и высоты LOLA подгружаются при приближении по обе стороны Луны. В атласе появились три кратера для быстрого осмотра, масштабная линейка и карточки 29 миссий и двух проектов станций.
- Zoom in on either hemisphere for LROC WAC imagery and LOLA terrain. The atlas adds three crater shortcuts, a scale bar, 29 mission histories and two station projects.

## 2026-11-21 · Луна и РОС / Moon and ROS

- Лунный глобус по данным LROC и LOLA показывает три места посадки и пять 3D-моделей. Для района «Аполлона-11» доступна подробная съёмка. В карточке РОС можно разобрать проектную станцию на четыре модуля.
- Explore three lunar landing sites and five spacecraft and station models on LROC imagery and LOLA terrain. The Apollo 11 site includes a close-up survey. An exploded view shows the four modules of the proposed Russian Orbital Station.

## v1.15.0 — 2026-11-18

### Русский

- На планшете карта остаётся видимой при выборе спутника и переключении слоёв. Выбранная тема сохраняется. При медленной загрузке закрытое окно 3D-модели остаётся закрытым.
- Без WebGL 2 доступен поиск по имени, NORAD и COSPAR с датой орбиты в карточке.
- Ускорена первая загрузка. В мобильной эмуляции Edge медиана появления фотоглобуса составила 7,70 с вместо 8,26 с, по три запуска каждой версии. [Методика](docs/performance.md)
- После установки офлайн-оболочки трекер открывается без сети. Касание пустого поиска больше не скачивает Starlink. Прерванную загрузку каталога можно повторить.

### English

- Tablets keep the map visible while switching between layers and satellite details. The tracker remembers the colour theme. Closing a 3D model while it loads now dismisses it reliably.
- Browsers without WebGL 2 can search by name, NORAD or COSPAR and inspect the orbit epoch.
- In three cold starts per version on an emulated mobile Edge profile, median time to the textured globe fell from 8.26 s to 7.70 s.
- Once the offline shell is installed, the tracker can reopen without a connection. Focusing an empty search field keeps Starlink unloaded. Failed catalogue downloads can be retried.

## v1.14.1 — 2026-11-15

### Русский
- Ускорено построение сетки рельефа: общие значения строк и столбцов и прямая запись индексов в типизированный массив.
- Проекции общих углов тайлов используются повторно в пределах одного выбора камеры. Разрешение текстур, сетка и выбранные тайлы сохранены.
- Исправлен некорректный цвет выбора невыбираемой поверхности рельефа при отсутствии готового terrain cover.
- Добавлены CPU-бенчмарк и проверка побайтного совпадения геометрии с 1.14.0, выбора тайлов и количества проекций. Проверка включена в CI.
- В локальном CPU-тесте сетка 128×128 строилась примерно на 39% быстрее; наклонный вид использовал 192 проекции вместо 560. Эти числа не означают такой же рост FPS или скорости загрузки страницы. Методика — docs/performance.md.

### English
- Terrain generation reuses row and column calculations and fills triangle indices directly into a typed array.
- Shared tile corners are projected once per selection. Image resolution, mesh detail and selected tiles are preserved.
- Fixed invalid picking colors emitted by non-pickable terrain without a ready terrain cover.
- Added a CPU benchmark and CI checks for byte-identical geometry against 1.14.0, tile selection and projection counts.
- The local CPU benchmark generated a 128×128 mesh about 39% faster; the tilted view used 192 projections instead of 560. This is not an equivalent FPS or page-load improvement. See docs/performance.md.

## v1.14.0 — 2026-11-15

### Русский
- Покрытие и сравнение группировок используют общую сетку 5 минут и одну выборку «Рассвета»; прежнее сравнение сбрасывается при новом прогнозе.
- Элементы старше 7 суток исключены из прогнозов, старше 30 суток — из отображения позиции. Исторические элементы и последняя известная эпоха сохранены.
- Свежесть записей и сводки пересчитываются при каждой сборке. Дата снимка видна в кратком подвале; пояснения к справочным статусам и SATCAT уточнены.
- В режиме --loop обновление выполняется раз в 6 часов. Добавлены data-health.json и автономная проверка updater/health.py.
- Добавлены тесты расчёта покрытия, отмены, старения данных, расписания и проверки свежести; инструкции RU/EN обновлены.

### English
- Coverage and network comparison share a five-minute grid and the same Rassvet samples. A new forecast invalidates the previous comparison.
- Elements older than seven days are excluded from predictions; positions are disabled after thirty days. Historical elements and the last known epoch remain available.
- Freshness summaries are rebuilt each time. The short footer shows the data date; reference status and SATCAT explanations distinguish their source dates.
- The --loop mode refreshes every six hours by default. Added data-health.json and the standalone updater/health.py check.
- Added checks for coverage, cancellation, data ageing, scheduling and freshness. Updated RU/EN instructions.

- Ограничен размер загружаемых и распакованных ответов, включая превью новостей.
- Добавлены автономные проверки загрузчика, каталога и истории изменений.
- Downloaded and decompressed responses now have size limits, including news previews.
- Added offline checks for the updater, catalog and revision history.

## v1.13.1 — 2026-10-17

### Русский
- **Убраны уведомления о пролётах** (Web Push). Напоминание за 5 минут, пока вкладка открыта, и файл для календаря остались.

### English
- **Pass notifications (Web Push) removed.** The 5-minute reminder while the tab is open and the calendar file remain.

## v1.13.0 — 2026-10-17

### Русский
- **Новый интерфейс:** спокойная палитра, состояние спутника одной фразой, крупные кнопки действий с подписями,
  местное время, меню «Ещё», короткий подвал. **Полоса рассвета** на шкале времени показывает, когда в точке под
  камерой ночь, сумерки и день.
- **Уведомления о пролётах** за 10 минут — даже когда сайт закрыт (где сайт запущен с сервисом уведомлений; в этом
  репозитории его нет, и в своей копии кнопка не появляется). На iPhone — после «На экран „Домой“».
- **Поиск по городу:** наберите «Казань» — увидите, когда над ней пролетят спутники.
- **В карточке:** ближайший пролёт над вами одной фразой и график высоты орбиты за месяц.
- **«Надо мной»:** красный экран для ночных наблюдений, сравнение «Рассвета» со Starlink и OneWeb, картинка пролёта
  для соцсетей. Подсказка, как установить трекер на телефон.
- **Убрано:** загрузка своих TLE — данные и так обновляются раз в сутки.
- **Исправлено:** 2D-карта на iPhone прыгала к экватору и почти не двигалась по вертикали; после смахивания в «Полёте
  за МКС» камера оставалась без станции; график «Рост группировок» не рисовался.

### English
- **New interface:** a calmer palette, the satellite state in one sentence, large labelled action buttons, local time,
  a “More” menu, a short footer. A **dawn strip** on the time bar shows night, twilight and day under the camera.
- **Pass notifications** 10 minutes ahead — even with the site closed (where the site runs with a notification service;
  this repository has none, so the button does not appear in your copy). On iPhone, after “Add to Home Screen”.
- **City search:** type “Kazan” to see when satellites pass over it.
- **In the card:** the next pass over you in one sentence and a month of orbit altitude.
- **Overhead:** a red screen for night observing, Rassvet compared with Starlink and OneWeb, a pass picture for social
  media. A hint on installing the tracker on a phone.
- **Removed:** loading your own TLE — the data updates daily anyway.
- **Fixed:** the 2D map on iPhone jumped to the equator and barely moved vertically; after a swipe while flying with
  the ISS the camera stayed without the station; the constellation growth chart did not draw.

## v1.12.1 — 2026-10-13

### Русский
- **Исправлено:** вернулись контуры зон покрытия; выбор систем из прошлого визита применяется сразу; переход в 2D снимает
  «Вид со спутника» и «Полёт следом»; кнопка ▶ у пролёта не уводит время за предел ±3 суток; число «Рассвет над вами
  сейчас» совпадает с графиком; английская кнопка избранного — «Add to favourites» / «In favourites».
- Уборка кода без изменения поведения: один режим камеры за спутником, общие кнопки пролётов, понятные имена.

### English
- **Fixed:** coverage zone outlines are back; the system choice from the last visit applies at once; switching to 2D stops
  “Satellite view” and “Fly with”; the ▶ pass button never moves time beyond ±3 days; “Rassvet above you now” matches the
  chart; the favourite button reads “Add to favourites” / “In favourites”.
- Code clean-up with no behaviour change: one camera-follow mode, shared pass buttons, clearer names.

## v1.12.0 — 2026-10-12

### Русский
- **Ночная сторона глобуса больше не чёрная:** мягкий «лунный» свет — видны материки, тёмно-синий океан, облака и рельеф;
  тёплые сумерки за терминатором, золотистые огни с ореолом вокруг крупных городов, голубая кайма атмосферы вокруг всей
  планеты. В «Слоях» — ползунок «Яркость ночной стороны»: от «как в жизни» (только огни) до «как на обоях».
- **Высотомер:** высота камеры над Землёй, отметки МКС, «Рассвета», ГЛОНАСС и ГСО (нажатие — перенестись на эту высоту),
  шкала расстояний, кнопки −/+ и «Назад» к прежнему виду.
- **В карточке спутника:** «Следить» — камера летит вместе с ним; «Вид со спутника» — камера на его высоте смотрит вперёд
  по ходу полёта; «★ В избранное» — свои спутники всегда с трассой и подписью.
- **Первый вход легче и спокойнее:** только «Рассвет» и станции, трассы и зоны — у выбранного; выбор систем запоминается.
  Starlink скачивается, только когда он нужен.
- **«Надо мной»:** карта неба с ближайшим пролётом, сколько спутников «Рассвета» над вами сейчас и в ближайшие сутки,
  переход к пролёту одной кнопкой. Машина времени — ±3 суток.
- **Полёт за МКС:** камера летит позади станции, впереди Земля и горизонт, сама станция — официальная 3D-модель NASA.
  То же для Terra, Swift, OCO-2, Hinode и MMS. Названия — понятные: МКС, «Тяньгун», «Хаббл» вместо каталожных.
- **Короткое знакомство** для новичков и «Что нового» для тех, кто уже заходил; отметка космодрома с отсчётом до старта.
- **Рост группировок** «Рассвет» / OneWeb / Starlink, **ближайшие запуски** (Launch Library 2, The Space Devs) и
  **встраивание** глобуса на свой сайт (`?embed=1`, код — во вкладке «Вид»).
- **Исправлено:** на экранах Retina и iPad при медленной сети дневная сторона глобуса бывала чёрной (видны только облака).
- **Исправлено:** 2D-карта после переключения из 3D «прыгала» — менялся масштаб при перетаскивании, не работало колесо.

### English
- **The night side of the globe is no longer black:** soft "moonlight" shows continents, a deep blue ocean, clouds and
  relief; warm twilight past the terminator, golden city lights with a glow around large cities, a blue atmosphere rim
  around the whole planet. Layers get a "Night side brightness" slider, from "realistic" (lights only) to "wallpaper".
- **Altimeter:** camera height above the Earth, marks for the ISS, Rassvet, GLONASS and GEO (tap to move there), a distance
  scale, −/+ buttons and “Back” to the previous view.
- **In the satellite card:** “Follow” — the camera flies along; “Satellite view” — the camera at its height looks ahead
  along the path; “★ Favourite” — your satellites always show their track and label.
- **A lighter, calmer first visit:** only Rassvet and space stations, tracks and zones for the selected satellite; the
  system choice is remembered. Starlink is downloaded only when needed.
- **“Overhead”:** a sky map with the next pass, how many Rassvet satellites are above you now and over the next day,
  one-tap jump to a pass. The time machine now spans ±3 days.
- **Fly with the ISS:** the camera flies behind the station with the Earth and horizon ahead; the station is the official
  NASA 3D model. The same for Terra, Swift, OCO-2, Hinode and MMS. Friendly names: ISS, Tiangong, Hubble instead of catalogue ones.
- **A short tour** for newcomers and “What’s new” for returning visitors; a launch site mark with a countdown.
- **Constellation growth** Rassvet / OneWeb / Starlink, **upcoming launches** (Launch Library 2, The Space Devs) and
  **embedding** the globe on your site (`?embed=1`, code on the View tab).
- **Fixed:** on Retina screens and iPads with a slow connection the day side of the globe could turn black (only clouds visible).
- **Fixed:** the 2D map "jumped" after switching from 3D — panning changed the zoom and the mouse wheel did not work.

## v1.11.0 — 2026-10-07

### Русский
- **Новости живее:** фото NASA или обложка по теме, фильтр по темам, «3 ч назад», группы по дням, метка «новое»
  с прошлого визита и точка на кнопке, пометка языка статьи. Кнопки «На карте:» открывают упомянутые аппараты
  и системы — МКС, Хаббл, Starlink, ГЛОНАСС и другие. Фото — только из ленты NASA, своей копией на сайте.
- **Подписи не мигают при вращении глобуса:** раньше соседние подписи и подписи пролетающих спутников вытесняли
  друг друга — за 8 с вращения подписи мест мигали 94 раза, теперь 7.

### English
- **Livelier news:** a NASA photo or a topic cover, topic filter, “3 h ago”, grouping by day, a “new” mark since the last
  visit with a dot on the button, the article language. “On the map:” buttons open the spacecraft and systems mentioned —
  ISS, Hubble, Starlink, GLONASS and more. Photos come only from the NASA feed, as a copy on the site itself.
- **Labels no longer flicker while the globe rotates:** neighbouring labels and labels of passing satellites used to
  push each other out — place labels flickered 94 times in 8 s of rotation, now 7.

## v1.10.0 — 2026-10-07

### Русский
- **Контекстный поиск:** находит по привычным названиям — МКС, Хаббл, Тяньгун, Чандра, Ферми; понимает русский ввод
  латинских имён каталога (Метеор, Космос, Экспресс); ищет системы — выбранная включается и показывается в панели.
  На «Уэбб» отвечает, почему его нет на карте: телескоп обращается вокруг Солнца у точки L2, в 1,5 млн км от Земли
  (источник — NASA).
- **Фильтр «3D-модель»:** только аппараты с официальной 3D-моделью NASA; одна кнопка включает системы, где они есть.

### English
- **Contextual search:** finds common names — ISS, Hubble, Tiangong, Chandra, Fermi; understands Russian spelling of
  catalogue names (Meteor, Kosmos, Ekspress); finds systems — a picked one is turned on and shown in the panel. For
  “Webb” it explains why the telescope is not on the map: it orbits the Sun at L2, 1.5 million km from Earth (source: NASA).
- **“3D model” filter:** only satellites with an official NASA 3D model; one button turns on the systems that have them.

## v1.9.0 — 2026-10-07

### Русский
- **Первая загрузка на ПК легче на 40 %** (8,6 → 5,2 МБ): подробные текстуры рельефа, облаков и ночи грузятся, когда
  глобус на экране крупный — на стартовом виде их не отличить от лёгких.
- **Телефон не греется впустую:** когда камера стоит, слои пересобираются по скорости спутников на экране, а не 60 раз
  в секунду. Главный поток в покое занят 38 % времени вместо 99 % (эмуляция, процессор ×4).
- **Фильтр «Состояние»:** работает, поднимает орбиту, снижается, отказ, нет данных.
- **Предупреждение, если данным больше двух суток** — ежедневное обновление задержалось.
- **Читаемость:** мелкий серый текст контрастнее (5,2:1 вместо 3,4:1); подписи у края экрана не обрезаются.
- **Замеры:** `scripts/perf/perf.mjs startup` — первая загрузка, занятость потока, все системы разом.

### English
- **First load on desktop is 40% lighter** (8.6 → 5.2 MB): detailed relief, cloud and night textures load once the globe
  is large on screen — at the starting view they look the same as the light ones.
- **Phones no longer work for nothing:** with the camera still, layers are rebuilt at the pace satellites move on screen
  instead of 60 times a second. The main thread is busy 38% of the time instead of 99% (emulation, CPU ×4).
- **Status filter:** working, raising orbit, decaying, failed, no data.
- **A warning when the data is more than two days old** — the daily update is late.
- **Readability:** small grey text has more contrast (5.2:1 instead of 3.4:1); labels at the screen edge are no longer cut off.
- **Measurements:** `scripts/perf/perf.mjs startup` — first load, main-thread load, all systems at once.

## v1.8.0 — 2026-10-07

### Русский
- **У всех систем — проверенные описания с источниками:** официальные сайты операторов, WMO OSCAR, каталог GCAT.
  По источникам поправлены операторы «Луча» и «Гонца», описание «Меридиана» и других групп; «Луч-5Х (Олимп-К 2)»
  перенесён из «Луча» в «Разведку и предупреждение» — так его классифицирует GCAT.
- **Проверка каталога** теперь требует источники у каждой системы.
- **Скрипт замеров карты** `scripts/perf/perf.mjs`: частота кадров на ПК и в эмуляции телефона, дыры при быстром
  приближении, время загрузки новых мест; сравнение с сохранённой базой.
- **На телефоне ближний вид легче:** переход от глобуса короче, а под готовым ближним видом не рисуется сфера глобуса.

### English
- **Every system now has a verified description with sources:** operators' official sites, WMO OSCAR, the GCAT
  catalogue. Operators of Luch and Gonets, and the descriptions of Meridian and other groups, were corrected against
  the sources; Luch-5X (Olymp-K 2) moved from Luch to "SIGINT, early warning", as GCAT classifies it.
- **The catalogue check** now requires sources for every system.
- **Map measurement script** `scripts/perf/perf.mjs`: frame rate on desktop and in phone emulation, holes during fast
  zooming, load time for new places; comparison against a saved baseline.
- **Lighter close-up view on phones:** a shorter transition from the globe, and the globe sphere is not drawn under a
  finished close-up view.

## v1.7.0 — 2026-10-07

### Русский
- **Горы под наклоном целиком в рельефе:** раньше слою не хватало места в кэше, и половина вида была размытой.
- **Пока грузится ближний вид,** место закрывает подложка из крупных тайлов, а не размытая текстура всей Земли.
- **Облака** мягче, без ступенек, при приближении растворяются раньше; переключатель «Облака» в «Слоях».
- **2D-карта днём летняя:** раньше на ней был зимний снимок, и Россия и Канада были под снегом.
- **Подписи регионов** реже и с отступом; на телефоне ближний вид легче.

### English
- **Tilted mountain views are fully in relief:** the layer used to run out of cache space and half of the view was blurry.
- **While the close-up view loads,** a layer of coarser tiles covers the area instead of the blurry whole-Earth texture.
- **Clouds** are softer, without steps, and fade out earlier when zooming in; a “Clouds” switch in the layers.
- **The 2D map is summer by day:** it used to show a winter image with Russia and Canada under snow.
- **Region labels** are sparser with spacing; the close-up view is lighter on phones.

## v1.6.3 — 2026-10-07

### Русский
- **Новые места открываются быстро весь сеанс, а не только первое.** Тайлы больше не проходят через service worker —
  раньше, когда его кэш заполнялся, каждое новое место ждало по 5–9 с. Теперь 0,5–2 с.

### English
- **New places open fast for the whole session, not just the first one.** Tiles no longer pass through the service
  worker — once its cache filled up, every new place used to wait 5–9 s. Now it takes 0.5–2 s.

## v1.6.2 — 2026-10-07

### Русский
- **Ближний вид быстрее на ПК:** рельеф тайлов строится в фоновых потоках, браузер не замирает при приближении.
  Вид собирается за 1,6–3,2 с вместо 2,4–4,7 с (в зависимости от скорости сервера тайлов).

### English
- **Faster close-up view on desktop:** tile terrain is built in background threads, so the browser no longer stalls
  while zooming in. A view assembles in 1.6–3.2 s instead of 2.4–4.7 s (depending on the tile server speed).

## v1.6.1 — 2026-10-06

### Русский
- **Ближний вид без дыр:** при быстром приближении часть тайлов не загружалась и оставалась пустой. Теперь запрос
  уходит после короткой паузы, при отказе сервера повторяется, тайлы ночных огней не запрашиваются повторно.
- **Рельеф снова гладкий:** возвращена прежняя детальность сетки, склоны вблизи больше не идут полосами.

### English
- **Close-up view without holes:** with fast zooming some tiles failed and stayed empty. Requests now go out after a
  short pause, are retried when the server refuses, and night-light tiles are no longer requested again and again.
- **Smooth relief again:** the previous mesh detail is back, so close-up slopes no longer show stripes.

## v1.6.0 — 2026-10-06

### Русский
- **Ближний вид быстрее в 2–3 раза:** тайлы рельефа и снимков грузятся по 24 одновременно вместо 6 (на телефоне 12),
  сетка рельефа легче. Нужен сервер, который отдаёт тайлы по HTTP/2.
- **Окно 3D по размеру экрана:** больше на мониторах, почти на весь экран на планшетах, кнопка «Во весь экран»;
  модель вписывается по ширине окна, по мелким частям легче попасть.

### English
- **Close-up view 2–3× faster:** terrain and imagery tiles load 24 at a time instead of 6 (12 on phones), with a lighter
  terrain mesh. Needs a server that serves tiles over HTTP/2.
- **3D window sized to the screen:** larger on monitors, almost full screen on tablets, a “Full screen” button; the model
  fits the window width, so small parts are easier to hit.

## v1.5.4 — 2026-10-06

### Русский
- **Карточка аппарата на ПК** шире и не вылезает за край: длинные строки переносятся, прокрутки вбок нет.
- **Тренд высоких орбит:** выше 2000 км вместо неверного «быстро снижается, сход близок» — «орбита меняется: манёвр
  или притяжение Луны и Солнца».

### English
- **The satellite card on desktop** is wider and no longer spills over: long lines wrap, no sideways scrolling.
- **High-orbit trend:** above 2,000 km the wrong “decaying fast, reentry near” is replaced by “orbit changing: a manoeuvre
  or the pull of the Moon and Sun”.

## v1.5.3 — 2026-10-06

### Русский
- **Понятные пустые фильтры:** если выключены все системы, вкладка «Фильтры» объясняет, почему «0 из 0», и предлагает
  включить системы по умолчанию; если ничего не оставили сами фильтры — сбросить их.

### English
- **Clear empty filters:** if every system is off, the Filters tab explains why it shows “0 of 0” and offers to turn the
  default systems back on; if the filters themselves left nothing, it offers to reset them.

## v1.5.2 — 2026-10-06

### Русский
- **Обновлённые 3D-модели видны сразу:** к адресу модели добавляется её версия, поэтому браузер не показывает старую
  копию из кэша.

### English
- **Updated 3D models show up right away:** the model address now carries its version, so browsers no longer show
  an old cached copy.

## v1.5.1 — 2026-10-06

### Русский
- **3D-модели без дыр:** радиаторы МКС были «кусками», а крылья батарей S4 и S6 почти пропадали — упрощение сетки
  съедало края панелей, собранных из отдельных ячеек. Теперь панели перед упрощением сшиваются. Пересобраны МКС,
  Terra, Swift, OCO-2, Hinode и MMS; модели стали легче — 4,7 МБ вместо 7,2.
- В описании МКС отмечено: пристыкованных кораблей в модели NASA нет, крылья батарей повёрнуты так, как их
  поставили авторы модели.

### English
- **3D models without holes:** the ISS radiators looked broken and the S4 and S6 solar wings nearly vanished — mesh
  simplification ate the edges of panels made of separate cells. Panels are now stitched before simplification. The ISS,
  Terra, Swift, OCO-2, Hinode and MMS were rebuilt; the models got lighter — 4.7 MB instead of 7.2.
- The ISS description notes that the NASA model has no docked spacecraft and its solar wings are posed as the model
  authors set them.

## v1.5.0 — 2026-10-05

### Русский
- **МКС из 53 частей:** модули, сегменты фермы, батареи, робототехника и внешние эксперименты — NICER, GEDI,
  ECOSTRESS, OCO-3, CALET, MAXI, ASIM и другие; выбранная часть подгружается подробнее.
- **Новые официальные модели NASA:** Terra, Swift, OCO-2, Hinode и MMS, тоже по частям.
- **Фильтры удобнее:** панель шире, страны и типы видны сразу, сверху — сводка включённых фильтров с крестиками.

### English
- **The ISS in 53 parts:** modules, truss segments, arrays, robotics and external experiments — NICER, GEDI,
  ECOSTRESS, OCO-3, CALET, MAXI, ASIM and more; the selected part loads in more detail.
- **New official NASA models:** Terra, Swift, OCO-2, Hinode and MMS, also in parts.
- **Easier filters:** a wider panel, all countries and types visible at once, a summary of active filters with
  remove buttons on top.

## v1.4.0 — 2026-10-05

### Русский

**Первая открытая версия** — 3D-глобус и 2D-карта со спутниками в реальном времени, расчёт SGP4 в браузере,
снимок орбит в странице, свои копии библиотек, шрифтов и текстур, только ночная Земля.

В тот же день добавлено:
- **Скорость:** расчёт положений в фоновом потоке, слои без лишних пересборок, регионы и города
  подгружаются после первого кадра. На ПК — больше 100 кадров/с с 10 тысячами объектов.
- **Новые системы:** GPS, Galileo, BeiDou, QZSS, NavIC, станции (МКС и Китайская станция), научные
  спутники, OneWeb, Iridium. Состав — по каталогу SATCAT, описания — по сайтам операторов.
- **Фильтры** по типу орбиты, владельцу и году запуска.
- **«Откуда эти данные»** в карточке аппарата: источник и возраст элементов орбиты, дата проверки описания;
  военные аппараты помечены как классифицированные по GCAT, назначение официально не подтверждено.
- **Три ближайших пролёта** любого аппарата прямо в карточке, с файлом для календаря и напоминанием.
- **3D-модель аппарата:** у МКС и телескопа Hubble — официальные модели NASA, у остальных — схема по типу
  платформы с пометкой «схема».
- **«Как это работает»:** элементы орбиты, SGP4, наклонение, типы орбит, трасса, зона покрытия и когда
  спутник видно глазом — простыми словами.
- **Проверка каталога** `scripts/catalog/check_catalog.py`.
- **Скрипт обновления бережёт CelesTrak:** выгрузку моложе 2 часов берёт из сохранённой копии, каталог SATCAT
  запрашивает без повторов, а если CelesTrak не отвечает — сразу берёт сохранённые копии остальных групп.
- **Ссылка на исходный код** на странице и подпись: проект сделан для популяризации космоса.
- **Панель в три вкладки** — «Системы», «Фильтры», «Вид»; **навигация по стране и типу системы**, системы
  сгруппированы по странам, страна видна у системы и в карточке аппарата.
- **3D-модели по частям:** МКС из 24 частей (модель NASA IGOAL), Hubble с метками, схемы с типовыми частями;
  «Разобрать», выбор части, короткое описание со ссылками на NASA, ESA и Википедию.
- **iPhone:** глобус больше не «замирает» при вращении сразу после загрузки; щипок не масштабирует страницу.
- **Быстрее:** атлас шрифта подписей строится один раз и вдвое легче — со всеми системами на телефоне
  примерно 26 кадров/с вместо 18.

### English

**First open version** — a 3D globe and a 2D map with satellites in real time, SGP4 computed in the browser,
an orbit snapshot embedded in the page, self-hosted libraries, fonts and textures, night Earth only.

Added the same day:
- **Speed:** positions computed in a background thread, layers without needless rebuilds, regions and cities
  loaded after the first frame. Over 100 fps on a desktop with 10,000 objects.
- **New systems:** GPS, Galileo, BeiDou, QZSS, NavIC, stations (the ISS and the China Space Station), science
  satellites, OneWeb, Iridium. Line-up from the SATCAT catalogue, descriptions from operators' websites.
- **Filters** by orbit type, owner and launch year.
- **"Where this data comes from"** in the satellite card: source and age of the orbital elements, when the
  description was checked; military satellites are flagged as classified by GCAT, purpose not officially confirmed.
- **The next three passes** of any satellite right in its card, with a calendar file and a reminder.
- **3D model of the satellite:** official NASA models for the ISS and the Hubble telescope, a schematic by
  platform type labelled "schematic" for the rest.
- **"How it works":** orbital elements, SGP4, inclination, orbit types, the ground track, the coverage zone and
  when a satellite is visible to the eye — in plain words.
- **Catalogue check** `scripts/catalog/check_catalog.py`.
- **The update script spares CelesTrak:** a download younger than 2 hours is taken from the saved copy, the SATCAT
  catalogue is requested without retries, and if CelesTrak does not answer the remaining groups come from saved copies.
- **A link to the source code** on the page and a note: the project is made to popularise space.
- **A panel with three tabs** — Systems, Filters, View; **browse by country and system type**, systems grouped
  by country, the country shown for each system and in the satellite card.
- **3D models in parts:** the ISS in 24 parts (NASA IGOAL model), Hubble with markers, schematics with generic
  parts; take apart, pick a part, read a short description with links to NASA, ESA and Wikipedia.
- **iPhone:** the globe no longer freezes when rotated right after loading; pinching no longer zooms the page.
- **Faster:** the label font atlas is built once and is half as heavy — about 26 fps with all systems on a phone
  instead of 18.
