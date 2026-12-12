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
  ru:['Созерцание','Маршруты','Пауза','Продолжить','Освещение','На весь экран','Выйти','Вокруг Луны','Обратная сторона','На границе тени','Восход Земли','Направление света','Выйти из полноэкранного режима','Художественный вид. Земля увеличена.'],
  en:['Ambient view','Routes','Pause','Resume','Lighting','Full screen','Exit','Around the Moon','Far side','Along the terminator','Earthrise','Light direction','Exit full screen','Artistic view. Earth is enlarged.']
};
export function createFlight(dialog,control,restore){
  const q=s=>dialog.querySelector(s), layout=q('.moon-layout'), bar=q('#moonBar');
  const spin=q('#moonSpin'), full=q('#moonFull'), launch=q('#moonAmbient');
  const sky=document.querySelector('#starfield');
  const routes=q('#moonRoutes'), light=q('#moonLight'), slider=q('#moonPhase');
  const menu=q('#moonRoute'), lamp=q('#moonLamp'), exit=q('#moonExit');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const icon=(node,id)=>node.prepend(document.querySelector('#'+id+' svg').cloneNode(true));
  for(const [node,id] of [[launch,'btnAmbient'],[menu,'ambientRoute'],[spin,'ambientSpin'],[full,'ambientFull'],[exit,'ambientExit']]) icon(node,id);
  const entries=Object.keys(paths).map(name=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.path=name;
    button.onclick=()=>{fly(name);closeMenus();menu.focus();};
    routes.append(button);return button;
  });
  let w, saved=null, route, elapsed, transition, phase, scene, paused, free=false;
  let frame=0, previous=0, timer=0, slow=0, quality=1;
  const label=(node,text)=>{node.title=text;node.setAttribute('aria-label',text);};
  function localize(lang){
    w=words[lang]; launch.querySelector('span').textContent=w[0];
    menu.querySelector('span').textContent=w[1]; label(menu,w[1]);label(lamp,w[4]);
    label(slider,w[11]);label(full,w[5]);label(exit,w[6]);
    exit.querySelector('span').textContent=w[6];label(launch,w[0]);
    entries.forEach((button,i)=>{button.textContent=w[7+i];});
    entries[3].title=w[13];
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
  function paint(){
    const view=flightPose(route,elapsed,layout.clientWidth/Math.max(1,layout.clientHeight));
    if(transition){
      scene=interpolate(transition.from,view,Math.min(1,transition.time/5));
      if(transition.time>=5) transition=null;
    }else scene=view;
    if(phase!=null) scene.phase=phase;
    if(!reduced.matches){
      const x=2*Math.sin(scene.lon*Math.PI/180), y=1.5*Math.sin(scene.tilt*Math.PI/180);
      const dpr=devicePixelRatio||1;
      const dx=Math.round(innerWidth*0.0106*x*dpr)/dpr, dy=Math.round(innerHeight*0.0106*y*dpr)/dpr;
      sky.style.translate=dx+'px '+dy+'px';
    }
    if(!light.hidden && phase==null) slider.value=scene.phase;
    control().setCinema({phase:scene.phase,earth:scene.earth,quality},scene);
  }
  function tick(now){
    frame=0;
    if(!saved || paused || document.hidden) return;
    if(!previous || now-previous>=32){
      const dt=previous?now-previous:0;
      previous=now;
      if(dt>55 && dt<300) slow++; else slow=Math.max(0,slow-1);
      if(slow>=20 && quality>.45){quality*=.68;slow=0;}
      const delta=Math.min(.1,dt/1000);
      elapsed+=delta;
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
    route=Object.hasOwn(paths,name)?name:'orbit';
    transition=instant || paused || reduced.matches?null:{from:{...scene,...control().getState()},time:0};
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
    sky.style.translate='';
    control()?.setCinema(null,prior);
    restore();
    if(focus) launch.focus({preventScroll:true});
  }
  function manual(){
    if(!saved || free) return;
    closeMenus();free=true;pause(true);
    if(scene.earth){scene.earth=null;control().setCinema({phase:scene.phase,quality});}
  }
  launch.onclick=()=>enter('orbit');
  exit.onclick=()=>leave();
  spin.onclick=()=>{
    if(free){
      pause(false);fly(route);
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
    control().setCinema({phase,earth:scene.earth,quality});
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
  reduced.addEventListener('change',()=>{if(saved && reduced.matches)pause(true);});
  window.addEventListener('resize',()=>{if(saved && !free)paint();});
  return {enter,leave,manual,localize,get active(){return !!saved;}};
}
