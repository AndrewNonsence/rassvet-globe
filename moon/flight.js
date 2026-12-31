// Scenic camera paths in selenographic coordinates. Light is relative to the view,
// not the Sun's ephemeris. The Earthrise composition deliberately enlarges Earth.
const paths={
  orbit:t=>({lat:6+8*Math.sin(t/54),lon:4+t*.92,range:3550,tilt:0,bearing:0,phase:43}),
  far:t=>({lat:-12+10*Math.sin(t/44),lon:174+38*Math.sin(t/55),range:3270,tilt:0,bearing:-9,phase:-54}),
  shadow:t=>({lat:16+11*Math.sin(t/38),lon:-8+t*.56,range:2220,tilt:10,bearing:16,phase:86}),
  rise:t=>({lat:8+4*Math.sin(t/28),lon:92+12*Math.sin(t/37),range:1210,
    tilt:66+6*Math.cos(t/22),bearing:-90,phase:64})
};
const wrap=x=>((x+180)%360+360)%360-180;
const mix=(a,b,f)=>a+(b-a)*f;
const ease=t=>t*t*(3-2*t);

const stopIds=['apollo11','copernicus','luna17','tycho','chandrayaan3','change4','tsiolkovskiy'];
const stay=12, travel=10, step=stay+travel;

export function expeditionPose(stops,seconds,still=false,apolloRange=1.3){
  const index=Math.floor(seconds/step)%stops.length;
  const time=seconds%step;
  const stop=stops[index], next=stops[(index+1)%stops.length];
  const at=({id,target})=>({lat:target.lat,lon:target.lon,
    range:id==='apollo11'?apolloRange:Math.max(410,target.range??720),
    tilt:id==='apollo11'?28:18,bearing:0,phase:55});
  const here=at(stop);
  if(time<stay || still) return {pose:here,stop,index};
  // Lift away from the surface, turn along the shorter arc, then descend.
  const t=(time-stay)/travel;
  const there=at(next);
  const pose=interpolate(here,there,Math.max(0,Math.min(1,(t-.25)/.5)));
  const height=ease(Math.min(1,t*4,(1-t)*4));
  pose.range=mix(pose.range,3550,height);
  pose.tilt=mix(pose.tilt,0,height);
  return {pose,index};
}

export function flightPose(name,seconds,aspect){
  const pose=paths[Object.hasOwn(paths,name)?name:'orbit'](seconds);
  pose.lon=wrap(pose.lon);
  if(name==='rise') pose.earth={x:.15,y:.31*Math.min(1,aspect),size:.122};
  return pose;
}

export function interpolate(a,b,t){
  if(t>=1) return b;
  const u=ease(t);
  const pose={};
  for(const key of ['range','lat','tilt','phase']) pose[key]=mix(a[key],b[key],u);
  for(const key of ['lon','bearing']) pose[key]=wrap(a[key]+wrap(b[key]-a[key])*u);
  // Earth moves out behind the limb before the camera leaves the horizon.
  if(a.earth || b.earth){
    const disk=b.earth || a.earth;
    pose.earth={...disk,y:mix(a.earth?.y??-.25,b.earth?.y??-.25,u)};
  }
  return pose;
}

const words={
  ru:['Созерцание','Маршруты','Пауза','Продолжить','Освещение','На весь экран','Выйти','Вокруг Луны','Обратная сторона','На границе тени','Восход Земли','Направление света','Выйти из полноэкранного режима','Постановочный свет · Земля увеличена','Экспедиция','Следующая остановка','Постановочный свет'],
  en:['Ambient view','Routes','Pause','Resume','Lighting','Full screen','Exit','Around the Moon','Far side','Along the terminator','Earthrise','Light direction','Exit full screen','Staged lighting · Earth is enlarged','Expedition','Next stop','Staged lighting']
};
export function createFlight(dialog,control,restore,items){
  const q=s=>dialog.querySelector(s), layout=q('.moon-layout'), bar=q('#moonBar');
  const spin=q('#moonSpin'), full=q('#moonFull'), launch=q('#moonAmbient');
  const sky=document.querySelector('#starfield');
  const routes=q('#moonRoutes'), light=q('#moonLight'), slider=q('#moonPhase');
  const menu=q('#moonRoute'), lamp=q('#moonLamp'), exit=q('#moonExit');
  const next=q('#moonNext'), caption=q('#moonStop'), note=q('#moonLightingNote');
  const stops=stopIds.map(id=>items.find(item=>item.id===id));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const icon=(node,id)=>node.prepend(document.querySelector('#'+id+' svg').cloneNode(true));
  for(const [node,id] of [[launch,'btnAmbient'],[menu,'ambientRoute'],[spin,'ambientSpin'],[full,'ambientFull'],[exit,'ambientExit']]) icon(node,id);
  const entries=[...Object.keys(paths),'expedition'].map(name=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.path=name;
    button.onclick=()=>{fly(name);closeMenus();menu.focus();};
    routes.append(button);return button;
  });
  let w, lang, saved=null, route, elapsed, transition, phase, scene, paused, free=false;
  let frame=0, previous=0, timer=0, slow=0, quality=1;
  const label=(node,text)=>{node.title=text;node.setAttribute('aria-label',text);};
  function localize(language){
    lang=language;
    w=words[lang]; launch.querySelector('span').textContent=w[0];
    menu.querySelector('span').textContent=w[1]; label(menu,w[1]);label(lamp,w[4]);
    label(slider,w[11]);label(full,w[5]);label(exit,w[6]);
    exit.querySelector('span').textContent=w[6];label(launch,w[0]);
    entries.forEach((button,i)=>{button.textContent=button.dataset.path==='expedition'?w[14]:w[7+i];});
    entries[3].title=w[13];
    label(next,w[15]);
    full.hidden=!document.fullscreenEnabled || !layout.requestFullscreen;
  }
  function wake(){
    if(!saved) return;
    clearTimeout(timer);
    bar.classList.remove('quiet');
    if(routes.hidden && light.hidden && !paused)
      timer=setTimeout(()=>bar.classList.add('quiet'),3400);
  }
  function closeMenus(){
    routes.hidden=light.hidden=true;
    menu.setAttribute('aria-expanded','false');lamp.setAttribute('aria-expanded','false');wake();
  }
  function describe(stop,index){
    caption.hidden=!stop;
    if(!stop || caption.dataset.stop===stop.id) return;
    caption.dataset.stop=stop.id;
    const name=[stop.name[lang],stop.year].filter(Boolean).join(' · ');
    caption.querySelector('strong').textContent=name+' · '+(index+1)+' / '+stops.length;
    const sentences=stop.description[lang].split(/\.\s+/);
    const sentence=stop.id==='luna17'?sentences.at(-1):
      stop.kind==='crater'?sentences.slice(0,2).join('. '):sentences[0];
    caption.querySelector('span').textContent=sentence.endsWith('.')?sentence:sentence+'.';
  }
  function returnToPath(){
    transition=paused || reduced.matches?null:
      {from:{...scene,...control().getState()},time:0,duration:1.6,hold:true};
    paint();
  }
  function detailReady(){
    if(saved && !free && route==='expedition' && !caption.hidden && caption.dataset.stop==='apollo11')
      returnToPath();
  }
  function paint(){
    // Both ends of the flight must use the same height as the stop itself.
    const leg=route==='expedition'?expeditionPose(stops,elapsed,reduced.matches,control().apolloReady?1.3:720):null;
    describe(leg?.stop,leg?.index);
    const view=leg?.pose || flightPose(route,elapsed,layout.clientWidth/Math.max(1,layout.clientHeight));
    if(transition){
      const {from,time,duration}=transition;
      const t=Math.min(1,time/duration);
      scene=interpolate(from,view,t);
      if(transition.hold && t<1) scene.range=from.range*(view.range/from.range)**ease(t);
      if(t>=1) transition=null;
    }else scene=view;
    if(phase!=null) scene.phase=phase;
    if(!reduced.matches){
      const x=2*Math.sin(scene.lon*Math.PI/180), y=1.5*Math.sin(scene.tilt*Math.PI/180);
      const dpr=devicePixelRatio||1;
      const dx=Math.round(innerWidth*0.0106*x*dpr)/dpr, dy=Math.round(innerHeight*0.0106*y*dpr)/dpr;
      sky.style.translate=dx+'px '+dy+'px';
    }
    if(!light.hidden && phase==null) slider.value=scene.phase;
    const lighting=scene.earth?w[13]:w[16];
    if(note.textContent!==lighting) note.textContent=lighting;
    control().setCinema({phase:scene.phase,earth:scene.earth,quality,stop:leg?.stop?.id},scene);
  }
  function tick(now){
    frame=0;
    if(!saved || paused || document.hidden) return;
    if(!previous || now-previous>=32){
      const dt=previous?now-previous:0;
      previous=now;
      if(dt>55 && dt<300) slow++; else slow=Math.max(0,slow-1);
      if(slow>=20 && quality>.45){quality=Math.max(.4,quality*.68);slow=0;}
      const delta=Math.min(.1,dt/1000);
      if(!transition?.hold) elapsed+=delta;
      if(transition)transition.time+=delta;
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);previous=0;
    if(saved && !paused && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function pause(value){
    paused=value;spin.classList.toggle('paused',paused);
    label(spin,w[paused?3:2]);schedule();wake();
  }
  function fly(name,instant=false){
    route=name==='expedition' || Object.hasOwn(paths,name)?name:'orbit';
    next.hidden=route!=='expedition';
    transition=instant || paused || reduced.matches || route==='expedition'?null:{from:{...scene,...control().getState()},time:0,duration:5};
    free=false;elapsed=0;phase=null;
    for(const entry of entries) entry.setAttribute('aria-pressed',String(entry.dataset.path===route));
    paint();wake();
  }
  function enter(name){
    if(saved || !control()) return;
    saved=control().getState();quality=1;slow=0;
    dialog.classList.add('moon-ambient');bar.hidden=false;
    control().setMarkers([]);
    pause(reduced.matches); fly(name,true);
    if(launch.matches(':focus-visible')) spin.focus({preventScroll:true});
    else q('#moonSurface').focus({preventScroll:true});
  }
  function leave(focus=true){
    if(!saved) return;
    const prior=saved;saved=null;
    clearTimeout(timer);schedule();closeMenus();
    if(document.fullscreenElement===layout) document.exitFullscreen().catch(()=>{});
    dialog.classList.remove('moon-ambient');bar.hidden=true;
    caption.hidden=true;delete caption.dataset.stop;
    sky.style.translate='';
    control()?.setCinema(null,prior);
    restore();
    if(focus) launch.focus({preventScroll:true});
  }
  function manual(){
    if(!saved || free) return;
    closeMenus();free=true;transition=null;pause(true);
    caption.hidden=true;
    scene.earth=null;note.textContent=w[16];control().setCinema({phase:scene.phase,quality});
  }
  launch.onclick=()=>enter('orbit');
  exit.onclick=()=>leave();
  next.onclick=()=>{
    closeMenus();free=false;transition=null;
    elapsed=(Math.floor(elapsed/step)+1)*step;
    paint();schedule();
  };
  spin.onclick=()=>{
    if(free){
      free=false;pause(false);returnToPath();
    }else pause(!paused);
  };
  menu.onclick=()=>{
    const show=routes.hidden;closeMenus();
    if(show){routes.hidden=false;menu.setAttribute('aria-expanded','true');routes.querySelector('[aria-pressed=true]').focus();wake();}
  };
  lamp.onclick=()=>{
    const show=light.hidden;closeMenus();
    if(show){light.hidden=false;slider.value=scene.phase;lamp.setAttribute('aria-expanded','true');slider.focus();wake();}
  };
  slider.oninput=()=>{
    phase=scene.phase=+slider.value;
    if(free) control().setCinema({phase,quality});
    else paint();
  };
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement===layout)await document.exitFullscreen();
      else await layout.requestFullscreen();
    }catch{full.hidden=true;}
  };
  document.addEventListener('fullscreenchange',()=>{
    const on=document.fullscreenElement===layout;
    full.setAttribute('aria-pressed',String(on));label(full,w[on?12:5]);
  });
  function dismiss(e){
    if(!saved) return;
    e.preventDefault();
    if(!routes.hidden || !light.hidden){
      const opener=routes.hidden?lamp:menu;closeMenus();opener.focus();
    }else leave();
  }
  dialog.addEventListener('cancel',dismiss);
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss(e);});
  dialog.addEventListener('pointerdown',e=>{
    if(saved && !e.target.closest('#moonBar,#moonLight,#moonRoutes')) closeMenus();
    wake();
  });
  for(const type of ['pointermove','keydown','focusin']) dialog.addEventListener(type,wake);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',()=>{
    if(!saved || !reduced.matches) return;
    pause(true);transition=null;sky.style.translate='';
    if(!free && route==='expedition') paint();
  });
  window.addEventListener('resize',()=>{if(saved && !free)paint();});
  return {enter,leave,manual,localize,detailReady,get active(){return !!saved;}};
}
