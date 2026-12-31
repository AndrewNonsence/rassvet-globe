const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(process.argv[2] || 'web/template/rassvet-tracker.html', 'utf8');
function source(from, to) {
  const start = html.indexOf(from);
  const end = html.indexOf(to, start + from.length);
  assert.ok(start >= 0 && end > start, from);
  return html.slice(start, end);
}

test('early script hints match the URLs and credentials used by the loader', () => {
  const tags = [...html.matchAll(/<link rel="preload" as="script" crossorigin="anonymous" href="([^"]+)">/g)];
  const libs = [...source('const LIBS=[', 'const box=').matchAll(/'(vendor\/[^']+\.js)'/g)];
  assert.deepEqual(tags.map(m => m[1]), libs.map(m => m[1]));
  assert.equal(libs.length, 3);
  assert.match(source('const load=(l,url,ms)', 'const to=setTimeout'), /crossOrigin='anonymous'/);
});

test('the first globe requests overlap library loading and are consumed once, including on Save-Data', async () => {
  const boot = source('window.__startRassvet =', '/* ================= Реестр систем');
  assert.match(boot, /preloadGlobe\(maxTextureSize\);\s*await librariesReady/);
  for (const [saveData, failure] of [[false, ''], [true, ''], [false, 'globe/globe.json'], [false, 'globe/night']]) {
    const calls = [], closed = [];
    const textures = {color: {1024: 'small', 2048: 'day'}, relief: {1024: 'relief'}, night: {1024: 'night'}};
    let fallback = 0, ready = 0;
    const ctx = vm.createContext({
      GL3: {maxTextureSize: 4096}, deckgl: null, navigator: {connection: {saveData}}, PERFQ: {level: 2},
      S: {}, ambient: {}, updateSpace() {}, renderFoot() {}, loadEarthTextures() { ++fallback; },
      updateCloudControls() {},
      console: {warn() {}}, async fetch(url) {
        calls.push(url);
        if (url === failure) throw Error('offline');
        return {ok: true, json: async () => ({textures}), blob: async () => url};
      },
      createImageBitmap: url => ({url, close() { closed.push(url); }})
    });
    vm.runInContext(source('function globeTiers()', '/* текстуры создаются один раз на видеокарте'), ctx);
    ctx.GL3.earlyGlobe = ctx.preloadGlobe(4096);
    await ctx.GL3.earlyGlobe;
    await new Promise(setImmediate); // first response may fail before the libraries arrive
    const expected = ['globe/globe.json'];
    if (failure !== expected[0]) expected.push(saveData ? 'globe/small' : 'globe/day', 'globe/relief', 'globe/night');
    assert.deepEqual(calls, expected);
    await ctx.loadGlobeAssets(() => { ++ready; });
    assert.deepEqual(calls, expected);
    assert.equal(ready, 1);
    assert.equal(fallback, Number(!!failure));
    assert.equal(ctx.GL3.pending, false);
    if (failure) assert.equal(ctx.GL3.failed, true);
    else assert.equal(ctx.GL3.tex.color.url, expected[1]);
    if (failure === 'globe/night') assert.deepEqual(closed, ['globe/day', 'globe/relief']);
  }
});

test('each overlay group waits for a painted frame and pauses through a gesture', () => {
  let now = 0;
  const ctx = vm.createContext({
    deckgl: {props: {layers: []}}, document: {}, ambient: {}, GL3: {}, S: {view: 'globe'},
    POINTERS: new Set(), lastInteract: 0, lastZoomAt:-Infinity, zoomMotion:null, performance: {now: () => now}, geoCache: {},
    photoGlobe: () => ctx.S.view === 'globe' && !!ctx.GL3.tex
  });
  vm.runInContext(source('const startupLayers=', 'function tick()'), ctx);
  const paint = (id, time) => {
    now = time;
    ctx.deckgl.props.layers = [{id}];
    ctx.startupPainted();
  };
  assert.equal(ctx.layerPhase(500), 0);
  paint('base', 500);
  assert.equal(ctx.layerPhase(850), 0);
  ctx.GL3.tex = {};
  assert.equal(ctx.layerPhase(1400), 0);
  paint('earth', 1400);
  ctx.POINTERS.add(1);
  assert.equal(ctx.layerPhase(1900), 0);
  ctx.POINTERS.clear();
  ctx.lastInteract = 1900;
  assert.equal(ctx.layerPhase(1950), 0);
  ctx.zoomMotion={};
  assert.equal(ctx.layerPhase(2150),0);
  ctx.zoomMotion=null;
  ctx.lastZoomAt=1870;
  assert.equal(ctx.layerPhase(2180),0);
  assert.equal(ctx.layerPhase(2200), 1);
  assert.equal(ctx.geoCache, null);
  assert.equal(ctx.layerPhase(3000), 1);
  paint('earth', 3000);
  assert.equal(ctx.layerPhase(3200), 2);
  paint('earth', 3200);
  assert.equal(ctx.layerPhase(3400), 3);
  assert.equal(ctx.layerPhase(3800), 3);
});

test('2D, a missing globe and a stalled download all advance from the visible base map', () => {
  for (const [view, failed, wait] of [['map', false, 300], ['globe', true, 300], ['globe', false, 1100]]) {
    const ctx = vm.createContext({
      deckgl: {props: {layers: [{id: 'base'}]}}, document: {}, ambient: {}, GL3: {failed}, S: {view},
      POINTERS: new Set(), lastInteract: 0, lastZoomAt:-Infinity, zoomMotion:null, performance: {now: () => 0}, geoCache: {}, photoGlobe: () => false
    });
    vm.runInContext(source('const startupLayers=', 'function tick()'), ctx);
    for (let i=1; i<=3; i++) {
      ctx.startupPainted();
      assert.equal(ctx.layerPhase(i*wait), i);
    }
  }
});

test('focusing or clearing an empty search stays local, and typing consults the deferred catalogue', () => {
  const handlers = {}, field = {value: '', addEventListener(name, fn) { handlers[name] = fn; }};
  const calls = [];
  const context = vm.createContext({
    $: () => field, window: {addEventListener(name, fn) { handlers[name] = fn; }},
    systems: [{loadFailed: false}], loadDeferredSystems: (...args) => calls.push(args), runSearch() {}
  });
  vm.runInContext(source("const sq=$('#sq');", "sq.addEventListener('blur'"), context);
  handlers.focus();
  field.value = '  '; handlers.input();
  assert.deepEqual(calls, []);
  field.value = '44714'; handlers.input();
  assert.deepEqual(calls, [[true]]);
  context.systems[0].loadFailed = true;
  handlers.online();
  assert.deepEqual(calls, [[true], [true, true]]);
});

test('a deferred catalogue remains retryable, and concurrent consumers share one request', async () => {
  const sys = {cfg: {id: 'starlink'}, enabled: false, pendingSrc: 'data-starlink.abc.json', sats: []};
  let calls = 0;
  const context = vm.createContext({
    systems: [sys], sats: [], pos: new Float64Array(), valid: new Uint8Array(),
    location: {hash: '#v=g&s=44714'}, URLSearchParams, readHash: () => { context.selectedFromHash = true; },
    fetch: async () => (++calls === 1 ? {ok: false, status: 503} : {ok: true, json: async () => ({rows: [[44714]]})}),
    whenIdle: fn => fn(), addCatalog: (group, block) => {
      const sat = {norad: block.rows[0][0]}; group.sats.push(sat); context.sats.push(sat);
    },
    console: {warn() {}, info() {}}, $: () => ({hidden: true}),
    renderSystems() {}, renderGrowth() {}, assignColors() {}, refreshCharset() {}, filtersChanged() {}, updateBanner() {}
  });
  vm.runInContext(source('async function loadDeferredSystems(', '/* видимость:'), context);
  await context.loadDeferredSystems();
  assert.equal(calls, 0);
  await context.loadDeferredSystems(true);
  assert.equal(sys.loadFailed, true);
  assert.equal(sys.pendingSrc, 'data-starlink.abc.json');
  await context.loadDeferredSystems(true);
  assert.equal(calls, 1);
  sys.enabled = true;
  await Promise.all([context.loadDeferredSystems(false, true), context.loadDeferredSystems(true)]);
  assert.equal(calls, 2);
  assert.equal(sys.sats.length, 1);
  assert.equal(sys.pendingSrc, null);
  assert.equal(sys.loadFailed, false);
  assert.equal(context.selectedFromHash, true);
});

function observatory(fetch) {
  const nodes = new Map(), events = {};
  function $(id) {
    if (!nodes.has(id)) nodes.set(id, {
      hidden: true, dataset: {}, classList: {toggle() {}, remove(){}, add() {}},
      setAttribute(key, value) { this[key] = value; }, querySelector: $,
      focus() {}, scrollIntoView() {}
    });
    return nodes.get(id);
  }
  const sys = {cfg: {id: 'starlink'}, enabled: false, pendingSrc: 'starlink.json', sats: []};
  const sats = [57179, 25544].map((norad, idx) => ({idx, norad, name: String(norad), sys}));
  const ctx = vm.createContext({
    $, events, fetch, systems: [sys], sats, visList: [0], pos: new Float64Array(6), valid: new Uint8Array(2),
    S: {view: 'globe', vs: {longitude: 0, latitude: 0, zoom: 1}, selected: 0, time: {sim: 0}},
    document: {addEventListener() {}, querySelectorAll: () => []},
    window: {addEventListener: (key, fn) => { events[key] = fn; }},
    location: {hash: ''}, URLSearchParams, console: {warn() {}, info() {}}, LANG: 'en',
    reduceMotion: {matches: false}, PERFQ: {}, ATMO: {}, NEAR_ZOOM: [8], POINTERS: new Set(),
    performance: {now: () => 10000}, clearTimeout() {}, setTimeout() {},
    satellite: {gstime() {}}, canPredictOrbit: sat => !sat.stale, propagateGeo: () => [0, 0, 400],
    subsolar: () => ({lon: 0, lat: 0}), nearAngle: n => n, clampVS: v => v, dispAltKm: n => n,
    fitEarthZoom: () => 1, orbitFitZoom: () => 2, deckgl: {setProps() {}}, updateAtmo() {},
    D2R: Math.PI / 180, R2D: 180 / Math.PI, LOC: () => 'en',
    photoGlobe: () => false, geoLayers: () => [], nightLayer() {}, drawAtmoGL() {},
    deck: {ScatterplotLayer: class {}}, t: key => key, whenIdle: fn => fn(),
    addCatalog(group, block) {
      for (const [norad, name] of block.rows) {
        const sat = {idx: sats.length, norad, name, sys: group};
        sats.push(sat);
        group.sats.push(sat);
      }
    },
    renderSystems() {}, renderGrowth() {}, assignColors() {}, refreshCharset() {}, filtersChanged() {}, updateBanner() {}
  });
  vm.runInContext([
    source('async function loadDeferredSystems(', '/* видимость:'),
    source('function satByNorad(', 'function readHash('),
    source('const ambient={', '/* ================= Хвосты:'),
    'globalThis.state=ambient; ambient.active=true; ambient.saved={}; initAmbient();'
  ].join('\n'), ctx);
  return ctx;
}

const starlink = {ok: true, json: async () => ({rows: [[44714, 'STARLINK-1008']]})};

test('a direct observatory link waits for its NORAD outside the active filters', async () => {
  let release;
  const ctx = observatory(() => new Promise(resolve => { release = resolve; }));
  const opening = ctx.openObservatory('44714');
  ctx.state.flight.ms = 34000;
  ctx.autoRotate(10000, 100);
  assert.equal(ctx.state.flight.target, null);
  assert.equal(ctx.$('#ambientSubtitle').textContent, 'catalog.loading');
  release(starlink);
  await opening;
  ctx.drawAmbient(0);
  assert.equal(ctx.$('#ambientScene').dataset.norad, 44714);
  assert.equal(ctx.$('#ambientTitle').textContent, 'STARLINK-1008');
  assert.equal(ctx.systems[0].enabled, false);
  assert.equal(ctx.S.selected, 0);
});

test('the observatory distinguishes invalid, absent and stale targets from an ordinary route', async () => {
  let calls = 0;
  const ctx = observatory(async () => { calls++; return starlink; });
  await ctx.openObservatory('25544');
  assert.equal(ctx.state.flight.target.norad, 25544);
  ctx.sats[1].stale = true;
  ctx.applyFlight(ctx.state.flight);
  assert.equal(ctx.state.flight.target, null);
  assert.equal(ctx.state.flight.status, 'route.unavailable');
  await ctx.openObservatory('invalid');
  assert.equal(ctx.state.flight.status, 'route.badNorad');
  assert.equal(calls, 0);
  await ctx.openObservatory('999999');
  ctx.state.flight.ms = 34000;
  ctx.autoRotate(10000, 100);
  assert.equal(ctx.state.flight.target, null);
  ctx.drawAmbient(0);
  assert.equal(ctx.$('#ambientSubtitle').textContent, 'route.notFound');
  ctx.chooseRoute('observatory');
  assert.equal(ctx.state.flight.target.norad, 57179);
  ctx.state.flight.ms = 34000;
  ctx.autoRotate(10000, 100);
  assert.equal(ctx.state.flight.scene, 'orbit');
});

test('a failed direct download can be retried from the scene controls', async () => {
  let calls = 0;
  const ctx = observatory(async () => ++calls === 1 ? {ok: false, status: 503} : starlink);
  await ctx.openObservatory('44714');
  ctx.drawAmbient(0);
  assert.equal(ctx.state.flight.target, null);
  assert.equal(ctx.$('#ambientSubtitle').textContent, 'catalog.failed');
  assert.equal(ctx.$('#ambientNext')['aria-label'], 'catalog.retry');
  ctx.$('#ambientNext').onclick();
  await new Promise(setImmediate);
  assert.equal(ctx.state.flight.target.norad, 44714);
  assert.equal(calls, 2);
});

test('leaving, choosing another route or moving the globe cancels a late direct transition', async () => {
  for (const cancel of [ctx => ctx.events.pagehide(), ctx => ctx.chooseRoute('journey'), ctx => ctx.setRoute('orbit')]) {
    let release;
    const ctx = observatory(() => new Promise(resolve => { release = resolve; }));
    const opening = ctx.openObservatory('44714');
    cancel(ctx);
    const flight = ctx.state.flight;
    release(starlink);
    await opening;
    assert.equal(ctx.state.flight, flight);
  }
});

test('light catalogue keeps the epoch distinct from publication and supports an offline retry', async () => {
  class Element {
    constructor() { this.children = []; this.value = ''; this.dataset = {}; this.classList = {remove() {}}; }
    add(item) { this.children.push(item); }
    before(item) { this.previousElementSibling = item; }
    append(...items) { this.children.push(...items); }
    appendChild(item) { this.children.push(item); return item; }
    replaceChildren(fragment) { this.children = fragment.children; }
    setAttribute(name, value) { this[name] = value; }
    querySelector(name) { return get(name); }
  }
  const nodes = new Map();
  function get(id) { if (!nodes.has(id)) nodes.set(id, new Element()); return nodes.get(id); }
  const cfg = {id: 'stations', name: {en: 'Stations', ru: 'Станции'}, format: 'catalog', dataKey: 'data-stations'};
  const published = '2026-11-15T16:43:32Z';
  get('registry').textContent = JSON.stringify({systems: [cfg]});
  get('data-meta').textContent = JSON.stringify({generatedAt: published});
  get('data-stations').textContent = JSON.stringify({src: 'stations.json'});
  const raw = html.match(/<script type="application\/json" id="data-stations">([\s\S]*?)<\/script>/)[1];
  const iss = JSON.parse(raw).rows.find(r => r[0] === 25544);
  const old = [...iss]; old[0] = 99; old[9] = '2000-01-01T00:00:00Z';
  const unknown = [...iss]; unknown[0] = 100; unknown[9] = null;
  let network = false;
  const context = vm.createContext({
    document: {documentElement: {lang: 'en', dataset: {}}, getElementById: get,
      createElement: () => new Element(), createDocumentFragment: () => new Element()},
    Option: class {}, window: {addEventListener() {}}, location: {hash: ''}, URLSearchParams,
    requestAnimationFrame: fn => setImmediate(fn),
    fetch: async () => ({ok: network, status: 503, json: async () => ({rows: [iss, old, unknown]})})
  });
  vm.runInContext(source('function startLiteCatalog()', '/* Загрузчик библиотек:'), context);
  context.startLiteCatalog();
  const paint = async () => { await new Promise(setImmediate); await new Promise(setImmediate); };
  await paint();
  assert.equal(get('liteRetry').hidden, false);
  network = true;
  get('liteRetry').onclick(); await paint();
  assert.equal(get('liteRetry').hidden, true);
  assert.equal(get('liteRows').children.length, 3);
  const details = get('liteRows').children.map(n => n.children[0]);
  assert.match(details[0].children[0].textContent, /ISS.*25544/);
  assert.ok(details[0].children[2].textContent.includes(new Date(iss[9]).toISOString().slice(0, 19).replace('T', ' ')+' UTC'));
  assert.match(details[1].children[2].textContent, /too old for the map/);
  assert.match(details[2].children[2].textContent, /unknown$/);
  assert.match(get('liteInfo').textContent, /Catalogue published/);
  get('liteSearch').value = '25544'; get('liteSearch').oninput();
  assert.equal(get('liteRows').children.length, 1);
  assert.equal(get('liteRows').children[0].children[0].open, true);
  const project = get('label[for="liteSystem"]').previousElementSibling;
  vm.runInContext(source('function rosProject(lang)', '// Общие обозначения'), context);
  context.document.createTextNode = text => ({textContent: text});
  project.open = true; project.ontoggle();
  assert.match(project.children[1].textContent, /Nauka currently flies with the ISS/);
  const headings = project.children[2].children.filter(el => ['Nauka','Node','Science and power','Airlock'].includes(el.textContent));
  assert.equal(headings.length, 4);
});
