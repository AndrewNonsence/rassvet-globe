const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const deck = require('../vendor/deck.gl@9.4.0/dist.min.js');
const html = fs.readFileSync(process.argv[2] || 'web/template/rassvet-tracker.html', 'utf8');

function source(from, to) {
  const start = html.indexOf(from), end = html.indexOf(to, start + from.length);
  assert.ok(start > 0 && end > start, from);
  return html.slice(start, end);
}
function harness() {
  const nodes = {};
  const ctx = vm.createContext({
    deck, URLSearchParams, performance, innerWidth: 390, innerHeight: 844,
    D2R: Math.PI / 180, EARTH_RM: 6370972, GLOBE_MAX_ZOOM: 10.5,
    S: {view: 'globe', trueScale: false, selected: -1, time: {live: true},
      vs: {longitude: 75, latitude: 52, zoom: 2, pitch: 16, bearing: 20}},
    FOLLOW: {mode: '', i: -1}, ambient: {active: false}, sats: [{elem: {}}, {elem: {}}], visList: [0,1],
    valid: [1,1], pos: new Float64Array([15,20,19100, 0,0,35786]),
    trackStamp: 4, trackCache: {t: 100}, tailCache: {key: 'old'}, satLabelKey: 'old',
    satLabelData: [{}], geoCache: [{}], labelsDirty: false, altiKey: 'old',
    stopFollow() {}, updateAtmo() {}, updateNav() {}, renderCardLive() {},
    deckgl: {setProps(props) { Object.assign(this, props); }},
    $: id => nodes[id] ??= {}
  });
  vm.runInContext([
    source('function dispAltKm(', 'function orbitInfo('),
    source('function makeView()', 'let deckgl=null'),
    source('const clampZoom =', 'const nearAngle ='),
    source('function orbitFitZoom(', 'function setView('),
    source('function viewHash()', 'async function shareView()')
  ].join('\n'), ctx);
  return ctx;
}

test('switch changes display only, clears geometry caches, restores the camera and records shared scale', () => {
  const c = harness();
  const original = {...c.S.vs}, positions = c.pos.slice();
  assert.equal(c.dispAltKm(1200), 1200);
  assert.equal(c.dispAltKm(35786), 1200 + 1400 * Math.log10(35786 / 1200));
  c.setOrbitScale(true);
  assert.equal(c.dispAltKm(35786), 35786);
  assert.equal(c.dispAltKm(19100), 19100);
  assert.equal(c.dispAltKm(420), 420);
  assert.deepEqual(c.pos, positions);
  assert.equal(c.trackCache.t, null);
  assert.equal(c.tailCache.key, '');
  assert.equal(c.satLabelData.length, 0);
  assert.equal(c.$('#tOrbitScale').checked, true);
  assert.equal(c.$('#orbitFit').hidden, false);
  assert.equal(new URLSearchParams(c.viewHash()).get('scale'), 'true');
  assert.ok(c.S.vs.zoom < 0 && c.S.vs.zoom >= c.S.vs.minZoom);
  c.S.vs.longitude = 120;
  c.fitOrbits();
  c.setOrbitScale(false);
  for (const [k,v] of Object.entries(original)) assert.equal(c.S.vs[k], v);
  assert.equal(c.S.vs.minZoom, 0);
  assert.equal(c.$('#tOrbitScale').checked, false);
  assert.equal(c.$('#orbitFit').hidden, true);
  assert.equal(new URLSearchParams(c.viewHash()).has('scale'), false);
  assert.deepEqual(c.pos, positions);
});

test('real deck.gl projection fits GLONASS and GEO, including depth on the far side', () => {
  const c = harness();
  c.setOrbitScale(true);
  for (const [width, height] of [[320,568],[390,844],[844,390],[1440,900]]) {
    c.innerWidth = width;
    c.innerHeight = height;
    for (const latitude of [0,52,-75,89]) for (const h of [19100,35786]) {
      const zoom = c.orbitFitZoom(latitude, h);
      const viewState = c.clampVS({longitude: 0, latitude, zoom});
      const vp = c.makeView().makeViewport({width, height, viewState});
      let radius = 0;
      for (let lon = -180; lon < 180; lon += 10) for (let lat = -90; lat <= 90; lat += 10) {
        const [x,y,z] = vp.project([lon,lat,h*1000]);
        assert.ok(x > 0 && x < width && y > 0 && y < height && Math.abs(z) < 1,
          JSON.stringify({width,height,latitude,h,lon,lat,x,y,z,zoom}));
        radius = Math.max(radius, Math.hypot(x - width/2, y - height/2));
      }
      assert.ok(radius > .20 * Math.min(width,height));
    }
  }
});

test('fitting reads visible systems and catalogue apogee before worker positions arrive', () => {
  const c = harness();
  c.valid[1] = 0;
  c.sats[1].cat = {satcat: [35000, 36000]};
  assert.equal(c.orbitExtent(), 36000);
  c.visList = [0];
  assert.equal(c.orbitExtent(), 19100);
  c.visList = [];
  assert.equal(c.orbitExtent(), 1200);
});

test('a wider orbit or rotated phone updates the overview and respects manual zoom', () => {
  const c = harness();
  c.visList = [0];
  c.setOrbitScale(true);
  const initial = c.S.vs.zoom;
  c.visList.push(1);
  c.refreshOrbitFit();
  assert.ok(c.S.vs.zoom < initial);
  const portrait = c.S.vs.zoom;
  c.innerWidth = 844;
  c.innerHeight = 390;
  c.refreshOrbitFit();
  assert.ok(c.S.vs.zoom < portrait);
  c.S.vs.zoom = 3;
  c.visList = [];
  c.refreshOrbitFit();
  assert.equal(c.S.vs.zoom, 3);
});
