import './catalog.js?atlas=2';
import './terrain.js?atlas=5';
import {createFlight} from './flight.js?atlas=5';

const copy = {
  ru: {moon:'Луна', earth:'← Земля', list:'Лунный атлас', recent:'Последние 20 лет', historic:'Первые экспедиции', stations:'Проекты станций',
    craters:'Кратеры', section:'Перейти к разделу', diameter:'Диаметр', km:'км', m:'м', scale:'Масштаб в центре кадра', landing:'Посадка', impact:'Удар', crater:'Кратер',
    overview:'Вся Луна', tilt:'Наклон', closer:'Приблизить', farther:'Отдалить', back:'← К каталогу',
    status:'Статус', date:'Дата', participants:'Участники', location:'Место', sources:'Источники',
    model:'Рассмотреть в 3D', loading:'Загрузка поверхности…', error:'Не удалось загрузить поверхность.', retry:'Повторить',
    loadingSite:'Загрузка съёмки места посадки…', siteError:'Доступен общий вид. Подробную съёмку загрузить не удалось.',
    terrain:'Обзор Луны · NASA / LOLA', wac:'Съёмка LROC WAC · NASA / ASU', local:'Аполлон-11 · LROC NAC · NASA / ASU',
    controls:'Вращайте Луну перетаскиванием. Для приближения используйте колесо или щипок.',
    orbit:'Проектная окололунная орбита', orbitNote:'Схема без масштаба. Положение станции во времени не рассчитывается.',
    concept:'Концептуальная реконструкция', official:'Официальная модель'},
  en: {moon:'Moon', earth:'← Earth', list:'Lunar atlas', recent:'The last 20 years', historic:'Early expeditions', stations:'Station projects',
    craters:'Craters', section:'Jump to section', diameter:'Diameter', km:'km', m:'m', scale:'Scale at the centre of the view', landing:'Landing', impact:'Impact', crater:'Crater',
    overview:'Whole Moon', tilt:'Tilt', closer:'Zoom in', farther:'Zoom out', back:'← Catalogue',
    status:'Status', date:'Date', participants:'Participants', location:'Location', sources:'Sources',
    model:'Explore in 3D', loading:'Loading lunar surface…', error:'Could not load the surface.', retry:'Retry',
    loadingSite:'Loading landing-site survey…', siteError:'Global view available. The local survey could not be loaded.',
    terrain:'Moon overview · NASA / LOLA', wac:'LROC WAC imagery · NASA / ASU', local:'Apollo 11 · LROC NAC · NASA / ASU',
    controls:'Drag to rotate. Scroll or pinch to zoom.',
    orbit:'Proposed lunar orbit', orbitNote:'Diagram is not to scale. No live station position is shown.',
    concept:'Conceptual reconstruction', official:'Official model'}
};

// IAU centres and rim diameters. Range is the camera distance in kilometres.
function crater(id, ru, en, lat, lon, diameter, feature, image, description) {
  return {id, kind:'crater', name:{ru,en}, diameter, description,
    target:{type:'crater', lat, lon, range:diameter*1.55},
    location:{
      ru:`${Math.abs(lat).toLocaleString('ru-RU')}° ${lat<0?'ю':'с'}. ш., ${Math.abs(lon).toLocaleString('ru-RU')}° ${lon<0?'з':'в'}. д.`,
      en:`${Math.abs(lat)}° ${lat<0?'S':'N'}, ${Math.abs(lon)}° ${lon<0?'W':'E'}`
    },
    sources:[
      {name:{ru:'МАС · центр и диаметр кратера',en:'IAU · crater centre and diameter'},url:`https://planetarynames.wr.usgs.gov/Feature/${feature}`},
      {name:{ru:'Снимки кратера с орбиты',en:'Orbital images of the crater'},url:image}
    ]
  };
}
const craters = [
  crater('tycho','Тихо','Tycho',-43.31,-11.36,85.29,6163,'https://science.nasa.gov/resource/tycho-crater-on-the-moon-labeled/',{
    ru:'Посмотрите на светлые полосы, расходящиеся от кратера по южному нагорью. Это лучи из материала, выброшенного при ударе. При приближении в центре чаши видна гора, поднявшаяся со дна после столкновения.',
    en:'Look for bright streaks radiating across the southern highlands. They are rays of material thrown out by the impact. Zoom into the bowl to see the central mountain, uplifted from below during the collision.'}),
  crater('copernicus','Коперник','Copernicus',9.62,-20.08,96.07,1296,'https://science.nasa.gov/resource/copernicus-from-lunar-orbiter/',{
    ru:'На внутренней стенке Коперника видны ступени. После удара участки склона соскользнули вниз и образовали террасы. Наклоните камеру, чтобы рассмотреть их и несколько вершин посреди кратера.',
    en:'Steps line the inner wall of Copernicus. They formed when sections of the rim slid down after impact. Tilt the view to look along these terraces and across the cluster of peaks on the crater floor.'}),
  crater('tsiolkovskiy','Циолковский','Tsiolkovskiy',-20.38,128.97,184.39,6108,'https://lroc.im-ldi.com/images/167',{
    ru:'На обратной стороне Луны выделяется кратер с тёмным плоским дном. После удара его заполнила базальтовая лава. Светлый центральный горный массив возвышается над застывшей равниной.',
    en:'A dark, flat floor makes this far-side crater easy to spot. Basaltic lava flooded it after the impact. The bright central mountain rises above the solidified plain.'})
];

let explorer;
let stylesReady=false;
function loadStyles(signal){
  if(stylesReady) return;
  return new Promise((resolve,reject)=>{
    const link=document.createElement('link');
    link.rel='stylesheet'; link.href=new URL('./explorer.css?atlas=5',import.meta.url).href;
    const finish=error=>{
      signal?.removeEventListener('abort',cancel);
      link.onload=link.onerror=null;
      if(error || signal?.aborted){link.remove();reject(error || signal.reason);return;}
      stylesReady=true;resolve();
    };
    const cancel=()=>finish(signal.reason);
    signal?.addEventListener('abort',cancel,{once:true});
    link.onload=()=>finish();
    link.onerror=()=>finish(new Error('lunar stylesheet'));
    document.head.append(link);
  });
}
function element(tag,text,className){
  const node=document.createElement(tag);
  if(text) node.textContent=text;
  if(className) node.className=className;
  return node;
}
function link(label,url){
  const a=element('a',label);
  a.href=url; a.target='_blank'; a.rel='noopener';
  return a;
}
function setup(){
  const dialog=element('dialog'); dialog.id='moonExplorer';
  dialog.setAttribute('aria-labelledby','moonTitle');
  dialog.innerHTML=`
    <div class="moon-layout">
      <header class="moon-header">
        <button type="button" id="moonEarth"></button><h1 id="moonTitle"></h1>
        <button type="button" aria-pressed="true" id="moonLabels"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22S4.5 14 4.5 9a7.5 7.5 0 0 1 15 0c0 5-7.5 13-7.5 13Z"/><circle cx="12" cy="9" r="2.6"/></svg></button>
        <button type="button" id="moonAmbient" disabled><span></span></button>
      </header>
      <div class="moon-stage">
        <canvas id="moonSurface" tabindex="0"></canvas>
        <a id="moonSkyCredit" href="https://www.eso.org/public/images/eso0932a/" target="_blank" rel="noopener noreferrer">ESO/S. Brunier</a>
        <div id="moonFeature" role="tooltip" aria-live="polite" hidden><strong></strong><span></span></div>
        <div id="moonOrbit" hidden>
          <div class="moon-orbit-panel">
            <h3></h3>
            <svg viewBox="0 0 340 160" aria-hidden="true">
              <path d="M70 77 C63 55 83 35 125 32 C215 20 315 48 314 83 C311 123 220 145 145 128 C102 117 77 95 70 77 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/>
              <circle cx="93" cy="65" r="18" fill="#aeafb6"/><path d="M92 47a18 18 0 0 1 0 36c9-9 9-26 0-36" fill="#626876"/>
            </svg>
            <p></p>
          </div>
        </div>
        <div class="moon-notices">
          <div id="moonStop" role="status" hidden><strong></strong><span></span></div>
          <div class="moon-status" role="status" hidden><span></span><button type="button" hidden></button></div>
        </div>
        <div class="moon-nav">
          <button id="moonHome" type="button"></button><button id="moonMinus" type="button">−</button><button id="moonPlus" type="button">+</button>
          <label><span></span><input id="moonTilt" type="range" min="0" max="72" step="1" value="0"></label>
        </div>
        <a id="moonTerrainSource" target="_blank" rel="noopener"></a>
        <div id="moonScale" hidden><span></span><i aria-hidden="true"></i></div>
        <div id="moonLightingNote"></div>
        <div id="moonBar" hidden>
          <button type="button" id="moonRoute" aria-expanded="false" aria-controls="moonRoutes"><span></span></button>
          <button type="button" id="moonSpin"></button>
          <button type="button" id="moonNext" hidden>→</button>
          <button type="button" id="moonLamp" aria-expanded="false" aria-controls="moonLight"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor"/></svg></button>
          <button type="button" id="moonFull" aria-pressed="false"></button>
          <button type="button" id="moonExit"><span></span></button>
        </div>
        <div id="moonRoutes" hidden></div>
        <div id="moonLight" hidden><span aria-hidden="true">☽</span><input type="range" min="-142" max="142" step="1" id="moonPhase"><span aria-hidden="true">☾</span></div>
      </div>
      <aside class="moon-sidebar">
        <section id="moonCatalog"></section><article id="moonCard" hidden></article>
      </aside>
    </div>`;
  document.body.append(dialog);
  const q=s=>dialog.querySelector(s);
  let canvas=q('#moonSurface');
  const catalog=q('#moonCatalog'), card=q('#moonCard');
  const orbit=q('#moonOrbit'), status=q('.moon-status'), tilt=q('#moonTilt');
  let host,lang,words,controller,pending,selected,lastView,failed=false;
  const stage=q('.moon-stage'), sidebar=q('.moon-sidebar'), scale=q('#moonScale'), scaleText=scale.querySelector('span'), scaleBar=scale.querySelector('i');
  const items=[...window.RASSVET_MOON_CATALOG,...craters];
  const flight=createFlight(dialog,()=>controller,()=>{markers();updateScale(lastView?.kmPerPixel);},items);
  const launch=q('#moonAmbient'), labels=q('#moonLabels');
  labels.onclick=()=>{
    labels.setAttribute('aria-pressed',String(labels.getAttribute('aria-pressed')!=='true'));
    inspect(null);markers();
  };
  const feature=q('#moonFeature'), featureTitle=feature.querySelector('strong'), featureMeta=feature.querySelector('span');
  let gazetteer,namesPending,lastPoint,retryNamesAt=0;
  function inspect(point){
    lastPoint=point;
    if(!point || !dialog.open || !orbit.hidden || flight.active){feature.hidden=true;return;}
    let name,meta;
    if(point.id){
      const item=items.find(entry=>entry.id===point.id);
      if(item){
        name=item.name[lang];
        meta=item.diameter?words.crater+' · '+item.diameter.toLocaleString(lang)+' '+words.km:
          [item.year,item.status?.[lang]].filter(Boolean).join(' · ');
      }
    }else if(gazetteer){
      const hit=gazetteer.lookup(point.lat,point.lon,point.kmPerPixel,lang);
      if(hit){
        name=hit.name;
        meta=[hit.type,hit.diameterKm>0?hit.diameterKm.toLocaleString(lang,{maximumFractionDigits:1})+' '+words.km:'',lang==='ru'?'МАС':'IAU'].filter(Boolean).join(' · ');
      }
    }else if(!namesPending && Date.now()>retryNamesAt){
      namesPending=import('./names.js').then(module=>module.loadLunarNames()).then(index=>{
        gazetteer=index;inspect(lastPoint);
      }).catch(()=>{retryNamesAt=Date.now()+30000;}).finally(()=>{namesPending=null;});
    }
    if(!name){feature.hidden=true;return;}
    if(featureTitle.textContent!==name)featureTitle.textContent=name;
    if(featureMeta.textContent!==meta)featureMeta.textContent=meta;
    feature.hidden=false;
    const left=Math.max(4,Math.min(point.x+12,stage.clientWidth-feature.offsetWidth-4));
    const top=point.y>feature.offsetHeight+16?point.y-feature.offsetHeight-10:point.y+14;
    feature.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
  }
  let catalogScroll=0;
  function showStatus(message,retry=false){
    status.hidden=!message; status.querySelector('span').textContent=message;
    const button=status.querySelector('button'); button.hidden=!retry; button.textContent=words.retry;
  }
  function sourceLayer(state){
    if(state?.detail==='apollo11') return 'local';
    return state?.level>=4?'wac':'terrain';
  }
  function updateSource(layer){
    const a=q('#moonTerrainSource');
    a.hidden=!flight.active && !orbit.hidden;
    a.textContent=words[layer];
    a.href={local:'https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11',wac:'https://data.lroc.im-ldi.com/lroc/view_rdr/WAC_GLOBAL',terrain:'https://svs.gsfc.nasa.gov/4720/'}[layer];
  }
  function updateScale(kmPerPixel){
    if(!(kmPerPixel>0) || !Number.isFinite(kmPerPixel)){scale.hidden=true;return;}
    const limit=80*kmPerPixel, unit=10**Math.floor(Math.log10(limit));
    const length=limit>=5*unit?5*unit:limit>=2*unit?2*unit:unit;
    const number=length<1?length*1000:length;
    const label=`${number.toLocaleString(lang,{maximumFractionDigits:2})} ${length<1?words.m:words.km}`;
    if(scaleText.textContent!==label) scaleText.textContent=label;
    scaleBar.style.width=Math.round(length/kmPerPixel)+'px';
    scale.hidden=!flight.active && !orbit.hidden;
  }
  function showOrbit(visible){
    orbit.hidden=!visible;
    for(const node of [q('#moonMinus'),q('#moonPlus'),q('.moon-nav label'),q('#moonTerrainSource')]) node.hidden=visible;
    scale.hidden=visible || !lastView?.kmPerPixel;
  }
  function navigate(item){
    if(!controller) return;
    if(!item.target){controller.reset();return;}
    const range=item.target.range ?? (item.target.type==='region'?350:undefined);
    controller.focus(item.target.lat,item.target.lon,{detail:item.id==='apollo11',range});
  }
  function choose(item,move=true){
    if(!catalog.hidden) catalogScroll=sidebar.scrollTop;
    selected=item;
    inspect(null);
    catalog.hidden=true; card.hidden=false; card.replaceChildren();
    const back=element('button',words.back,'moon-back'); back.id='moonCatalogBack';
    back.onclick=()=>{
      showCatalog();sidebar.scrollTop=catalogScroll;
      catalog.querySelector('[data-object="'+item.id+'"]')?.focus();
    };
    card.append(back,element('h2',item.name[lang]));
    const details=element('dl');
    if(item.diameter) details.append(element('dt',words.diameter),element('dd',item.diameter.toLocaleString(lang)+' '+words.km));
    for(const key of ['date','participants','status','location']){
      if(item[key]?.[lang]) details.append(element('dt',words[key]),element('dd',item[key][lang]));
    }
    card.append(element('p',item.description[lang]));
    if(item.model){
      const model=element('button',words.model,'moon-primary'); model.id='moonModel';
      model.onclick=()=>{
        const view=controller?.getState();
        const modelDialog=host.showModel(item,model);
        if(!view) return;
        controller.pause();
        modelDialog.addEventListener('close',()=>{
          if(!dialog.open) return;
          controller.setState(view);controller.resume();
        },{once:true});
      };
      const origin=element('p',item.model.kind==='reconstruction'?words.concept:words.official,'moon-kind');
      card.append(model,origin);
    }
    const sources=element('details'); sources.append(element('summary',words.sources));
    for(const source of item.sources) sources.append(link(source.name[lang],source.url));
    card.append(details,sources);
    sidebar.scrollTop=0;
    markers();
    showOrbit(item.id==='gateway');
    if(move){navigate(item);back.focus({preventScroll:true});}
  }
  function showCatalog(){
    selected=null; card.hidden=true; catalog.hidden=false; showOrbit(false);
    sidebar.scrollTop=0;markers();
  }
  function renderList(){
    catalog.replaceChildren(element('h2',words.list));
    const touch=matchMedia('(pointer: coarse)').matches;
    const hint=lang==='ru'?(touch?'Коснитесь поверхности, чтобы узнать название.':'Наведите указатель на поверхность, чтобы узнать название.'):
      (touch?'Tap the surface to identify a feature.':'Point at the surface to identify a feature.');
    catalog.append(element('p',hint,'moon-hint'));
    canvas.setAttribute('aria-description',hint+' '+(lang==='ru'?'Enter покажет название в центре кадра.':'Press Enter to identify the feature at the centre.'));
    const jump=element('select');jump.className='moon-section-jump';
    jump.setAttribute('aria-label',words.section);
    const prompt=element('option',words.section);prompt.value='';jump.append(prompt);
    catalog.append(jump);
    const legend=element('div',null,'moon-legend');
    for(const type of ['landing','impact','crater']){
      const label=element('span',words[type]);label.dataset.type=type;legend.append(label);
    }
    catalog.append(legend);
    const missions=items.filter(item=>item.kind==='mission').sort((a,b)=>b.year-a.year);
    const cutoff=new Date().getUTCFullYear()-19;
    const groups={craters,recent:missions.filter(item=>item.year>=cutoff),
      historic:missions.filter(item=>item.year<cutoff),stations:items.filter(item=>item.kind==='station')};
    for(const [key,group] of Object.entries(groups)){
      if(!group.length) continue;
      const section=element('section');section.id='moon-group-'+key;
      const label=words[key], heading=element('h3',label);
      heading.tabIndex=-1;section.append(heading);
      const option=element('option',label);option.value=section.id;jump.append(option);
      const rows=element('div',null,key==='craters'?'moon-craters':'moon-rows');
      for(const item of group){
        const button=element('button',null,'moon-object');
        button.type='button'; button.dataset.object=item.id;
        if(item.kind==='crater'){
          button.append(element('span',item.name[lang]),element('small',Math.round(item.diameter)+' '+words.km));
        }else{
          button.append(element('small',String(item.year)),element('span',item.name[lang]));
        }
        button.onclick=()=>choose(item);
        rows.append(button);
      }
      section.append(rows);catalog.append(section);
    }
    jump.onchange=()=>{
      const heading=document.getElementById(jump.value)?.querySelector('h3');
      if(heading){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
      jump.value='';
    };
  }
  function markers(){
    if(!controller) return;
    if(flight.active || labels.getAttribute('aria-pressed')==='false'){controller.setMarkers([]);return;}
    const priority=['apollo11','chandrayaan3','change6','change4','tycho','copernicus','tsiolkovskiy','blueghost1','luna17'];
    const score=item=>item===selected?-2:priority.includes(item.id)?priority.indexOf(item.id):priority.length;
    const points=items.filter(item=>['landing','impact','crater'].includes(item.target?.type));
    points.sort((a,b)=>score(a)-score(b));
    controller.setMarkers(points.map(item=>({
      id:item.id,lat:item.target.lat,lon:item.target.lon,label:item.name[lang],type:item.target.type,
      selected:item===selected,ariaLabel:words[item.target.type]+' · '+item.name[lang]
    })));
  }
  async function start(){
    if(controller){controller.resume();markers();return;}
    if(pending) return pending;
    showStatus(words.loading);failed=false;stage.dataset.loading='true';canvas.setAttribute('aria-busy','true');
    pending=(async()=>{
      try{
        controller=await window.RassvetMoonTerrain.create(canvas,{
          base:new URL('../assets/moon/terrain/',import.meta.url).href,
          onInspect:inspect,
          onManual:flight.manual,
          earthTextures:host.earthTextures,
          onPick:id=>{const item=items.find(entry=>entry.id===id);if(item) choose(item);},
          onStatus:kind=>{
            if(kind==='detail-loading') showStatus(words.loadingSite);
            if(kind==='detail-error') showStatus(words.siteError,true);
            if(kind==='detail-clear' || kind==='detail-ready') showStatus('');
            if(kind==='detail-ready') flight.detailReady();
            if(kind==='error' && controller){flight.leave(false);launch.disabled=true;failed=true;showStatus(words.error,true);}
          },
          onView:state=>{
            if(flight.active){
              if(!lastView || q('#moonTerrainSource').hidden || sourceLayer(state)!==sourceLayer(lastView)) updateSource(sourceLayer(state));
              if(!q('#moonStop').hidden && (scale.hidden || state.kmPerPixel!==lastView?.kmPerPixel)) updateScale(state.kmPerPixel);
              lastView=state;
              return;
            }
            if(state.tilt!==lastView?.tilt) tilt.value=state.tilt;
            if(sourceLayer(state)!==sourceLayer(lastView)) updateSource(sourceLayer(state));
            if(state.kmPerPixel!==lastView?.kmPerPixel) updateScale(state.kmPerPixel);
            lastView=state;
          }
        });
        markers();showStatus('');launch.disabled=false;
        if(!dialog.open) controller.pause();
        else if(host.route){flight.enter(host.route);host.route=null;}
        else if(selected) navigate(selected);
      }catch(err){failed=true;showStatus(words.error,true);console.warn('[rassvet] lunar surface',err);}
      finally{delete stage.dataset.loading;canvas.setAttribute('aria-busy','false');pending=null;}
    })();
    return pending;
  }
  status.querySelector('button').onclick=()=>{
    if(!failed && controller){
      if(!flight.active && selected?.id==='apollo11') navigate(selected);
      else controller.retryDetail();
      return;
    }
    if(controller){
      controller.destroy();controller=null;
      const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
    }
    start();
  };
  let returned=true;
  function returnToEarth(){
    if(returned || dialog.open) return;
    returned=true;
    flight.leave(false);
    controller?.pause();
    host.onClose();
    host.opener.focus({preventScroll:true});
  }
  q('#moonEarth').onclick=()=>{dialog.close();returnToEarth();};
  dialog.addEventListener('close',returnToEarth);
  q('#moonMinus').onclick=()=>controller?.zoom(1/1.5);
  q('#moonPlus').onclick=()=>controller?.zoom(1.5);
  tilt.oninput=()=>controller?.tilt(Number(tilt.value));
  q('#moonHome').onclick=()=>{controller?.reset();showCatalog();};
  return {open(options){
    host=options;lang=host.lang;words=copy[lang];
    flight.localize(lang);
    labels.title=lang==='ru'?'Подписи на Луне':'Lunar labels';
    labels.setAttribute('aria-label',labels.title);
    q('#moonTitle').textContent=words.moon;
    q('#moonEarth').textContent=words.earth;
    q('#moonHome').textContent=words.overview;
    q('#moonPlus').setAttribute('aria-label',words.closer);
    q('#moonMinus').setAttribute('aria-label',words.farther);
    q('.moon-nav label span').textContent=words.tilt;
    canvas.setAttribute('aria-label',words.controls);
    scale.title=words.scale;
    orbit.querySelector('h3').textContent=words.orbit;
    orbit.querySelector('p').textContent=words.orbitNote;
    renderList(); if(selected) choose(selected,false); else showCatalog();
    updateSource(sourceLayer(lastView));updateScale(lastView?.kmPerPixel);
    if(failed) showStatus(words.error,true);
    returned=false;dialog.showModal();stage.prepend(host.sky);q('#moonEarth').focus();
    const direct=items.find(item=>item.id===host.modelId && item.model);
    if(direct && !host.route){
      choose(direct,false);
      // Do not download detailed terrain under the model. Navigate after returning.
      const modal=host.showModel(direct,q('#moonModel'));
      modal.addEventListener('close',()=>{if(dialog.open)start();},{once:true});
    }else start();
  }};
}
export async function openExplorer(host){
  host.signal?.throwIfAborted();
  await loadStyles(host.signal);
  host.signal?.throwIfAborted();
  explorer??=setup();
  explorer.open(host);
}
