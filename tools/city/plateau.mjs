// tools/city/plateau.mjs — buildings of Japan's Project PLATEAU (the Ministry of Land, Infrastructure, Transport and
// Tourism's open 3D city models, CC BY 4.0) in the form of OpenStreetMap's: outlines tagged with the height they were
// measured at and what they are used for
import fs from 'node:fs';

const API = 'https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:';

// PLATEAU's Building_usage codes
const USAGE = {
  401: 'office', 402: 'commercial', 403: 'hotel', 404: 'commercial', 411: 'house', 412: 'apartments', 413: 'house', 414: 'apartments', 415: 'house',
  421: 'government', 422: 'school', 431: 'warehouse', 441: 'industrial', 451: 'service', 452: 'service', 453: 'service'
};
const WITH_SHOPS = new Set(['402', '404', '413', '414']);

/** Downloads the buildings inside [south, west, north, east] and writes them to `file` as { elements } */
export async function fetchPlateau([s, w, n, e], file) {
  const list = await (await fetch(`${API}${w},${s},${e},${n}`)).json();
  // Files on the wards' borders come with each of them
  const urls = new Map();
  for (const { files } of list.cities) for (const { code, url, features } of files.bldg ?? []) {
    if (!urls.has(code)) urls.set(code, []);
    urls.get(code).push({ url, features });
  }
  const seen = new Set(), elements = [];
  for (const [code, sources] of urls) {
    for (const { url } of sources) {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      let rest = '', taken = 0;
      const decoder = new TextDecoder();
      const take = (xml) => {
        const id = xml.match(/gml:id="([^"]+)"/)?.[1];
        if (seen.has(id)) return;
        const edge = xml.match(/<bldg:lod0(?:RoofEdge|FootPrint)>([\s\S]*?)<\/bldg:lod0/)?.[1] ?? xml.match(/<bldg:lod1Solid>([\s\S]*?)<\/gml:Polygon>/)?.[1];
        const height = Number(xml.match(/<bldg:measuredHeight[^>]*>([-\d.]+)/)?.[1]);
        const rings = [...(edge ?? '').matchAll(/<gml:(exterior|interior)>[\s\S]*?<gml:posList>([^<]+)/g)].map(([, kind, text]) => {
          const v = text.trim().split(/\s+/).map(Number), geometry = [];
          for (let i = 0; i < v.length; i += 3) geometry.push({ lat: v[i], lon: v[i + 1] });
          return { role: kind === 'exterior' ? 'outer' : 'inner', type: 'way', geometry };
        });
        if (!rings.length || !(height > 0)) return;
        const { lat, lon } = rings[0].geometry[0];
        if (lat < s || lat > n || lon < w || lon > e) return;
        seen.add(id);
        taken++;
        const usage = xml.match(/<bldg:usage[^>]*>(\d+)/)?.[1], year = xml.match(/<bldg:yearOfConstruction>(\d{4})/)?.[1];
        const tags = { building: USAGE[usage] ?? 'yes', height: String(height), ...(year && { start_date: year }), ...(WITH_SHOPS.has(usage) && { shops: 'yes' }) };
        elements.push(rings.length === 1 ? { type: 'way', id, tags, nodes: [0, 1, 2, 0], geometry: rings[0].geometry } : { type: 'relation', id, tags: { ...tags, type: 'multipolygon' }, members: rings });
      };
      for await (const chunk of response.body) {
        rest += decoder.decode(chunk, { stream: true });
        for (let end; (end = rest.indexOf('</bldg:Building>')) >= 0; rest = rest.slice(end + 16)) {
          const start = rest.indexOf('<bldg:Building ');
          if (start >= 0 && start < end) take(rest.slice(start, end));
        }
      }
      console.log(`[plateau] ${code}: ${taken} buildings`);
    }
  }
  fs.writeFileSync(file, JSON.stringify({ elements }));
}
