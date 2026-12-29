export type Take = {
  title: string;
  links: { play?: string; source?: string; tweet?: string };
  author?: string;
  authorUrl?: string;
  desc: string;
  flags: string[];
  screenshot?: string;
  pick?: boolean;
  added?: string;
};

export type Place = {
  id: string;
  city: string;
  country: string;
  region: string;
  lat: number;
  lon: number;
  original?: boolean;
  entries: Take[];
  remixes: Take[];
};

export type UnifiedCityPackMeta = {
  cityId: 'new-york' | 'barcelona';
  placeId: string;
  takeIndex: number;
  label: string;
  subtitle: string;
  upstream: string;
  highlights: string[];
};

export const UNIFIED_CITY_PACKS: Record<string, UnifiedCityPackMeta> = {
  'new-york': {
    cityId: 'new-york',
    placeId: 'new-york',
    takeIndex: 0,
    label: 'New York City',
    subtitle: 'Manhattan · Bridges · Boroughs',
    upstream: 'https://mrdoob.github.io/slop-newyork/',
    highlights: ['Walk / Drive / Cycle / Fly', '11 Cameras · 9 Landmarks', 'Clustered Streetlights · Live Traffic'],
  },
  barcelona: {
    cityId: 'barcelona',
    placeId: 'barcelona',
    takeIndex: 0,
    label: 'Barcelona',
    subtitle: 'Eixample · Sagrada Família · Barceloneta',
    upstream: 'https://biko8.github.io/slop-barcelona/',
    highlights: ['Walk / Drive / Cycle / Scooter / Fly', '11 Cameras · 10 Landmarks', 'Chamfered Eixample · Coastline'],
  },
};

export function isUnifiedPlace(placeId: string): boolean {
  return Object.prototype.hasOwnProperty.call(UNIFIED_CITY_PACKS, placeId);
}

export function getUnifiedCityPack(placeId: string, takeIndex: number): UnifiedCityPackMeta | null {
  const pack = UNIFIED_CITY_PACKS[placeId];
  if (!pack || pack.takeIndex !== takeIndex) return null;
  return pack;
}

export type UnifiedGraphicsSettings = {
  id?: string;
  label?: string;
  renderScale: number;
  upscaler: 'fsr1' | 'fxaa' | 'none';
  fsrSharpness: number;
  ssr: boolean;
  ssrScale: number;
  gtao: boolean;
  ssgi: boolean;
  godrays: boolean;
  bloom: boolean;
  dof: boolean;
  lensflare: boolean;
  chromatic: boolean;
  shadowTile: number;
  pixelRatio: number;
  exposureOffset: number;
  wetness: number;
  rain: number;
};

export type UnifiedEngineState = {
  cityId: string;
  cityName: string;
  subtitle?: string;
  upstream?: string;
  backend: string;
  mode: string;
  modes: { id: string; label: string; key?: string }[];
  camera: string;
  cameras: { id: string; name: string; category?: string }[];
  time: string;
  times: string[];
  teleports: { name: string; x: number; z: number; heading?: number }[];
  speedKmh: number;
  altitudeM: number;
  location: string;
  muted: boolean;
  minimapVisible: boolean;
  fullMapOpen: boolean;
  graphics: UnifiedGraphicsSettings;
  presets: { id: string; label: string }[];
  telemetry: {
    fps: number;
    frameMs: number;
    internalRes: string;
    drawCalls: number;
    triangles: number;
  };
};

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const UPSTREAM = 'https://zz85.github.io/slop-cities';

export const screenshotUrl = (s?: string) => (s ? `${UPSTREAM}/${s}` : undefined);

export const allTakes = (p: Place) => [...p.entries, ...p.remixes];
export const playable = (t: Take) => !!t.links.play;

/** Fetches the live list from the upstream site, falling back to the bundled snapshot. */
export async function loadPlaces(): Promise<{ places: Place[]; blocked: Set<string> }> {
  const local = async <T,>(f: string) => (await fetch(`${BASE_PATH}/data/${f}`)).json() as Promise<T>;
  let places: Place[];
  try {
    const r = await fetch(`${UPSTREAM}/map/data/cities.json`, { cache: 'no-cache' });
    if (!r.ok) throw new Error(String(r.status));
    places = (await r.json()).places;
  } catch {
    places = (await local<{ places: Place[] }>('cities.json')).places;
  }
  let blocked = new Set<string>();
  try {
    const list = await local<{ url: string }[]>('no-embed.json');
    blocked = new Set(list.map((b) => normalize(b.url)));
  } catch {}
  return { places, blocked };
}

export const normalize = (u: string) => u.replace(/\/+$/, '');
