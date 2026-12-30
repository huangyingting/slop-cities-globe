// Tokyo: from Shibuya over Harajuku and the woods of Meiji Shrine to Shinjuku. Streets, parks, railways and shops are
// OpenStreetMap's, buildings PLATEAU's, with their measured heights
export default {
  id: 'tokyo',
  name: 'Tokyo',
  short: 'TYO',
  origin: { lat: 35.6595, lon: 139.7005, label: 'Shibuya Crossing' },
  bearing: 0,
  detail: [35.6545, 139.6880, 35.6975, 139.7150],
  margin: 0.003,
  sidewalk: 2.6,
  strip: 4,
  driveSide: 'left',
  buildings: 'plateau',
  railways: ['rail'],
  elevation: { source: 'gsi', zoom: 15, sea: 14, smooth: 2, credit: 'Geospatial Information Authority of Japan (DEM5A); surroundings: Mapzen terrain tiles' },
  districts: [
    { name: 'Shibuya', at: [35.6595, 139.7005], r: 520, style: 'neon' },
    { name: 'Dogenzaka', at: [35.6580, 139.6960], r: 380, style: 'neon' },
    { name: 'Sakuragaoka', at: [35.6560, 139.7030], r: 380, style: 'offices' },
    { name: 'Udagawacho', at: [35.6625, 139.6975], r: 330, style: 'neon' },
    { name: 'Omotesando', at: [35.6660, 139.7090], r: 520, style: 'offices' },
    { name: 'Harajuku', at: [35.6700, 139.7045], r: 420, style: 'jutaku' },
    { name: 'Jingumae', at: [35.6735, 139.7090], r: 520, style: 'jutaku' },
    { name: 'Tomigaya', at: [35.6665, 139.6900], r: 520, style: 'jutaku' },
    { name: 'Yoyogi', at: [35.6830, 139.7000], r: 480, style: 'jutaku' },
    { name: 'Sendagaya', at: [35.6800, 139.7105], r: 480, style: 'jutaku' },
    { name: 'West Shinjuku', at: [35.6905, 139.6925], r: 560, style: 'glass-towers' },
    { name: 'Shinjuku', at: [35.6905, 139.7030], r: 420, style: 'neon' },
    { name: 'Kabukicho', at: [35.6950, 139.7025], r: 420, style: 'neon' },
    { name: 'Shinjuku-sanchome', at: [35.6910, 139.7080], r: 380, style: 'neon' }
  ],
  places: [
    { id: 'scramble', name: 'Shibuya Crossing', sub: 'Shibuya', at: [35.65950, 139.70050], view: [35.6603, 139.7009] },
    { id: 'hachiko', name: 'Dogenzaka', sub: 'Shibuya', at: [35.6586, 139.6975] },
    { id: 'gymnasium', name: 'Yoyogi National Gymnasium', sub: 'Harajuku', at: [35.66770, 139.70015], view: [35.6655, 139.7015] },
    { id: 'omotesando', name: 'Omotesando', sub: 'Harajuku', at: [35.6680, 139.7075] },
    { id: 'takeshita', name: 'Harajuku', sub: 'Meiji-dori', at: [35.6712, 139.7055] },
    { id: 'meiji', name: 'Meiji Shrine', sub: 'Yoyogi', at: [35.67640, 139.69930], view: [35.6723, 139.6990] },
    { id: 'docomo', name: 'Yoyogi clock tower', sub: 'Yoyogi', at: [35.68445, 139.70310], view: [35.6862, 139.7008] },
    { id: 'tocho', name: 'Metropolitan Government Building', sub: 'West Shinjuku', at: [35.68960, 139.69175], view: [35.6896, 139.6945] },
    { id: 'cocoon', name: 'Cocoon Tower', sub: 'West Shinjuku', at: [35.69165, 139.69690], view: [35.6905, 139.6955] },
    { id: 'kabukicho', name: 'Kabukicho', sub: 'Shinjuku', at: [35.6940, 139.7025], view: [35.6935, 139.7018] },
    { id: 'gyoen', name: 'Shinjuku-sanchome', sub: 'Shinjuku', at: [35.6905, 139.7065] }
  ],
  trees: { shape: 'evergreen', shapes: { Ginkgo: 'locust', Zelkova: 'elm', Prunus: 'locust', Cinnamomum: 'evergreen', broadleaved: 'elm', needleleaved: 'conifer', palm: 'palm' } },
  // Landmarks modelled by hand (cities/tokyo/js/landmarks.js): what the map has within r metres is left out
  landmarks: [
    { id: 'gymnasium', at: [35.66770, 139.70015], r: 62 },
    { id: 'docomo', at: [35.68445, 139.70310], r: 26 },
    { id: 'tocho', at: [35.68960, 139.69175], r: 46 },
    { id: 'cocoon', at: [35.69165, 139.69690], r: 24 }
  ],
  labels: [
    { name: 'YOYOGI PARK', at: [35.6710, 139.6950], kind: 0 }
  ]
};
