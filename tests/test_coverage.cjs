// Exercise the real page functions with a short pass between coarse samples.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(process.argv[2] || 'web/template/rassvet-tracker.html', 'utf8');
function source(name) {
  const match = html.match(new RegExp('(?:async )?function ' + name + '\\([^]*?(?=\\n(?:async )?function |\\n/\\*|\\nconst [A-Z_]+|$)'));
  assert.ok(match, name + ' must exist in the page');
  return match[0];
}
const day=86400000, now=Date.parse('2026-12-31T06:28:00Z');
class Clock extends Date { static now(){ return now; } }
const context = {Uint16Array, Date:Clock, Number, Math, performance, setTimeout, clearTimeout,
  COVER_STEP: 300000, COVER_N: 288,
  lookAt: (s, ms) => s.fail===ms ? null : ({el:s.visible(ms)?40:0,az:90}),
  satrecOf:s=>s.elem?{no:2*Math.PI/675}:null,
  sunlit:()=>true, subsolar:()=>({}), sunElevAt:()=>-8, R2D:180/Math.PI,
  STALE_DAYS:7, DAY:day, SPAN:3*day};
vm.createContext(context);
vm.runInContext(['ageDays','setElements','coverageSummary','sampleCoverage','canPredictOrbit','forecastWindow',
  'forecastExpired','cachedPass','findPasses','computeCover','computeCompare'].map(source).join('\n'),context);
(async () => {
  const recent={elem:{},epochMs:now-day,visible:ms=>ms%600000<300000};
  const list = [{...recent,visible: ms => ms >= 300000 && ms < 600000}];
  const {cnt:a} = await context.sampleCoverage(list, 0, {}, 25, () => false);
  const {cnt:b} = await context.sampleCoverage(list, 0, {}, 25, () => false);
  assert.deepEqual(Array.from(a), Array.from(b));
  assert.equal(a[1], 1, 'five-minute pass must not disappear between ten-minute samples');
  assert.deepEqual(context.coverageSummary(a, 300000), context.coverageSummary(b, 300000));
  assert.equal(await context.sampleCoverage(list, 0, {}, 25, () => true), null);
  const stale={...recent,epochMs:now-8*day};
  assert.equal(context.canPredictOrbit(stale),false);
  assert.equal(context.findPasses(stale,now,{},3).kind,'stale');
  const rise={...recent,visible:ms=>ms>=now+21*3600000};
  const pass=context.findPasses(rise,now,{},3);
  assert.equal(pass.kind,'passes');
  assert.equal(pass.list[0].start,now+21*3600000);
  assert.equal(pass.list[0].end,now+day);
  assert.equal(pass.list[0].vis,true);
  assert.equal(pass.list[0].azMax,90);
  const activeOnly=await context.sampleCoverage([rise,stale,{...recent,decayed:true}],now,{},25,()=>false);
  assert.deepEqual([activeOnly.n,activeOnly.total],[1,2]);
  assert.equal(context.findPasses({...rise,visible:()=>true},now,{},3).kind,'continuous');
  assert.equal(context.findPasses({...rise,fail:now+30000},now,{},3).kind,'missing');
  const limit=now+3*day;
  assert.equal(context.findPasses(rise,limit,{},3).kind,'edge');
  assert.equal(context.findPasses(recent,limit-700000,{},3).tEnd,limit);
  checkPassRefinement(recent);
  context.PW={w:null}; context.MAX_PLOT_DAYS=30;
  const historical={epoch:new Date(now-40*day).toISOString()}, oldSatellite={};
  context.setElements(oldSatellite,historical);
  assert.equal(oldSatellite.elem,null);
  assert.equal(oldSatellite.lastElements,historical);
  assert.equal(oldSatellite.epochMs,Date.parse(historical.epoch));
  assert.equal(context.canPredictOrbit(recent), true);
  context.systems = ['rassvet','oneweb','starlink'].map(id => ({cfg:{id},sats:[recent]}));
  context.CMP_SYS = ['rassvet','oneweb','starlink'];
  context.SKY = {obs:{},cmpTok:0,covTok:0};
  context.S = {time:{sim:now},elev:25};
  context.SKY.passCache=new Map([[rise.uid,{...pass,obs:context.SKY.obs,elem:rise.elem}]]);
  assert.ok(context.cachedPass(rise));
  context.S.time.sim=now-1;
  assert.equal(context.cachedPass(rise),null);
  context.S.time.sim=now+300000;
  assert.equal(context.cachedPass(rise),null);
  context.S.time.sim=now+60000;
  assert.equal(context.cachedPass(rise),null,'a manual one-minute jump while playing must invalidate the cache');
  context.S.time.playing=false;
  assert.equal(context.cachedPass(rise),null);
  context.S.time.playing=true;
  context.S.time.sim=now;
  context.SKY.obs={};
  assert.equal(context.cachedPass(rise),null);
  context.rassvetSys = () => context.systems[0];
  context.obsGd = () => ({});
  context.renderCover = context.renderCompare = () => {};
  await context.computeCompare();
  const summary = context.coverageSummary(context.SKY.cover.cnt, context.SKY.cover.step);
  assert.equal(context.SKY.cmp.rows[0].gap, summary.gap, 'both actual UI pipelines must agree');
  assert.equal(context.SKY.cmp.rows[0].any, summary.any);
  assert.equal(context.SKY.cmp.t0, context.SKY.cover.t0);
  assert.equal(context.coverageSummary(new Uint16Array(288),300000).gap,86400000);
  await context.computeCover();
  assert.equal(context.SKY.cmp, null, 'a new forecast must invalidate the old comparison');
  context.systems[0].sats=[stale];
  context.systems[1].sats=[{...recent,visible:()=>false}];
  context.systems[2].sats=[recent,stale,{...recent,visible:()=>true,fail:now+300000}];
  await context.computeCompare();
  const [missing,zero,partial]=context.SKY.cmp.rows;
  assert.equal(missing.n,0);
  assert.equal(missing.any,null);
  assert.equal(missing.gap,null);
  assert.equal(missing.now,null);
  assert.equal(zero.n,1);
  assert.equal(zero.any,0);
  assert.equal(zero.gap,day);
  assert.equal(partial.n,1);
  assert.equal(partial.total,3);
  assert.equal(partial.any,0.5);
  const box={innerHTML:''};
  const ui=vm.createContext({...context,$:()=>box,nf:String,esc:String,fmtDur:String,LOC:()=> 'en-US',
    t:(key,...args)=>[key,...args].join(' ')});
  vm.runInContext(['forecastLabel','forecastInfo','renderCover'].map(source).join('\n'),ui);
  ui.renderCover();
  assert.match(box.innerHTML,/pass\.missing/);
  assert.doesNotMatch(box.innerHTML,/cov\.stats|<svg/);
  context.systems[0].sats=context.systems[1].sats;
  await context.computeCover();
  ui.renderCover();
  assert.match(box.innerHTML,/cov\.stats 0 86400000 0/);
  assert.doesNotMatch(box.innerHTML,/pass\.missing|NaN|Infinity/);
  context.systems[0].sats=context.systems[2].sats;
  await context.computeCover();
  ui.renderCover();
  assert.match(box.innerHTML,/sky\.used 1 3 · sky\.partial/);
  assert.match(box.innerHTML,/cov\.stats 50 300000 1/);
  context.S.time.sim=limit-700000;
  await context.computeCompare();
  assert.equal(context.SKY.cover.cnt.length,2);
  assert.equal(context.SKY.cmp.tEnd,limit-100000);
  assert.equal(context.SKY.cmp.rows[1].gap,600000);
  context.S.time.sim=limit;
  await context.computeCover();
  assert.equal(context.SKY.cover.cnt.length,0);
  ui.renderCover();
  assert.match(box.innerHTML,/cov\.edge/);
  assert.doesNotMatch(box.innerHTML,/cov\.stats|<svg/);
  context.S.time.sim=now;
  context.systems[2].pendingSrc=true;
  context.loadDeferredSystems=async()=>{context.SKY.cmpTok++;context.SKY.cmp=null;};
  await context.computeCompare();
  assert.equal(context.SKY.cmp,null);
  await checkPassUI();
  console.log('Coverage, comparison, cache, cancellation, long-orbit, reminders and ageing checks passed');
  if(process.argv[3]) checkSnapshot(process.argv[3]);
})().catch(error => { console.error(error); process.exitCode=1; });

async function checkPassUI(){
  const stations=[{name:'a',norad:1,max:19.8},{name:'b',norad:2,max:23},{name:'c',norad:3,max:11},{norad:4}];
  const obs={lat:43.12,lon:131.89}, sky={obs,passTok:0};
  const list={querySelectorAll:()=>[]}, status={}, exportAll={};
  const timers=new Map(), files=[];
  const full={start:now+600000,end:now+940000,tMax:now+778931,max:43,azMax:83,az0:0,az1:90,
    windowStart:now+590000,windowEnd:now+950000};
  const item={s:stations[0],p:full}, point={start:now,end:now+120000,tMax:now,az0:0,az1:90,azMax:0,clipped:true,clippedStart:true,clippedEnd:true};
  const q=vm.createContext({
    SKY:sky,S:{time:{sim:now,live:true}},Date:Clock,LANG:'en',LOC:()=>'en-US',
    $:id=>({'#skyPasses':list,'#skyPassStatus':status,'#skyIcsAll':exportAll})[id],
    rassvetSys:()=>({sats:stations}),obsGd:()=>({}),forecastWindow:t0=>({t0,tEnd:t0+120000}),
    findPasses:s=>s.max ? {kind:'continuous',max:s.max,interval:{...point,max:s.max}} : {kind:'stale'},
    lookAt:(_,ms)=>{assert.ok(ms>=full.windowStart && ms<=full.windowEnd);return {az:100,el:30};},
    rgbCss:String,colorOf:()=>0,compass:String,esc:String,nf:String,
    t:(key,...args)=>[key,...args].join(' '),fmtWhen:String,bindPassBtns(){},toast(){},
    document:{body:{appendChild(){}},createElement:()=>({click(){},remove(){}})},
    location:{origin:'https://example.test',pathname:'/',hostname:'example.test'},window:{},Blob,
    URL:{createObjectURL:blob=>files.push(blob),revokeObjectURL(){}},
    performance:{now:()=>0},setTimeout(fn,ms){if(ms===0) fn();else if(ms>2000) timers.set(fn,ms);return fn;},
    clearTimeout:fn=>timers.delete(fn)
  });
  const calendar=html.slice(html.indexOf('const REMIND='),html.indexOf('/* ================= Картинка пролёта'));
  vm.runInContext(calendar+'\n'+['passWhen','passBtnsHTML','computeRassvetPasses','forecastLabel',
    'forecastInfo','renderPasses','passArc'].map(source).join('\n'),q);
  q.computeRassvetPasses();
  assert.equal(sky.passWindow.n,3,'count continuous results below the display threshold, exclude stale');
  assert.equal(sky.passes.length,2);
  assert.match(status.textContent,/sky.used 3 4/);
  assert.match(list.innerHTML,/pass.throughout/);
  assert.doesNotMatch(list.innerHTML,/skyIcsAll|data-ics|data-rem|sky.passesNone/);
  assert.ok(q.passArc(item.s,full).some(([a,h])=>a===full.azMax && h===full.max),'chart includes exact peak');
  const btn={setAttribute(){}};
  await q.toggleRemind(sky.passes[0],btn);
  assert.equal(timers.size,0);
  q.downloadIcs(sky.passes);
  assert.equal(files.length,0);
  sky.passes.push(item);
  q.renderPasses();
  assert.match(list.innerHTML,/pass.icsFull 1/);
  exportAll.onclick();
  q.downloadIcs([item]);
  const [a,b]=await Promise.all(files.map(f=>f.text()));
  assert.equal(a.match(/BEGIN:VEVENT/g).length,1);
  assert.equal(a.match(/UID:.+/)[0],b.match(/UID:.+/)[0]);
  const permission=Promise.withResolvers();
  q.Notification=q.window.Notification={permission:'default',requestPermission:()=>permission.promise};
  const actions=[q.toggleRemind(item,btn),q.toggleRemind(item,btn)];
  permission.resolve();
  await Promise.all(actions);
  assert.equal(timers.size,1,'double click during notification permission must not schedule twice');
  await q.toggleRemind(item,btn);
  assert.equal(timers.size,0);
  sky.obs={...obs,lon:obs.lon+1};
  q.downloadIcs([item]);
  assert.notEqual(a.match(/UID:.+/)[0],(await files.at(-1).text()).match(/UID:.+/)[0]);
}

function checkPassRefinement(s){
  let calls=0;
  const az=ms=>((ms-now)/1000+270)%360;
  const sky=vm.createContext({...context,
    lookAt:(o,ms)=>{ calls++; return ms===o.fail ? null : {el:o.height(ms),az:az(ms),pos:{ms}}; },
    sunlit:(pos,date)=>pos.ms===date.getTime()});
  vm.runInContext(['canPredictOrbit','findPasses'].map(source).join('\n'),sky);
  const run=(height,t0=now,tEnd=now+day,fail)=>sky.findPasses({...s,height,fail},t0,{},8,{t0,tEnd});
  const peak=now+135123, width=50000;
  const hill=(top,center=peak)=>ms=>top-((ms-center)/width)**2;
  // Both nearest coarse samples miss 15°. The maximum can be exactly on the threshold.
  const r=run(hill(15));
  assert.ok(calls<3500,'do not scan the whole day at fine resolution');
  assert.equal(r.list.length,1);
  const p=r.list[0], radius=Math.sqrt(5)*width;
  assert.equal(p.start,Math.ceil(peak-radius));
  assert.equal(p.end,Math.floor(peak+radius));
  assert.equal(p.tMax,peak);
  assert.equal(p.max,15);
  assert.equal(p.az0,az(p.start));
  assert.equal(p.az1,az(p.end));
  assert.equal(p.azMax,az(peak));
  assert.equal(p.vis,true);
  assert.equal(p.clipped,false);
  assert.deepEqual({...run(hill(15),now+7000).list[0]},{...p,windowStart:now+7000});
  let probes=0;
  const fractional=run(ms=>{
    assert.ok(++probes<500,'crossing search must converge for fractional playback times');
    assert.ok(Number.isInteger(ms) && ms>now && ms<=now+120000);
    return ms<now+2 || ms>now+119998 ? 9 : 20;
  },now+0.5,now+120000.5);
  assert.equal(fractional.t0,now+0.5,'cache key still matches the playback clock');
  assert.deepEqual([fractional.list[0].start,fractional.list[0].end],[now+2,now+119998]);
  assert.equal(run(hill(14.999)).list.length,0);
  assert.equal(run(hill(15),now,now+day,now+15000).kind,'missing','failed boundary refinement');
  const left=run(hill(16),peak+1000).list[0], right=run(hill(16),now,peak-1000).list[0];
  assert.deepEqual([left.clipped,left.clippedStart,left.clippedEnd,left.start,left.tMax],[true,true,false,peak+1000,peak+1000]);
  assert.deepEqual([right.clipped,right.clippedStart,right.clippedEnd,right.end,right.tMax],[true,false,true,peak-1000,peak-1000]);
  assert.equal(run(hill(15),peak-5000).list[0].tMax,peak,'peak just after left edge');
  assert.equal(run(hill(15),now,peak+5000).list[0].tMax,peak,'peak just before right edge');
  const flat=run(hill(12),peak-35000,peak+35000);
  assert.equal(flat.kind,'continuous');
  assert.equal(flat.max,12);
  assert.equal(flat.interval.tMax,peak);
  assert.equal(flat.interval.azMax,az(peak));
  assert.ok(flat.interval.clippedStart && flat.interval.clippedEnd && flat.interval.clipped && flat.interval.vis);
  const dip=run(ms=>9.99+((ms-peak)/width)**2,now,now+270000);
  assert.equal(dip.kind,'passes','a dip below 10° between samples breaks continuous visibility');
  assert.equal(dip.list.length,2);
  assert.equal(dip.list[0].end,peak-5000);
  assert.equal(dip.list[1].start,peak+5000);
}

// Optional local snapshot. No requests and no execution of code from the snapshot.
function checkSnapshot(path){
  const snapshot=fs.readFileSync(path,'utf8');
  const block=JSON.parse(snapshot.match(/id="data-glonass">([^]*?)<\/script>/)[1]);
  const satellite=require('../vendor/satellite.js@6.0.2/satellite.min.js');
  const sky={...context,satellite,RE:6378.135,D2R:Math.PI/180,displayName:n=>n,launchOf:()=>null,
    addSat:(sys,s)=>sys.sats.push(s)};
  vm.createContext(sky);
  vm.runInContext(['makeSatrec','satrecOf','addCatalog','setElements','epochMsOf','canPredictOrbit','stateAt',
    'lookAt','sunEci','sunlit','sunElevAt','subsolar','findPasses'].map(source).join('\n'),sky);
  const sys={cfg:{id:'glonass'},sats:[],srcById:{}};
  sky.addCatalog(sys,block);
  assert.equal(sys.sats.length,29);
  const gd={latitude:55.75*sky.D2R,longitude:37.62*sky.D2R,height:0};
  let count=0;
  for(const s of sys.sats){
    const r=sky.findPasses(s,now,gd,8);
    assert.equal(r.kind,'passes',s.name);
    let min=90,max=-90;
    for(let ms=now;ms<=now+day;ms+=60000){
      const el=sky.lookAt(s,ms,gd).el;
      min=Math.min(min,el); max=Math.max(max,el);
    }
    assert.ok(min<0 && max>0,s.name);
    assert.equal(r.list.length>0,max>=15,s.name);
    count+=r.list.length;
  }
  console.log('Moscow, 2026-12-31: all 29 GLONASS satellites cross the horizon, '+count+' passes reaching 15 degrees');
  const rassvet=JSON.parse(snapshot.match(/id="data-rassvet">([^]*?)<\/script>/)[1]);
  let passes=0,stable=0,elapsed=0;
  for(const sat of rassvet.satellites){
    const s={norad:sat.noradId,decayed:sat.status?.value==='decayed'};
    sky.setElements(s,sat.elements);
    if(!sky.canPredictOrbit(s)) continue;
    const started=performance.now(), r=sky.findPasses(s,now,gd,8);
    elapsed+=performance.now()-started;
    const shifted=sky.findPasses(s,now+7000,gd,8);
    assert.equal(r.kind,'passes',String(s.norad));
    for(const p of r.list){
      passes++;
      const at=ms=>sky.lookAt(s,ms,gd);
      assert.equal(at(p.tMax).el,p.max);
      assert.equal(at(p.tMax).az,p.azMax);
      assert.ok(at(p.start).el>=10 && at(p.end).el>=10);
      if(!p.clippedStart) assert.ok(at(p.start-1).el<10);
      if(!p.clippedEnd) assert.ok(at(p.end+1).el<10);
      if(p.clipped || p.start<=now+7000) continue;
      assert.ok(at(p.tMax-100).el<p.max && at(p.tMax+100).el<p.max);
      assert.ok(shifted.list.some(x=>x.start===p.start && x.tMax===p.tMax && x.end===p.end),String(s.norad));
      stable++;
    }
  }
  assert.ok(stable>0);
  console.log('Rassvet: '+passes+' passes, '+stable+' complete passes identical after +7s, '+Math.round(elapsed)+'ms for the first forecast');
}
