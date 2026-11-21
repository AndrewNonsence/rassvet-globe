/* IAU/USGS Gazetteer of Planetary Nomenclature. East longitude, planetocentric latitude. */
const radiusKm = 1737.4;
const radians = Math.PI / 180;
const catalogue = new URL('../assets/moon/terrain/names.json', import.meta.url);
const wrap = lon => ((lon + 180) % 360 + 360) % 360 - 180;

const types = {
  AA: ['Кратер','Crater'], SF: ['Спутниковый кратер','Satellite crater'],
  RI: ['Борозда','Rille'], LF: ['Ориентир экспедиции','Astronaut-named feature'],
  MO: ['Горный рельеф','Mountain'], DO: ['Гряда','Ridge'], ME: ['Лунное море','Lunar sea'],
  LC: ['Лунное озеро','Lunar lake'], CA: ['Цепочка кратеров','Crater chain'],
  VA: ['Долина','Valley'], SI: ['Залив','Bay'], PR: ['Мыс','Cape'],
  RU: ['Уступ','Scarp'], ST: ['Место посадки','Landing site'], PA: ['Лунное болото','Lunar marsh'],
  AL: ['Альбедная деталь','Albedo feature'], PL: ['Равнина','Plain'], OC: ['Лунный океан','Lunar ocean']
};
const russianNames = {
  'Mare Anguis':'Море Змеи','Mare Australe':'Море Южное','Mare Cognitum':'Море Познанное',
  'Mare Crisium':'Море Кризисов','Mare Fecunditatis':'Море Изобилия','Mare Frigoris':'Море Холода',
  'Mare Humboldtianum':'Море Гумбольдта','Mare Humorum':'Море Влажности','Mare Imbrium':'Море Дождей',
  'Mare Ingenii':'Море Мечты','Mare Insularum':'Море Островов','Mare Marginis':'Море Краевое',
  'Mare Moscoviense':'Море Москвы','Mare Nectaris':'Море Нектара','Mare Nubium':'Море Облаков',
  'Mare Orientale':'Море Восточное','Mare Serenitatis':'Море Ясности','Mare Smythii':'Море Смита',
  'Mare Spumans':'Море Пены','Mare Tranquillitatis':'Море Спокойствия','Mare Undarum':'Море Волн',
  'Mare Vaporum':'Море Паров','Oceanus Procellarum':'Океан Бурь','Sinus Iridum':'Залив Радуги',
  'Sinus Medii':'Центральный Залив','Sinus Roris':'Залив Росы','Sinus Aestuum':'Залив Зноя',
  'Montes Alpes':'Альпы','Montes Apenninus':'Апеннины','Montes Caucasus':'Кавказ','Vallis Alpes':'Альпийская долина',
  'Palus Putredinis':'Болото Гниения','Palus Somni':'Болото Сна','Lacus Mortis':'Озеро Смерти',
  Tycho:'Тихо',Copernicus:'Коперник',Tsiolkovskiy:'Циолковский',Aristarchus:'Аристарх',
  Archimedes:'Архимед',Aristoteles:'Аристотель',Eratosthenes:'Эратосфен',Kepler:'Кеплер',
  Plato:'Платон',Clavius:'Клавий',Ptolemaeus:'Птолемей',Gagarin:'Гагарин',Korolev:'Королёв',
  Mendeleev:'Менделеев',Vavilov:'Вавилов',Euler:'Эйлер',Newton:'Ньютон',Shackleton:'Шеклтон',
  Daedalus:'Дедал',Theophilus:'Теофил',Langrenus:'Лангрен',Petavius:'Петавий',
  Gassendi:'Гассенди',Grimaldi:'Гримальди',Picard:'Пикар',Torricelli:'Торричелли',
  Hertzsprung:'Герцшпрунг','Von Kármán':'Фон Карман',Schrödinger:'Шрёдингер',
  Humboldt:'Гумбольдт',Bailly:'Байи',Amundsen:'Амундсен',Schickard:'Шиккард'
};

function display(feature, lang) {
  const {id, officialName, code, diameterKm, lat, lon} = feature;
  const type = (types[code] || ['Ориентир','Landmark'])[lang === 'ru' ? 0 : 1];
  let name = officialName;
  if (lang === 'ru') {
    const parent = code === 'SF' && /^(.*) ([A-Z])$/.exec(name);
    name = russianNames[name] || (parent && russianNames[parent[1]] ? russianNames[parent[1]] + ' ' + parent[2] : name);
    if (feature.isCrater) name = 'Кратер ' + name;
  } else if (feature.isCrater) {
    name += ' crater';
  }
  return {id, name, type, officialName, diameterKm, lat, lon, url:'https://planetarynames.wr.usgs.gov/Feature/' + id};
}

// The Gazetteer describes centres, sizes and bounds, not mapped shorelines.
// Use spherical crater rims and conservative ellipses for other areas.
function indexNames(rows) {
  const bands = Array.from({length:180}, () => []);
  const band = lat => Math.min(179, Math.max(0, Math.floor(lat + 90)));
  for (const [id, officialName, code, latE4, lonE4, diameterMetres, south, north, west, east] of rows) {
    const lat = latE4 / 10000, lon = lonE4 / 10000, diameterKm = diameterMetres / 1000;
    const radius = diameterKm / 2;
    const angularRadius = radius / radiusKm;
    const isCrater = code === 'AA' || code === 'SF';
    const feature = {id, officialName, code, lat, lon, diameterKm, radius, isCrater,
      cosLat:Math.cos(lat*radians), chordSquared:4*Math.sin(angularRadius/2)**2};
    let low = lat - angularRadius / radians, high = lat + angularRadius / radians;
    if (!isCrater && south < north && west < east && south / 10000 < lat && north / 10000 > lat) {
      const xWest = wrap(lon - west/10000), xEast = wrap(east/10000 - lon);
      if (xWest > 0 && xEast > 0) {
        feature.bounds = {south:lat-south/10000, north:north/10000-lat, west:xWest, east:xEast};
        low = south / 10000;
        high = north / 10000;
      }
    }
    for (let i = band(low-0.02); i <= band(high+0.02); i++) bands[i].push(feature);
  }
  return {
    lookup(lat, lon, kmPerPixel, lang='ru') {
      if (!Number.isFinite(lat) || Math.abs(lat)>90 || !Number.isFinite(lon)) return null;
      lon = wrap(lon);
      const scale = Number.isFinite(kmPerPixel) && kmPerPixel > 0 ? kmPerPixel : 0.1;
      const cosLat = Math.cos(lat*radians);
      let best = null, bestRadius = Infinity, bestOffset = Infinity;
      for (const feature of bands[band(lat)]) {
        // Keep sub-pixel craters from taking over their visible parent on the globe.
        const point = feature.code === 'ST' || (!feature.radius && !feature.bounds);
        if (point ? scale > 0.2 : feature.diameterKm && feature.diameterKm < 3 * scale) continue;
        const dy = lat-feature.lat, dx = wrap(lon-feature.lon);
        let offset;
        if (feature.bounds && !point) {
          const b = feature.bounds;
          offset = (dy/(dy<0?b.south:b.north))**2 + (dx/(dx<0?b.west:b.east))**2;
          // The published bounding box of a winding valley or rille can also
          // enclose neighbouring terrain. Only identify its central vicinity.
          if (['RI','VA','DO','CA','RU','MO'].includes(feature.code)) offset *= 3;
        } else {
          // Chord distance is stable even for tiny craters and across 180°.
          const chord = 4*(Math.sin(dy*radians/2)**2 + cosLat*feature.cosLat*Math.sin(dx*radians/2)**2);
          const limit = point ? (Math.max(0.06,Math.min(0.5,3*scale))/radiusKm)**2 : feature.chordSquared;
          offset = chord / limit;
        }
        if (offset > 1 || !Number.isFinite(offset)) continue;
        const radius = point ? 0 : feature.radius;
        if (radius < bestRadius || (radius === bestRadius && offset < bestOffset)) {
          best = feature; bestRadius = radius; bestOffset = offset;
        }
      }
      return best ? display(best,lang) : null;
    }
  };
}

let pending;
export function loadLunarNames() {
  if (!pending) pending = fetch(catalogue).then(response => {
    if (!response.ok) throw Error('Lunar name catalogue: HTTP ' + response.status);
    return response.json();
  }).then(data => indexNames(data.rows)).catch(error => {pending = null; throw error;});
  return pending;
}
