// tools/city/heights.mjs — how tall a neighbourhood is, for the buildings nobody has mapped the height of: the World
// Settlement Footprint 3D's mean building heights every 90 m (© DLR, CC BY 4.0), read from the cloud-optimised GeoTIFF.
// An estimate from radar: good for a district, not for one building.
import fs from 'node:fs';
import path from 'node:path';

const URL = 'https://download.geoservice.dlr.de/WSF3D/files/global/WSF3D_V02_BuildingHeight.tif';
export const HEIGHTS_CREDIT = 'Building heights where unmapped: World Settlement Footprint 3D © DLR (CC BY 4.0)';

const bytes = async (from, length) => {
  const r = await fetch(URL, { headers: { Range: `bytes=${from}-${from + length - 1}` } });
  if (r.status !== 206) throw new Error(`${URL}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
};

function unLZW(data, size) {
  const out = Buffer.alloc(size);
  let at = 0, bit = 0, width = 9, table = [], previous = null;
  const reset = () => { table = Array.from({ length: 258 }, (_, i) => (i < 256 ? Buffer.from([i]) : Buffer.alloc(0))); width = 9; previous = null; };
  reset();
  while (at < size && bit + width <= data.length * 8) {
    let code = 0;
    for (let k = 0; k < width; k++, bit++) code = (code << 1) | ((data[bit >> 3] >> (7 - (bit & 7))) & 1);
    if (code === 257) break;
    if (code === 256) { reset(); continue; }
    const entry = code < table.length ? table[code] : Buffer.concat([previous, previous.subarray(0, 1)]);
    at += entry.copy(out, at);
    if (previous) table.push(Buffer.concat([previous, entry.subarray(0, 1)]));
    previous = entry;
    if (table.length >= (1 << width) - 1 && width < 12) width++;
  }
  return out;
}

/** Writes heights.json: { w, n, step (degrees), wide, high, dm: rows from the north, 0 without buildings } */
export async function fetchHeights([s, w, n, e], file) {
  const head = await bytes(0, 16);
  const big = head.readUInt16LE(2) === 43;
  if (head.toString('latin1', 0, 2) !== 'II') throw new Error('heights: not a little-endian TIFF');
  const start = big ? Number(head.readBigUInt64LE(8)) : head.readUInt32LE(4);
  const directory = await bytes(start, 8192), count = big ? Number(directory.readBigUInt64LE(0)) : directory.readUInt16LE(0);
  const sizes = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8, 16: 8 }, entry = big ? 20 : 12, inline = big ? 8 : 4;
  const tag = async (id, first = 0, many = Infinity) => {
    for (let i = 0; i < count; i++) {
      const o = (big ? 8 : 2) + i * entry;
      if (directory.readUInt16LE(o) !== id) continue;
      const type = directory.readUInt16LE(o + 2), total = big ? Number(directory.readBigUInt64LE(o + 4)) : directory.readUInt32LE(o + 4);
      const wanted = Math.min(many, total - first), size = sizes[type], value = o + (big ? 12 : 8);
      const b = size * total <= inline ? directory.subarray(value + first * size) : await bytes((big ? Number(directory.readBigUInt64LE(value)) : directory.readUInt32LE(value)) + first * size, wanted * size);
      return Array.from({ length: wanted }, (_, k) => (type === 3 ? b.readUInt16LE(k * 2) : type === 4 ? b.readUInt32LE(k * 4) : type === 12 ? b.readDoubleLE(k * 8) : type === 16 ? Number(b.readBigUInt64LE(k * 8)) : b[k]));
    }
    return null;
  };
  const [[width], [tile], [step], tie, [compression], predictor] = [await tag(256), await tag(322), await tag(33550), await tag(33922), await tag(259), await tag(317)];
  if (compression !== 5 || (predictor && predictor[0] !== 1)) throw new Error(`heights: compression ${compression}, predictor ${predictor}`);
  const [west, north] = [tie[3], tie[4]], across = Math.ceil(width / tile);
  const x0 = Math.floor((w - west) / step), x1 = Math.ceil((e - west) / step), y0 = Math.floor((north - n) / step), y1 = Math.ceil((north - s) / step);
  const wide = x1 - x0, high = y1 - y0, dm = new Array(wide * high).fill(0);
  for (let ty = Math.floor(y0 / tile); ty <= Math.floor((y1 - 1) / tile); ty++) for (let tx = Math.floor(x0 / tile); tx <= Math.floor((x1 - 1) / tile); tx++) {
    const k = ty * across + tx, [offset] = await tag(324, k, 1), [length] = await tag(325, k, 1);
    if (!length) continue;
    const px = unLZW(await bytes(offset, length), tile * tile * 2);
    for (let y = Math.max(y0, ty * tile); y < Math.min(y1, (ty + 1) * tile); y++) for (let x = Math.max(x0, tx * tile); x < Math.min(x1, (tx + 1) * tile); x++) {
      dm[(y - y0) * wide + x - x0] = Math.max(0, px.readInt16LE(((y - ty * tile) * tile + x - tx * tile) * 2));
    }
  }
  fs.writeFileSync(file, JSON.stringify({ w: west + x0 * step, n: north - y0 * step, step, wide, high, dm }));
}

/** (lon, lat) => the height around there (m), or 0 where unknown: the median of the nearest cells with buildings */
export function openHeights(dir) {
  const { w, n, step, wide, high, dm } = JSON.parse(fs.readFileSync(path.join(dir, 'heights.json'), 'utf8'));
  return (lon, lat) => {
    const x = Math.floor((lon - w) / step), y = Math.floor((n - lat) / step), found = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const v = x + i >= 0 && y + j >= 0 && x + i < wide && y + j < high ? dm[(y + j) * wide + x + i] : 0;
      if (v) found.push(v, ...(i || j ? [] : [v, v]));
    }
    return found.length ? found.sort((a, b) => a - b)[found.length >> 1] / 10 : 0;
  };
}
