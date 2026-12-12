// Usage and licences: docs/sky-sources.md. Offline build from the two pinned source files.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const sharp = require('sharp');
const root = path.resolve(__dirname, '../..');
const dest = path.join(root, fs.existsSync(path.join(root, 'web/static')) ? 'web/static' : '', 'assets/sky');

function source(file, digest) {
  const contents = fs.readFileSync(file);
  if (createHash('sha256').update(contents).digest('hex') !== digest) {
    throw new Error('Unexpected source file: ' + file);
  }
  return contents;
}

// Galactic north pole and ascending node, Hipparcos (ESA SP-1200).
const rad = Math.PI / 180;
const pole = 27.12825 * rad;
function position(raHours, decDegrees) {
  const a = (15 * raHours - 192.85948) * rad, d = decDegrees * rad;
  const x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
  const lon = (32.93192 + Math.atan2(z * Math.cos(pole) - x * Math.sin(pole), y) / rad + 540) % 360 - 180;
  const lat = Math.asin(z * Math.sin(pole) + x * Math.cos(pole)) / rad;
  // 150° square centred on l=45°, b=0°. Longitude increases to the left.
  return [(120 - lon) / 150, (75 - lat) / 150];
}

function catalogue(csv) {
  const stars = [];
  for (const row of csv.trim().split(/\r?\n/).slice(1)) {
    // CSV fields may be quoted, including spectral classifications.
    const c = row.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
    if (c.length !== 37) throw new Error('Unexpected HYG row: ' + c[0]);
    if (c[0] === '0' || !c[13] || +c[13] >= 8.1) continue; // omit the Sun
    const [u,v] = position(+c[7],+c[8]);
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    const bv = c[16] ? +c[16] : 0.45;
    stars.push({u,v,mag:+c[13],bv});
  }
  stars.sort((a,b) => a.mag - b.mag);
  const out = Buffer.alloc(8 + stars.length * 6);
  out.write('HYG4');
  out.writeUInt32LE(stars.length,4);
  stars.forEach(({u,v,mag,bv},i) => {
    const off = 8 + i * 6;
    out.writeUInt16LE(Math.round(65535*u),off);
    out.writeUInt16LE(Math.round(65535*v),off+2);
    out[off+4] = Math.round((mag+2)*25);
    out[off+5] = Math.max(0,Math.min(255,Math.round((bv+0.5)*100)));
  });
  return out;
}

async function build() {
  const photo = source(process.argv[2], 'e0b3297194c948cef4ab4a574193103bfcf2a5342207a4e7a3cf8921233c4b87');
  const csv = source(process.argv[3], 'd9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd');
  const stars = catalogue(csv.toString('utf8'));
  const image = await sharp(photo).extract({left:1000,top:250,width:2500,height:2500})
    .resize(1536).median(3).webp({quality:82, effort:5}).toBuffer();
  fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'hyg41.bin'),stars);
  fs.writeFileSync(path.join(dest,'milky-way.webp'),image);
  console.log(stars.readUInt32LE(4), 'stars,',stars.length,'bytes +', image.length,'bytes');
}
build().catch(error => { console.error(error); process.exitCode = 1; });
