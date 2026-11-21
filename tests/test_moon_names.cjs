const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

test('IAU feature picking respects scale, nested craters, wraparound and empty terrain', async t => {
  const root = path.resolve(__dirname, '..');
  const staticDir = fs.existsSync(path.join(root, 'web/static/moon')) ? path.join(root, 'web/static') : root;
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    requests++;
    return new Response(fs.readFileSync(url));
  });
  const {loadLunarNames} = await import(pathToFileURL(path.join(staticDir, 'moon/names.js')));
  assert.equal(requests, 0);
  const [atlas, same] = await Promise.all([loadLunarNames(), loadLunarNames()]);
  assert.equal(atlas, same);
  assert.equal(requests, 1);
  const pick = (...args) => atlas.lookup(...args);
  assert.equal(pick(-58.8199,-12.428,0.1,'en').officialName, 'Clavius D');
  assert.equal(pick(-58.8199,-12.428,12,'en').officialName, 'Clavius');
  assert.equal(pick(-13.5028,179.99,1).id, pick(-13.5028,-180.01,1).id);
  assert.equal(pick(-13.5028,179.99,1).officialName, 'Racah');
  assert.equal(pick(-89.67,129.78,0.1).officialName, 'Shackleton');
  assert.equal(pick(8.3487,30.8346,5).name, 'Море Спокойствия');
  assert.equal(pick(-20.38,128.97,0.2).id, 6108);
  assert.equal(pick(0,170,0.05), null);
  assert.equal(pick(91,130,0.5), null);
});
