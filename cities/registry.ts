import type { CityPack } from '@/engine/core/types';

// Code-split dynamic city pack loaders.
// Next.js/Turbopack builds each city into its own async chunk so users only download
// the selected city when entering it, while sharing one unified Three.js r188 engine.
const LOADERS: Record<string, () => Promise<{ CITY_PACK?: CityPack; default?: CityPack }>> = {
  'new-york': () => import('@/cities/new-york/city-pack.js'),
  barcelona: () => import('@/cities/barcelona/city-pack.js'),
};

export async function loadCityPack(cityId: string): Promise<CityPack> {
  const loader = LOADERS[cityId];
  if (!loader) {
    throw new Error(`No unified city pack registered for "${cityId}"`);
  }
  const mod = await loader();
  const pack = mod.CITY_PACK || mod.default;
  if (!pack || typeof pack.init !== 'function') {
    throw new Error(`Invalid city pack module for "${cityId}"`);
  }
  return pack;
}
