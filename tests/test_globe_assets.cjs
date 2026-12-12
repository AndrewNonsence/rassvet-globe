const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(process.argv[2] || 'web/template/rassvet-tracker.html', 'utf8');
const start = html.indexOf('function globeTiers()');
const end = html.indexOf('/* текстуры создаются один раз на видеокарте', start);
assert.ok(start > 0 && end > start);
const source = html.slice(start, end) + html.match(/async function loadGlobeClouds\(\)\{[\s\S]*?\n\}/)[0];

test('all levels of the NASA pyramid are complete and the selected window wraps and clips', () => {
  const root=fs.existsSync('web/static/assets/earth')?'web/static/assets/earth':'assets/earth';
  const pick=vm.runInNewContext('('+html.match(/function detailWindow\([\s\S]*?\n\}/)[0]+')');
  assert.equal(pick(0,0,4100,3), null);
  for(const [density,side,cols] of [[6500,3,8],[11000,3,16],[11000,2,8]]){
    for(let i=0;i<cols;i++) for(let j=0;j<cols/2;j++){
      const file=root+'/bm1-'+cols+'-'+i+'-'+j+'.webp';
      const buf=fs.readFileSync(file);
      assert.equal(buf.toString('ascii',8,12),'WEBP');
      assert.equal(buf.readUInt16LE(26)&16383,1024);
      assert.equal(buf.readUInt16LE(28)&16383,1024);
    }
    for(const lon of [-540,-180,0,179.999,540]) for(const lat of [-90,-70,0,70,90]){
      const {tiles,grid}=pick(lon,lat,density,side);
      assert.equal(grid[2],cols);
      assert.equal(new Set(tiles.map(t=>t.key)).size,side*side);
      assert.ok(tiles.every(t=>fs.existsSync(root+'/bm1-'+t.key+'.webp')));
      assert.ok(tiles.every(t=>t.d>=tiles[0].d));
    }
  }
});

test('the local HYG sample is internally consistent and magnitude sorted',()=>{
  const root=fs.existsSync('web/static/assets/sky')?'web/static/assets/sky':'assets/sky';
  const buf=fs.readFileSync(root+'/hyg41.bin');
  assert.equal(buf.toString('ascii',0,4),'HYG4');
  assert.equal(buf.readUInt32LE(4),6114);
  assert.equal(buf.length,8+6114*6);
  for(let i=18;i<buf.length;i+=6) assert.ok(buf[i]>=buf[i-6]);
  assert.equal(fs.readFileSync(root+'/milky-way.webp').toString('ascii',8,12),'WEBP');
});

function harness() {
  const textures = {};
  for (const kind of ['color', 'relief', 'night', 'clouds'])
    textures[kind] = Object.fromEntries([1024, 2048, 4096].map(w => [w, kind + '-' + w]));
  const ctx = vm.createContext({
    AbortController, console: {warn() {}}, document: {hidden: false}, window: {devicePixelRatio: 3},
    navigator: {}, moonActive: false, ambient:{active:false}, mqCoarse: {matches: false}, PERFQ: {level: 0},
    S: {view: 'globe', vs: {longitude: 0, latitude: 0}}, GL3: {cloudsLive:false}, geoCache: {}, calls: [],
    deckgl: {props: {useDevicePixels: 1}, device: {gl: {getParameter: () => 2048}}},
    currentViewport: () => ({project: ([lon]) => [lon * 10, 0]}),
    renderFoot() {}, updateSpace() {}, loadEarthTextures() { ctx.fallback = true; },
    isMobileGPU: () => false,
    setTimeout(fn, ms) { return ms === 5000 ? setTimeout(fn, ms) : setImmediate(fn); },
    clearTimeout,
    async fetch(url) {
      ctx.calls.push(url);
      if (url === 'globe/globe.json') return {ok: true, json: () => ({textures, cloudLevels: [.1, .8]})};
      if (url === 'clouds/latest.json') return {ok: true, json: () => ({files: {2048: 'clouds-2048.2026-12-01.jpg'}, levels: [.2, .7]})};
      return {ok: !ctx.fail?.includes(url), blob: () => url};
    },
    async createImageBitmap(url) {
      const width = url.startsWith('clouds/')?2048:Number(url.split('-').pop());
      return {url, width, height: width / 2, close() { this.width = 0; }};
    }
  });
  vm.runInContext(source, ctx);
  return ctx;
}

test('first surface is local, failed live imagery retains the correct cloud levels', async () => {
  const ctx = harness();
  ctx.fail = ['clouds/clouds-2048.2026-12-01.jpg'];
  let first;
  await ctx.loadGlobeAssets(() => { first = ctx.calls.slice(); });
  assert(!ctx.calls.some(u=>u.includes('clouds')));
  await ctx.loadGlobeClouds();
  assert.ok(first.every(u => u.startsWith('globe/')));
  assert.ok(ctx.calls.includes('clouds/clouds-2048.2026-12-01.jpg'));
  assert.equal(ctx.GL3.cloudBitmap.url, 'globe/clouds-2048');
  assert.equal(ctx.GL3.cloudsLive, false);
  assert.deepEqual(ctx.GL3.cloudLevels, [.1, .8]);
});

test('the live cloud image and its levels replace the local pair together', async () => {
  const ctx = harness();
  await ctx.loadGlobeAssets(() => {});
  await ctx.loadGlobeClouds();
  assert.equal(ctx.GL3.cloudBitmap.url, 'clouds/clouds-2048.2026-12-01.jpg');
  assert.equal(ctx.GL3.cloudsLive, true);
  assert.deepEqual(ctx.GL3.cloudLevels, [.2, .7]);
  assert.ok(!ctx.calls.includes('globe/clouds-2048'));
});

test('a stalled live manifest times out without blocking the first surface or the next local tier', async () => {
  const ctx = harness();
  const local = ctx.fetch;
  const events = [];
  ctx.fetch = (url, opts) => {
    if (url !== 'clouds/latest.json') return local(url, opts);
    events.push('manifest');
    return new Promise((resolve, reject) => opts.signal.addEventListener('abort', () => {
      events.push('aborted');
      reject(new Error('timeout'));
    }));
  };
  ctx.setTimeout = fn => setImmediate(fn);
  ctx.clearTimeout = clearImmediate;
  await ctx.loadGlobeAssets(() => events.push('ready'));
  assert.equal(ctx.GL3.tex.id,1);
  await ctx.loadGlobeClouds();
  assert.deepEqual(events, ['ready', 'manifest', 'aborted']);
  assert.equal(ctx.GL3.cloudBitmap.url, 'globe/clouds-2048');
  assert.equal(ctx.GL3.cloudsLive, false);
});

test('a 2048 GPU reuses its uploaded colour texture without another fetch or a closed bitmap', async () => {
  const ctx = harness();
  ctx.deckgl.device.gl.getParameter = () => 2048;
  await ctx.loadGlobeAssets(() => {
    ctx.GL3.gpu = {id: 0};
    ctx.GL3.tex.color.close();
  });
  assert.equal(ctx.GL3.tex.id, 1);
  assert.equal(ctx.GL3.tex.color, null);
  assert.deepEqual(ctx.calls.filter(u => u.includes('color')), ['globe/color-2048']);
});

test('a failed texture upgrade preserves the complete first set and does not repeat the ready callback', async () => {
  const ctx = harness();
  ctx.fail = ['globe/relief-2048'];
  let ready = 0;
  await ctx.loadGlobeAssets(() => { ++ready; });
  assert.equal(ready, 1);
  assert.equal(ctx.GL3.tex.id, 0);
  assert.equal(ctx.GL3.tex.color.width, 2048);
  assert.equal(ctx.GL3.cloudsLive, false);
  assert.equal(ctx.GL3.pending, false);
});

test('network savings and low GPU quality bound the texture tiers', async () => {
  for (const connection of [{saveData: true}, {effectiveType: 'slow-2g'}, {effectiveType: '2g'}, {effectiveType: '3g'}]) {
    const ctx = harness();
    ctx.navigator.connection = connection;
    await ctx.loadGlobeAssets(() => {});
    assert.equal(ctx.GL3.tex.id, 0);
    await ctx.loadGlobeClouds();
    assert.ok(ctx.calls.every(u => u === 'globe/globe.json' || u.endsWith('-1024')));
  }
  const ctx = harness();
  ctx.deckgl.device.gl.getParameter = () => 4096;
  assert.equal(ctx.globeTiers().length, 3);
  assert.equal(ctx.needTex4096(), false);
  ctx.deckgl.props.useDevicePixels = 1.5;
  assert.equal(ctx.needTex4096(), true);
  ctx.PERFQ.level = 1;
  assert.equal(ctx.needTex4096(), false);
  assert.equal(ctx.globeTiers().length, 2);
  ctx.PERFQ.level = 2;
  assert.equal(ctx.globeTiers().length, 1);
});

test('upgrades wait for a visible Earth and recheck network and quality after the wait', async () => {
  const ctx = harness();
  ctx.document.hidden = true;
  let visible;
  ctx.document.addEventListener = (name, fn) => { visible = fn; };
  let step;
  ctx.setTimeout = fn => { step = fn; };
  const wait = ctx.waitGlobeUpgrade({});
  assert.equal(step, undefined);
  ctx.S.view = 'map';
  ctx.document.hidden = false;
  visible();
  await new Promise(setImmediate);
  assert.equal(typeof step, 'function');
  ctx.S.view = 'globe';
  ctx.moonActive = true;
  const resumeMap = step;
  step = undefined;
  resumeMap();
  await new Promise(setImmediate);
  assert.equal(typeof step, 'function');
  ctx.moonActive = false;
  ctx.navigator.connection = {saveData: true};
  step();
  assert.equal(await wait, false);
  ctx.navigator.connection = {};
  assert.equal(await ctx.waitGlobeUpgrade({}), true);
  ctx.PERFQ.level = 1;
  assert.equal(await ctx.waitGlobeUpgrade({lazy: true}), false);
});
