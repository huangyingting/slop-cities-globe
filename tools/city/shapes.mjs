// tools/city/shapes.mjs — buildings and their heights out of the 3D-GloBFP shapefiles (Che et al., CC BY 4.0), for the cities
// whose buildings OpenStreetMap has few heights of. Estimated building by building from satellite radar and imagery.
//
//   node tools/city/shapes.mjs <city> <file.shp>     writes <data>/<city>/footprints.json: [[height, lon, lat, ...], ...]
//
// The archives, by country or province: https://doi.org/10.5281/zenodo.11319912
import fs from 'node:fs';
import path from 'node:path';

const [,, id, file] = process.argv;
const { default: city } = await import(`./cities/${id}.mjs`);
const dir = path.join(process.env.GEO_DATA || path.join(import.meta.dirname, 'data'), id);
const { south, west, north, east } = boundsOf(JSON.parse(fs.readFileSync(path.join(dir, 'osm_buildings.json'), 'utf8')).elements);

function boundsOf(elements) {
  const b = { south: 90, west: 180, north: -90, east: -180 };
  for (const e of elements) for (const { lat, lon } of e.geometry ?? []) {
    b.south = Math.min(b.south, lat); b.north = Math.max(b.north, lat); b.west = Math.min(b.west, lon); b.east = Math.max(b.east, lon);
  }
  return b;
}

// The attribute table: which column is the height, and where it is in a record
const table = fs.openSync(file.replace(/shp$/, 'dbf')), head = Buffer.alloc(4096);
fs.readSync(table, head, 0, 4096, 0);
const start = head.readUInt16LE(8), size = head.readUInt16LE(10), columns = [];
for (let o = 32, at = 1; head[o] !== 13; o += 32) { columns.push({ name: head.toString('latin1', o, o + 11).split('\0')[0], at, length: head[o + 16] }); at += head[o + 16]; }
const column = columns.find((c) => /height/i.test(c.name));
if (!column) throw new Error(`no heights among ${columns.map((c) => c.name)}`);
const cell = Buffer.alloc(column.length);
const heightOf = (record) => { fs.readSync(table, cell, 0, column.length, start + record * size + column.at); return parseFloat(cell.toString('latin1')); };

const shapes = fs.openSync(file), end = fs.fstatSync(shapes).size, out = [], CHUNK = 1 << 26;
let chunk = Buffer.alloc(0), from = 0;
const read = (at, length) => {
  if (at < from || at + length > from + chunk.length) {
    chunk = Buffer.alloc(Math.min(Math.max(CHUNK, length), end - at));
    fs.readSync(shapes, chunk, 0, chunk.length, at);
    from = at;
  }
  return chunk.subarray(at - from, at - from + length);
};
for (let at = 100, record = 0; at < end; record++) {
  const length = read(at, 8).readInt32BE(4) * 2, box = read(at + 8, Math.min(length, 44));
  if (box.readInt32LE(0) % 10 === 5 && box.readDoubleLE(20) > west && box.readDoubleLE(4) < east && box.readDoubleLE(28) > south && box.readDoubleLE(12) < north) {
    const s = read(at + 8, length), parts = s.readInt32LE(36), points = s.readInt32LE(40), last = parts > 1 ? s.readInt32LE(48) : points, ring = [];
    for (let i = 0, o = 44 + parts * 4; i < last; i++, o += 16) ring.push(+s.readDoubleLE(o).toFixed(6), +s.readDoubleLE(o + 8).toFixed(6));
    const height = heightOf(record);
    if (height > 0) out.push([+height.toFixed(1), ...ring]);
  }
  at += 8 + length;
}
fs.writeFileSync(path.join(dir, 'footprints.json'), JSON.stringify(out));
console.log(`[${city.id}] ${out.length} buildings with heights`);
