const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');
const atlasPath = ['web/static/moon/atlas.js', 'moon/atlas.js']
  .map(p => path.join(root, p)).find(p => fs.existsSync(p));
const atlas = import(pathToFileURL(atlasPath).href);
test('lunar flights remain bounded, use the short turn and default to orbit', async()=>{
  const {flightPose,interpolate}=await import(pathToFileURL(path.join(path.dirname(atlasPath),'flight.js')).href);
  for(const name of ['orbit','far','shadow','rise']){
    for(let i=0;i<1000;i+=3){
      const pose=flightPose(name,i,.46);
      assert(Math.abs(pose.lat)<90 && Math.abs(pose.lon)<=180);
      assert(pose.tilt>=0 && pose.tilt<=72 && pose.range>=1000);
      assert.equal(!!pose.earth,name==='rise');
    }
  }
  const base=flightPose('orbit',0,1);
  assert.deepEqual(flightPose('__proto__',0,1),base);
  const mid=interpolate({...base,lon:179},{...base,lon:-179},.5);
  assert.equal(Math.abs(mid.lon),180);
  const rise=flightPose('rise',0,1);
  assert.deepEqual(interpolate(base,rise,1),rise);
  assert.deepEqual(interpolate(rise,base,1),base);
  for(const size of [2048,4096,'rise']){
    const file=path.resolve(path.dirname(atlasPath),'../assets/moon/terrain/lola-slope-v1-'+size+'.jpg');
    const data=fs.readFileSync(file);
    assert.equal(data.readUInt16BE(0),0xffd8);
    assert(data.length<=(size===4096?4000000:size==='rise'?2000000:1000000));
  }
});
const R = 1737.4, rad = Math.PI / 180;
const scale = (a, k) => a.map(v => v * k);
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function camera(lat, lon, range, tilt, bearing, width = 1440, height = 900) {
  const s = Math.sin(lat*rad), c = Math.cos(lat*rad), sl = Math.sin(lon*rad), cl = Math.cos(lon*rad);
  const dir = [c*sl, s, c*cl], east = [cl, 0, -sl], north = cross(dir, east);
  const heading = add(scale(north, Math.cos(bearing*rad)), east, Math.sin(bearing*rad));
  const right = cross(heading, dir), back = add(scale(dir, Math.cos(tilt*rad)), heading, -Math.sin(tilt*rad));
  const fy = 2.3 * Math.min(1, width / height);
  return {lat, lon, width, height, eye: add(scale(dir, R), back, range), right,
    up: cross(back, right), forward: scale(back, -1), fy, fx: fy * height / width};
}
function rayHit(view, nx, ny, radius) {
  let ray = add(add(view.forward, view.right, nx / view.fx), view.up, ny / view.fy);
  ray = scale(ray, 1 / Math.hypot(...ray));
  const b = dot(view.eye, ray), disc = b*b - dot(view.eye, view.eye) + radius*radius;
  if (disc < 0) return;
  const distance = -b - Math.sqrt(disc);
  if (distance <= 0) return;
  const [x,y,z] = add(view.eye, ray, distance);
  return {lat: Math.asin(Math.max(-1, Math.min(1, y/radius))) / rad, lon: Math.atan2(x,z) / rad};
}
function coveringTile(lookup, lat, lon) {
  const u = ((lon+180) % 360 + 360) % 360;
  for (let z=8; z>=0; z--) {
    const step = 180/2**z, x = Math.floor(u/step), y = Math.min(2**z-1, Math.floor((90-lat)/step));
    const hit = lookup.get(z+'/'+y+'/'+x);
    if (hit) return hit;
  }
}

test('visible rays at lowlands, datum and highlands are covered within the tile budget', async () => {
  const {cover, meshDimensions} = await atlas;
  for (const view of [
    camera(5, 5, 1550, 0, 0), camera(10, 170, 600, 48, 75),
    camera(-43.3, -11.36, 72, 35, 0), camera(-43.3, -11.36, 12, 48, 0),
    camera(-69.37, 32.32, 60, 48, 25), camera(85, 175, 85, 48, 20),
    camera(89.95, -179.9, 50, 45, 180), camera(-89.8, 130, 50, 45, 0, 430, 850),
    camera(0, -179.99, 70, 58, -80), camera(-90, 180, 20, 0, 0, 390, 844),
  ]) {
    const tiles = cover(view), lookup = new Map(tiles.map(t => [t.id,t]));
    assert(tiles.length > 0 && tiles.length <= 88);
    assert.equal(lookup.size, tiles.length);
    for (const t of tiles) {
      const [cols, rows] = meshDimensions(t);
      assert(cols >= 3 && cols <= rows);
      assert((cols-1) >= (rows-1)*t.maxCos - 1e-9);
    }
    for (const h of [-11, 0, 11]) {
      let hits = 0;
      for (let y=0; y<=32; y++) for (let x=0; x<=48; x++) {
        const p = rayHit(view, 2*x/48-1, 2*y/32-1, R+h);
        if (!p) continue;
        hits++;
        assert(coveringTile(lookup, p.lat, p.lon), 'Uncovered ray at '+JSON.stringify({view,p,h,x,y}));
      }
      if (h===0) assert(hits>0);
    }
    const center = coveringTile(lookup, view.lat, view.lon === 180 ? -180 : view.lon);
    assert(center);
    if (view.lat === -43.3) assert.equal(center.z, 8);
    if (view.lat === 85) assert.equal(center.z, 7);
  }
});

test('stable crater and landing views reach full coverage and release the cache', async t => {
  const {createAtlas, cover} = await atlas;
  const originalDoc = global.document, originalFetch = global.fetch;
  global.document = {baseURI: 'http://localhost/'};
  global.fetch = async () => new Response(new Blob([], {type: 'image/jpeg'}));
  t.after(() => {global.document=originalDoc;global.fetch=originalFetch;});
  const live = new Set(), requests = new Set(), abort = new AbortController();
  let produced = 0;
  const renderer = createAtlas({
    gl: {deleteTexture: tex => live.delete(tex)}, overview: {},
    readTexture: async url => {
      await new Promise(resolve => setImmediate(resolve));
      requests.add(url);
      const tex = ++produced;
      live.add(tex);
      return tex;
    },
    makeMesh: () => ({}), freeMesh() {}, drawMesh() {}, heightAt: () => 0,
    elevation: {revision: 0}, signal: abort.signal, redraw() {}
  });
  const view = {};
  renderer.render(camera(-43.31,-11.36,132.2,18,0),{},false);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.size,0,'no WAC tiles in data saver mode');
  for (const next of [camera(-43.31,-11.36,132.2,18,0), camera(-45.4561,177.5885,62,18,0),
    camera(85,175,85,48,20)]) {
    Object.assign(view,next);
    renderer.render(view);
    const deadline = Date.now()+10000;
    while (renderer.coverage < 1 && Date.now()<deadline) {
      await new Promise(resolve => setImmediate(resolve));
      renderer.render(view);
    }
    assert.equal(renderer.coverage, 1);
    const center=coveringTile(new Map(cover(view).map(t=>[t.id,t])), view.lat, view.lon);
    assert(requests.has('http://localhost/tiles/moon/wac/'+center.id+'.jpg'));
    assert(live.size<=96);
  }
  renderer.destroy();
  abort.abort();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(live.size,0);
});
