export type Take = {
  title: string;
  links: { play?: string; source?: string; tweet?: string };
  author?: string;
  authorUrl?: string;
  desc: string;
  flags: string[];
  screenshot?: string | null;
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

/** The cities that run in this site's own engine (cities/registry.ts). The others open in a frame. */
const NATIVE_CITIES: Record<string, { cityId: string; name: string; takeIndex: number }> = {
  'new-york': { cityId: 'new-york', name: 'New York', takeIndex: 0 },
  barcelona: { cityId: 'barcelona', name: 'Barcelona', takeIndex: 0 },
  singapore: { cityId: 'singapore', name: 'Singapore', takeIndex: 0 },
  seattle: { cityId: 'seattle', name: 'Seattle', takeIndex: 0 },
};

export const isNativePlace = (placeId: string) => Object.hasOwn(NATIVE_CITIES, placeId);

export function getNativeCity(placeId: string, takeIndex: number) {
  const city = isNativePlace(placeId) ? NATIVE_CITIES[placeId] : null;
  return city?.takeIndex === takeIndex ? city : null;
}

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const UPSTREAM = 'https://zz85.github.io/slop-cities';

/** A picture of a place: of our own version if it has one, or of the first take with a screenshot */
export function placeImage(p: Place): string | undefined {
  if (isNativePlace(p.id)) return `${BASE_PATH}/shots/${p.id}.jpg`;
  const shot = allTakes(p).find((t) => t.screenshot)?.screenshot;
  return shot ? `${UPSTREAM}/${shot}` : undefined;
}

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
