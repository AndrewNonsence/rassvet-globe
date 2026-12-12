// The WAC cylindrical WMTS has two columns and one row at level zero.
// The overview covers the whole sphere while the visible tiles are in flight.
const WAC = 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/';
const RAD = Math.PI/180, R = 1737.4;
const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));
const key = (z,x,y)=>z+'/'+y+'/'+x;
const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

function region(z,x,y){
  const step=180/(2**z), west=-180+x*step, north=90-y*step;
  const lat=(north-step/2)*RAD, lon=(west+step/2)*RAD, half=step*RAD/2;
  const s=Math.sin(lat), c=Math.cos(lat), sl=Math.sin(lon), cl=Math.cos(lon);
  const normal=[c*sl,s,c*cl], east=[cl,0,-sl], meridian=[-s*sl,c,-s*cl];
  const sinHalf=Math.sin(half), cosHalf=Math.cos(half);
  const maxCos=Math.cos(Math.max(0,Math.abs(lat)-half));
  // The farthest spherical corner bounds the radial sag; extrema in longitude
  // and latitude separately bound the two tangent coordinates of the full tile.
  const corner=phi=>s*Math.sin(phi)+c*Math.cos(phi)*cosHalf;
  const minDot=Math.min(corner(lat-half),corner(lat+half));
  const angle=Math.acos(clamp(minDot,-1,1));
  const outer=R+12;
  const halfEast=outer*maxCos*sinHalf;
  const halfNorth=outer*(sinHalf+maxCos*Math.abs(s)*(1-cosHalf));
  const halfRadial=12+R*(1-minDot);
  return {z,x,y,id:key(z,x,y),step,west,north,normal,east,meridian,maxCos,angle,halfEast,halfNorth,halfRadial};
}

export function meshDimensions(t){
  const size=t.z>=7?49:t.z>=5?25:13;
  // Keep the physical spacing along parallels as fine as the meridional spacing.
  return [Math.max(3,Math.ceil((size-1)*t.maxCos)+1),size];
}

export function cover(view){
  const leaves=[], {eye,right,forward,up,fx,fy,width,height}=view;
  const eyeLength=Math.hypot(...eye), horizon=Math.acos(Math.min(1,R/eyeLength));
  const plane=(axis,k)=>axis.map((v,i)=>v*k-forward[i]);
  const planes=[plane(right,fx),plane(right,-fx),plane(up,fy),plane(up,-fy)];
  function visit(z,x,y){
    const t=region(z,x,y), p=t.normal.map((v,i)=>v*R-eye[i]);
    if(z>=2){
      if(dot(t.normal,eye)/eyeLength<Math.cos(Math.min(Math.PI,horizon+t.angle+0.13))) return;
      for(const q of planes){
        const max= Math.abs(dot(q,t.east))*t.halfEast + Math.abs(dot(q,t.meridian))*t.halfNorth +
          Math.abs(dot(q,t.normal))*t.halfRadial;
        if(dot(q,p)>max) return;
      }
    }
    const gap=(axis,half)=>Math.max(0,Math.abs(dot(p,axis))-half);
    const nearest=Math.max(1,Math.hypot(gap(t.east,t.halfEast),gap(t.meridian,t.halfNorth),gap(t.normal,t.halfRadial)));
    const pixels=t.step*RAD*R*height*fy/(2*nearest);
    const polar=Math.abs(t.north-t.step/2);
    const max=polar>88?5:polar>83?7:8;
    t.distance=Math.hypot(...p);
    if(z<2 || (z<max && pixels>Math.min(350,Math.max(230,width/4)))){
      const children=[];
      for(let dy=0;dy<2;dy++) for(let dx=0;dx<2;dx++){
        const child=visit(z+1,2*x+dx,2*y+dy);
        if(child) children.push(child);
      }
      if(!children.length) return;
      t.children=children;
      const centered=view.lat<=t.north && view.lat>=t.north-t.step && view.lon>=t.west && view.lon<=t.west+t.step;
      const depth=Math.max(1,dot(p,forward));
      const offset=Math.hypot(dot(p,right)*fx,dot(p,up)*fy)/depth;
      t.priority=centered?Infinity:pixels*Math.sqrt(t.maxCos)/(1+offset*offset);
    } else {
      leaves.push(t);
    }
    return t;
  }
  const roots=[visit(0,0,0),visit(0,1,0)].filter(Boolean);
  const limit=88; // Reserve eight of the 96 texture slots for intermediate imagery.
  if(leaves.length<=limit) return leaves.sort((a,b)=>a.distance-b.distance);
  // Long, narrow polar tiles can outnumber the cache. Subdivide the centre first
  // and cover the periphery with its parents so the frame never develops holes.
  const selected=new Set(roots), candidates=roots.filter(t=>t.children);
  while(candidates.length){
    let best=0;
    for(let i=1;i<candidates.length;i++) if(candidates[i].priority>candidates[best].priority) best=i;
    const tile=candidates[best];
    candidates[best]=candidates[candidates.length-1];candidates.pop();
    if(selected.size+tile.children.length-1>limit) continue;
    selected.delete(tile);
    for(const child of tile.children){
      selected.add(child);
      if(child.children) candidates.push(child);
    }
  }
  const result=[...selected].sort((a,b)=>a.distance-b.distance);
  for(const tile of result) delete tile.children;
  return result;
}

export function createAtlas({gl,overview,readTexture,makeMesh,freeMesh,drawMesh,heightAt,elevation,signal,redraw}){
  const textures=new Map(), meshes=new Map(), active=new Set(), retryAt=new Map();
  let batch=new AbortController();
  signal.addEventListener('abort',()=>batch.abort(),{once:true});
  let serial=0, wanted=[], route, stale=false, lastLevel=3, coverage=0;
  let retryTimer=0, textured=new Set(), visible=new Set();
  let previousView=null, leaves=[];
  function sameVector(a,b){return a[0]===b[0] && a[1]===b[1] && a[2]===b[2];}
  function select(view){
    const p=previousView;
    if(p && p.lat===view.lat && p.lon===view.lon && p.width===view.width && p.height===view.height &&
       p.fx===view.fx && p.fy===view.fy && sameVector(p.eye,view.eye) && sameVector(p.right,view.right) &&
       sameVector(p.forward,view.forward) && sameVector(p.up,view.up)) return;
    leaves=cover(view);
    previousView={...view,eye:[...view.eye],right:[...view.right],forward:[...view.forward],up:[...view.up]};
  }
  function selectRoute(){
    if(!route) route=(async()=>{
      // The deployed tracker caches the fixed NASA dataset on its own origin.
      // Static exports can use the official CORS-enabled service directly.
      const local=new URL('tiles/moon/wac/',document.baseURI).href;
      try{
        const probe=await fetch(local+'0/0/0.jpg',{signal,headers:{Accept:'image/jpeg'}});
        if(probe.ok && probe.headers.get('content-type')?.startsWith('image/')) {await probe.blob();return local;}
      }catch(error){if(signal.aborted) throw error;}
      return WAC;
    })();
    return route;
  }
  function pump(){
    if(stale || signal.aborted) return;
    for(const id of wanted){
      if(active.size>=(globalThis.navigator?.maxTouchPoints?2:4)) break;
      if(active.has(id)||textures.has(id)||(retryAt.get(id)||0)>Date.now()) continue;
      active.add(id);
      const current=batch.signal;
      selectRoute().then(root=>{current.throwIfAborted();return readTexture(root+id+'.jpg',current);}).then(tex=>{
        if(stale || current.aborted){gl.deleteTexture(tex);return;}
        textures.set(id,{tex,used:serial}); retryAt.delete(id);
      }).catch(()=>{
        if(stale || current.aborted) return;
        retryAt.set(id,Date.now()+30000);
        if(!retryTimer) retryTimer=setTimeout(()=>{retryTimer=0;redraw();},31000);
      }).finally(()=>{active.delete(id);if(!stale){redraw();pump();}});
    }
  }
  function evict(cache,keep,limit,dispose){
    if(cache.size<=limit) return;
    const unused=[...cache.entries()].filter(([id])=>!keep.has(id)).sort((a,b)=>a[1].used-b[1].used);
    for(const [id,v] of unused){if(cache.size<=limit)break;dispose(v);cache.delete(id);}
  }
  function render(view, fallback=overview, fetchTiles=true){
    serial++; select(view);
    const pending=new Set();
    visible=new Set();textured=new Set();
    const deadline=performance.now()+12;
    let rebuilt=0,complete=0; lastLevel=3;
    for(const t of leaves){
      visible.add(t.id);
      // Request fine data around the camera, then progressively fill its surroundings.
      let source=null,sourceLevel=-1;
      for(let z=t.z;z>=4;z--){
        const shift=t.z-z, id=key(z,t.x>>shift,t.y>>shift);
        const hit=textures.get(id);
        if(hit){source=hit;sourceLevel=z;hit.used=serial;textured.add(id);break;}
        if(z===t.z || z===t.z-2) pending.add(id);
      }
      let geometry=meshes.get(t.id);
      const budget=rebuilt===0 || performance.now()<deadline;
      if(!geometry && !budget){redraw();continue;}
      if(!geometry || (geometry.rev!==elevation.revision && budget)){
        if(geometry)freeMesh(geometry.mesh);
        const [columns,rows]=meshDimensions(t);
        const mesh=makeMesh(columns,rows,(i,j)=>{
          const lat=t.north-t.step*j/(rows-1),lon=t.west+t.step*i/(columns-1);
          return [lat,lon,heightAt(lat,lon)];
        },true);
        geometry={mesh,rev:elevation.revision,used:serial};meshes.set(t.id,geometry);rebuilt++;
      } else if(geometry.rev!==elevation.revision) redraw();
      geometry.used=serial;
      const scale=source?2**(sourceLevel-t.z):1/(2**t.z);
      const rect=source?[t.x*scale%1,t.y*scale%1,scale,scale]:
        [t.x*scale/2,t.y*scale,scale/2,scale];
      drawMesh({mesh:geometry.mesh,texture:source?.tex||fallback},0,rect);
      if(t.z<=3 || sourceLevel===t.z)complete++;
      if(view.lat<=t.north && view.lat>=t.north-t.step && view.lon>=t.west && view.lon<=t.west+t.step){
        lastLevel=Math.max(3,sourceLevel);
      }
    }
    wanted=fetchTiles?[...pending]:[];pump();
    coverage=complete/Math.max(1,leaves.length);
    evict(textures,textured,96,v=>gl.deleteTexture(v.tex));
    evict(meshes,visible,100,v=>freeMesh(v.mesh));
    return lastLevel;
  }
  function destroy(){
    stale=true;clearTimeout(retryTimer);
    textures.forEach(v=>gl.deleteTexture(v.tex));meshes.forEach(v=>freeMesh(v.mesh));
    textures.clear();meshes.clear();wanted=[];leaves=[];previousView=null;
  }
  return {render,destroy,suspend(){
    wanted=[]; clearTimeout(retryTimer);retryTimer=0;
    if(active.size && !signal.aborted && !batch.signal.aborted){
      batch.abort(); batch=new AbortController();
    }
  },get coverage(){return coverage;}};
}
