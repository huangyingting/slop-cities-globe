export type City = {
  id: string; // also its city pack (cities/registry.ts) and its picture (public/shots)
  name: string;
  country: string;
  lat: number;
  lon: number;
  text: string;
  /** Whose city it is based on */
  credit?: { name: string; url: string };
  /** Whose data it uses besides OpenStreetMap's, where that has to be credited */
  data?: { name: string; url: string }[];
  /** Built from OpenStreetMap's data */
  osm?: boolean;
  /** The share of its broad-leaved trees that bloom in spring, as cherries */
  blossom?: number;
  /** Not playable yet */
  soon?: boolean;
};

const wsf = { name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' };
const terrain = { name: 'Mapzen terrain tiles', url: 'https://registry.opendata.aws/terrain-tiles/' };

export const CITIES: City[] = [
  {
    id: 'new-york', name: 'New York', country: 'United States', lat: 40.758, lon: -73.9855,
    text: 'All of Manhattan, from the Battery to Harlem: yellow cabs, steaming manholes and the screens of Times Square.',
    credit: { name: 'mrdoob', url: 'https://github.com/mrdoob/slop-newyork' }
  },
  {
    id: 'hong-kong', name: 'Hong Kong', country: 'China', lat: 22.297, lon: 114.1722, osm: true,
    text: 'Both sides of Victoria Harbour: red taxis, double-deckers and neon over the crowded streets of Mong Kok.',
    data: [{ name: 'Lands Department, HKSAR', url: 'https://portal.csdi.gov.hk/' }]
  },
  {
    id: 'shanghai', name: 'Shanghai', country: 'China', lat: 31.239, lon: 121.4857, osm: true,
    text: 'The Bund and the towers of Lujiazui across the Huangpu, tea by the Yu Garden, and lane houses under plane trees.',
    data: [{ name: '3D-GloBFP, Che et al. (CC BY 4.0)', url: 'https://doi.org/10.5281/zenodo.12674244' }, { name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }]
  },
  {
    id: 'london', name: 'London', country: 'United Kingdom', lat: 51.508, lon: -0.11, osm: true,
    text: 'Westminster to Tower Bridge along the Thames, by black cab, past red buses and redder telephone boxes.',
    data: [{ name: '© Environment Agency (OGL v3.0)', url: 'https://environment.data.gov.uk/survey' }]
  },
  {
    id: 'paris', name: 'Paris', country: 'France', lat: 48.863, lon: 2.32, osm: true,
    text: 'From the Eiffel Tower to Notre-Dame under zinc roofs, past green kiosks, fountains and café terraces.',
    data: [{ name: 'BD TOPO © IGN', url: 'https://geoservices.ign.fr/bdtopo' }]
  },
  {
    id: 'istanbul', name: 'Istanbul', country: 'Türkiye', lat: 41.017, lon: 28.975, osm: true,
    text: 'Domes and minarets over the Golden Horn, white ferries between two continents, and the red tram of İstiklal.',
    data: [{ name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }]
  },
  {
    id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', lat: 52.3731, lon: 4.8926, osm: true,
    text: 'Gabled houses leaning over the canals, blue trams, tour boats, houseboats and bicycles against every railing.',
    data: [{ name: '3DBAG by tudelft3d and 3DGI (CC BY 4.0)', url: 'https://3dbag.nl/' }]
  },
  {
    id: 'barcelona', name: 'Barcelona', country: 'Spain', lat: 41.3874, lon: 2.1686,
    text: 'Cerdà’s Eixample with its cut-off corners and inner courtyards, the old town, Gràcia and Sants.',
    credit: { name: 'biko8', url: 'https://github.com/biko8/slop-barcelona' }
  },
  {
    id: 'sydney', name: 'Sydney', country: 'Australia', lat: -33.8675, lon: 151.2085, osm: true,
    text: 'The Opera House and the Harbour Bridge, green ferries, and terraces of iron lace over the coves.',
    data: [{ name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }, { name: 'Geoscience Australia (CC BY 4.0)', url: 'https://creativecommons.org/licenses/by/4.0/' }]
  },
  {
    id: 'singapore', name: 'Singapore', country: 'Singapore', lat: 1.2834, lon: 103.8607, osm: true,
    text: 'Marina Bay, painted shophouses and rain trees, every one of them where it really stands.',
    credit: { name: 'zz85', url: 'https://github.com/zz85/slop-singapore' }
  },
  {
    id: 'chicago', name: 'Chicago', country: 'United States', lat: 41.882, lon: -87.6278, osm: true,
    text: 'The elevated trains rattling round the Loop, black towers, the river between its bridges, and a lake like a sea.',
    data: [{ name: 'Overture Maps', url: 'https://overturemaps.org/' }, { name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }]
  },
  {
    id: 'rio', name: 'Rio de Janeiro', country: 'Brazil', lat: -22.965, lon: -43.18, osm: true,
    text: 'Copacabana’s waves in stone and water, the cable car up the Sugarloaf, and Christ over all of it.',
    data: [{ name: 'Prefeitura do Rio (CC BY 4.0)', url: 'https://www.data.rio/' }, { name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }]
  },
  {
    id: 'seattle', name: 'Seattle', country: 'United States', lat: 47.6062, lon: -122.3321, osm: true,
    text: 'The Space Needle, Pike Place Market and the ferries of Elliott Bay, with Mount Rainier on the horizon.',
    credit: { name: 'treycausey', url: 'https://github.com/treycausey/slop-seattle' },
    data: [{ name: 'Overture Maps', url: 'https://overturemaps.org/' }]
  },
  {
    id: 'san-francisco', name: 'San Francisco', country: 'United States', lat: 37.7793, lon: -122.4193, osm: true,
    text: 'Cable cars over hills as steep as the real ones, painted row houses, and two bridges across the bay.',
    data: [{ name: 'Overture Maps', url: 'https://overturemaps.org/' }]
  },
  {
    id: 'shenzhen', name: 'Shenzhen', country: 'China', lat: 22.53664, lon: 114.050355, osm: true,
    text: 'Follow the bay from the bamboo-shaped China Resources Tower to the silver ribs of Ping An in Futian.',
    credit: { name: 'skyh24', url: 'https://github.com/skyh24/slop-shenzhen' },
    data: [{ name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }]
  },
  {
    id: 'taipei', name: 'Taipei', country: 'Taiwan', lat: 25.041, lon: 121.536, osm: true,
    text: 'Take a yellow taxi or an e-scooter from the neon signs of Ximending to the stacked glass tiers of Taipei 101.',
    credit: { name: 'shwang1979', url: 'https://github.com/shwang1979/slop-taipei' },
    data: [{ name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }]
  },
  {
    id: 'auckland', name: 'Auckland', country: 'New Zealand', lat: -36.84846, lon: 174.76218, osm: true,
    text: 'From the Sky Tower down the hills to the ferries and yachts of Waitematā Harbour.',
    credit: { name: 'pengqianhan', url: 'https://github.com/pengqianhan/slop-auckland' },
    data: [{ name: 'Mapzen terrain tiles', url: 'https://registry.opendata.aws/terrain-tiles/' }, { name: 'WSF 3D © DLR (CC BY 4.0)', url: 'https://geoservice.dlr.de/web/maps/eoc:wsf3d' }]
  },
  {
    id: 'dubai', name: 'Dubai', country: 'United Arab Emirates', lat: 25.1972, lon: 55.2744, osm: true,
    text: 'Fly past the stepped spire of Burj Khalifa and follow Sheikh Zayed Road to the Museum of the Future and Dubai Frame.',
    credit: { name: 'kayf2010', url: 'https://slop-dubai-kfmedia.netlify.app/' }, data: [wsf]
  },
  {
    id: 'nairobi', name: 'Nairobi', country: 'Kenya', lat: -1.2887, lon: 36.8233, osm: true,
    text: 'Drive on the left through the green hills of Nairobi, from Uhuru Park to the circular rooftop of the KICC.',
    credit: { name: 'briankariuki', url: 'https://github.com/briankariuki/slop-nairobi' }, data: [terrain, wsf]
  },
  {
    id: 'toronto', name: 'Toronto', country: 'Canada', lat: 43.64257, lon: -79.38714, osm: true,
    text: 'Follow the streetcar tracks downtown, then look back from Lake Ontario at the CN Tower and the dome of Rogers Centre.',
    credit: { name: 'johnfewell', url: 'https://github.com/johnfewell/slop-toronto' }, data: [terrain, wsf]
  },
  {
    id: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', lat: -34.60374, lon: -58.38157, osm: true,
    text: 'Drive a black-and-yellow taxi past the Obelisco, the green dome of Congress and the pink façade of Casa Rosada.',
    credit: { name: 'mesantelli', url: 'https://msantelli.github.io/slop-buenosaires/' }, data: [wsf]
  },
  {
    id: 'macau', name: 'Macau', country: 'China', lat: 22.1895, lon: 113.5458, osm: true,
    text: 'From the stone façade of St. Paul’s to the golden Grand Lisboa, then across the water to Taipa and Cotai.',
    data: [terrain]
  },
  {
    id: 'guangzhou', name: 'Guangzhou', country: 'China', lat: 23.12, lon: 113.3192, osm: true,
    text: 'Look across the Pearl River from the twisting lattice of Canton Tower to the twin skylines of Zhujiang New Town.',
    credit: { name: 'dearfaint', url: 'https://github.com/dearfaint/slop-guangzhou' }
  },
  {
    id: 'wuhan', name: 'Wuhan', country: 'China', lat: 30.566, lon: 114.292, osm: true,
    text: 'Discover the old customs house in Hankou, the Yangtze River Bridge and the layered roofs of Yellow Crane Tower.',
    credit: { name: 'LightYearZh', url: 'https://github.com/LightYearZh/slop-wuhan' }
  },
  {
    id: 'xining', name: 'Xining', country: 'China', lat: 36.64562, lon: 101.71678, osm: true,
    text: 'Explore the high valley of Xining, from Qinghai Grand Theatre in Haihu to Xinning Square and Qilin Bay.',
    credit: { name: 'Liuzr-523', url: 'https://github.com/Liuzr-523/slop-xining' }, data: [terrain]
  },
  {
    id: 'seoul', name: 'Seoul', country: 'South Korea', lat: 37.51, lon: 127.061, osm: true,
    text: 'Follow Teheran-ro through Gangnam and fly over the Olympic Stadium to Lotte World Tower in Jamsil.',
    credit: { name: 'edumgt', url: 'https://github.com/edumgt/Slop-Seoul' }, data: [terrain]
  },
  {
    id: 'bangkok', name: 'Bangkok', country: 'Thailand', lat: 13.74, lon: 100.548, osm: true,
    text: 'Take a colourful taxi along Sukhumvit Road beneath the Skytrain, from the towers of Siam to Asok.',
    credit: { name: 'olivalcf', url: 'https://github.com/olivalcf/slop-bangkok' }
  },
  {
    id: 'tokyo', name: 'Tokyo', country: 'Japan', lat: 35.6595, lon: 139.7005, osm: true, blossom: 0.4,
    text: 'Shibuya’s crossing to the towers of Shinjuku, under neon and power lines, with green trains running through.',
    data: [{ name: 'Project PLATEAU, MLIT Japan (CC BY 4.0)', url: 'https://www.mlit.go.jp/plateau/' }]
  }
];

export const MORE_CITIES = 'https://zz85.github.io/slop-cities/';
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const cityImage = (city: City) => (city.soon ? undefined : `${BASE_PATH}/shots/${city.id}.jpg`);
export const playableCity = (id: string) => CITIES.find((c) => c.id === id && !c.soon) ?? null;
