const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const {setImmediate: flush} = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const staticDir = fs.existsSync(path.join(root, 'web/static/moon')) ? path.join(root, 'web/static') : root;
const source = name => fs.readFileSync(path.join(staticDir, 'moon', name), 'utf8');
const run = (code, context) => vm.runInNewContext(code.replace(/^import .*;$/gm, '').replace(/^export /gm, ''), context);
const noOp = () => {};
const deferred = () => Promise.withResolvers();

test('a cancelled or timed-out transfer cannot open the explorer or reset a retry', async () => {
  const file = ['web/template/rassvet-tracker.html', 'index.html'].map(name=>path.join(root,name)).find(name=>fs.existsSync(name));
  const page = fs.readFileSync(file, 'utf8');
  const transfer = page.slice(page.indexOf('let moonActive=false'),page.indexOf('function openLunarModel('))
    .replace(/import\('\.\/moon\/explorer\.js\?atlas=\d+'\)/,'importExplorer()');
  const explorer = source('explorer.js').replace('import.meta.url', '"https://example.test/moon/explorer.js"');
  const opener = {getAttribute:()=>opener.busy, setAttribute:()=>opener.busy='true', removeAttribute:()=>opener.busy=false};
  const imports = [], opened = [], errors = [];
  let modal, link, expire;
  const context = {
    AbortController, URL, LANG:'ru', performance, console:{warn:noOp}, t:key=>key, toast:key=>errors.push(key),
    $:id=>id==='#vMoon'?opener:{}, scheduleSpace:noOp,loadGalaxy:noOp,openLunarModel:noOp,
    setTimeout:fn=>expire=fn,clearTimeout:noOp,
    document:{
      createElement:()=>({setAttribute:noOp,append(status,button){this.button=button;},
        showModal(){this.open=true;},close(){this.open=false;},remove(){this.isConnected=false;}}),
      body:{append:node=>{modal=node;node.isConnected=true;}},head:{append:node=>{link=node;node.isConnected=true;}},
      querySelector:()=>null
    },
    importExplorer:()=>{const request=deferred();imports.push(request);return request.promise;},
    setup:()=>({open:host=>opened.push(host.route)})
  };
  run(explorer.slice(explorer.indexOf('let explorer;'),explorer.indexOf('function element('))+
    explorer.slice(explorer.indexOf('export async function openExplorer'))+transfer,context);
  const mod = {openExplorer:context.openExplorer};
  const first = context.enterMoon('first');
  modal.button.onclick();
  assert.equal(opener.busy,false);
  const second = context.enterMoon('second');
  imports[0].resolve(mod);
  await first;
  assert.equal(opener.busy,'true');
  assert.equal(link,undefined);
  imports[1].resolve(mod);
  await flush();
  const lateLoad = link.onload;
  modal.oncancel({preventDefault:noOp});
  await second;
  assert.equal(link.isConnected,false);
  const third = context.enterMoon('third');
  imports[2].resolve(mod);
  await flush();
  lateLoad();
  expire();
  await third;
  assert.deepEqual(errors,['moon.failed']);
  assert.equal(opener.busy,false);
  assert.equal(vm.runInNewContext('moonActive',context),false);
  assert.deepEqual(opened,[]);
  const fourth = context.enterMoon('expedition');
  imports[3].resolve(mod);
  await flush();
  link.onload();
  await fourth;
  assert.deepEqual(opened,['expedition']);
  assert.equal(modal.isConnected,false);
});

test('Apollo 11 cancels siblings on failure, times out, releases textures and reuses a complete patch', {timeout:15000}, async () => {
  const textures = new Set(), buffers = new Set(), states = [];
  const meta = require(path.join(staticDir, 'assets/moon/terrain/sources.json'));
  const allocate = pool => () => {const resource = {};pool.add(resource);return resource;};
  const gl = {
    createTexture:allocate(textures),deleteTexture:value=>textures.delete(value),
    createBuffer:allocate(buffers),deleteBuffer:value=>buffers.delete(value),
    getParameter:()=>4096,getShaderParameter:()=>true,getProgramParameter:()=>true,
    createProgram:()=>({}),createShader:()=>({}),getUniformLocation:()=>({}),getAttribLocation:()=>0
  };
  // Only ignore draw calls and shader setup. Unexpected resource operations should fail the test.
  for(const name of [
    'attachShader','compileShader','deleteProgram','deleteShader','linkProgram','shaderSource','useProgram',
    'activeTexture','bindBuffer','bindTexture','bufferData','generateMipmap','texImage2D','texParameteri',
    'enableVertexAttribArray','vertexAttribPointer','uniform1f','uniform1i','uniform3fv','uniform4f','uniform4fv',
    'blendFunc','clear','clearColor','disable','drawElements','enable','viewport'
  ])gl[name]=noOp;
  const canvas = {getContext:()=>gl,after:noOp,style:{},addEventListener:noOp,getBoundingClientRect:()=>({width:0,height:0})};
  let unavailable, waiting, draw, blocked, latest;
  const timers=new Map();
  const context = {
    AbortController, performance, navigator:{}, matchMedia:()=>({matches:true}),
    setTimeout:(fn,delay)=>{timers.set(fn,delay);return fn;},clearTimeout:fn=>timers.delete(fn),
    window:{RassvetMoonElevation:{create:()=>({destroy:noOp,prepare:noOp})}}, createAtlas:()=>({destroy:noOp,suspend:noOp}),
    document:{createElement:()=>({style:{},remove:noOp})}, ResizeObserver:class {observe(){} disconnect(){}},
    requestAnimationFrame:fn=>{draw=fn;return 1;},cancelAnimationFrame:noOp, URL, Image:class {async decode(){}},
    async fetch(url,{signal}) {
      const file=path.basename(url);
      if(file.startsWith('apollo')) latest=signal;
      if(file===unavailable) return {ok:false,status:503};
      if(file===blocked) await waiting.promise; // even a mock ignoring abort cannot hold up a retry
      return new Response(fs.readFileSync(path.join(staticDir,'assets/moon/terrain',file)));
    }
  };
  run(source('terrain.js'),context);
  const controller = await context.window.RassvetMoonTerrain.create(canvas,{onStatus:state=>states.push(state)});
  const baseline = buffers.size;
  const visit = () => controller.focus(.67416,23.47314,{detail:true});
  for(const name of ['apollo11.bin','apollo11-area.bin','apollo11.jpg','apollo11-area.jpg']){
    unavailable = name;
    blocked=name.endsWith('.jpg')?'apollo11.bin':'apollo11-area.jpg';
    waiting = deferred();
    await visit();
    assert.equal(latest.aborted,true);
    assert.equal(timers.size,0);
    assert.equal(states.at(-1),'detail-error');
    waiting.resolve();
    await flush();
    assert.equal(states.at(-1),'detail-error');
    assert.equal(textures.size,1);
    assert.equal(buffers.size,baseline);
  }
  unavailable = null;
  waiting=deferred();
  const timedOut=visit();
  await flush();
  assert.equal(textures.size,3);
  assert.equal(timers.size,1);
  const [[expire,delay]]=timers;
  assert.ok(delay>0 && delay<=20000);
  expire();
  await timedOut;
  assert.equal(latest.aborted,true);
  assert.equal(timers.size,0);
  assert.equal(states.at(-1),'detail-error');
  assert.equal(textures.size,1);
  controller.reset();
  assert.equal(states.at(-1),'detail-clear');
  const stop={stop:'apollo11',phase:55,quality:1};
  const pose={lat:.67416,lon:23.47314,range:720,tilt:28,bearing:0};
  unavailable='apollo11-area.jpg';
  controller.setCinema(stop,pose);
  await flush();
  assert.equal(states.at(-1),'detail-error');
  for(let n=0;n<12;n++) controller.setCinema({...stop,phase:n},pose);
  assert.equal(states.at(-1),'detail-error');
  assert.equal(states.filter(value=>value==='detail-loading').length,6);
  unavailable=null;
  const retry=controller.retryDetail();
  assert.equal(controller.retryDetail(),retry);
  await flush();
  assert.equal(states.at(-1),'detail-loading');
  controller.setCinema({...stop,phase:80},pose);
  controller.setCinema({phase:80,quality:1},{...pose,range:820});
  await retry;
  assert.equal(latest.aborted,true);
  assert.equal(states.at(-1),'detail-clear');
  controller.setCinema(null,{...pose,range:4200});
  blocked=null;
  await Promise.all([visit(),visit()]);
  waiting.resolve();
  await flush();
  assert.equal(states.at(-1),'detail-ready');
  assert.equal(states.filter(value=>value==='detail-loading').length,8);
  assert.equal(timers.size,0);
  assert.equal(textures.size,3);
  draw(performance.now()+2000);
  assert.equal(controller.getState().range,1.3);
  controller.setCinema(stop,{...pose,range:1.3});
  controller.setCinema({...stop,phase:80},{...pose,range:1.3});
  assert.equal(states.at(-1),'detail-ready');
  assert.equal(controller.apolloReady,true);
  assert.equal(controller.getState().range,1.3);
  controller.destroy();
  assert.equal(textures.size,0);
  assert.equal(buffers.size,0);
});

test('quality reduces actual buffer area with a floor on both desktop and mobile', () => {
  const context = {window:{}};
  run(source('terrain.js'),context);
  for(const [w,h,dpr,mobile] of [[360,640,2,true],[1366,768,1,false],[1366,768,2,false]]){
    const area = q => {
      const ratio=context.bufferRatio(w,h,dpr,mobile,q);
      return Math.round(w*ratio)*Math.round(h*ratio);
    };
    assert.ok(area(.68)<area(1)*.7);
    assert.ok(area(.46)<area(.68));
    assert.ok(area(.01)>=w*h*.75**2);
  }
});

test('expedition uses catalogue coordinates, pauses, advances without motion and restores the atlas', () => {
  const nodes = new Map(), frames = new Map();
  const node = id => {
    if(!nodes.has(id)) nodes.set(id,{
      dataset:{},style:{},hidden:true,clientWidth:360,clientHeight:640,
      classList:{add:noOp,remove:noOp,toggle:noOp},matches:()=>false,addEventListener:noOp,
      focus:noOp,setAttribute:noOp,cloneNode:noOp,prepend:noOp,append:noOp,
      querySelector:child=>node(id+' '+child)
    });
    return nodes.get(id);
  };
  const reduced = {matches:false,addEventListener:noOp};
  let id = 0;
  const context = {
    window:{addEventListener:noOp},document:{querySelector:node,createElement:()=>node(++id),addEventListener:noOp},
    matchMedia:()=>reduced,devicePixelRatio:2,innerWidth:360,innerHeight:640,
    setTimeout:noOp,clearTimeout:noOp,requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},
    cancelAnimationFrame:key=>frames.delete(key)
  };
  run(source('catalog.js'),context);
  const explorer = source('explorer.js');
  run(explorer.slice(explorer.indexOf('function crater('),explorer.indexOf('let explorer;'))+
    'window.items=[...window.RASSVET_MOON_CATALOG,...craters];', context);
  run(source('flight.js'),context);
  const prior = {lat:12,lon:23,range:3550,tilt:0,bearing:0};
  let pose, cinema;
  const control = {getState:()=>pose || prior,setCinema:(scene,view)=>{cinema=scene;if(view) pose=view;},setMarkers:noOp};
  const flight = context.createFlight({querySelector:node,classList:node('dialog').classList,addEventListener:noOp},
    ()=>control,noOp,context.window.items);
  const caption = node('#moonStop');
  const step = time => {
    const [key,callback] = frames.entries().next().value;
    frames.delete(key);
    callback(time);
  };
  flight.localize('ru');
  flight.enter('expedition');
  assert.equal(caption.dataset.stop,'apollo11');
  assert.match(caption.querySelector('span').textContent,/Армстронг/);
  assert.equal(pose.range,720);
  for(let n=0;n<150;n++){
    step(n*100);
    assert.ok(pose.range>=720,'no dive without the local image');
  }
  assert.equal(caption.hidden,true);
  assert.ok(pose.range>3000);
  assert.ok(cinema.quality<.5);
  node('#moonSpin').onclick();
  assert.equal(frames.size,0);
  node('#moonNext').onclick();
  assert.equal(caption.dataset.stop,'copernicus');
  assert.equal(frames.size,0);
  node('#moonSpin').onclick();
  for(let n=0;n<225;n++) step(n*100);
  assert.equal(caption.dataset.stop,'luna17');
  node('#moonNext').onclick();
  for(let n=1;n<=91;n++) step(n*100);
  assert.equal(caption.dataset.stop,'tycho');
  assert.match(caption.querySelector('strong').textContent,/4 \/ 7/);
  const tycho=pose;
  const slider=node('#moonPhase');
  slider.value='-78';slider.oninput();
  flight.manual();
  assert.equal(frames.size,0);
  pose={...pose,lon:pose.lon+12,range:900,bearing:20};
  node('#moonSpin').onclick();
  assert.equal(pose.range,900);
  assert.equal(cinema.stop,'tycho');
  assert.equal(cinema.phase,-78);
  for(let n=1;n<=9;n++) step(n*100);
  assert.ok(pose.range>tycho.range && pose.range<900);
  node('#moonSpin').onclick();
  assert.equal(frames.size,0);
  node('#moonSpin').onclick();
  for(let n=1;n<=12;n++) step(n*100);
  assert.equal(pose.range,tycho.range);
  assert.equal(pose.lon,tycho.lon);
  assert.equal(pose.bearing,0);
  assert.equal(cinema.phase,-78);
  for(let n=13;n<=45;n++) step(n*100);
  assert.equal(caption.hidden,true,'resumes the remaining three seconds of the stop');
  assert.ok(pose.range>tycho.range);
  flight.leave();
  assert.equal(pose,prior);
  assert.equal(cinema,null);
  assert.equal(frames.size,0);
  flight.enter('expedition');
  control.apolloReady=true;
  flight.detailReady();
  for(let n=1;n<=9;n++) step(n*100);
  assert.ok(pose.range>1.3 && pose.range<720);
  for(let n=10;n<=19;n++) step(n*100);
  assert.equal(pose.range,1.3);
  flight.leave();
  control.apolloReady=false;
  reduced.matches=true;
  flight.localize('en');
  flight.enter('expedition');
  assert.equal(frames.size,0);
  slider.value='43';slider.oninput();
  assert.equal(cinema.stop,'apollo11');
  assert.equal(pose.range,720);
  control.apolloReady=true;
  flight.detailReady();
  assert.equal(pose.range,1.3);
  assert.equal(cinema.phase,43);
  assert.equal(frames.size,0);
  for(const name of ['apollo11','copernicus','luna17','tycho','chandrayaan3','change4','tsiolkovskiy']){
    const item = context.window.items.find(entry=>entry.id===name);
    assert.equal(caption.dataset.stop,name);
    assert.ok(caption.querySelector('strong').textContent.includes(item.name.en));
    assert.ok(item.description.en.includes(caption.querySelector('span').textContent));
    assert.equal(pose.lat,item.target.lat);
    assert.equal(pose.lon,item.target.lon);
    node('#moonNext').onclick();
  }
  assert.equal(caption.dataset.stop,'apollo11');
  assert.equal(frames.size,0);
  flight.leave();
  flight.enter('rise');
  assert.match(node('#moonLightingNote').textContent,/Earth is enlarged/);
  flight.leave();
});
