const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const {createHash} = require('node:crypto');

const html = fs.readFileSync(process.argv[2] || 'web/template/rassvet-tracker.html', 'utf8');
const loadModel = html.match(/async function openPartsModel\(s, om\)\{[\s\S]*?\n\}/)[0];

test('short landscape uses horizontal map controls and a compact mobile timeline',()=>{
  const styles=html.slice(html.indexOf('<style>'),html.indexOf('</style>'));
  const landscape=[...styles.matchAll(/@media\s*([^{}]+)\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
    .filter(([,query])=>/orientation\s*:\s*landscape/.test(query) && /max-height\s*:/.test(query));
  const rules=landscape.map(([, ,body])=>body).join('\n');
  assert.match(rules,/\.navbtns\s*\{[^}]*flex-(?:flow|direction)\s*:\s*row\b/);
  assert.match(rules,/\.alti\.open\s+\.abar\s*\{[^}]*bottom\s*:/);
  assert.match(rules,/\.timebar\.collapsed\s*\{[^}]*grid-template-areas\s*:\s*['"]handle clock scrub ctl['"]/);
});

test('all platform schematics preserve vertex colours and stay within their geometry budget',()=>{
  const c=vm.createContext({});
  vm.runInContext(html.slice(html.indexOf('function bbox('),html.indexOf('/* GLB с частями')),c);
  for(const bus of ['leo-flat','gnss','geo-comm','leo-small','station']){
    const scene=c.schematicParts(bus);
    const solar=scene.parts.find(p=>p.id==='solar').mesh;
    const {COLOR_0,POSITION,NORMAL}=solar.attributes;
    assert.equal(POSITION.value.length,COLOR_0.value.length);
    assert.equal(POSITION.value.length,NORMAL.value.length);
    assert(COLOR_0.value.some((c,i,a)=>i%3===0 && a[i+2]>c*2));
    assert(COLOR_0.value.some((c,i)=>i%3===0 && c>.5));
    assert(solar.indices.value.length/3<15000);
  }
});

test('isolation frames the whole detailed ISS part for narrow and wide views',async()=>{
  const deck=require('../vendor/deck.gl@9.4.0/dist.min.js');
  const c=vm.createContext({deck,TextDecoder,fetch:async file=>new Response(fs.readFileSync(file))});
  for(const name of ['bbox','loadPartsGlb','fitCraftPart']){
    const start=html.indexOf((name==='loadPartsGlb'?'async ':'')+'function '+name+'(');
    vm.runInContext(html.slice(start,html.indexOf('\n}',start)+2),c);
  }
  const [part]=await c.loadPartsGlb('models/iss/zvezda.glb');
  const P=part.mesh.attributes.POSITION.value;
  const {center}=c.bbox(P);
  for(const [width,height] of [[968,605],[320,402],[610,240]]){
    const m={up:'Y',vs:{rotationOrbit:35,rotationX:22}};
    const zoom=c.fitCraftPart(m,part,center,width,height);
    const vp=new deck.OrbitView({orbitAxis:m.up}).makeViewport({width,height,viewState:{...m.vs,zoom,target:center}});
    let span=0;
    for(let k=0;k<P.length;k+=3){
      const [x,y]=vp.project(Array.from(P.subarray(k,k+3)));
      span=Math.max(span,Math.abs(x/width-.5),Math.abs(y/height-.5));
    }
    assert(Math.abs(span-.405)<.001);
  }
});

test('textured close-ups match the cache keys and stay in frame through a full flyby',async()=>{
  const deck=require('../vendor/deck.gl@9.4.0/dist.min.js');
  const c=vm.createContext({deck,TextDecoder,Blob,fetch:async file=>new Response(fs.readFileSync(file))});
  for(const name of ['bbox','loadPartsGlb','craftFlightZoom','craftFlightFrame']){
    const start=html.indexOf((name==='loadPartsGlb'?'async ':'')+'function '+name+'(');
    vm.runInContext(html.slice(start,html.indexOf('\n}',start)+2),c);
  }
  const entries=vm.runInContext('('+html.match(/const ISS_CLOSEUPS=(\{[\s\S]*?\n\});/)[1]+')',c);
  assert.equal(Object.keys(entries).length,14);
  const view=new deck.OrbitView({orbitAxis:'Y'});
  const ros=await c.loadPartsGlb('models/ros.glb');
  assert(ros.some(p=>p.mesh.attributes.COLOR_0?.value.some(x=>x<.4)));
  const totals=Object.values(entries).reduce((s,[,bytes])=>s+bytes,0);
  assert(totals<13000000);
  for(const [id,[rev,len]] of Object.entries(entries)){
    const file='models/iss/hd/'+id+'.glb',bytes=fs.readFileSync(file);
    assert.equal(bytes.length,len);
    assert(len<1500000);
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,10),rev);
    const [part]=await c.loadPartsGlb(file);
    assert.equal(part.id,id);
    assert(part.fragments.some(f=>f.blob?.size>0));
    for(const f of part.fragments){
      const {POSITION,NORMAL,TEXCOORD_0}=f.mesh.attributes;
      assert.equal(POSITION.value.length,NORMAL.value.length);
      if(f.blob)assert.equal(TEXCOORD_0.value.length*3,POSITION.value.length*2);
      assert(f.mesh.indices.value.every(i=>i<POSITION.value.length/3));
    }
    const P=part.mesh.attributes.POSITION.value;
    assert(P.every(Number.isFinite));
    assert(part.mesh.indices.value.length/3<=21000);
    part.off=[0,0,0];
    const {center:target}=c.bbox(P);
    for(const [width,height] of [[320,512],[968,605]]){
      const M={parts:[part],solo:true,sel:id,up:'Y',vs:{maxZoom:16},e:0};
      const zoom=c.craftFlightZoom(M,{clientWidth:width,clientHeight:height},target);
      const underside=id==='cupola';
      const flight={start:{rotationOrbit:34,rotationX:underside?-46:22,target,zoom},zoom,target,time:0,underside};
      for(let i=0;i<24;i++){
        const viewState=c.craftFlightFrame(flight,3000);
        const a=view.makeViewport({width,height,viewState}).pixelProjectionMatrix;
        let bound=0;
        for(let j=0;j<P.length;j+=3){
          const x=P[j],y=P[j+1],z=P[j+2],w=a[3]*x+a[7]*y+a[11]*z+a[15];
          const u=(a[0]*x+a[4]*y+a[8]*z+a[12])/(width*w);
          const v=(a[1]*x+a[5]*y+a[9]*z+a[13])/(height*w);
          bound=Math.max(bound,Math.abs(u-.5),Math.abs(v-.5));
        }
        assert(bound<.43 && bound>.01,id+' outside viewport');
      }
    }
  }
});

test('ROS project metadata matches its four named GLB roots and cache revision', () => {
  const source = html.match(/function rosProject\(lang\)\{[\s\S]*?\n\}/)[0];
  const project = vm.runInNewContext('(' + source + ')')('ru');
  const glb = fs.readFileSync(project.file);
  const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const roots = json.scenes[json.scene ?? 0].nodes.map(i => json.nodes[i].name);
  assert.deepEqual(roots.sort(), Array.from(project.parts, p => 'part:' + p.id).sort());
  assert.equal(roots.length, 4);
  assert.equal(project.rev, createHash('sha256').update(glb).digest('hex').slice(0, 10));
});

function modelWindow() {
  let resolve, reject;
  const transfer = new Promise((yes, no) => { resolve = yes; reject = no; });
  const dialog = {open: true};
  const displayed = [];
  const run = vm.runInNewContext('(' + loadModel + ')', {
    m3dShell: () => dialog,
    $: () => ({classList: {add() {}, remove() {}}}),
    loadPartsGlb: () => transfer,
    esc: String, t: String, cfgT: () => '', modelUrl: () => 'test.glb',
    withGeometry: parts => parts,
    startParts: () => displayed.push('model'),
    openModel: () => displayed.push('schematic'),
    console: {warn() {}},
  });
  return {dialog, displayed, resolve, reject, complete: run({}, {})};
}

test('a dismissed model stays closed after a late GLB success or failure', async () => {
  for (const finish of ['resolve', 'reject']) {
    const previous = modelWindow();
    previous.dialog.open = false;
    const reopened = modelWindow();
    previous[finish]([]);
    await previous.complete;
    assert.deepEqual(previous.displayed, []);
    reopened.resolve([]);
    await reopened.complete;
    assert.deepEqual(reopened.displayed, ['model']);
  }
});

test('a GLB failure still offers the schematic in the open dialog', async () => {
  const active = modelWindow();
  active.reject(new Error('offline'));
  await active.complete;
  assert.deepEqual(active.displayed, ['schematic']);
});

test('clouds start off and a stale live image falls back without blocking the globe', async () => {
  const script = html.match(/async function loadGlobeClouds\(\)\{[\s\S]*?\n\}/)[0];
  const GL3 = {man:{textures:{clouds:{2048:'fallback.jpg'}},cloudLevels:[0.2,0.7]}};
  const calls = [];
  const fallback = {};
  const load = vm.runInNewContext('(' + script + ')', {
    GL3, ambient:{active:false}, updateCloudControls(){}, AbortController,setTimeout,clearTimeout,slowGlobeNetwork:()=>false,isMobileGPU:()=>false,renderFoot(){},
    fetch:async u=>{calls.push(u); return {ok:true,json:async()=>({files:{2048:'clouds-2048.2026-12-01.jpg'}})};},
    fetchBitmap:async u=>{calls.push(u); if(u.startsWith('clouds/')) throw Error('404'); return fallback;}
  });
  assert.match(html,/id="tClouds">/);
  assert.match(html,/tails: true, clouds: false,/);
  const surface=html.match(/async function loadGlobeAssets\(firstSurfaceReady\)\{[\s\S]*?\n\}/)[0];
  assert.doesNotMatch(surface,/fetch\(['"]clouds\//);
  await load();
  assert.deepEqual(calls,['clouds/latest.json','clouds/clouds-2048.2026-12-01.jpg','globe/fallback.jpg']);
  assert.equal(GL3.cloudBitmap,fallback);
  assert.equal(GL3.cloudsLive,false);
  assert.equal(GL3.cloudLoaded,true);
  assert.equal(GL3.cloudPending,false);
});

test('terrain overlays intersect the correct Mercator tiles, including the date line', () => {
  const src=html.match(/function indexGroundLines\([\s\S]*?\n\}/)[0];
  const index=vm.runInNewContext('('+src+')');
  const paths=[{p:[[179,1],[-179,1]],c:[255,255,255,255],w:1},{p:[[1,2],[2,1]],c:[1,2,3,200],w:1}];
  const tile=index(paths);
  for(const x of [0,63,32])assert.equal(tile({x,y:31,z:6}).length,1);
  assert.equal(tile({x:31,y:31,z:6}).length,0);
  assert.equal(tile({x:32,y:32,z:6}).length,0);
  assert.equal(tile({x:32,y:15,z:6}).length,0);
  assert.equal(index([])({x:32,y:31,z:6}).length,0);
});
