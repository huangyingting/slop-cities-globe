// tools/city/terrain.mjs — a hilly city's ground: elevation models read into two grids of heights above its quays,
// a fine one under the detailed city and a coarse one for the country round it.
// Sources (the city's `elevation.source`):
//   terrarium   Mapzen's terrain tiles on AWS (`zoom` for the city; the country round it takes zoom 12)
//   gsi         the Geospatial Information Authority of Japan's 5 m laser survey (and terrarium round the city)
//   ga-lidar    Geoscience Australia's 5 m laser survey (and terrarium round the city)
//   hk-dtm      the Lands Department's 5 m terrain model of Hong Kong
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const FAR_ZOOM = 12;
const FAR_REACH = 11500; // how far the coarse grid goes beyond the detailed city (m)
const TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const GSI = 'https://cyberjapandata.gsi.go.jp/xyz/dem5a_png';
const GA_LIDAR = 'https://services.ga.gov.au/gis/services/DEM_LiDAR_5m_2025/MapServer/WCSServer?service=WCS&version=1.0.0&request=GetCoverage&coverage=1&CRS=EPSG:4283&FORMAT=GeoTIFF';
const HK_DTM = 'https://www.landsd.gov.hk/landsd_psi_data/SMO/data/Whole_HK_DTM_5m.zip';

const tileAt = (lon, lat, zoom) => {
  const n = 2 ** zoom;
  return [((lon + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n];
};

/** [lat, lon] corners of the far grid's area: the detail box grown by its reach */
function farBox(city) {
  const [s, w, n, e] = city.detail, reach = FAR_REACH + 1500;
  const dLat = reach / 110000, dLon = reach / (111320 * Math.cos((s * Math.PI) / 180));
  return [s - dLat, w - dLon, n + dLat, e + dLon];
}

function tilesFor(city) {
  const [s, w, n, e] = city.detail, m = city.margin * 2;
  const list = [];
  for (const [zoom, [s1, w1, n1, e1]] of [...(city.elevation.zoom ? [[city.elevation.zoom, [s - m, w - m, n + m, e + m]]] : []), [FAR_ZOOM, farBox(city)]]) {
    const [x0, y0] = tileAt(w1, n1, zoom).map(Math.floor), [x1, y1] = tileAt(e1, s1, zoom).map(Math.floor);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) list.push([zoom, x, y]);
  }
  return list;
}

/** Downloads what a city's elevation needs into `dir` */
export async function fetchElevation(city, dir, force = false) {
  const download = async (url, file) => {
    if (fs.existsSync(file) && !force) return;
    const r = await fetch(url, { headers: { 'User-Agent': 'slop-cities-globe/1.0' } });
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  };
  if (city.elevation.source === 'hk-dtm') return download(HK_DTM, path.join(dir, 'dtm.zip'));
  if (city.elevation.source === 'ga-lidar') {
    const { s, w, n, e, wide, high } = lidarBox(city);
    await download(`${GA_LIDAR}&BBOX=${w},${s},${e},${n}&WIDTH=${wide}&HEIGHT=${high}`, path.join(dir, 'lidar.tif'));
  }
  fs.mkdirSync(path.join(dir, 'terrarium'), { recursive: true });
  const base = (z) => (city.elevation.source === 'gsi' && z !== FAR_ZOOM ? GSI : TILES);
  for (const [z, x, y] of tilesFor(city)) await download(`${base(z)}/${z}/${x}/${y}.png`, path.join(dir, 'terrarium', `${z}_${x}_${y}.png`));
}

// An 8-bit RGB(A) PNG's pixels
function readPng(file) {
  const b = fs.readFileSync(file), parts = [];
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), channels = { 2: 3, 6: 4 }[b[25]];
  if (b[24] !== 8 || !channels || b[28]) throw new Error(`${file}: not a plain 8-bit RGB PNG`);
  for (let i = 8; i < b.length;) {
    const length = b.readUInt32BE(i);
    if (b.toString('latin1', i + 4, i + 8) === 'IDAT') parts.push(b.subarray(i + 8, i + 8 + length));
    i += length + 12;
  }
  const raw = zlib.inflateSync(Buffer.concat(parts)), stride = w * channels, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const at = y * stride + i;
      const a = i >= channels ? px[at - channels] : 0, up = y ? px[at - stride] : 0, c = y && i >= channels ? px[at - stride - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = a;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (a + up) >> 1;
      else if (filter === 4) {
        const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
        predicted = pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      }
      px[at] = raw[y * (stride + 1) + 1 + i] + predicted;
    }
  }
  // Centimetres in 24 bits, 2^23 where there is none
  const centimetres = (x, y) => { const k = y * stride + x * channels, v = px[k] * 65536 + px[k + 1] * 256 + px[k + 2]; return v === 8388608 ? 0 : (v > 8388608 ? v - 16777216 : v) / 100; };
  return { w, h, centimetres, height: (x, y) => { const k = y * stride + x * channels; return px[k] * 256 + px[k + 1] + px[k + 2] / 256 - 32768; } };
}

const bilinear = (at, u, v) => {
  const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
};

function terrarium(city, dir, zoom, code = 'height') {
  const tiles = new Map();
  const at = (px, py) => {
    const x = Math.floor(px / 256), y = Math.floor(py / 256), key = `${zoom}_${x}_${y}`;
    if (!tiles.has(key)) tiles.set(key, readPng(path.join(dir, 'terrarium', `${key}.png`)));
    return tiles.get(key)[code](px - x * 256, py - y * 256);
  };
  return (lon, lat) => {
    const [x, y] = tileAt(lon, lat, zoom);
    return bilinear(at, x * 256 - 0.5, y * 256 - 0.5);
  };
}

function lidarBox(city) {
  const m = city.margin * 2, STEP = 5.2e-5, [s, w, n, e] = [city.detail[0] - m, city.detail[1] - m, city.detail[2] + m, city.detail[3] + m];
  return { s, w, n, e, wide: Math.round((e - w) / STEP), high: Math.round((n - s) / STEP) };
}

// An uncompressed GeoTIFF of 32-bit floats over lidarBox()
function lidar(city, dir) {
  const b = fs.readFileSync(path.join(dir, 'lidar.tif')), { s, w, n, e } = lidarBox(city), tags = new Map();
  const at = b.readUInt32LE(4), size = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8 };
  for (let i = 0; i < b.readUInt16LE(at); i++) {
    const o = at + 2 + i * 12, type = b.readUInt16LE(o + 2), count = b.readUInt32LE(o + 4), from = (size[type] ?? 1) * count > 4 ? b.readUInt32LE(o + 8) : o + 8;
    if (type === 3 || type === 4) tags.set(b.readUInt16LE(o), Array.from({ length: count }, (_, k) => (type === 3 ? b.readUInt16LE(from + k * 2) : b.readUInt32LE(from + k * 4))));
  }
  const [wide] = tags.get(256), [high] = tags.get(257);
  if (b.toString('latin1', 0, 2) !== 'II' || tags.get(259)[0] !== 1 || tags.get(258)[0] !== 32) throw new Error('lidar.tif: not plain 32-bit floats');
  const grid = new Float32Array(wide * high);
  const [tw, th] = tags.has(322) ? [tags.get(322)[0], tags.get(323)[0]] : [wide, tags.get(278)[0]];
  const across = Math.ceil(wide / tw);
  (tags.get(324) ?? tags.get(273)).forEach((offset, k) => {
    const x0 = (k % across) * tw, y0 = Math.floor(k / across) * th;
    for (let y = 0; y < th && y0 + y < high; y++) for (let x = 0; x < tw && x0 + x < wide; x++) {
      const v = b.readFloatLE(offset + (y * tw + x) * 4);
      grid[(y0 + y) * wide + x0 + x] = v > -100 && v < 4000 ? v : 0; // water
    }
  });
  const cell = (i, j) => grid[Math.max(0, Math.min(high - 1, j)) * wide + Math.max(0, Math.min(wide - 1, i))];
  return (lon, lat) => bilinear(cell, ((lon - w) / (e - w)) * wide - 0.5, ((n - lat) / (n - s)) * high - 0.5);
}

// WGS84 -> the Hong Kong 1980 grid (easting, northing), from the Survey and Mapping Office's formulas
function hk80(lon, lat) {
  const rad = Math.PI / 180, a = 6378388, e2 = 6.722670022e-3;
  const phi = (lat + 5.5 / 3600) * rad, dl = (lon - 8.8 / 3600 - 114.178555556) * rad, phi0 = 22.312133333 * rad;
  const arc = (p) => a * ((1 - e2 / 4 - (3 * e2 * e2) / 64) * p - (3 / 8) * (e2 + (e2 * e2) / 4) * Math.sin(2 * p) + (15 / 256) * e2 * e2 * Math.sin(4 * p));
  const s = Math.sin(phi), nu = a / Math.sqrt(1 - e2 * s * s), rho = (a * (1 - e2)) / (1 - e2 * s * s) ** 1.5, psi = nu / rho, t = Math.tan(phi);
  return [
    836694.05 + nu * dl * Math.cos(phi) * (1 + ((dl * dl) / 6) * Math.cos(phi) ** 2 * (psi - t * t)),
    819069.8 + arc(phi) - arc(phi0) + nu * ((dl * dl) / 2) * s * Math.cos(phi)
  ];
}

function hongKong(dir) {
  const zip = fs.readFileSync(path.join(dir, 'dtm.zip'));
  let end = zip.length - 22;
  while (zip.readUInt32LE(end) !== 0x06054b50) end--;
  let entry = zip.readUInt32LE(end + 16);
  while (!/\.asc$/.test(zip.toString('latin1', entry + 46, entry + 46 + zip.readUInt16LE(entry + 28)))) {
    entry += 46 + zip.readUInt16LE(entry + 28) + zip.readUInt16LE(entry + 30) + zip.readUInt16LE(entry + 32);
  }
  const local = zip.readUInt32LE(entry + 42), from = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
  const text = zlib.inflateRawSync(zip.subarray(from, from + zip.readUInt32LE(entry + 20)), { maxOutputLength: 5e8 });
  const head = {};
  let i = 0;
  for (let k = 0; k < 6; k++) {
    const eol = text.indexOf(10, i), [name, value] = text.toString('latin1', i, eol).trim().split(/\s+/);
    head[name.toLowerCase()] = Number(value);
    i = eol + 1;
  }
  const { ncols: w, nrows: h, cellsize: cell } = head, x0 = head.xllcorner ?? head.xllcenter, y0 = head.yllcorner ?? head.yllcenter;
  const grid = new Float32Array(w * h);
  for (let k = 0; k < grid.length; k++) {
    while (text[i] <= 32) i++;
    let sign = 1, value = 0, scale = 0;
    if (text[i] === 45) { sign = -1; i++; }
    for (; text[i] > 32; i++) {
      if (text[i] === 46) scale = 1;
      else { value = value * 10 + text[i] - 48; scale *= 10; }
    }
    value = (sign * value) / (scale || 1);
    grid[k] = value < -900 ? 0 : value; // the sea
  }
  const at = (c, r) => (c >= 0 && r >= 0 && c < w && r < h ? grid[r * w + c] : 0);
  return (lon, lat) => {
    const [e, n] = hk80(lon, lat);
    return bilinear(at, (e - x0) / cell - 0.5, h - (n - y0) / cell - 0.5);
  };
}

function blur(grid, w, h, passes) {
  let from = grid;
  for (let pass = 0; pass < passes; pass++) {
    const to = new Float32Array(from.length);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let sum = 0, weight = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const k = (2 - Math.abs(di)) * (2 - Math.abs(dj));
        sum += from[y * w + x] * k; weight += k;
      }
      to[j * w + i] = sum / weight;
    }
    from = to;
  }
  return from;
}

// A radar survey sees roofs and treetops. The lowest ground around, `radius` cells far, raised to the highest of that again: what
// stands on the plain is gone, slopes stay
function openGround(grid, w, h, radius) {
  const pass = (from, pick) => {
    const to = new Float32Array(from.length);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let v = from[j * w + i];
      for (let dj = -radius; dj <= radius; dj++) for (let di = -radius; di <= radius; di++) {
        const x = i + di, y = j + dj;
        if (di * di + dj * dj <= radius * radius + 1 && x >= 0 && y >= 0 && x < w && y < h) v = pick(v, from[y * w + x]);
      }
      to[j * w + i] = v;
    }
    return to;
  };
  return pass(pass(grid, Math.min), Math.max);
}

/** Opens a city's elevation: { near(lon, lat), far(lon, lat) } metres above its datum */
export function openElevation(city, dir) {
  if (city.elevation.source === 'hk-dtm') {
    const near = hongKong(dir);
    return { near, far: near };
  }
  if (city.elevation.source === 'ga-lidar') return { near: lidar(city, dir), far: terrarium(city, dir, FAR_ZOOM) };
  return { near: terrarium(city, dir, city.elevation.zoom, city.elevation.source === 'gsi' ? 'centimetres' : 'height'), far: terrarium(city, dir, FAR_ZOOM) };
}

/**
 * The grids for the game, or null for a flat city. `elevation`: openElevation()'s; `bounds`: { x0, z0, x1, z1 } of the
 * detailed city; `toWater(x, z)`: the distance to the water (m). Heights are above `elevation.sea` (the quays' own
 * height), and none reach the shore: quays, piers and bridges stay at 0.
 *   { cell, x0, z0, w, h, unit, d: deltas along the rows, a row's first from the first of the row before }
 */
export function terrainGrids(city, { elevation, frame, bounds, toWater }) {
  const { sea = 3, percentile = 0.5, reach = 10, smooth = 1, shore = 12, bank = 0.3, plain = null, peaks = [] } = city.elevation;
  const grid = (cell, unit, box, height) => {
    const x0 = Math.floor(box.x0 / cell) * cell, z0 = Math.floor(box.z0 / cell) * cell;
    const w = Math.ceil((box.x1 - x0) / cell) + 1, h = Math.ceil((box.z1 - z0) / cell) + 1;
    return { cell, unit, x0, z0, w, h, values: height(x0, z0, w, h, cell) };
  };
  const pack = ({ values, unit, w, ...rest }) => {
    const d = [];
    let first = 0, last = 0;
    values.forEach((v, k) => {
      const q = Math.round(v / unit);
      if (k % w === 0) { d.push(q - first); first = q; } else d.push(q - last);
      last = q;
    });
    return { ...rest, w, unit, d };
  };
  // Cliffs that a radar survey rounds off: [latitude, longitude, height, reach (m), how round (2: a dome, 1: a cone)]
  const summits = peaks.map(([lat, lon, height, reachOut, sharp]) => { const [x, z] = frame.toWorld(lon, lat); return { x, z, height, reach: reachOut, sharp }; });
  // Level surveyed roofs back to the surrounding ground, blending across the perimeter.
  const flats = (city.elevation.flats ?? []).map(([lat, lon, height, radius, fade]) => {
    const [x, z] = frame.toWorld(lon, lat);
    return { x, z, height, radius, fade };
  });
  const near = grid(city.elevation.cell ?? 24, 0.1, bounds, (x0, z0, w, h, cell) => {
    const raw = new Float32Array(w * h), samples = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      samples.length = 0;
      for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) {
        samples.push(elevation.near(...frame.toLonLat(x0 + i * cell + (u * reach) / 2, z0 + j * cell + (v * reach) / 2)));
      }
      samples.sort((a, b) => a - b);
      raw[j * w + i] = samples[Math.round((samples.length - 1) * percentile)] - sea;
    }
    if (plain) { // [radius (cells), height (m) up to which the ground is one, with buildings on it]
      const low = openGround(raw, w, h, plain[0]);
      for (let k = 0; k < raw.length; k++) {
        const t = Math.max(0, Math.min(1, (low[k] - plain[1] * 0.5) / (plain[1] * 0.5)));
        raw[k] = low[k] * (1 - t) + raw[k] * t;
      }
    }
    return blur(raw, w, h, smooth).map((v, k) => {
      const x = x0 + (k % w) * cell, z = z0 + Math.floor(k / w) * cell;
      for (const f of flats) {
        const distance = Math.hypot(x - f.x, z - f.z) - f.radius;
        if (distance < f.fade) v = f.height + (v - f.height) * Math.max(0, distance / f.fade);
      }
      return Math.max(0, Math.min(v, (toWater(x, z) - shore - cell) * bank), ...summits.map((s) => s.height * Math.max(0, 1 - (Math.hypot(x - s.x, z - s.z) / s.reach) ** s.sharp)));
    });
  });
  const country = { x0: bounds.x0 - FAR_REACH, z0: bounds.z0 - FAR_REACH, x1: bounds.x1 + FAR_REACH, z1: bounds.z1 + FAR_REACH };
  const far = grid(160, 1, country, (x0, z0, w, h, cell) => {
    const raw = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      raw[j * w + i] = Math.max(0, elevation.far(...frame.toLonLat(x0 + i * cell, z0 + j * cell)) - sea);
    }
    return blur(raw, w, h, 1);
  });
  return { near, far, packed: { near: pack(near), far: pack(far) } };
}
