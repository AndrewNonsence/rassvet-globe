const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(process.argv[2] || 'web/template/rassvet-tracker.html', 'utf8');
const start = html.indexOf('function globeTiers()');
const end = html.indexOf('/* текстуры создаются один раз на видеокарте', start);
assert.ok(start > 0 && end > start);
const source = html.slice(start, end) + html.match(/let cloudMode='soft';[\s\S]*?async function loadGlobeClouds\(\)\{[\s\S]*?\n\}/)[0];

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
  assert.equal(buf.readUInt32LE(4),17889);
  assert.equal(buf.length,8+17889*6);
  for(let i=18;i<buf.length;i+=6) assert.ok(buf[i]>=buf[i-6]);
  assert.equal(fs.readFileSync(root+'/milky-way.webp').toString('ascii',8,12),'WEBP');
});

test('sky detail matches the physical display, with bounded mobile and data saver tiers',()=>{
  const root=fs.existsSync('web/static/assets/sky')?'web/static/assets/sky':'assets/sky';
  const resolution=vm.runInNewContext('('+html.match(/function skyResolution\([\s\S]*?\n\}/)[0]+')');
  for(const [w,h,dpr,mobile,limited,level,band] of [
    [1920,1080,1,false,false,0,2560],[1920,1080,2,false,false,0,5120],
    [3840,2160,1,false,false,0,5120],[390,844,3,true,false,0,2560],
    [1024,1366,3,true,false,0,2560],[1920,1080,2,false,true,0,0],
    [1920,1080,2,false,false,2,0],[1920,1080,2,false,false,1,2560],
  ]){
    const r=resolution(w*1.06,h*1.06,dpr,mobile,limited,level);
    assert.equal(r.band,band);
    assert.ok(r.width*r.height<=(mobile?3.31e6:9.61e6));
    if(band===5120) assert.deepEqual([r.width,r.height],[4070,2290]);
  }
  for(const width of [2560,5120]){
    const buf=fs.readFileSync(root+'/galaxy-v1-'+width+'.webp');
    assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(buf.readUInt16LE(26)&16383,width);
    assert.equal(buf.readUInt16LE(28)&16383,width*0.3);
    assert.ok(buf.length<(width===2560?220000:1300000));
  }
});

test('a zoom gesture defers upgrades and 4K uploads are split across frames',()=>{
  const uploaded=[],freed=[];
  const tex=name=>({name,destroy(){freed.push(name)},generateMipmapsWebGL(){}});
  const image=name=>({name,width:4096,height:2048,close(){this.width=0}});
  const gpu={id:1,color:tex('day'),relief:tex('old relief'),night:tex('old night'),clouds:tex('clouds')};
  const src={id:2,color:null,relief:image('relief'),night:image('night')};
  const device={getMipLevelCount:()=>1,createTexture({data}){uploaded.push(data.name);return tex(data.name)}};
  let now=100;
  const ctx=vm.createContext({GL3:{gpu,tex:src},performance:{now:()=>now},lastZoomAt:0,lastBody:1});
  const ensure=vm.runInContext('('+html.match(/function ensureGpu\([\s\S]*?\n\}/)[0]+')',ctx);
  assert.equal(ensure(device),gpu);
  assert.deepEqual(uploaded,[]);
  now=400;ctx.lastBody++;
  for(let i=0;i<20;i++)ensure(device);
  assert.deepEqual(uploaded,['relief']);
  ctx.lastBody++;
  const final=ensure(device);
  assert.equal(final.color,gpu.color);
  assert.equal(final.relief.name,'relief');
  assert.equal(final.id,2);
  assert.deepEqual(uploaded,['relief','night']);
  assert.deepEqual(freed,['old relief','old night']);
});

test('4K strips pause for the next gesture and swap only complete textures',async()=>{
  const rows=[],closed=[],destroyed=[],generated=[];
  const image=key=>({width:4096,height:2048,key,close(){this.width=0;closed.push(key)}});
  const base=key=>({key,destroy(){destroyed.push(key)}});
  const gpu={id:1,color:base('day'),relief:base('relief'),night:base('night'),clouds:base('clouds')};
  const src={id:2,color:null,relief:image('relief'),night:image('night')};
  const device={getMipLevelCount:()=>13,createTexture({width,height}){
    assert.deepEqual([width,height],[4096,2048]);
    return {copyExternalImage({image,y}){assert.equal(image.y,y);rows.push([image.key,y])},
      generateMipmapsWebGL(){generated.push(rows.length)},destroy(){}};
  }};
  const ctx=vm.createContext({GL3:{gpu,tex:src},performance:{now:()=>500},lastZoomAt:0,lastBody:1,
    createImageBitmap:async (bmp,x,y,w,height)=>({key:bmp.key,y,height,close(){}})});
  const ensure=vm.runInContext('('+html.match(/function ensureGpu\([\s\S]*?\n\}/)[0]+')',ctx);
  for(let i=0;i<50 && gpu.id<2;i++){
    const n=rows.length;
    ctx.lastBody++;
    ctx.lastZoomAt=i===4?490:0;
    for(let k=0;k<8;k++) ensure(device);
    assert.ok(rows.length-n<=1);
    if(i===4) assert.equal(rows.length,n);
    if(rows.length<8) assert.equal(gpu.relief.key,'relief');
    if(rows.length<16) assert.equal(gpu.night.key,'night');
    await new Promise(resolve=>setImmediate(resolve));
  }
  assert.equal(gpu.id,2);
  assert.deepEqual(generated,[8,16]);
  assert.deepEqual(rows,['relief','night'].flatMap(key=>Array.from({length:8},(_,i)=>[key,i*256])));
  assert.deepEqual(closed,['relief','night']);
  assert.deepEqual(destroyed,closed);
});

test('wheel input accumulates, reverses immediately, respects limits and can be interrupted',()=>{
  let now=0,id=0;
  const raf=new Map(), S={vs:{zoom:2}}, reduceMotion={matches:false};
  const ctx={S,reduceMotion,performance:{now:()=>now},moonActive:false,M3D:null,
    requestAnimationFrame:cb=>{raf.set(++id,cb);return id},cancelAnimationFrame:i=>raf.delete(i),
    clampVS:v=>v,clampZoom:z=>Math.min(9,Math.max(1,z))};
  const source=html.slice(html.indexOf('let zoomMotion='),html.indexOf('const wheelController='));
  const {advanceZoom,stopZoom}=vm.runInNewContext(source+';({advanceZoom,stopZoom})',ctx);
  const input=(dz,ms=78)=>advanceZoom(dz,ms,z=>S.vs.zoom=z);
  const finish=()=>{now+=200; for(const [key,f] of raf){raf.delete(key); f()}};
  for(let i=0;i<5;i++)input(.548);
  const peak=S.vs.zoom;
  assert.ok(peak>4);
  input(-.548);
  assert.ok(S.vs.zoom<peak);
  for(let i=1;i<5;i++)input(-.548);
  assert.equal(raf.size,1);
  finish();
  assert.ok(Math.abs(S.vs.zoom-2)<1e-8);
  input(.01,0); assert.equal(raf.size,0);
  input(1); stopZoom(); assert.equal(raf.size,0);
  S.vs.zoom=8.8; input(1); finish(); assert.equal(S.vs.zoom,9);
  reduceMotion.matches=true; input(-1); assert.equal(S.vs.zoom,8); assert.equal(raf.size,0);
});

test('settled terrain batches start immediately and a continuing gesture has a deadline',async()=>{
  let now=75;
  const waits=[],ctx={DOMException,TILE_WAIT:80,lastZoomAt:0,performance:{now:()=>now},
    waitAbortable:async ms=>{waits.push(ms);now+=ms}};
  const wait=vm.runInNewContext('('+html.match(/async function waitForZoom\([\s\S]*?\n\}/)[0]+')',ctx);
  await wait(); await wait(); await wait();
  assert.deepEqual(waits,[5]);
  ctx.lastZoomAt=now;
  ctx.waitAbortable=async ms=>{now+=ms;ctx.lastZoomAt=now};
  await wait();
  assert.equal(now,560);
  await assert.rejects(wait({aborted:true}),{name:'AbortError'});
});

test('night imagery is deferred during zoom and shared without blocking the base mesh',async()=>{
  const pending=[],src=html.slice(html.indexOf('const NIGHT_TILES='),html.indexOf('class NearTerrainLayer '));
  const ctx={lastZoomAt:0,TILE_WAIT:80,performance:{now:()=>10},slowGlobeNetwork:()=>true,
    tileBitmap:()=>new Promise(resolve=>pending.push(resolve))};
  const night=vm.runInNewContext(src+';nightBitmap',ctx);
  const a={url:'A'},b={url:'A'},c={url:'C'},d={url:'D'};
  assert.equal(night(a),null); assert.equal(pending.length,0);
  ctx.lastZoomAt=-100;
  for(const tile of [a,b,c,d]) assert.equal(night(tile),null);
  assert.equal(pending.length,2);
  const image={width:256};
  pending[0](image);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(night(a),image); assert.equal(night(b),image);
  assert.equal(night(d),null); assert.equal(pending.length,3);
  pending[1](null);pending[2](null);
});

test('night tiles share GPU storage until their last terrain mesh is released',()=>{
  const src=html.slice(html.indexOf('const tileNights='),html.indexOf('function indexGroundLines('));
  const {tileNight,releaseTileNight}=vm.runInNewContext(src+';({tileNight,releaseTileNight})',{groundSampler:{}});
  let created=0,freed=0;
  const device={getMipLevelCount:()=>1,createTexture(){created++;return {generateMipmapsWebGL(){},destroy(){freed++;}}}};
  const a={},b={},image={width:256,height:256};
  const first=tileNight(device,a,image);
  assert.equal(first,tileNight(device,a,image));
  assert.equal(first,tileNight(device,b,image));
  assert.equal(created,1);
  releaseTileNight(a); releaseTileNight(a);
  assert.equal(freed,0);
  assert.notEqual(first,tileNight(device,b,{...image}));
  assert.equal(freed,1);
  releaseTileNight(b);
  assert.equal(freed,2);
});

test('GPU upload queue limits each frame and skips cancelled work',async()=>{
  const src=html.slice(html.indexOf('const readyTiles='),html.indexOf('const getMapTile='));
  for(const mobile of [true,false]){
    const callbacks=[],done=[];
    const enqueue=vm.runInNewContext(src+';tileFrame',{isMobileGPU:()=>mobile,requestAnimationFrame:cb=>callbacks.push(cb)});
    const jobs=Array.from({length:8},(_,i)=>enqueue({aborted:i===1}).then(()=>done.push(i)));
    assert.equal(callbacks.length,1);
    callbacks.shift()();
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(done.length,mobile?3:5);
    while(callbacks.length)callbacks.shift()();
    await Promise.all(jobs);
    assert.equal(done.length,8);
  }
});

test('a failed 5K image retains the smaller band and does not cause a retry loop',async()=>{
  const galaxy={loading:0,band:null,failed:new Set()};
  let requests=0;
  class Image {
    async decode(){
      requests++;
      this.naturalWidth=2560;
      this.naturalHeight=768;
    }
  }
  const load=vm.runInNewContext('('+html.match(/async function loadSkyBand\([\s\S]*?\n\}/)[0]+')',
    {galaxy,Image,scheduleSpace(){}});
  await load(0);
  assert.equal(requests,0);
  await Promise.all([load(2560),load(2560)]);
  const small=galaxy.band;
  assert.equal(small.naturalWidth,2560);
  await load(5120);
  await load(5120);
  assert.equal(galaxy.band,small);
  assert.equal(requests,2);
});

function harness() {
  const elements = {};
  const textures = {};
  for (const kind of ['color', 'relief', 'night', 'clouds'])
    textures[kind] = Object.fromEntries([1024, 2048, 4096].map(w => [w, kind + '-' + w]));
  const ctx = vm.createContext({
    AbortController, console: {warn() {}}, document: {hidden: false}, window: {devicePixelRatio: 3},
    navigator: {}, moonActive: false, ambient:{active:false}, mqCoarse: {matches: false}, PERFQ: {level: 0},
    startupLayers:{phase:3}, POINTERS:new Set(), zoomMotion:null, lastZoomAt:-Infinity, performance,
    S: {view: 'globe', vs: {longitude: 0, latitude: 0}}, GL3: {cloudsLive:false}, geoCache: {}, calls: [],
    deckgl: {props: {useDevicePixels: 1}, device: {gl: {getParameter: () => 2048}}},
    currentViewport: () => ({project: ([lon]) => [lon * 10, 0]}),
    renderFoot() {}, updateSpace() {}, loadEarthTextures() { ctx.fallback = true; },
    $: id => elements[id] ||= {}, LOC: () => 'en-GB', t:key=>key,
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
  assert.equal(ctx.$('#ambientCloudSource').textContent,'cloud.base');
  assert.deepEqual(ctx.GL3.cloudLevels, [.1, .8]);
});

test('the live cloud image and its levels replace the local pair together', async () => {
  const ctx = harness();
  await ctx.loadGlobeAssets(() => {});
  await ctx.loadGlobeClouds();
  assert.equal(ctx.GL3.cloudBitmap.url, 'clouds/clouds-2048.2026-12-01.jpg');
  assert.equal(ctx.GL3.cloudsLive, true);
  assert.equal(ctx.GL3.cloudDate, '2026-12-01');
  assert.match(ctx.$('#ambientCloudSource').textContent,/1 Dec 2026/);
  assert.deepEqual(ctx.GL3.cloudLevels, [.2, .7]);
  assert.ok(!ctx.calls.includes('globe/clouds-2048'));
});

test('ambient cloud preference is separate from layers, suppresses downloads and fades at close range', async () => {
  const ctx=harness();
  const controls=['off','soft','full'].map(value=>({value}));
  ctx.document.querySelectorAll=()=>controls;
  const prefs={'rassvet.ambientClouds':'off'};
  ctx.localStorage={getItem:k=>prefs[k],setItem:(k,v)=>{prefs[k]=v;}};
  ctx.initCloudControls();
  ctx.ambient.active=true;
  await ctx.loadGlobeAssets(()=>{});
  await ctx.loadGlobeClouds();
  assert.ok(!ctx.calls.some(u=>u.includes('clouds')));
  assert.equal(ctx.$('#ambientCloudSource').textContent,'cloud.hidden');
  controls[1].onchange();
  await new Promise(resolve=>setImmediate(resolve));
  ctx.S.vs.zoom=2;
  assert.equal(ctx.cloudOpacity(),.30);
  ctx.ambient.flight={scene:'andes'};
  assert.equal(ctx.cloudOpacity(),.24);
  controls[2].onchange();
  assert.equal(ctx.cloudOpacity(),1);
  assert.equal(prefs['rassvet.ambientClouds'],'full');
  ctx.S.vs.zoom=5;
  assert.equal(ctx.cloudOpacity(),0);
  ctx.S.vs.zoom=2;
  ctx.ambient.active=false;
  ctx.S.clouds=false;
  assert.equal(ctx.cloudOpacity(),0);
  ctx.S.clouds=true;
  assert.equal(ctx.cloudOpacity(),1);
});

test('inconsistent daily image metadata never labels a base map as daily', async () => {
  const ctx=harness(), fetch=ctx.fetch;
  ctx.fetch=async (url,options)=>url==='clouds/latest.json'?{ok:true,json:()=>({
    date:'2026-12-02',files:{2048:'clouds-2048.2026-12-01.jpg'}
  })}:fetch(url,options);
  await ctx.loadGlobeAssets(()=>{});
  await ctx.loadGlobeClouds();
  assert.equal(ctx.GL3.cloudsLive,false);
  assert.equal(ctx.GL3.cloudDate,undefined);
  assert.equal(ctx.$('#ambientCloudSource').textContent,'cloud.base');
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

test('a failed first night texture closes the cloud status and keeps fallback small on a metered network', async () => {
  for (const mobile of [false,true]) {
    const ctx=harness(), requested=[];
    ctx.Image=class {set src(url){requested.push(url);}};
    ctx.isMobileGPU=()=>mobile;
    ctx.navigator.connection={saveData:true};
    ctx.ambient.active=true;
    ctx.fail=['globe/night-1024'];
    vm.runInContext('let texTried=false;'+html.match(/function loadEarthTextures\([\s\S]*?\n\}/)[0],ctx);
    ctx.updateCloudControls();
    assert.equal(ctx.$('#ambientCloudSource').textContent,'cloud.wait');
    await ctx.loadGlobeAssets(()=>{});
    assert.equal(ctx.$('#ambientCloudSource').textContent,'cloud.none');
    assert.equal(ctx.calls.filter(x=>x==='globe/globe.json').length,1);
    assert.deepEqual(requested.sort(),['earth-night.jpg','globe/color-1024']);
    assert.ok(!ctx.calls.some(x=>x.includes('clouds')));
  }
});

test('a stalled local cloud texture releases the pending state and can be retried',async()=>{
  const ctx=harness(), local=ctx.fetch;
  ctx.navigator.connection={saveData:true};
  await ctx.loadGlobeAssets(()=>{});
  ctx.setTimeout=fn=>setImmediate(fn);
  ctx.clearTimeout=clearImmediate;
  ctx.fetch=(url,opts)=>new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('timeout'))));
  await ctx.loadGlobeClouds();
  assert.equal(ctx.GL3.cloudPending,false);
  assert.equal(ctx.$('#ambientCloudSource').textContent,'cloud.none');
  ctx.fetch=local;
  await ctx.loadGlobeClouds();
  assert.equal(ctx.$('#ambientCloudSource').textContent,'cloud.base');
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

test('the first globe upgrade yields to labels and gestures, including a zoom started during decode', async () => {
  const ctx=harness();
  ctx.startupLayers.phase=1;
  const bitmap=ctx.createImageBitmap;
  ctx.createImageBitmap=async url=>{
    if(url.endsWith('night-2048'))ctx.zoomMotion={};
    return bitmap(url);
  };
  const load=ctx.loadGlobeAssets(()=>{});
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  await settle();await settle();
  assert.equal(ctx.GL3.tex.id,0);
  assert.ok(!ctx.calls.includes('globe/night-2048'));
  ctx.startupLayers.phase=3;
  ctx.POINTERS.add(1);
  await settle();
  assert.ok(!ctx.calls.includes('globe/night-2048'));
  ctx.POINTERS.clear();
  await settle();await settle();
  assert.ok(ctx.zoomMotion);
  assert.equal(ctx.GL3.tex.id,0);
  ctx.zoomMotion=null;
  await load;
  assert.equal(ctx.GL3.tex.id,1);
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
