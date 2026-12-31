/* LRO lunar surface viewer. Assets are loaded only when create() is called. */
import {createAtlas} from './atlas.js?atlas=3';
import './elevation.js';

export function bufferRatio(width,height,dpr,mobile,quality){
  const baseline=Math.min(dpr,mobile?1.5:2,Math.sqrt((mobile?1800000:8400000)/(width*height)));
  // Quality scales the actual pixel count, even when DPR sets the initial limit.
  return Math.min(baseline,Math.max(.75,baseline*Math.sqrt(quality)));
}

(() => {
  'use strict';
  const RAD = Math.PI / 180;
  const R = 1737.4; // IAU lunar reference sphere, km
  const HOME = {lat: 5, lon: 5, range: 4200, tilt: 0, bearing: 0};
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const wrap = x => ((x + 180) % 360 + 360) % 360 - 180;
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const add = (a,b,k=1) => a.map((v,i) => v + k*b[i]);
  const scale = (a,k) => a.map(v => v*k);
  const unit = a => scale(a,1/(Math.hypot(...a) || 1));
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  function radial(lat, lon) {
    const phi = lat*RAD, lam = lon*RAD;
    return [Math.cos(phi)*Math.sin(lam), Math.sin(phi), Math.cos(phi)*Math.cos(lam)];
  }
  function globeHeight(grid, lat, lon) {
    const x = (wrap(lon)+180)*2 - 0.5, y = clamp((90-lat)*2 - 0.5,0,359);
    const ix = Math.floor(x), iy = Math.floor(y), fx = x-ix, fy = y-iy;
    const west = (ix+720)%720, east = (west+1)%720;
    const row = j => grid[j*720+west]*(1-fx)+grid[j*720+east]*fx;
    return (row(iy)*(1-fy)+row(Math.min(iy+1,359))*fy)/1000;
  }
  const contains = (p,lat,lon) => lat >= p.south && lat <= p.north && lon >= p.west && lon <= p.east;
  function siteHeight(grid, site, lat, lon) {
    const x = clamp((lon-site.west)/(site.east-site.west)*256,0,256);
    const y = clamp((site.north-lat)/(site.north-site.south)*256,0,256);
    const ix = Math.floor(x), iy = Math.floor(y);
    const row = j => grid[j*257+ix]*(1-x+ix)+grid[j*257+Math.min(256,ix+1)]*(x-ix);
    return (row(iy)*(1-y+iy)+row(Math.min(256,iy+1))*(y-iy))/10000;
  }
  async function fetchChecked(url,signal) {
    const response = await fetch(url,{signal});
    if (!response.ok) throw new Error(response.status+' '+url);
    return response;
  }
  async function fetchGrid(url,length,signal) {
    const buffer = await (await fetchChecked(url,signal)).arrayBuffer();
    if (buffer.byteLength !== length*2) throw new Error('Invalid elevation grid: '+url);
    return new Int16Array(buffer);
  }
  function program(gl) {
    const shaders = [];
    const p = gl.createProgram();
    function stage(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s,source); gl.compileShader(s); shaders.push(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    try {
      stage(gl.VERTEX_SHADER,`
        attribute vec3 position, normal;
        attribute vec2 texCoord;
        uniform vec3 eye, right, up, forward, light;
        uniform vec4 projection, earth;
        varying vec2 uv;
        varying vec3 sphere, surface;
        varying float illumination;
        void main(){
          sphere=normalize(position);
          surface=normal;
          uv=texCoord;
          illumination=max(0.0,dot(normal,light));
          if(earth.z>0.0){
            gl_Position=vec4(earth.xy+sphere.xy*earth.zw,-sphere.z*0.9,1.0);
            return;
          }
          vec3 delta = position-eye;
          float z = dot(delta,forward);
          gl_Position=vec4(dot(delta,right)*projection.x,dot(delta,up)*projection.y,
                           z*projection.z+projection.w,z);
        }`);
      stage(gl.FRAGMENT_SHADER,`
        precision highp float;
        uniform sampler2D colorMap, slopeMap, detailMap;
        uniform vec4 uvRect, earth;
        uniform vec3 light;
        uniform float globeLight, relief, detailMix;
        uniform float local;
        uniform float gamma;
        varying vec2 uv;
        varying vec3 sphere, surface;
        varying float illumination;
        void main(){
          vec3 color=texture2D(colorMap,uvRect.xy+uv*uvRect.zw).rgb;
          if(earth.z>0.0){
            vec3 n=normalize(sphere);
            float clouds=smoothstep(.15,.83,texture2D(slopeMap,uv).r);
            vec3 day=mix(color*1.35,vec3(1.),clouds);
            float sun=dot(n,normalize(vec3(-.84,.35,.32)));
            day=mix(vec3(.012,.026,.057),day,smoothstep(-.06,.5,sun));
            day+=vec3(.18,.46,.85)*pow(1.-clamp(n.z,0.,1.),2.)*(.25+.75*smoothstep(-.4,.15,sun));
            gl_FragColor=vec4(day,1.);
            return;
          }
          if(globeLight>0.0){
            vec3 r=normalize(sphere);
            vec3 east=normalize(vec3(r.z,0.,-r.x)+vec3(1.e-7,0.,0.));
            vec2 slope=(texture2D(slopeMap,uv).rg*255.-128.)/290.;
            if(detailMix>0.){
              vec2 pos=(uv*vec2(360.,180.)-vec2(252.,50.))/64.;
              vec2 edge=min(pos,1.-pos);
              float blend=smoothstep(.01,.12,min(edge.x,edge.y))*detailMix;
              vec2 detail=(texture2D(detailMap,pos).rg*255.-128.)/290.;
              slope=mix(slope,detail,blend);
            }
            vec3 reliefNormal=normalize(r+1.48*(slope.x*east+slope.y*cross(r,east)));
            vec3 n=normalize(mix(surface,reliefNormal,relief));
            float incidence=dot(n,light);
            float horizon=dot(r,light);
            float direct=pow(max(incidence,0.),.49)*smoothstep(-.078,.04,horizon);
            float rock=clamp((color.r-.735)*1.32+.755,.04,1.);
            vec3 ash=rock*vec3(1.02,1.,.98);
            vec3 shade=vec3(.036,.054,.09)*rock;
            vec3 lit=ash*(.072+1.025*direct)+shade;
            gl_FragColor=vec4(mix(ash*(.37+.78*direct),lit,globeLight),1.);
            return;
          }
          float shading=mix(0.32+0.86*illumination,0.86+0.17*illumination,local);
          float edge=min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y));
          gl_FragColor=vec4(pow(color*shading,vec3(gamma)),mix(1.0,smoothstep(0.0,0.075,edge),local));
        }`);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    } catch (error) { gl.deleteProgram(p); throw error; }
    finally { shaders.forEach(s => gl.deleteShader(s)); }
  }
  // Row bands fit WebGL 1's 16-bit index type on mobile GPUs.
  function buildMesh(gl, width, height, coordinate, skirt=false) {
    const innerWidth=width,innerHeight=height,margin=skirt?1:0;
    width+=2*margin;height+=2*margin;
    const stride = 8, vertices = new Float32Array(width*height*stride);
    for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
      const u=clamp(x-margin,0,innerWidth-1),v=clamp(y-margin,0,innerHeight-1);
      const i=(y*width+x)*stride,[lat,lon,h]=coordinate(u,v);
      const rim=skirt && (x===0 || y===0 || x===width-1 || y===height-1);
      const r=R+h-(rim?1.5:0), ring=r*Math.cos(lat*RAD);
      vertices[i]=ring*Math.sin(lon*RAD);vertices[i+1]=r*Math.sin(lat*RAD);vertices[i+2]=ring*Math.cos(lon*RAD);
      vertices[i+6]=u/(innerWidth-1); vertices[i+7]=v/(innerHeight-1);
    }
    for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
      const i = (y*width+x)*stride;
      const left=x>margin?i-stride:i, right=x<width-1-margin?i+stride:i;
      const top=y>margin?i-width*stride:i, bot=y<height-1-margin?i+width*stride:i;
      const dx=vertices[right]-vertices[left], dy=vertices[right+1]-vertices[left+1], dz=vertices[right+2]-vertices[left+2];
      const ex=vertices[bot]-vertices[top], ey=vertices[bot+1]-vertices[top+1], ez=vertices[bot+2]-vertices[top+2];
      let nx=ey*dz-ez*dy,ny=ez*dx-ex*dz,nz=ex*dy-ey*dx;
      let length=Math.sqrt(nx*nx+ny*ny+nz*nz);
      if(length<1e-10){nx=vertices[i];ny=vertices[i+1];nz=vertices[i+2];length=R;}
      vertices[i+3]=nx/length;vertices[i+4]=ny/length;vertices[i+5]=nz/length;
    }
    const vertexBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    const bands=[], rows=Math.floor(65535/width)-1;
    for (let y=0; y<height-1; y+=rows) {
      const count=Math.min(rows,height-1-y);
      const indices=new Uint16Array(count*(width-1)*6);
      let k=0;
      for (let j=0; j<count; j++) for (let x=0; x<width-1; x++) {
        const a=j*width+x,b=a+width;
        indices[k++]=a; indices[k++]=b; indices[k++]=a+1;
        indices[k++]=a+1; indices[k++]=b; indices[k++]=b+1;
      }
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      bands.push({buffer,offset:y*width*stride*4,count:indices.length});
    }
    return {vertexBuffer,bands};
  }
  async function texture(gl,url,signal) {
    const blob=await (await fetchChecked(url,signal)).blob();
    signal.throwIfAborted();
    const img=new Image(), localUrl=URL.createObjectURL(blob);
    const cancel=()=>{img.src='';URL.revokeObjectURL(localUrl);};
    signal.addEventListener('abort',cancel,{once:true});
    let tex;
    try {
      img.src=localUrl; await img.decode(); signal.throwIfAborted();
      let source=img;
      const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if(img.width>max || img.height>max){
        const fit=Math.min(max/img.width,max/img.height);
        source=document.createElement('canvas');
        source.width=Math.max(1,Math.floor(img.width*fit));source.height=Math.max(1,Math.floor(img.height*fit));
        source.getContext('2d').drawImage(img,0,0,source.width,source.height);
      }
      tex=gl.createTexture();
      if(!tex) throw new Error('WebGL texture unavailable');
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source);
      for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      for (const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
      if(source.width>=2048 && (source.width&(source.width-1))===0 && (source.height&(source.height-1))===0){
        gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      }
      return tex;
    } catch(error) {
      if(tex) gl.deleteTexture(tex);
      throw error;
    } finally {
      signal.removeEventListener('abort',cancel);
      if(!signal.aborted) URL.revokeObjectURL(localUrl);
    }
  }
  async function create(canvas, options={}) {
    const {onStatus=()=>{}, onView=()=>{}, onPick=()=>{},onInspect=()=>{}}=options;
    const base=(options.base || '/assets/moon/terrain/').replace(/\/?$/,'/');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
    if (!gl) throw new Error('WebGL unavailable');
    const abort=new AbortController(), signal=abort.signal;
    const meshes=[], textures=[];
    const resources={};
    const mobile=matchMedia('(pointer:coarse)').matches || navigator.deviceMemory<=4;
    const limited=()=>navigator.connection?.saveData || /^(slow-2g|2g|3g)$/.test(navigator.connection?.effectiveType);
    const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    let cinema=null, quality=1, slopeStart=0, detailStart=0;
    const layer=document.createElement('div');
    layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden';
    let paused=false, frame=0, animation=null, markers=[], patch=null, pending=null;
    let site, heights, globe, shader, attr, uni, observer, atlas, elevation, camera;
    let state={...HOME}, hoverFrame=0, hoverPoint=null, tap=null;
    function clearInspection(){
      cancelAnimationFrame(hoverFrame);hoverFrame=0;hoverPoint=null;onInspect(null);
    }
    function requestDraw() {
      if (!paused && !signal.aborted && !frame) frame=requestAnimationFrame(draw);
    }
    function destroy() {
      abort.abort();cancelDetail();cancelAnimationFrame(hoverFrame);cancelAnimationFrame(frame);observer?.disconnect();layer.remove();
      atlas?.destroy(); elevation?.destroy();
      textures.forEach(t=>gl.deleteTexture(t));
      meshes.forEach(freeMesh);
      if (shader) gl.deleteProgram(shader);
    }
    async function loadTex(name) {
      const t=await texture(gl,base+name,signal); textures.push(t); return t;
    }
    // Load only after the overview is visible. Failure never replaces a usable surface.
    function optional(key,load){
      if(resources[key] || resources[key+'Requested'] || paused || document.hidden) return;
      resources[key+'Requested']=true;
      load().then(value=>{
        if(signal.aborted) return;
        resources[key]=value;
        if(key==='slope') slopeStart=performance.now();
        if(key==='rise') detailStart=performance.now();
        requestDraw();
      }).catch(()=>{ /* The local colour map and base mesh remain usable. */ });
    }
    async function earthTextures(){
      const maps=options.earthTextures?.() || (await (await fetchChecked(new URL('globe/globe.json',document.baseURI),signal)).json()).textures;
      return Promise.all(['color','clouds'].map(async name=>{
        const tex=await texture(gl,new URL('globe/'+maps[name][1024],document.baseURI),signal);
        textures.push(tex); return tex;
      }));
    }
    function auxiliary(tex,unit=gl.TEXTURE1){
      gl.activeTexture(unit);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.activeTexture(gl.TEXTURE0);
    }
    function heightAt(lat,lon) {
      if (patch && state.range<80 && contains(site,lat,lon)) return siteHeight(patch.heights,site,lat,lon);
      return globalTerrain(lat,lon);
    }
    function globalTerrain(lat,lon) {
      return elevation?.sample(lat,lon) ?? globeHeight(heights,lat,lon);
    }
    function freeMesh(mesh) {
      gl.deleteBuffer(mesh.vertexBuffer);mesh.bands.forEach(b=>gl.deleteBuffer(b.buffer));
    }
    async function readPatch(request){
      const area=resources.meta.apollo11Area;
      const local=request.signal, partial=[];
      const readTexture=async name=>{
        const tex=await texture(gl,base+name,local);
        if(local.aborted){gl.deleteTexture(tex);local.throwIfAborted();}
        partial.push(tex);
        return tex;
      };
      // Stop waiting even if the browser is still decoding an image.
      const cancelled=new Promise((_,reject)=>{
        local.addEventListener('abort',()=>reject(local.reason),{once:true});
      });
      const timer=setTimeout(()=>request.abort(),10000);
      let mesh;
      try{
        const [grid,tex,outer,outerTex]=await Promise.race([cancelled,Promise.all([
          fetchGrid(base+'apollo11.bin',257*257,local),readTexture('apollo11.jpg'),
          fetchGrid(base+'apollo11-area.bin',area.width*area.height,local),readTexture('apollo11-area.jpg')
        ])]);
        local.throwIfAborted();
        mesh=buildMesh(gl,257,257,(x,y)=>[
          site.north+(site.south-site.north)*y/256,site.west+(site.east-site.west)*x/256,
          grid[y*257+x]/10000]);
        const outerMesh=buildMesh(gl,area.width,area.height,(x,y)=>[
          area.north+(area.south-area.north)*y/(area.height-1),
          area.west+(area.east-area.west)*x/(area.width-1), outer[y*area.width+x]/10000]);
        meshes.push(mesh,outerMesh);
        textures.push(tex,outerTex);
        return {mesh,texture:tex,heights:grid,area:{mesh:outerMesh,texture:outerTex}};
      }catch(error){
        request.abort();
        if(mesh) freeMesh(mesh);
        partial.forEach(tex=>gl.deleteTexture(tex));
        throw error;
      }finally{clearTimeout(timer);}
    }
    let detailStatus='';
    function cancelDetail(){
      pending?.request.abort();
      pending=null;
      if(detailStatus && !signal.aborted) onStatus('detail-clear');
      detailStatus='';
    }
    function loadPatch() {
      if (patch || pending || signal.aborted) return pending?.promise;
      const request=new AbortController();
      pending={request};
      detailStatus='detail-loading';
      onStatus(detailStatus);
      pending.promise=readPatch(request).then(value=>{
        if(pending?.request!==request) return;
        pending=null;
        patch=value;
        detailStatus='';
        onStatus('detail-ready'); requestDraw();
      },error=>{
        if(pending?.request!==request) return;
        pending=null;
        detailStatus='detail-error';
        onStatus(detailStatus,error);
      });
      return pending.promise;
    }
    function drawMesh(object,local,rect=[0,0,1,1]) {
      gl.uniform1f(uni.local,local);
      gl.uniform4fv(uni.uvRect,rect);
      gl.bindTexture(gl.TEXTURE_2D,object.texture);
      gl.bindBuffer(gl.ARRAY_BUFFER,object.mesh.vertexBuffer);
      for (const b of object.mesh.bands) {
        gl.vertexAttribPointer(attr.position,3,gl.FLOAT,false,32,b.offset);
        gl.vertexAttribPointer(attr.normal,3,gl.FLOAT,false,32,b.offset+12);
        gl.vertexAttribPointer(attr.texCoord,2,gl.FLOAT,false,32,b.offset+24);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.buffer);
        gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
      }
    }
    function draw(time) {
      frame=0;
      if (paused || signal.aborted || !globe) return;
      if (animation) {
        const t=clamp((time-animation.start)/animation.duration,0,1);
        const ease=t*t*(3-2*t), {from,to}=animation;
        // Orient the sphere before diving to a landing site.
        const turn=Math.min(1,ease*2), end=t===1;
        state.lat=from.lat+(to.lat-from.lat)*turn;
        state.lon=wrap(from.lon+wrap(to.lon-from.lon)*turn);
        state.range=Math.exp(Math.log(from.range)+(Math.log(to.range)-Math.log(from.range))*ease);
        state.tilt=from.tilt+(to.tilt-from.tilt)*ease;
        state.bearing=from.bearing+wrap(to.bearing-from.bearing)*ease;
        if (end) {state={...to}; animation=null;} else requestDraw();
      }
      const rect=canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio=bufferRatio(rect.width,rect.height,window.devicePixelRatio || 1,mobile,quality);
      const width=Math.max(1,Math.round(rect.width*ratio)), height=Math.max(1,Math.round(rect.height*ratio));
      if (canvas.width!==width || canvas.height!==height) {canvas.width=width; canvas.height=height;}
      gl.viewport(0,0,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const dir=radial(state.lat,state.lon), east=radial(0,state.lon+90), north=cross(dir,east);
      const bearing=state.bearing*RAD, tilt=state.tilt*RAD;
      const heading=add(scale(north,Math.cos(bearing)),east,Math.sin(bearing));
      const right=unit(cross(heading,dir));
      const back=add(scale(dir,Math.cos(tilt)),heading,-Math.sin(tilt));
      const up=unit(cross(back,right)), forward=scale(back,-1);
      const target=scale(dir,R+heightAt(state.lat,state.lon));
      const eye=add(target,back,state.range);
      // Fit the whole disk on narrow screens. Horizontal and vertical FOV
      // converge to the same scale when the viewport becomes square.
      const focal=2.3*Math.min(1,width/height), fx=focal*height/width;
      const near=Math.max(0.002,state.range*0.004), far=state.range+2.5*R;
      gl.uniform3fv(uni.eye,eye); gl.uniform3fv(uni.right,right);
      gl.uniform3fv(uni.up,up); gl.uniform3fv(uni.forward,forward);
      const phase=(cinema?.phase ?? 37)*RAD;
      const side=cinema?right:east;
      gl.uniform3fv(uni.light,unit(add(add(scale(dir,Math.cos(phase)),side,-Math.sin(phase)),cinema?heading:north,.115)));
      gl.uniform1f(uni.gamma,1-.27*clamp((state.range-400)/1600,0,1));
      gl.uniform4f(uni.projection,fx,focal,(far+near)/(far-near),-2*far*near/(far-near));
      const detailed=!!patch && state.range<80 && contains(site,state.lat,state.lon);
      // На остановках используем локальный рельеф. Во время перелёта новые тайлы не нужны.
      const siteView=cinema?.stop && !limited() && quality>=.65 && !detailed;
      const close=(!cinema || siteView) && !animation && state.range<1600 && !(detailed && state.range<2);
      if(!animation) elevation.prepare(state.lat,state.lon,cinema && !siteView?6500:state.range);
      camera={eye,forward,up,right,fx,fy:focal,width,height,lat:state.lat,lon:state.lon};
      const fine=cinema?.earth && resources.slope && !mobile && !limited() && quality>=.65;
      if(fine) optional('rise',()=>loadTex('lola-slope-v1-rise.jpg'));
      const detailMix=cinema?.earth && resources.rise?clamp((time-detailStart)/700,0,1):0;
      if(cinema?.earth && resources.rise && detailMix<1) requestDraw();
      auxiliary(resources.rise || resources.color,gl.TEXTURE2);
      gl.uniform1f(uni.detailMix,detailMix);
      if(cinema?.earth){
        optional('earthMaps',earthTextures);
        if(resources.earthMaps){
          const [color,clouds]=resources.earthMaps;
          auxiliary(clouds);
          const d=cinema.earth;
          gl.uniform4f(uni.earth,d.x,d.y,d.size*Math.min(1,height/width),d.size*Math.min(1,width/height));
          drawMesh({mesh:globe.mesh,texture:color},0);
          gl.clear(gl.DEPTH_BUFFER_BIT);
        }
      }
      gl.uniform4f(uni.earth,0,0,0,0);
      if(!limited() && !close && !animation && maxSize>=2048){
        const size=mobile || maxSize<4096 ? 2048 : 4096;
        optional('slope',()=>loadTex('lola-slope-v1-'+size+'.jpg'));
      }
      const relief=resources.slope?clamp((time-slopeStart)/520,0,1):0;
      if(resources.slope && relief<1) requestDraw();
      auxiliary(resources.slope || resources.color);
      gl.uniform1f(uni.relief,relief);
      gl.uniform1f(uni.globeLight,cinema?1:.32);
      drawMesh(globe,0);
      gl.uniform1f(uni.globeLight,0);
      let level=3;
      if(close){
        if(!limited()) optional('overview',()=>loadTex('wac-overview.jpg'));
        gl.clear(gl.DEPTH_BUFFER_BIT);
        level=atlas.render(camera,resources.overview,!cinema && !limited());
      }else atlas.suspend();
      if (detailed) {
        // Draw the independently sampled levels back to front. A narrow
        // feather hides tiny registration and resolution differences.
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.clear(gl.DEPTH_BUFFER_BIT); drawMesh(patch.area,1);
        gl.clear(gl.DEPTH_BUFFER_BIT); drawMesh(patch,1);
        gl.disable(gl.BLEND);
      }
      canvas.dataset.relief=String(relief===1);
      canvas.dataset.rise=String(detailMix===1);
      canvas.dataset.earth=String(!!(cinema?.earth && resources.earthMaps));
      const overlay=layer.getBoundingClientRect();
      const labels=[];
      for (const m of markers) {
        const normal=radial(m.lat,m.lon);
        const pos=scale(normal,R+heightAt(m.lat,m.lon));
        const delta=add(pos,eye,-1), z=dot(delta,forward);
        const nx=fx*dot(delta,right)/z, ny=focal*dot(delta,up)/z;
        m.button.hidden=z<=0 || dot(normal,delta)>=0 || Math.abs(nx)>1 || Math.abs(ny)>1;
        if (!m.button.hidden) {
          const x=(nx+1)*rect.width/2,y=(1-ny)*rect.height/2;
          const flip=x+m.width>rect.width-4, left=flip?x-m.width:x;
          m.button.hidden=labels.some(p=>Math.abs(y-p.y)<24 && left<p.x+p.w && p.x<left+m.width);
          if(m.button.hidden) continue;
          labels.push({x:left,y,w:m.width});
          m.button.dataset.flip=String(flip);
          m.button.style.transform=flip?'translate(calc(-100% + 5px),-50%)':'translate(-5px,-50%)';
          m.button.style.left=(rect.left-overlay.left+x)+'px';
          m.button.style.top=(rect.top-overlay.top+y)+'px';
        }
      }
      canvas.dataset.lat=state.lat.toFixed(6); canvas.dataset.lon=state.lon.toFixed(6);
      canvas.dataset.rangeKm=state.range.toFixed(4); canvas.dataset.tilt=state.tilt.toFixed(1);
      canvas.dataset.detail=detailed?'apollo11':'global';
      canvas.dataset.imageryLevel=level; canvas.dataset.elevationPpd=elevation.quality(state.lat,state.lon);
      canvas.dataset.tileCoverage=level>3?atlas.coverage.toFixed(3):'0';
      onView({...state,level,kmPerPixel:2*state.range/(focal*rect.height),detail:canvas.dataset.detail});
    }
    function setMarkers(list) {
      layer.replaceChildren(); markers=[];
      for (const item of list) {
        if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon)) continue;
        const button=document.createElement('button');
        button.type='button';
        button.className='moon-marker'; button.dataset.type=item.type || 'landing';
        button.setAttribute('aria-pressed',String(!!item.selected));
        button.setAttribute('aria-label',item.ariaLabel || item.label);
        button.style.cssText='position:absolute;pointer-events:auto;transform:translate(-5px,-50%);white-space:nowrap;padding:0;border:0;color:white;background:transparent;font:600 11px system-ui;cursor:pointer';
        button.style.minHeight=matchMedia('(pointer: coarse)').matches?'44px':'28px';
        const label=document.createElement('span');
        label.textContent=item.label || item.id;
        button.append(label);
        const inspectMarker=()=>{
          const box=button.getBoundingClientRect(),rect=canvas.getBoundingClientRect();
          onInspect({id:item.id,x:box.left-rect.left+box.width/2,y:box.top-rect.top});
        };
        button.onpointerenter=inspectMarker;button.onfocus=inspectMarker;
        button.onpointerleave=clearInspection;button.onblur=clearInspection;
        button.addEventListener('click',()=>onPick(item.id),{signal});
        layer.append(button); markers.push({...item,button,width:button.offsetWidth+8});
      }
      requestDraw();
    }
    function animate(to,duration=1200) {
      clearInspection();
      animation={from:{...state},to,start:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:duration};
      requestDraw();
    }
    let intent=0;
    async function focus(lat,lon,opts={}) {
      const choice=++intent;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const to={lat:clamp(lat,-89.99,89.99),lon:wrap(lon),tilt:18,bearing:0,range:opts.range||62};
      const local=opts.detail && contains(site,lat,lon);
      if(!local) cancelDetail();
      if (local && !patch) {animate(to,800); await loadPatch();}
      if (choice!==intent || signal.aborted) return;
      if (local && patch) {to.range=1.3; to.tilt=28;}
      animate(to);
    }
    function zoom(factor) {
      if (!Number.isFinite(factor) || factor<=0) return;
      clearInspection();
      ++intent; animation=null;
      const local=contains(site,state.lat,state.lon);
      const next=state.range/factor;
      if (!cinema && local && next<240 && !patch && !detailStatus) loadPatch();
      if (!cinema && (!local || next>=240)) cancelDetail();
      state.range=clamp(next,patch && local?0.13:8,6500); requestDraw();
    }
    function setState(value) {
      if (!value || !Object.keys(HOME).every(k=>Number.isFinite(value[k]))) return;
      ++intent; animation=null;
      const local=contains(site,value.lat,value.lon);
      state={lat:clamp(value.lat,-89.99,89.99),lon:wrap(value.lon),
        range:clamp(value.range,local?0.13:8,6500),tilt:clamp(value.tilt,0,72),bearing:wrap(value.bearing)};
      if (!cinema && local && state.range<240 && !patch && !detailStatus) loadPatch();
      if (!cinema && (!local || state.range>=240)) cancelDetail();
      requestDraw();
    }
    function tilt(degrees) {
      if (!Number.isFinite(degrees)) return;
      ++intent; animation=null; state.tilt=clamp(degrees,0,72); requestDraw();
    }
    const contacts=new Map();
    function pan(dx,dy) {
      const angle=state.bearing*RAD;
      const k=state.range/(R*RAD*Math.max(1,Math.min(canvas.clientWidth,canvas.clientHeight)));
      const right=-dx*k, north=dy*k;
      const lat=state.lat+(north*Math.cos(angle)-right*Math.sin(angle));
      const lon=state.lon+(right*Math.cos(angle)+north*Math.sin(angle))/Math.max(0.04,Math.cos(state.lat*RAD));
      state.lat=clamp(lat,-89.99,89.99); state.lon=wrap(lon);
      if(!contains(site,state.lat,state.lon)){
        state.range=Math.max(8,state.range);
        if(!cinema) cancelDetail();
      }
    }
    const pose=()=>{
      const [a,b]=contacts.values();
      return {y:(a.y+b.y)/2,distance:Math.hypot(b.x-a.x,b.y-a.y),angle:Math.atan2(b.y-a.y,b.x-a.x)};
    };
    const listen=(name,fn,extra={})=>canvas.addEventListener(name,fn,{signal,...extra});
    function surfacePoint(clientX,clientY){
      if(!camera || paused || animation) return null;
      const rect=canvas.getBoundingClientRect(),c=camera,x=clientX-rect.left,y=clientY-rect.top;
      const ray=unit(add(add(c.forward,c.right,(2*x/rect.width-1)/c.fx),c.up,(1-2*y/rect.height)/c.fy));
      const b=dot(c.eye,ray), eyeSq=dot(c.eye,c.eye), outer=b*b-eyeSq+(R+12)**2;
      if(b>=0 || outer<0)return null;
      const inner=b*b-eyeSq+(R-12)**2;
      let near=Math.max(0,-b-Math.sqrt(outer)),far=-b-Math.sqrt(Math.max(0,inner));
      function probe(distance){
        const p=add(c.eye,ray,distance),length=Math.hypot(...p);
        const lat=Math.asin(clamp(p[1]/length,-1,1))/RAD,lon=Math.atan2(p[0],p[2])/RAD;
        return {lat,lon,above:length-R-heightAt(lat,lon)};
      }
      let hit=probe(far);
      if(hit.above>0)return null;
      for(let i=0;i<16;i++){
        const mid=(near+far)/2,here=probe(mid);
        if(here.above>0)near=mid;else{far=mid;hit=here;}
      }
      return {lat:hit.lat,lon:hit.lon,x,y,kmPerPixel:2*far/(rect.height*c.fy)};
    }
    function inspectPoint(x,y){
      hoverPoint=[x,y];
      if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
        hoverFrame=0;onInspect(surfacePoint(...hoverPoint));
      });
    }
    try {
      onStatus('loading');
      [resources.meta,heights,resources.color]=await Promise.all([
        fetchChecked(base+'sources.json',signal).then(r=>r.json()),
        fetchGrid(base+'lola.bin',720*360,signal),loadTex('lroc.jpg')]);
      site=resources.meta.apollo11;
      shader=program(gl); gl.useProgram(shader);
      attr={}; uni={};
      for (const name of ['position','normal','texCoord']) {
        attr[name]=gl.getAttribLocation(shader,name); gl.enableVertexAttribArray(attr[name]);
      }
      for (const name of ['eye','right','up','forward','projection','light','local','uvRect','gamma','globeLight','earth','slopeMap','relief'])
        uni[name]=gl.getUniformLocation(shader,name);
      gl.uniform1i(uni.slopeMap,1);
      uni.detailMix=gl.getUniformLocation(shader,'detailMix');
      gl.uniform1i(gl.getUniformLocation(shader,'detailMap'),2);
      const density=mobile?1:2;
      const mesh=buildMesh(gl,360*density+1,180*density+1,(x,y)=>{
        const lat=90-y/density,lon=x/density-180; return [lat,lon,globeHeight(heights,lat,lon)];
      });
      meshes.push(mesh); globe={mesh,texture:resources.color};
      elevation=window.RassvetMoonElevation.create(base,signal,requestDraw);
      atlas=createAtlas({gl,overview:resources.color,readTexture:(url,s)=>texture(gl,url,s),
        makeMesh:(w,h,point,skirt)=>buildMesh(gl,w,h,point,skirt),freeMesh,drawMesh,heightAt:globalTerrain,elevation,signal,redraw:requestDraw});
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0,0,0,0);
      canvas.after(layer); canvas.style.touchAction='none';
      listen('contextmenu',event=>event.preventDefault());
      const manual=()=>{if(cinema) options.onManual?.();};
      for(const type of ['wheel','dblclick']) listen(type,manual,{passive:true});
      listen('dblclick',event=>{
        const hit=surfacePoint(event.clientX,event.clientY);if(!hit)return;
        ++intent;animate({...state,lat:hit.lat,lon:hit.lon,range:Math.max(8,state.range/3)},520);
      });
      listen('pointerdown',event=>{
        clearInspection();tap=contacts.size===0?{x:event.clientX,y:event.clientY,id:event.pointerId}:null;
        ++intent; animation=null;
        canvas.setPointerCapture(event.pointerId);
        contacts.set(event.pointerId,{x:event.clientX,y:event.clientY});
      });
      listen('pointermove',event=>{
        const prev=contacts.get(event.pointerId);
        if(!prev){if(!cinema && event.pointerType!=='touch')inspectPoint(event.clientX,event.clientY);return;}
        if(cinema && tap && Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<4) return;
        manual();
        if(tap && Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>6)tap=null;
        const oldPose=contacts.size===2?pose():null;
        const dx=event.clientX-prev.x,dy=event.clientY-prev.y;
        contacts.set(event.pointerId,{x:event.clientX,y:event.clientY});
        if (oldPose) {
          const next=pose();
          if (next.distance>0 && oldPose.distance>0) zoom(next.distance/oldPose.distance);
          state.tilt=clamp(state.tilt+(next.y-oldPose.y)*0.25,0,72);
          state.bearing=wrap(state.bearing+(next.angle-oldPose.angle)/RAD);
        } else if (event.shiftKey || (event.buttons & 2)) {
          state.tilt=clamp(state.tilt+dy*0.24,0,72); state.bearing=wrap(state.bearing-dx*0.25);
        } else pan(dx,dy);
        requestDraw();
      });
      listen('pointerup',event=>{
        contacts.delete(event.pointerId);
        if(!cinema && tap?.id===event.pointerId)inspectPoint(event.clientX,event.clientY);
        tap=null;
      });
      listen('pointerleave',event=>{if(event.pointerType!=='touch')clearInspection();});
      for (const type of ['pointercancel','lostpointercapture'])
        listen(type,event=>contacts.delete(event.pointerId));
      listen('wheel',event=>{
        event.preventDefault();
        const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1);
        zoom(Math.exp(-clamp(delta,-600,600)*0.002));
      },{passive:false});
      listen('keydown',event=>{
        if(event.key==='Enter'){
          event.preventDefault();const rect=canvas.getBoundingClientRect();
          inspectPoint(rect.left+rect.width/2,rect.top+rect.height/2);return;
        }
        if (!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','+','=','-','Home'].includes(event.key)) return;
        manual(); event.preventDefault(); ++intent; animation=null;
        if (event.key==='Home') {cancelDetail();animate({...HOME});}
        else if (event.key==='+' || event.key==='=') zoom(1.5);
        else if (event.key==='-') zoom(1/1.5);
        else if (event.shiftKey) tilt(state.tilt+(event.key==='ArrowUp'?5:-5));
        else pan(event.key==='ArrowLeft'?55:event.key==='ArrowRight'?-55:0,
                 event.key==='ArrowUp'?55:event.key==='ArrowDown'?-55:0);
        requestDraw();
      });
      listen('webglcontextlost',event=>{
        event.preventDefault(); paused=true; cancelDetail();cancelAnimationFrame(frame); frame=0;
        onStatus('error',new Error('WebGL context lost'));
      });
      observer=new ResizeObserver(requestDraw); observer.observe(canvas);
      requestDraw(); onStatus('ready');
    } catch (error) {destroy(); onStatus('error',error); throw error;}
    return {focus, zoom, tilt, setMarkers, getState:()=>({...state}),setState,
      get apolloReady(){return !!patch;},
      retryDetail:loadPatch,
      setCinema(scene,pose){
        const changed=!!scene!==!!cinema || scene?.stop!==cinema?.stop;
        if(changed){
          cancelDetail();
          if(scene?.stop==='apollo11') loadPatch();
        }
        if(!changed && scene?.stop && scene.phase===cinema.phase && scene.quality===quality &&
           pose && pose.lat===state.lat && wrap(pose.lon)===state.lon && pose.range===state.range &&
           pose.tilt===state.tilt && wrap(pose.bearing)===state.bearing) return;
        if(!!scene!==!!cinema){
          clearInspection(); contacts.clear(); tap=null;
          if(scene){atlas.suspend();elevation.prepare(0,0,6500);}
        }
        cinema=scene;
        quality=scene?.quality || 1;
        if(pose) setState(pose); else requestDraw();
      },
      reset(){++intent;cancelDetail();animate({...HOME});},
      pause(){paused=true;clearInspection();cancelAnimationFrame(frame);frame=0;contacts.clear();atlas.suspend();elevation.prepare(0,0,6500);},
      resume(){paused=false; requestDraw();},destroy};
  }
  window.RassvetMoonTerrain={create};
})();
