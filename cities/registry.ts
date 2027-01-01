import type { CityPack } from '@/engine/core/types';

// Each city is a chunk of its own, downloaded when it is entered
const LOADERS: Record<string, () => Promise<{ CITY_PACK: CityPack }>> = {
  'new-york': () => import('@/cities/new-york/city-pack.js'),
  barcelona: () => import('@/cities/barcelona/city-pack.js'),
  'hong-kong': () => import('@/cities/hong-kong/city-pack.js'),
  london: () => import('@/cities/london/city-pack.js'),
  paris: () => import('@/cities/paris/city-pack.js'),
  'san-francisco': () => import('@/cities/san-francisco/city-pack.js'),
  tokyo: () => import('@/cities/tokyo/city-pack.js'),
  sydney: () => import('@/cities/sydney/city-pack.js'),
  amsterdam: () => import('@/cities/amsterdam/city-pack.js'),
  singapore: () => import('@/cities/singapore/city-pack.js'),
  chicago: () => import('@/cities/chicago/city-pack.js'),
  istanbul: () => import('@/cities/istanbul/city-pack.js'),
  rio: () => import('@/cities/rio/city-pack.js'),
  shanghai: () => import('@/cities/shanghai/city-pack.js'),
  seattle: () => import('@/cities/seattle/city-pack.js'),
  shenzhen: () => import('@/cities/shenzhen/city-pack.js'),
  taipei: () => import('@/cities/taipei/city-pack.js'),
  auckland: () => import('@/cities/auckland/city-pack.js'),
  dubai: () => import('@/cities/dubai/city-pack.js'),
  nairobi: () => import('@/cities/nairobi/city-pack.js'),
  toronto: () => import('@/cities/toronto/city-pack.js'),
  'buenos-aires': () => import('@/cities/buenos-aires/city-pack.js'),
  macau: () => import('@/cities/macau/city-pack.js'),
  guangzhou: () => import('@/cities/guangzhou/city-pack.js'),
  wuhan: () => import('@/cities/wuhan/city-pack.js'),
  xining: () => import('@/cities/xining/city-pack.js'),
  seoul: () => import('@/cities/seoul/city-pack.js'),
  bangkok: () => import('@/cities/bangkok/city-pack.js'),
};

export async function loadCityPack(cityId: string): Promise<CityPack> {
  const load = LOADERS[cityId];
  if (!load) throw new Error(`There is no city pack for "${cityId}"`);
  return (await load()).CITY_PACK;
}
