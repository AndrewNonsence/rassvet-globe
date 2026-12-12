// node scripts/models/iss-closeups.mjs <NASA IGOAL ISS.glb> models/iss/hd
// Keep the same world coordinates as build-iss-parts, including long antennae.
import {Document,NodeIO,Logger} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {copyToDocument,flatten,join,prune,weld,simplifyPrimitive,dedup,dequantize,quantize} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import draco from 'draco3dgltf';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [, ,input,dir]=process.argv;
const modules={
  zvezda:'Zvezda_SM',zarya:'Zarya_FGB',nauka:'MLM',prichal:'Russian_RSNode_DockingModule',
  rassvet:'MRM1',poisk:'MRM2',cupola:'Cupola',destiny:'USLab',unity:'Node1',harmony:'Node2',
  tranquility:'Node3',quest:'Airlock','kibo-pm':'JEM_PM',columbus:'Columbus'
};
const sha=b=>createHash('sha256').update(b).digest('hex');
if(!dir || sha(fs.readFileSync(input))!=='57cecfaf332efb2127d07796c4b65ca570d95a11516c8e046feb5a12efee491d')
  throw Error('Expected the NASA IGOAL GLB listed in THIRD_PARTY_NOTICES.md and an output directory');
const logger=new Logger(Logger.Verbosity.WARN);
await MeshoptSimplifier.ready;
const io=new NodeIO().setLogger(logger).registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
const source=await io.read(input),root=source.getRoot();
for(const a of root.listAnimations())a.dispose();
for(const e of root.listExtensionsUsed())if(['KHR_draco_mesh_compression','EXT_texture_webp'].includes(e.extensionName))e.dispose();
for(const [id,name] of Object.entries(modules)){
  const module=root.listNodes().find(n=>n.getName()===name);
  if(!module)throw Error(name);
  module.traverse(n=>{if(n.getMesh())n.setExtras({id});});
}
await source.transform(flatten(),dequantize());
fs.mkdirSync(dir,{recursive:true});
const entries={};
for(const id of Object.keys(modules)){
  const doc=new Document().setLogger(logger),scene=doc.createScene(),r=doc.getRoot();
  const nodes=root.listNodes().filter(n=>n.getMesh() && n.getExtras().id===id);
  const copies=copyToDocument(doc,source,nodes);
  for(const n of nodes)scene.addChild(copies.get(n).setExtras({}));
  for(const m of r.listMaterials()){
    m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null);
    // The full-size packed maps are too large for a mobile close-up.
    m.setMetallicFactor(.26).setRoughnessFactor(.49);
  }
  for(const mesh of r.listMeshes())for(const p of mesh.listPrimitives())p.setAttribute('TANGENT',null);
  await doc.transform(prune(),dedup(),join(),weld());
  const prims=r.listMeshes().flatMap(m=>m.listPrimitives());
  const count=()=>prims.reduce((s,p)=>s+(p.getIndices()||p.getAttribute('POSITION')).getCount()/3,0);
  for(let i=0;i<5 && count()>21000;i++){
    const ratio=19600/count();
    for(const p of prims){
      const uv=p.getAttribute('TEXCOORD_0')?.getArray();
      const simplifier={...MeshoptSimplifier,simplify:(idx,pos,stride,target,error)=>
        uv ? MeshoptSimplifier.simplifyWithAttributes(idx,pos,stride,uv,2,[.15,.15],null,target,error,['Permissive','Prune'])
          : MeshoptSimplifier.simplify(idx,pos,stride,target,error,['Permissive','Prune'])};
      simplifyPrimitive(p,{simplifier,ratio,error:.0015*3**i});
    }
  }
  await doc.transform(prune(),weld(),quantize({quantizePosition:15,quantizeNormal:8,quantizeTexcoord:14}));
  const parent=doc.createNode('part:'+id);
  for(const n of scene.listChildren())parent.addChild(n);
  scene.addChild(parent);
  for(const texture of r.listTextures()){
    const shared=/Truss|ELC|Lettering/.test(texture.getName());
    const size=shared?256:768;
    const image=sharp(texture.getImage()).resize(size,size,{fit:'inside',withoutEnlargement:true});
    // The alpha channel identifies the seven glazed panes on the Cupola.
    const glass=id==='cupola' && !shared;
    const data=await (glass?image.png():image.jpeg({quality:83})).toBuffer();
    texture.setImage(data).setMimeType(glass?'image/png':'image/jpeg').setURI('');
  }
  const bytes=await io.writeBinary(doc);
  console.log(id,count(),bytes.length);
  if(!count() || count()>21000 || bytes.length>1500000)throw Error('Budget exceeded for '+id);
  fs.writeFileSync(path.join(dir,id+'.glb'),bytes);
  entries[id]=[sha(bytes).slice(0,10),bytes.length];
}
console.log(JSON.stringify(entries));
