// Offline pyramid for the interval between the 4K overview and terrain imagery.
// Node 22+, sharp 0.35.5. Input is the original NASA BMNG file from build_globe.py.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const sharp = require('sharp');
const src = process.argv[2] || 'data/globe-src/world.topo.bathy.200407.3x21600x10800.jpg';
const root = path.resolve(__dirname, '../..');
const out = process.argv[3] || path.join(root, fs.existsSync(path.join(root, 'web/static')) ? 'web/static' : '', 'assets/earth');
const sourceHash = 'd225f1f35a6448a4d1d8f6de6e48f3433e470085b70a35800e64f384f269a7b0';

async function build(cols){
  const width=cols*1024, height=width/2;
  const pixels=await sharp(src,{limitInputPixels:21600*10800})
    .resize(width,height,{fit:'fill',fastShrinkOnLoad:false}).toColourspace('srgb').raw().toBuffer();
  let bytes=0;
  for(let y=0;y<cols/2;y++) for(let x=0;x<cols;x++){
    const tile=Buffer.allocUnsafe(1024*1024*3);
    for(let j=0;j<1024;j++){
      const start=((y*1024+j)*width+x*1024)*3;
      pixels.copy(tile,j*3072,start,start+3072);
    }
    const info=await sharp(tile,{raw:{width:1024,height:1024,channels:3}})
      .webp({quality:86,effort:5,smartSubsample:true})
      .toFile(path.join(out,'bm1-'+cols+'-'+x+'-'+y+'.webp'));
    bytes+=info.size;
  }
  console.log(width,height,'bytes',bytes);
}
async function main(){
  if(createHash('sha256').update(fs.readFileSync(src)).digest('hex')!==sourceHash)
    throw Error('Expected the original July 2004 NASA Blue Marble mosaic');
  fs.mkdirSync(out,{recursive:true});
  for(const cols of [8,16]) await build(cols);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
