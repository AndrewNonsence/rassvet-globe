/* Coordinates are planetocentric degrees, north and east positive. */
(() => {
    'use strict';
    const tr = (ru, en) => ({ ru, en });
    const source = (ru, en, url) => ({ name: tr(ru, en), url });
    const siteArchive = source('NASA · каталог координат', 'NASA · site coordinates', 'https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_artifact_impacts.html');
    const chronology = source('NASA · история лунных миссий', 'NASA · lunar mission history', 'https://science.nasa.gov/moon/missions/');
    const china = tr('Китай, CNSA', 'China, CNSA');
    const india = tr('Индия, ISRO', 'India, ISRO');
    const ussr = tr('СССР', 'Soviet Union');
    const usa = tr('США, NASA', 'United States, NASA');
    const japan = tr('Япония, JAXA', 'Japan, JAXA');
    const orbit = tr('Окололунная орбита', 'Lunar orbit');
    const orbiter = tr('Орбитальная миссия', 'Orbiter');
    const returnedSamples = tr('Доставка лунного грунта', 'Sample return');
    const landing = (lat, lon) => ({ type: 'landing', lat, lon });
    const impact = (lat, lon) => ({ type: 'impact', lat, lon });

    function mission(details) {
        const entry = { kind: 'mission', target: null, ...details };
        if (entry.target && entry.target.type !== 'region') {
            const { lat, lon } = entry.target;
            const latitude = String(Math.abs(lat));
            const longitude = String(Math.abs(lon));
            entry.location = tr(
                `${entry.location.ru} · ${latitude.replace('.', ',')}° ${lat < 0 ? 'ю' : 'с'}. ш., ${longitude.replace('.', ',')}° ${lon < 0 ? 'з' : 'в'}. д.`,
                `${entry.location.en} · ${latitude}° ${lat < 0 ? 'S' : 'N'}, ${longitude}° ${lon < 0 ? 'W' : 'E'}`
            );
        }
        return entry;
    }

    const catalog = [
        mission({
            id: 'luna2', year: 1959, name: tr('Луна-2', 'Luna 2'), participants: ussr,
            status: tr('Первое попадание в Луну', 'First spacecraft to reach the Moon'),
            date: tr('13 сентября 1959 по UTC', '13 September 1959 UTC'),
            location: tr('Район Моря Дождей · оценка положения', 'Mare Imbrium region · estimated location'),
            target: { type: 'region', lat: 30, lon: 0 },
            description: tr('«Луна-2» стала первым аппаратом, достигшим другого небесного тела. При столкновении её радиосигнал оборвался. В архиве сохранилась оценка района удара, точное место неизвестно.', 'Luna 2 was the first spacecraft to reach another celestial body. Its radio signal stopped at impact. The archive gives an estimated area, and the exact impact site is unknown.'),
            sources: [chronology, siteArchive]
        }),
        mission({
            id: 'luna9', year: 1966, name: tr('Луна-9', 'Luna 9'), participants: ussr,
            status: tr('Первая мягкая посадка', 'First soft landing'),
            date: tr('Посадка 3 февраля 1966', 'Landed 3 February 1966'),
            location: tr('Океан Бурь · район поиска', 'Ocean of Storms · search area'),
            target: { type: 'region', lat: 7.1, lon: -64.4 },
            description: tr('Капсула пережила посадку, раскрыла лепестки корпуса и передала первые панорамы с поверхности Луны. На орбитальных снимках исследователи нашли возможные следы аппарата. Их ещё предстоит подтвердить.', 'The capsule survived touchdown, opened its petals and sent home the first panoramas from the lunar surface. Researchers have identified candidate spacecraft remains in orbital images. Their identity still needs confirmation.'),
            sources: [chronology, source('Исследование · поиск станции на снимках', 'Research paper · candidate landing site', 'https://www.nature.com/articles/s44453-025-00020-x')]
        }),
        mission({
            id: 'luna16', year: 1970, name: tr('Луна-16', 'Luna 16'), participants: ussr, status: returnedSamples,
            date: tr('Посадка 20 сентября 1970', 'Landed 20 September 1970'), target: landing(-0.5137, 56.3638),
            location: tr('Море Изобилия', 'Sea of Fertility'),
            description: tr('Станция пробурила грунт на базальтовой равнине. Впервые робот самостоятельно доставил образцы Луны на Землю. В капсуле был 101 грамм лунного материала.', 'The lander drilled into a basalt plain. For the first time, a robotic spacecraft returned samples from the Moon to Earth. Its capsule carried 101 grams of lunar material.'),
            sources: [source('NASA · образцы «Луны-16»', 'NASA · Luna 16 samples', 'https://science.nasa.gov/photojournal/luna-16/'), siteArchive]
        }),
        mission({
            id: 'apollo17', year: 1972, name: tr('Аполлон-17', 'Apollo 17'), participants: usa,
            status: tr('Экспедиция с геологом', 'Crewed geology expedition'),
            date: tr('Посадка 11 декабря 1972', 'Landed 11 December 1972'), target: landing(20.1911, 30.7723),
            location: tr('Долина Таурус — Литтров', 'Taurus–Littrow valley'),
            description: tr('Во время последней высадки программы «Аполлон» геолог Харрисон Шмитт заметил оранжевый грунт. Под микроскопом в нём увидели крошечные стеклянные шарики — застывшие капли древнего вулканического фонтана.', 'During the final Apollo landing, geologist Harrison Schmitt spotted orange soil. Under a microscope its tiny glass beads revealed their origin as droplets from an ancient volcanic fire fountain.'),
            sources: [source('NASA · оранжевый грунт', 'NASA · orange soil sample', 'https://ares.jsc.nasa.gov/interaction/lmdp/diskdetails.cfm?class=Orange+Soil&disk=80'), siteArchive]
        }),
        mission({
            id: 'kaguya', year: 2007, name: tr('Кагуя · SELENE', 'Kaguya · SELENE'), participants: japan,
            status: tr('Картография с орбиты', 'Orbital mapping'), date: tr('2007–2009', '2007–2009'),
            location: tr('Юго-восток видимой стороны · район падения', 'Southeastern near side · impact area'), target: impact(-65.5, 80.4),
            description: tr('Стереокамера «Кагуи» снимала одни и те же участки под разными углами. Так исследователи восстановили форму гор и кратеров. Метка показывает, где японский аппарат завершил полёт 10 июня 2009 года.', 'Kaguya’s stereo camera photographed terrain from two angles so researchers could reconstruct the shapes of mountains and craters. The marker shows where the Japanese orbiter ended its flight on 10 June 2009.'),
            sources: [source('JAXA · миссия «Кагуя»', 'JAXA · Kaguya mission', 'https://www.isas.jaxa.jp/en/missions/spacecraft/past/kaguya.html'), siteArchive]
        }),
        mission({
            id: 'change1', year: 2007, name: tr('Чанъэ-1', 'Chang’e 1'), participants: china,
            status: tr('Картография с орбиты', 'Orbital mapping'), date: tr('2007–2009', '2007–2009'),
            location: tr('Море Изобилия · место завершения полёта', 'Sea of Fertility · end of mission'), target: impact(-1.5, 52.36),
            description: tr('Первый китайский лунный аппарат составил карту всей Луны, включая невидимое с Земли полушарие. После 16 месяцев работы диспетчеры направили его к поверхности. Метка показывает место удара 1 марта 2009 года.', 'China’s first lunar spacecraft mapped the entire Moon, including the hemisphere hidden from Earth. Controllers steered it into the surface after 16 months. The marker shows the impact site on 1 March 2009.'),
            sources: [source('CNSA · карта и завершение миссии', 'CNSA · mapping and end of mission', 'https://www.cnsa.gov.cn/english/n6465652/n6465653/c6478763/content.html')]
        }),
        mission({
            id: 'chandrayaan1', year: 2008, name: tr('Чандраян-1', 'Chandrayaan-1'), participants: india, status: orbiter,
            date: tr('2008–2009', '2008–2009'), location: orbit,
            description: tr('Первая индийская лунная миссия исследовала минералы с орбиты. В отражённом солнечном свете приборы нашли спектральные следы воды и гидроксила на поверхности. От аппарата также отделился зонд, который достиг южной полярной области.', 'India’s first lunar mission mapped minerals from orbit. Instruments found the spectral signatures of water and hydroxyl in sunlight reflected from the surface. A separate impact probe reached the south polar region.'),
            sources: [source('ISRO · миссия и приборы', 'ISRO · mission and instruments', 'https://www.isro.gov.in/ISRO_EN/Chandrayaan_1.html'), source('ISRO · результаты измерений', 'ISRO · science results', 'https://www.isro.gov.in/SpaceOnWheels.html')]
        }),
        mission({
            id: 'lro', year: 2009, name: tr('Лунный разведывательный орбитальный аппарат · LRO', 'Lunar Reconnaissance Orbiter · LRO'),
            participants: usa, status: orbiter, date: tr('Запуск 18 июня 2009', 'Launched 18 June 2009'), location: orbit,
            description: tr('Камеры LRO снимают лунные ландшафты, а лазерный высотомер измеряет расстояние до поверхности по времени возвращения импульса. Из таких измерений складывается карта высот. На снимках видны даже посадочные ступени и следы луноходов.', 'LRO images the terrain, while its laser altimeter times returning light pulses to measure the distance to the ground. These measurements build an elevation map. Its cameras can even resolve landing stages and rover tracks.'),
            sources: [source('NASA · приборы LRO', 'NASA · LRO instruments', 'https://science.nasa.gov/mission/lro/about/')]
        }),
        mission({
            id: 'lcross', year: 2009, name: tr('LCROSS · удар в кратере Кабеус', 'LCROSS · Cabeus impact'),
            participants: usa, status: tr('Эксперимент с ударным зондом', 'Impactor experiment'),
            date: tr('9 октября 2009', '9 October 2009'), location: tr('Кратер Кабеус · удар ступени Centaur', 'Cabeus crater · Centaur impact'),
            target: impact(-84.6796, -48.7093),
            description: tr('Ступень Centaur ударила по дну кратера, куда не попадает солнечный свет. Следовавший за ней зонд успел измерить состав поднятого облака до собственного удара. В выбросах учёные обнаружили воду.', 'A spent Centaur stage struck a crater floor in permanent shadow. A trailing spacecraft sampled the plume before its own impact. Scientists detected water in the material the first impact threw up.'),
            sources: [source('NASA · как искали воду', 'NASA · the search for water', 'https://science.nasa.gov/mission/lcross/'), siteArchive]
        }),
        mission({
            id: 'change2', year: 2010, name: tr('Чанъэ-2', 'Chang’e 2'), participants: china, status: orbiter,
            date: tr('Запуск 1 октября 2010', 'Launched 1 October 2010'), location: orbit,
            description: tr('По снимкам «Чанъэ-2» Китай составил карту всей Луны с разрешением около семи метров на пиксель. Эти наблюдения помогли подготовить следующие миссии, которым предстояло спуститься к поверхности.', 'Chang’e 2 images yielded a global lunar map at about seven metres per pixel. The observations helped prepare China’s next missions for the descent to the surface.'),
            sources: [source('CNSA · картография программы «Чанъэ»', 'CNSA · Chang’e mapping programme', 'https://www.cnsa.gov.cn/n6758823/n6758844/n10518102/n10518157/c10570760/content.html')]
        }),
        mission({
            id: 'change3', year: 2013, name: tr('Чанъэ-3 · Юйту', 'Chang’e 3 · Yutu'), participants: china,
            status: tr('Посадка с луноходом', 'Rover delivery'), date: tr('Посадка 14 декабря 2013', 'Landed 14 December 2013'),
            location: tr('Море Дождей', 'Sea of Rains'), target: landing(44.1214, -19.5117),
            description: tr('Первая китайская мягкая посадка на Луне состоялась рядом с кратером шириной 450 метров. С платформы съехал «Юйту» («Нефритовый заяц») и около двух месяцев исследовал окрестности, прежде чем потерял способность передвигаться.', 'China’s first soft landing on the Moon took place beside a 450-metre-wide crater. Yutu, the Jade Rabbit rover, explored its surroundings for about two months before losing the ability to drive.'),
            sources: [source('LROC · аппарат и луноход', 'LROC · lander and rover', 'https://lroc.im-ldi.com/visit/exhibits/1/gallery/9'), siteArchive]
        }),
        {
            id: 'apollo11',
            year: 1969,
            kind: 'mission',
            name: tr('Аполлон-11', 'Apollo 11'),
            status: tr('Пилотируемая посадка', 'Crewed landing'),
            date: tr('Посадка 20 июля 1969', 'Landed 20 July 1969'),
            participants: tr('NASA, США', 'NASA, United States'),
            location: tr('Море Спокойствия · 0,67416° с. ш., 23,47314° в. д.', 'Sea of Tranquility · 0.67416° N, 23.47314° E'),
            target: { type: 'landing', lat: 0.67416, lon: 23.47314 },
            description: tr(
                'Нил Армстронг и Базз Олдрин высадились на модуле «Игл», собрали образцы пород и установили научные приборы. На орбите их ждал Майкл Коллинз. Все трое вернулись на Землю 24 июля.',
                'Neil Armstrong and Buzz Aldrin landed in Eagle, collected rock samples and deployed scientific instruments. Michael Collins waited in lunar orbit. All three returned to Earth on 24 July.'
            ),
            sources: [
                source('LROC · место посадки и маршрут', 'LROC · landing site and traverse', 'https://lroc.im-ldi.com/featured_sites/apollo-11/simple-traverse'),
                source('NASA · миссия и экипаж', 'NASA · mission and crew', 'https://www.nasa.gov/mission/apollo-11/')
            ],
            model: {
                file: 'models/moon/apollo11.glb',
                kind: 'official',
                credit: tr('Лунный модуль Apollo · NASA, Michael D. Carbajal', 'Apollo Lunar Module · NASA, Michael D. Carbajal'),
                url: 'https://science.nasa.gov/3d-resources/apollo-lunar-module/'
            }
        },
        {
            id: 'luna17',
            year: 1970,
            kind: 'mission',
            name: tr('Луна-17 · Луноход-1', 'Luna 17 · Lunokhod 1'),
            status: tr('Посадка с луноходом', 'Rover delivery'),
            date: tr('Посадка 17 ноября 1970', 'Landed 17 November 1970'),
            participants: tr('СССР', 'Soviet Union'),
            location: tr('Море Дождей · 38,23764° с. ш., 35,00163° з. д.', 'Sea of Rains · 38.23764° N, 35.00163° W'),
            target: { type: 'landing', lat: 38.23764, lon: -35.00163 },
            description: tr(
                'Метка указывает посадочную платформу «Луны-17». С неё по трапам съехал «Луноход-1». Под управлением экипажа на Земле он прошёл по Морю Дождей более 10 км.',
                'The marker identifies the Luna 17 landing platform. Lunokhod 1 rolled down its ramps and travelled more than 10 km across the Sea of Rains under the control of a crew on Earth.'
            ),
            sources: [
                source('LROC · координаты платформы', 'LROC · platform coordinates', 'https://lroc.im-ldi.com/images/938'),
                source('LROC · платформа и луноход', 'LROC · lander and rover', 'https://lroc.im-ldi.com/images/402')
            ],
            model: {
                file: 'models/moon/luna17.glb',
                kind: 'reconstruction',
                credit: tr('Луноход-1 · Space Radar', 'Lunokhod 1 · Space Radar'),
                url: 'https://models.spaceradar.ai/lunokhod-1/'
            }
        },
        {
            id: 'change4',
            year: 2019,
            kind: 'mission',
            name: tr('Чанъэ-4', 'Chang’e 4'),
            status: tr('Посадка на обратной стороне', 'Far-side landing'),
            date: tr('Посадка 3 января 2019', 'Landed 3 January 2019'),
            participants: tr('Китай, CNSA · международные научные приборы', 'China, CNSA · international science payloads'),
            location: tr('Кратер Фон Карман · 45,4561° ю. ш., 177,5885° в. д.', 'Von Kármán crater · 45.4561° S, 177.5885° E'),
            target: { type: 'landing', lat: -45.4561, lon: 177.5885 },
            description: tr(
                '«Чанъэ-4» совершил первую мягкую посадку на обратной стороне Луны и доставил луноход «Юйту-2». Из кратера Фон Карман аппараты передавали данные на Землю через спутник-ретранслятор «Цюэцяо».',
                'Chang’e 4 made the first soft landing on the lunar far side and deployed the Yutu 2 rover. The lander and rover communicated with Earth from Von Kármán crater through the Queqiao relay satellite.'
            ),
            sources: [
                source('LROC · измерения места посадки', 'LROC · landing site measurements', 'https://lroc.im-ldi.com/images/1100'),
                source('CNSA · результаты миссии', 'CNSA · mission results', 'https://www.cnsa.gov.cn/english/n6465719/c6805233/content.html')
            ],
            model: {
                file: 'models/moon/change4.glb',
                kind: 'reconstruction',
                credit: tr('Посадочный аппарат «Чанъэ-4» · Space Radar', 'Chang’e 4 lander · Space Radar'),
                url: 'https://models.spaceradar.ai/change-4/'
            }
        },
        mission({
            id: 'grail', year: 2011, name: tr('GRAIL · Эбб и Флоу', 'GRAIL · Ebb and Flow'), participants: usa, status: orbiter,
            date: tr('2011–2012', '2011–2012'), location: orbit,
            description: tr('Два спутника шли друг за другом по одной орбите. Там, где притяжение было чуть сильнее, менялось расстояние между ними. По этим крошечным сдвигам учёные узнали, как распределена масса под поверхностью Луны.', 'Two spacecraft followed one another around the Moon. Slight changes in gravity altered the distance between them. Those tiny shifts revealed how mass is distributed beneath the lunar surface.'),
            sources: [source('NASA · измерение гравитации', 'NASA · measuring gravity', 'https://science.nasa.gov/mission/grail/')]
        }),
        mission({
            id: 'chandrayaan2', year: 2019, name: tr('Чандраян-2', 'Chandrayaan-2'), participants: india,
            status: tr('Орбитальный аппарат и попытка посадки', 'Orbiter and landing attempt'),
            date: tr('Удар 6 сентября 2019 по UTC', 'Impact on 6 September 2019 UTC'),
            location: tr('Южное нагорье · место удара «Викрама»', 'Southern highlands · Vikram impact site'), target: impact(-70.8810, 22.7840),
            description: tr('Посадочный аппарат «Викрам» разбился при спуске. Его обломки нашли, сравнив снимки до и после удара. Орбитальная часть экспедиции продолжила работу со своей камерой и приборами для изучения Луны.', 'The Vikram lander crashed during descent. Its debris was located by comparing images taken before and after impact. The orbiter continued its own mission, imaging the Moon and studying its surface.'),
            sources: [source('ISRO · орбитальная часть миссии', 'ISRO · orbiter mission', 'https://www.isro.gov.in/Chandrayaan_2.html'), siteArchive]
        }),
        mission({
            id: 'change5', year: 2020, name: tr('Чанъэ-5', 'Chang’e 5'), participants: china, status: returnedSamples,
            date: tr('Посадка 1 декабря 2020', 'Landed 1 December 2020'),
            location: tr('Океан Бурь', 'Ocean of Storms'), target: landing(43.0576, -51.9161),
            description: tr('Китайский аппарат собрал грунт в Океане Бурь. Взлётная ступень доставила его на орбиту, где образцы передали аппарату для полёта к Земле. В лаборатории попал 1 731 грамм лунного материала.', 'The spacecraft collected soil in the Ocean of Storms. Its ascent stage carried the samples into lunar orbit for transfer to the Earth-bound spacecraft. Laboratories received 1,731 grams of lunar material.'),
            sources: [source('LROC · место сбора образцов', 'LROC · sampling site', 'https://lroc.im-ldi.com/images/1186'), source('CNSA · возврат образцов', 'CNSA · sample return', 'https://www.cnsa.gov.cn/n6758823/n6758844/n10518102/n10518157/c10570760/content.html')]
        }),
        mission({
            id: 'danuri', year: 2022, name: tr('Данури', 'Danuri'), participants: tr('Республика Корея, KARI · NASA', 'Republic of Korea, KARI · NASA'),
            status: orbiter, date: tr('Выход на орбиту в декабре 2022', 'Entered lunar orbit in December 2022'), location: orbit,
            description: tr('Первый корейский лунный спутник снимает поверхность и измеряет магнитное поле. Его чувствительная камера ShadowCam использует свет, отражённый соседними склонами, чтобы заглянуть в кратеры, где Солнце не поднимается над горизонтом.', 'Korea’s first lunar orbiter images the surface and measures its magnetic field. Its sensitive ShadowCam uses light scattered by nearby slopes to see inside craters where the Sun never rises above the horizon.'),
            sources: [source('KARI · научные данные «Данури»', 'KARI · Danuri science data', 'https://www.kari.re.kr/eng/contents/198'), chronology]
        }),
        mission({
            id: 'artemis1', year: 2022, name: tr('Артемида I', 'Artemis I'), participants: tr('NASA и ESA', 'NASA and ESA'),
            status: tr('Беспилотное испытание корабля', 'Uncrewed test flight'), date: tr('Ноябрь — декабрь 2022', 'November–December 2022'),
            location: tr('Дальняя ретроградная орбита', 'Distant retrograde orbit'),
            description: tr('В первом полёте программы «Артемида» корабль «Орион» без экипажа облетел Луну и проверил системы для будущих астронавтов. На обратном пути его теплозащитный экран испытали при входе в атмосферу Земли с лунной траектории.', 'On the first Artemis flight, an uncrewed Orion travelled around the Moon to test systems for future astronauts. Its return put the heat shield to the test at lunar reentry speed.'),
            sources: [source('NASA · полёт «Ориона»', 'NASA · Orion’s flight', 'https://www.nasa.gov/mission/artemis-i/')]
        }),
        mission({
            id: 'luna25', year: 2023, name: tr('Луна-25', 'Luna 25'), participants: tr('Россия, Роскосмос', 'Russia, Roscosmos'),
            status: tr('Потеря аппарата перед посадкой', 'Loss before landing'), date: tr('Удар 19 августа 2023', 'Impact on 19 August 2023'),
            location: tr('Кратер Понтекулан G · вероятное место удара', 'Pontécoulant G crater · probable impact site'), target: impact(-57.865, 61.360),
            description: tr('«Луна-25» должна была исследовать грунт на юге Луны. После нештатного манёвра станция столкнулась с поверхностью. На снимках LRO у расчётного места удара появился новый кратер диаметром около десяти метров.', 'Luna 25 was intended to study soil in the lunar south. After an off-nominal manoeuvre the spacecraft struck the surface. LRO images revealed a new crater about ten metres across near the predicted impact site.'),
            sources: [source('LROC · снимки до и после удара', 'LROC · before and after impact', 'https://lroc.im-ldi.com/images/1311')]
        }),
        mission({
            id: 'chandrayaan3', year: 2023, name: tr('Чандраян-3', 'Chandrayaan-3'), participants: india,
            status: tr('Посадка с луноходом', 'Rover delivery'), date: tr('Посадка 23 августа 2023', 'Landed 23 August 2023'),
            location: tr('Южное нагорье · посадка «Викрама»', 'Southern highlands · Vikram landing site'), target: landing(-69.3741, 32.32),
            description: tr('«Викрам» доставил луноход «Прагьян» в высокие южные широты. Там лазерный прибор лунохода испарял крошечные порции грунта и по их свечению определял химический состав. Так на месте подтвердили присутствие серы.', 'Vikram delivered the Pragyan rover to the high southern latitudes. A laser aboard the rover vaporised tiny spots of soil. The resulting glow identified the elements present and confirmed sulphur at the site.'),
            sources: [source('ISRO · результаты «Прагьян»', 'ISRO · Pragyan results', 'https://www.isro.gov.in/Chandrayaan3.html'), siteArchive]
        }),
        mission({
            id: 'slim', year: 2024, name: tr('SLIM', 'SLIM'), participants: japan, status: tr('Испытание точной посадки', 'Precision landing test'),
            date: tr('Посадка 19 января 2024 по UTC', 'Landed 19 January 2024 UTC'),
            location: tr('Кратер Сиоли', 'Shioli crater'), target: landing(-13.316, 25.251),
            description: tr('Японская станция сопоставляла видимые кратеры с бортовой картой, чтобы уточнить своё положение при снижении. Она оказалась примерно в 55 метрах от заданной точки и передала изображения камней в окрестностях.', 'The Japanese lander matched the craters it saw with an onboard map to determine its position during descent. It reached the surface about 55 metres from the target and imaged rocks nearby.'),
            sources: [source('JAXA · результаты посадки', 'JAXA · landing results', 'https://www.jaxa.jp/press/2024/01/20240125-1_j.html'), siteArchive]
        }),
        mission({
            id: 'im1', year: 2024, name: tr('IM-1 · Одиссей', 'IM-1 · Odysseus'), participants: tr('США, Intuitive Machines и NASA', 'United States, Intuitive Machines and NASA'),
            status: tr('Коммерческая посадка', 'Commercial landing'), date: tr('Посадка 22 февраля 2024', 'Landed 22 February 2024'),
            location: tr('У кратера Малаперт A', 'Near Malapert A crater'), target: landing(-80.13, 1.44),
            description: tr('«Одиссей» совершил первую коммерческую мягкую посадку на Луну. При касании аппарат накренился, что осложнило связь. Орбитальная камера LRO нашла его примерно в 300 километрах от южного полюса.', 'Odysseus made the first commercial soft landing on the Moon. It tipped over at touchdown, complicating communications. LRO located it about 300 kilometres from the south pole.'),
            sources: [source('NASA · снимок и координаты', 'NASA · image and coordinates', 'https://www.nasa.gov/missions/lro/nasas-lro-images-intuitive-machines-odysseus-lander/'), chronology]
        }),
        mission({
            id: 'change6', year: 2024, name: tr('Чанъэ-6', 'Chang’e 6'), participants: china, status: returnedSamples,
            date: tr('Посадка 1 июня 2024 по UTC', 'Landed 1 June 2024 UTC'),
            location: tr('Бассейн Аполлон · обратная сторона', 'Apollo basin · far side'), target: landing(-41.6385, -153.9852),
            description: tr('«Чанъэ-6» впервые доставил на Землю грунт с обратной стороны Луны — почти два килограмма. Аппарат сел в бассейне Аполлон внутри ещё более крупной впадины Южный полюс — Эйткен. Образцы позволяют сравнить историю двух полушарий.', 'Chang’e 6 brought the first far-side samples to Earth, almost two kilograms in all. It landed in the Apollo basin inside the much larger South Pole–Aitken basin. The samples let scientists compare the histories of the two hemispheres.'),
            sources: [source('LROC · место посадки', 'LROC · landing site', 'https://www.lroc.im-ldi.com/images/1374'), source('CNSA · образцы с обратной стороны', 'CNSA · far-side samples', 'https://www.cnsa.gov.cn/english/n6465652/n6465653/c10650772/content.html')]
        }),
        mission({
            id: 'blueghost1', year: 2025, name: tr('Blue Ghost 1', 'Blue Ghost 1'), participants: tr('США, Firefly Aerospace и NASA', 'United States, Firefly Aerospace and NASA'),
            status: tr('Научная посадочная станция', 'Science lander'), date: tr('Посадка 2 марта 2025', 'Landed 2 March 2025'),
            location: tr('Море Кризисов', 'Sea of Crises'), target: landing(18.562, 61.810),
            description: tr('Станция доставила десять приборов NASA на равнину, залитую древней лавой. Они изучали грунт, пыль и окружающую среду в течение лунного дня. Под конец миссии камеры передали виды заката над Морем Кризисов.', 'Blue Ghost delivered ten NASA payloads to an ancient lava plain. They investigated the soil, dust and surrounding environment through the lunar day. As the mission drew to a close, its cameras recorded sunset over the Sea of Crises.'),
            sources: [source('NASA · результаты лунного дня', 'NASA · science through the lunar day', 'https://www.nasa.gov/news-release/nasa-science-continues-after-fireflys-first-moon-mission-concludes/'), siteArchive]
        }),
        mission({
            id: 'im2', year: 2025, name: tr('IM-2 · Афина', 'IM-2 · Athena'), participants: tr('США, Intuitive Machines и NASA', 'United States, Intuitive Machines and NASA'),
            status: tr('Посадка в полярном кратере', 'Landing in a polar crater'), date: tr('Посадка 6 марта 2025', 'Landed 6 March 2025'),
            location: tr('Район горы Мутон', 'Mons Mouton region'), target: landing(-84.7906, 29.1957),
            description: tr('«Афина» несла бур для исследования полярного грунта. Она легла набок в кратере шириной около 20 метров, и бур не смог достать до поверхности. Аппарат успел передать часть данных до завершения работы.', 'Athena carried a drill to explore polar soil. It came to rest on its side in a crater about 20 metres wide, leaving the drill unable to reach the ground. The spacecraft returned some data before operations ended.'),
            sources: [source('LROC · положение аппарата', 'LROC · lander location', 'https://lroc.im-ldi.com/featured_sites/im2/flip-book'), source('NASA · итоги миссии', 'NASA · mission results', 'https://www.nasa.gov/news-release/nasa-receives-some-data-before-intuitive-machines-ends-lunar-mission/')]
        }),
        mission({
            id: 'resilience', year: 2025, name: tr('HAKUTO-R M2 · Resilience', 'HAKUTO-R M2 · Resilience'), participants: tr('Япония, ispace', 'Japan, ispace'),
            status: tr('Попытка посадки', 'Landing attempt'), date: tr('Удар 5 июня 2025 по UTC', 'Impact on 5 June 2025 UTC'),
            location: tr('Море Холода', 'Sea of Cold'), target: impact(60.4445, -4.5880),
            description: tr('Аппарат японской компании ispace разбился на вулканической равнине Моря Холода. При сравнении орбитальных снимков до и после снижения виден тёмный след со светлым ореолом. Его оставил грунт, разлетевшийся при ударе.', 'The Japanese company ispace lost its lander on the volcanic plains of Mare Frigoris. Before-and-after orbital images show a dark mark with a faint bright halo left by soil scattered in the impact.'),
            sources: [source('LROC · новый след на поверхности', 'LROC · fresh impact mark', 'https://lroc.im-ldi.com/images/1456')]
        }),
        mission({
            id: 'artemis2', year: 2026, name: tr('Артемида II', 'Artemis II'), participants: tr('NASA, Канадское космическое агентство и ESA', 'NASA, Canadian Space Agency and ESA'),
            status: tr('Пилотируемый облёт', 'Crewed flyby'), date: tr('Облёт 6 апреля 2026', 'Lunar flyby on 6 April 2026'),
            location: tr('Траектория за обратной стороной Луны', 'Flyby behind the lunar far side'),
            description: tr('Четверо астронавтов на «Орионе» облетели Луну. Это был первый полёт людей к ней после «Аполлона-17». Экипаж фотографировал рельеф обратной стороны и увидел солнечное затмение, когда Луна закрыла Солнце от корабля.', 'Four astronauts flew Orion around the Moon, the first human voyage there since Apollo 17. They photographed far-side terrain and saw a solar eclipse as the Moon passed between Orion and the Sun.'),
            sources: [source('NASA · миссия и экипаж', 'NASA · mission and crew', 'https://www.nasa.gov/mission/artemis-ii/'), source('NASA · наблюдения в полёте', 'NASA · flyby observations', 'https://www.nasa.gov/news-release/nasa-welcomes-record-setting-artemis-ii-moonfarers-back-to-earth/')]
        }),
        mission({
            id: 'change7', year: 2026, name: tr('Чанъэ-7', 'Chang’e 7'), participants: tr('Китай, CNSA · международные научные приборы', 'China, CNSA · international payloads'),
            status: tr('Планируемая полярная миссия', 'Planned polar mission'), date: tr('Перенос запуска объявлен 23 августа 2026', 'Launch postponement announced 23 August 2026'),
            location: tr('Целевой район · южный полюс Луны', 'Target region · lunar south pole'),
            target: { type: 'region', lat: -90, lon: 0 },
            description: tr('Миссию готовят к поиску водяного льда и изучению рельефа южного полюса. В августе 2026 года китайское космическое ведомство сообщило о переносе запуска за пределы запланированного на год окна. На глобусе показан район исследований.', 'The mission is being prepared to search for water ice and study terrain around the south pole. In August 2026 China announced that the launch could not take place in that year’s planned window. The globe shows the intended study region.'),
            sources: [source('Китайская пилотируемая космическая программа · перенос запуска', 'China Manned Space Agency · postponement', 'https://www.cmse.gov.cn/xwzx/202608/t20260823_57750.html'), source('CNSA · научные цели', 'CNSA · science objectives', 'https://www.cnsa.gov.cn/english/n6465652/n6465653/c6813273/content.html')]
        }),
        {
            id: 'ilrs',
            year: 2025,
            kind: 'station',
            name: tr('МНЛС', 'ILRS'),
            status: tr('Проект научной станции', 'Proposed research station'),
            date: tr('План CNSA от 24 апреля 2025', 'CNSA plan dated 24 April 2025'),
            participants: tr('Китай и Россия с международными партнёрами', 'China and Russia with international partners'),
            location: tr('Район южного полюса · площадка уточняется', 'South polar region · site to be determined'),
            // Pole coordinates center the camera on the region, without placing a station marker.
            target: { type: 'region', lat: -90, lon: 0 },
            description: tr(
                'Международная научная лунная станция задумана для длительных наблюдений, экспериментов и изучения местных ресурсов. План CNSA предусматривает наземную и орбитальную части. Цель первого этапа — создать базовую станцию у южного полюса к 2035 году.',
                'The International Lunar Research Station is designed for long-term observations, experiments and research into local resources. The CNSA plan includes surface and orbital facilities, with a target of 2035 for a basic station near the south pole.'
            ),
            sources: [
                source('CNSA · район и этапы проекта', 'CNSA · region and project phases', 'https://www.cnsa.gov.cn/english/n6465652/n6465653/c10670178/content.html'),
                source('CNSA и Роскосмос · совместное заявление', 'CNSA and Roscosmos · joint statement', 'https://www.cnsa.gov.cn/english/n6465668/n6465670/c6811967/content.html')
            ],
            model: {
                file: 'models/moon/ilrs.glb',
                kind: 'reconstruction',
                credit: tr('Поверхностная часть · «Рассвет», по материалам CNSA и Роскосмоса', 'Surface facilities · Rassvet, based on CNSA and Roscosmos materials'),
                url: 'https://www.cnsa.gov.cn/english/n6465645/n6465648/c6812150/content.html'
            }
        },
        {
            id: 'gateway',
            year: 2026,
            kind: 'station',
            name: tr('Gateway', 'Gateway'),
            status: tr('Разработка приостановлена', 'Development paused'),
            date: tr('По материалам NASA от 5 октября 2026', 'NASA report dated 5 October 2026'),
            participants: tr('NASA, ESA, JAXA, Канадское космическое агентство и Космический центр им. Мохаммеда бин Рашида (ОАЭ)', 'NASA, ESA, JAXA, Canadian Space Agency and Mohammed Bin Rashid Space Centre (UAE)'),
            location: tr('Проектная окололунная гало-орбита (NRHO)', 'Planned near-rectilinear halo orbit (NRHO)'),
            target: null,
            description: tr(
                'Станцию проектировали для работы экипажей на окололунной орбите и поддержки высадок. В проекте один виток занимал около 6,5 суток. В 2026 году NASA приостановило разработку Gateway в прежнем виде и переключилось на инфраструктуру лунной базы.',
                'Gateway was designed to host crews in lunar orbit and support surface expeditions. Its planned orbit had a period of about 6.5 days. In 2026 NASA paused Gateway development in its original form and shifted its focus to surface infrastructure.'
            ),
            sources: [
                source('NASA · статус программы', 'NASA · program status', 'https://ntrs.nasa.gov/citations/20260003168'),
                source('NASA · проект орбиты и участники', 'NASA · planned orbit and partners', 'https://www.nasa.gov/gateway-frequently-asked-questions/')
            ],
            model: {
                file: 'models/moon/gateway.glb',
                kind: 'official',
                credit: tr('NASA/JSC, Gateway Program Office · Alberto G. Bertolin и Bradley W. Reynolds', 'NASA/JSC, Gateway Program Office · Alberto G. Bertolin and Bradley W. Reynolds'),
                url: 'https://science.nasa.gov/3d-resources/gateway-lunar-space-station/'
            }
        }
    ];
    // Model preparation uniformly frames every GLB with the Y axis pointing up.
    for (const {model} of catalog) {
        if (!model) continue;
        model.center = [0, 0, 0];
        model.radius = 1;
        model.upAxis = 'Y';
    }
    window.RASSVET_MOON_CATALOG = catalog;
})();
