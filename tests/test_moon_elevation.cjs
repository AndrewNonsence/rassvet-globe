// Run with node --test tests/test_moon_elevation.cjs. The synthetic byte at each
// site encodes x within its tile; distinct block headers encode tile coordinates.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const modulePath = ['web/static/moon/elevation.js', 'moon/elevation.js']
  .map(relative => path.join(root, relative)).find(file => fs.existsSync(file));
const source = fs.readFileSync(modulePath, 'utf8');

function makeViewer() {
  const seen = [];
  const pending = new Set();
  const owner = new AbortController();
  let maxPending = 0;
  async function fetch(url, {signal}) {
    assert.match(url, /^\/terrain\/dem-(16|64)-\d+-\d+\.bin$/);
    seen.push(url);
    pending.add(url);
    maxPending = Math.max(pending.size, maxPending);
    await new Promise(resolve => setImmediate(resolve));
    pending.delete(url);
    signal.throwIfAborted();
    const [, level, row, col] = url.match(/dem-(\d+)-(\d+)-(\d+)/).map(Number);
    const bytes = new Uint8Array(156);
    const view = new DataView(bytes.buffer);
    const side = level === 64 ? 1440 : 720;
    view.setUint32(0, 0x4c484531);
    view.setUint16(4, side, true);
    view.setUint16(6, 6, true);
    for (let i = 0; i < 36; i++) {
      const low = -5000 + row * 100 + col * 10 + i;
      view.setInt16(8 + i * 4, low, true);
      view.setInt16(10 + i * 4, low + 255, true);
    }
    view.setUint16(152, 0xffd8);
    view.setUint16(154, side);
    return {ok: true, arrayBuffer: async () => bytes.buffer};
  }
  async function createImageBitmap(blob) {
    const side = new DataView(await blob.arrayBuffer()).getUint16(2);
    return {width: side, height: side, close() {}};
  }
  class OffscreenCanvas {
    getContext() {
      return {drawImage() {}, getImageData(x, y, side) {
        const data = new Uint8Array(side * side * 4);
        for (let i = 0; i < data.length; i += 4) data[i] = ((i / 4) % side) % 256;
        return {data};
      }};
    }
  }
  const context = {window: {}, fetch, Blob, AbortController, createImageBitmap, OffscreenCanvas};
  vm.runInNewContext(source, context);
  const viewer = context.window.RassvetMoonElevation.create('/terrain', owner.signal);
  async function ready() {
    do { await new Promise(resolve => setImmediate(resolve)); } while (pending.size);
  }
  return {viewer, seen, ready, owner, maxPending: () => maxPending};
}

function pixel(x, y) {
  const side = 1440;
  x = ((x % 23040) + 23040) % 23040;
  y = Math.max(0, Math.min(11519, y));
  const col = Math.floor(x / side), row = Math.floor(y / side);
  const localX = x % side, localY = y % side;
  return -5000 + row * 100 + col * 10 + Math.floor(localY / 240) * 6 +
    Math.floor(localX / 240) + localX % 256;
}

test('interpolates all four tile corners and wraps the antimeridian', async () => {
  const {viewer, ready, seen, maxPending} = makeViewer();
  viewer.prepare(0, -180, 12);
  assert.equal(viewer.sample(0, -180), null);
  await ready();
  assert.equal(viewer.quality(0, -180), 64);
  const expected = (pixel(-1, 5759) + pixel(0, 5759) + pixel(-1, 5760) + pixel(0, 5760)) / 4000;
  for (const lon of [-540, -180, 180, 540]) assert.equal(viewer.sample(0, lon), expected);
  assert.equal(maxPending(), 2);
  assert.equal(seen.length, new Set(seen).size);
  const revision = viewer.revision;
  viewer.prepare(0, 180, 12);
  await ready();
  assert.equal(viewer.revision, revision);
  viewer.destroy();
  assert.equal(viewer.sample(0, -180), null);
});

test('clamps both poles and chooses the coarse tier at wider range', async () => {
  const {viewer, ready, owner} = makeViewer();
  for (const lat of [90, -90]) {
    viewer.prepare(lat, 0, 12);
    await ready();
    assert.equal(viewer.sample(lat, 0), (pixel(11519, lat > 0 ? 0 : 11519) +
      pixel(11520, lat > 0 ? 0 : 11519)) / 2000);
    assert.equal(viewer.sample(lat * 2, 0), viewer.sample(lat, 0));
  }
  viewer.prepare(-25, 100, 900);
  await ready();
  assert.equal(viewer.quality(-25, 100), 16);
  viewer.prepare(0, 10, 12);
  owner.abort();
  const revision = viewer.revision;
  await ready();
  assert.equal(viewer.revision, revision);
  assert.equal(viewer.quality(-25, 100), 0);
});
