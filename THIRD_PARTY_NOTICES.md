# Third-party notices / Сторонние компоненты

Код и документация этого проекта распространяются по лицензии MIT (см. [LICENSE](LICENSE)).
Ниже перечислены сторонние библиотеки, шрифты, изображения и данные, которые лежат в репозитории
или вшиты в страницу, с их версиями, лицензиями и атрибуцией.

The project's own code and documentation are MIT-licensed (see [LICENSE](LICENSE)). Below are the
third-party libraries, fonts, imagery and data shipped in this repository or embedded in the page,
with their versions, licenses and attribution.

## Земля и звёздный фон / Earth and sky

- `assets/earth/bm1-*.webp` — NASA Earth Observatory, Blue Marble NG, July 2004. The same day mosaic identified in `globe/globe.json` was resized and tiled with `scripts/globe/build_earth_detail.cjs`.
- `assets/sky/milky-way.webp` — [ESO/S. Brunier](https://www.eso.org/public/images/eso0932a/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cropped, resized, median-filtered and encoded as WebP. The viewer rotates and dims the photograph.
- `assets/sky/galaxy-v1-*.webp` — [NASA’s Scientific Visualization Studio / Ernie Wright (STC), Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/). The Gaia DR2 Milky Way background in galactic coordinates was cropped, tone-mapped, filtered and resized for the viewer.
- `assets/sky/hyg41.bin` — [HYG 4.1, David Nash / Astronomy Nexus](https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT), a selected, reprojected and quantized sample. This database extract is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Sources and processing / Источники и обработка](docs/sky-sources.md).

## Библиотеки / Libraries (`vendor/`)

| Компонент / Component | Версия / Version | Лицензия / License | Путь / Path | SHA-256 |
|---|---|---|---|---|
| [deck.gl](https://github.com/visgl/deck.gl) (`dist.min.js`, standalone bundle) | 9.4.0 | MIT, © vis.gl contributors | `vendor/deck.gl@9.4.0/dist.min.js`, [LICENSE](vendor/deck.gl@9.4.0/LICENSE) | `2eb6a1ae0d58604b1378682cd1136f8793478ba801e43dae48b3807e48758a6b` |
| [satellite.js](https://github.com/shashwatak/satellite-js) | 6.0.2 | MIT, © 2013 Shashwat Kandadai, UCSC | `vendor/satellite.js@6.0.2/satellite.min.js`, [LICENSE.md](vendor/satellite.js@6.0.2/LICENSE.md) | `14488fc910920924e6616f07f950ba307586e08fbb837407d8fe04c939b2059f` |
| [topojson-client](https://github.com/topojson/topojson-client) | 3.1.0 | ISC, © 2012–2019 Michael Bostock | `vendor/topojson-client@3.1.0/topojson-client.min.js`, [LICENSE](vendor/topojson-client@3.1.0/LICENSE) | `25cd02ae486cc5063e0215a4e4cfb15de83700c87ac48bac4d57dc6aaf3ebb89` |

Файлы взяты без изменений из npm-пакетов той же версии (`deck.gl/dist.min.js`,
`satellite.js/dist/satellite.min.js`, `topojson-client/dist/topojson-client.min.js`).
Files are unmodified copies from the npm packages of the same version.

Сборка deck.gl включает модули других авторов. Кроме пакетов vis.gl (luma.gl, loaders.gl, math.gl,
probe.gl, mjolnir.js — MIT), в ней есть код под другими разрешительными лицензиями; тексты лицензий
лежат рядом с файлом:

The deck.gl bundle includes modules by other authors. Besides vis.gl packages (luma.gl, loaders.gl,
math.gl, probe.gl, mjolnir.js — MIT), it contains code under other permissive licenses; their texts
are shipped next to the bundle:

| Модуль / Module | Лицензия / License | Текст / Text |
|---|---|---|
| [h3-js](https://github.com/uber/h3-js), © Uber Technologies | Apache-2.0 | [LICENSE.h3-js](vendor/deck.gl@9.4.0/LICENSE.h3-js) |
| [long.js](https://github.com/dcodeIO/long.js), © Daniel Wirtz, The Closure Library Authors | Apache-2.0 | [LICENSE.long](vendor/deck.gl@9.4.0/LICENSE.long) |
| [d3-hexbin](https://github.com/d3/d3-hexbin), © Mike Bostock | BSD-3-Clause | [LICENSE.d3-hexbin](vendor/deck.gl@9.4.0/LICENSE.d3-hexbin) |

## Шрифты / Fonts (`vendor/fonts-5.3.0/`)

| Шрифт / Font | Версия пакета / Package | Лицензия / License | Текст / Text |
|---|---|---|---|
| [Golos Text](https://github.com/googlefonts/golos-text), © 2019 The Golos Text Project Authors | [@fontsource/golos-text](https://fontsource.org/fonts/golos-text) 5.3.0 | SIL OFL 1.1 | [OFL-golos-text.txt](vendor/fonts-5.3.0/OFL-golos-text.txt) |
| [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), © 2020 The JetBrains Mono Project Authors | [@fontsource/jetbrains-mono](https://fontsource.org/fonts/jetbrains-mono) 5.3.0 | SIL OFL 1.1 | [OFL-jetbrains-mono.txt](vendor/fonts-5.3.0/OFL-jetbrains-mono.txt) |

В `vendor/fonts-5.3.0/files/` лежат файлы `.woff2` из npm-архивов Fontsource без изменений;
`fonts.css` собран из CSS этих пакетов (оставлены только нужные начертания и формат woff2).
SHA-256 архивов: golos-text `7cb2c7e7937dabca661af46083f2297649be8abf9a268464096c1e3f512ccc57`,
jetbrains-mono `1bbea47d1387406da5b6ccc4184cc61eae6851cc0db5c1d9bbd088ea9daa0b4a`.

The `.woff2` files are unmodified copies from the Fontsource npm archives; `fonts.css` is assembled
from those packages' CSS (only the weights in use, woff2 only).

## Изображения Земли / Earth imagery

| Файлы / Files | Источник / Source | Лицензия / License | Атрибуция / Attribution |
|---|---|---|---|
| `globe/color-*.webp` (глобус и 2D-карта) | [NASA Blue Marble: Next Generation](https://science.nasa.gov/earth/earth-observatory/) (топография и батиметрия, июль 2004) | NASA imagery, public domain | NASA Earth Observatory |
| `earth-day.jpg` (запасная подложка 2D-карты, если нет текстур `globe/`) | NASA Blue Marble, зимний снимок (со снегом) | NASA imagery, public domain | NASA Earth Observatory |
| `globe/night-*.webp`, `earth-night.jpg` | [NASA Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) | NASA imagery, public domain | NASA Earth Observatory |
| `globe/clouds-*.jpg` | NASA Blue Marble clouds (`cloud_combined_8192.tif`) | NASA imagery, public domain | NASA Earth Observatory |
| `globe/relief-*.webp` (каналы R, G — наклоны рельефа) | [GEBCO_2026 Grid](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) | public domain, attribution requested | GEBCO Bathymetric Compilation Group 2026 (2026). The GEBCO_2026 Grid. doi:10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa |
| `globe/relief-*.webp` (канал B — маска воды) | [Natural Earth](https://www.naturalearthdata.com/) 10m ocean, lakes | public domain | Made with Natural Earth |

Текстуры `globe/` собраны скриптом `scripts/globe/build_globe.py` (уменьшение, перекодирование в
WebP, расчёт наклонов); адреса и SHA-256 исходников записаны в `globe/globe.json`.
NASA не одобряет и не поддерживает этот проект.

The `globe/` textures were produced by `scripts/globe/build_globe.py` (downscaling, WebP encoding,
slope computation); source URLs and SHA-256 are recorded in `globe/globe.json`. NASA does not endorse
this project.

## 3D-модели / 3D models (`models/`)

`models/ros.glb` — авторская схема «Рассвета», построенная генератором `scripts/models/build-ros.mjs`. / Original Rassvet schematic, generated by `scripts/models/build-ros.mjs`.

| Файл / File | Источник / Source | SHA-256 исходника / of the original | SHA-256 файла / of the file | Лицензия / License | Атрибуция / Attribution |
|---|---|---|---|---|---|
| `models/iss.glb`, `models/iss/*.glb` | [NASA 3D Resources — International Space Station (ISS) (D) (IGOAL)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/International%20Space%20Station%20(ISS)%20(D)%20(IGOAL)), `International Space Station (ISS).glb` | `57cecfaf332efb2127d07796c4b65ca570d95a11516c8e046feb5a12efee491d` | `a66083a8e66dfd35ad334a00af50055d2d17ea79ef3c5d07652d58cd7193acfc` | [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/): работа правительства США, в США не охраняется авторским правом / US Government work, not subject to copyright in the US | NASA |
| `models/hubble.glb` | [NASA 3D Resources — Hubble Space Telescope (A)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Hubble%20Space%20Telescope%20(A)), `Hubble_Space_Telescope__A_.glb` | `e5ba4de15c7d359ac8fa1ab7e286aff42dec09c0fadae3db99252587f39fa384` | `0b0ef5a20ac6a852edee2223121884da1bceb0a0ecd7b22cabc3c3e29766e491` | то же / same | NASA |
| `models/terra.glb` | [NASA 3D Resources — Terra](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Terra) | `8794857595f7a7d416184fe926ecb50e11bf267dbe471d1cf2728a85e8d017fa` | `bfd709157e82f93c1cd1ab8bca8e94e51240c3d9f475275adfbecdb57b27187e` | то же / same | NASA |
| `models/swift.glb` | [NASA 3D Resources — Swift](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Swift) | `e7074fe1590550747fbcd6803b0c6086b4f57cafd8e3d93789f0b0b7e59b0372` | `b278afd74296f42ad10e3feb80dc0ad62338ad4af7f42aadc0b444690d9c756f` | то же / same | NASA |
| `models/oco2.glb` | [NASA 3D Resources — Orbiting Carbon Observatory (OCO) 2](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Orbiting%20Carbon%20Observatory%20(OCO)%202) | `5aba302aaf91fe1a915f1121683aca6ef7ad65d7a82dad65f363361e5009b1ef` | `b02f2e3339cadc40df0967ded03ba5cf4ad7876b6e76a7eae459b20f745dc67f` | то же / same | NASA |
| `models/hinode.glb` | [NASA 3D Resources — Hinode (Solar-B)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Hinode%20(Solar-B)) | `104f23212d379541990c28b26999db3bcfb2ef0731285f2366219e5438e125e6` | `b1682ffdac877dc80cdb0862687795997228efd361c203f7a34b19ec499350fc` | то же / same | NASA |
| `models/mms.glb` | [NASA 3D Resources — Magnetospheric Multiscale (MMS) (A)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Magnetospheric%20Multiscale%20(MMS)%20(A)) | `e3688a8db82f1918c3b4525f4ceed08b614a3a2c5be09ade5711baba30262eef` | `a185615bc5815acbcb2dd10959ace9cd7f9b9f6a74d267be6630bb5c4e75194e` | то же / same | NASA |

Изменения: модель МКС разделена на 53 части по узлам исходника; в общем виде мелкие детали (поручни, разъёмы,
наклейки) и текстуры убраны, части окрашены однотонно, нормали убраны, сетка упрощена с 2,7 млн до 45 772
треугольников. Подробные версии 48 частей (`models/iss/`) содержат до 7000 треугольников каждая
(`scripts/models/build-iss-parts.mjs`). При просмотре трекер добавляет условную сетку солнечных элементов МКС.
Для крупных планов 14 модулей той же модели NASA IGOAL (`models/iss/hd/*.glb`, `scripts/models/iss-closeups.mjs`)
сохранены нормали и уменьшенные цветовые текстуры JPEG и PNG до 768 пикселей. Геометрия упрощена и квантована.
Параметры блеска и шероховатости подобраны для визуализации.
Terra, Swift, OCO-2, Hinode и MMS разделены на части по названиям
материалов исходника, текстуры, нормали и сжатие Draco убраны, сетка упрощена до 10–29 тыс. треугольников, панели перед упрощением сшиты
(`scripts/models/parts-by-material.mjs`). Hubble: текстуры уменьшены до 1024 px и пересжаты в WebP.
Везде применено квантование. Инструмент — [gltf-transform](https://gltf-transform.dev/) 4.5.1 (MIT), команды —
в README, раздел про `scripts/models/`. Исходники скачаны 2026-10-05 и 2026-10-06. Описания частей написаны
по страницам NASA, JAXA и ЕКА, ссылки — в реестре и в окне модели.
NASA не одобряет и не поддерживает этот проект; модели не означают участия или поддержки NASA.

Changes: the ISS model was split into 53 parts along the original's nodes; the overview drops small details
(handrails, connectors, decals) and textures, uses flat colours, has no normals and is simplified from 2.7 million
to 45,772 triangles. Detailed versions of 48 parts (`models/iss/`) have up to 7,000 triangles each
(`scripts/models/build-iss-parts.mjs`). The viewer adds an illustrative cell pattern to the ISS solar arrays.
Close-ups of 14 modules from the same NASA IGOAL model (`models/iss/hd/*.glb`, `scripts/models/iss-closeups.mjs`)
retain normals and colour textures resized to JPEG and PNG at up to 768 pixels. Geometry was simplified and quantised.
Metallic and roughness values are illustrative.
Terra, Swift, OCO-2, Hinode and MMS were split into parts by the
original's material names, with textures, normals and Draco compression removed and meshes simplified to
10,000–29,000 triangles after stitching the panels (`scripts/models/parts-by-material.mjs`). Hubble: textures reduced to 1024 px and re-encoded
as WebP. Everything is quantised. Tool: gltf-transform 4.5.1 (MIT); the commands are in the README section on
`scripts/models/`. Originals downloaded on 2026-10-05 and 2026-10-06. Part descriptions are based on NASA,
JAXA and ESA pages, linked in the registry and the viewer.
NASA does not endorse this project; the models do not imply NASA participation or endorsement.

## Данные / Data

| Данные / Data | Где / Where | Лицензия / License | Атрибуция / Attribution |
|---|---|---|---|
| Границы стран, регионов, береговая линия, города | вшиты в `index.html` (блок `geo-data`) | [Natural Earth](https://www.naturalearthdata.com/), public domain | Made with Natural Earth |
| Элементы орбит (TLE / OMM), SATCAT | вшиты в `index.html` (блоки `data-*`) | [CelesTrak](https://celestrak.org/), публичные данные | Orbital data: CelesTrak (T.S. Kelso) |
| Классификация аппаратов (GCAT) | вшита в `index.html` | [GCAT](https://planet4589.org/space/gcat/), CC BY 4.0 | Jonathan C. McDowell, General Catalog of Artificial Space Objects |
| Сведения о группировке «Рассвет» (пуски, поколения, статусы) | вшиты в `index.html` (блок `data-rassvet`) | факты из открытых источников, ссылки на каждый источник — в самом блоке и в карточке аппарата | — |
| Состав GPS, Galileo, BeiDou, QZSS, NavIC, станций, научных спутников, OneWeb, Iridium | вшит в `index.html` (блоки `data-gps` … `data-iridium`), обновляется ежедневно | [CelesTrak SATCAT](https://celestrak.org/satcat/search.php), группы `gps-ops`, `galileo`, `beidou`, `gnss`, `stations`, `science`, `oneweb`, `iridium-NEXT` | Satellite catalog: CelesTrak SATCAT |
| Описания этих систем (оператор, назначение, орбиты) | реестр систем в `index.html` | официальные сайты операторов — GPS.gov, NAVCEN, EUSPA, BeiDou, QZSS (Cabinet Office, Japan), ISRO, NASA, CMSE, Eutelsat, Iridium; ссылки в карточке аппарата | факты со ссылками на источник |
| Элементы орбит Space-Track (только если скрипт обновления запущен с учётной записью) | блоки `data-*` | [Space-Track.org](https://www.space-track.org/documentation#/user_agree): общее разрешение USSPACECOM на распространение TLE/OMM/SATCAT с указанием источника | USSPACECOM via Space-Track.org — показывается в подвале страницы, когда данные получены оттуда |

Атрибуция всех источников также показывается в подвале страницы.
Attribution for all sources is also shown in the page footer.

## Источники, которые страница может использовать, но которых нет в репозитории

Sources the page can use but which are not shipped in this repository:

- Ближний вид глобуса с рельефом обращается к адресам `tiles/dem/…`, `tiles/img/…`, `tiles/night/…`
  того же сайта. В репозитории этих тайлов нет; без них глобус показывает общие текстуры из `globe/`.
  Ссылки на возможные источники в подвале страницы (EOxCloudless — CC BY-NC-SA 4.0,
  AWS Terrain Tiles, NASA GIBS) относятся только к этому режиму.
  The close-up terrain view requests `tiles/dem/…`, `tiles/img/…`, `tiles/night/…` on the same site.
  Those tiles are not in the repository; without them the globe uses the textures from `globe/`.
- Ближайшие запуски — [Launch Library 2](https://thespacedevs.com/llapi) (The Space Devs): бесплатно, без ключа,
  до 15 запросов в час. Скрипт обновления берёт список не чаще раза в 6 часов (секция `launches` в `updater/sources.yml`)
  и вшивает в `index.html` (блок `data-launches`); в панели запусков — ссылка на источник. Лицензия данных на странице
  API не указана — [не проверено].
  Upcoming launches come from Launch Library 2 by The Space Devs (free, no key, up to 15 requests per hour); the update
  script fetches them at most every 6 hours. The data licence is not stated on the API page — [not verified].
- Ежедневная карта облаков [Live Cloud Maps](https://github.com/matteason/live-cloud-maps)
  (CC0, contains modified EUMETSAT data) скачивается скриптом обновления в `clouds/`, только если он
  запущен с секцией `clouds` в `updater/sources.yml`.
  The daily cloud map is downloaded into `clouds/` only when the update script runs with the `clouds`
  section in `updater/sources.yml`.
- Превью к новостям — только из ленты NASA (`images: true` в `updater/sources.yml`): скрипт обновления
  скачивает уменьшенную копию (480 px) в `news/`, на карточке подпись «Фото: NASA» и ссылка на материал.
  Работы NASA не охраняются авторским правом в США ([NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/));
  без превью остаются APOD (снимки разных авторов) и эмблемы NASA. NASA не одобряет и не поддерживает
  этот проект. У новостей других лент — только обложка по теме, без чужих снимков.
  News previews come only from the NASA feed: the update script stores a 480 px copy in `news/`, shown
  with “Photo: NASA” and a link; APOD items (images by various authors) and NASA insignia are skipped.
  Items from other feeds get a topic cover, never third-party photos.

## Луна / Moon

Названия, типы, координаты и размеры деталей рельефа взяты из справочника Международного астрономического союза, который ведёт Геологическая служба США. The feature identification layer uses approved names and centre points from the IAU Working Group for Planetary System Nomenclature and USGS Astrogeology. [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/) · [Lunar dataset](https://planetarynames.wr.usgs.gov/GIS_Downloads)

Для общего вида Луны используется карта LROC из [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) (NASA/GSFC/Arizona State University). Карты склонов `lola-slope-v1-*.jpg` рассчитаны по данным высот LRO LOLA Science Team из того же набора. Направление света и композиция «Восход Земли» выбраны для демонстрации рельефа. В этой сцене Земля показана крупнее, чем при наблюдении с Луны.

При приближении в атласе используются мозаика широкоугольной камеры LROC и подробные фрагменты NASA Trek. Авторы мозаики — NASA, GSFC, Arizona State University и команда LROC. [LROC WAC Global Morphologic Map](https://data.lroc.im-ldi.com/lroc/view_rdr/WAC_GLOBAL/) · [NASA Moon Trek](https://trek.nasa.gov/moon/)

The global terrain uses gridded heights from the LRO Lunar Orbiter Laser Altimeter team, distributed by NASA Goddard. The tile manifest records the source file, checksum, grid spacing and compression error. [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) · [Global elevation tile manifest](assets/moon/terrain/dem-atlas.json)

Подробная съёмка и рельеф места посадки «Аполлона-11» получены из архива LROC. [NAC DTM Apollo 11](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11) · [Исходные продукты и контрольные суммы](assets/moon/terrain/sources.json)

Lunar model creators, sources, reuse terms and processing details are listed in the [lunar model credits](models/moon/SOURCES.md). The [Space Radar MIT notice](models/moon/Space-Radar-LICENSE.txt) accompanies the Lunokhod 1 and Chang’e 4 reconstructions.

## Инструменты разработки / Development tools

| Инструмент / Tool | Версия / Version | Лицензия / License | Где / Where |
|---|---|---|---|
| [gltf-transform](https://github.com/donmccurdy/glTF-Transform) (`@gltf-transform/cli`) | 4.5.1 | MIT, © Don McCurdy | `scripts/models/package.json`; сам пакет в репозитории не лежит / the package itself is not shipped |

## Python-пакеты для скриптов / Python packages for the scripts

Не входят в репозиторий, ставятся по `requirements.lock` (точные версии и хеши).
Not shipped; installed from `requirements.lock` (exact versions and hashes).

| Скрипт / Script | Пакеты / Packages |
|---|---|
| `updater/update.py` | sgp4 2.27 (MIT), PyYAML 6.0.3 (MIT) |
| `scripts/globe/build_globe.py` | numpy 2.4.6 (BSD-3-Clause), Pillow 12.3.0 (MIT-CMU), rasterio 1.4.4 (BSD-3-Clause), pyshp 3.1.6 (MIT) и их зависимости |
