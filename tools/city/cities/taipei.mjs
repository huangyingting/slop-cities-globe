export default {
  id: 'taipei', name: 'Taipei', short: 'TPE',
  origin: { lat: 25.041, lon: 121.536, label: 'Zhongxiao Road' },
  detail: [25.021, 121.497, 25.058, 121.575],
  margin: 0.003, sidewalk: 3.4, strip: 4, driveSide: 'right',
  heights: true,
  trees: { shape: 'evergreen', shapes: { Ficus: 'raintree', Acer: 'plane', Arecaceae: 'palm' } },
  districts: [
    { name: 'Xinyi', at: [25.036, 121.566], r: 810, style: 'glass-towers' },
    { name: 'Ximending', at: [25.0435, 121.507], r: 720, style: 'neon' },
    { name: 'Zhongzheng', at: [25.036, 121.517], r: 950, style: 'offices' },
    { name: 'Daan', at: [25.034, 121.54], r: 1500, style: 'housing' },
    { name: 'Zhongshan', at: [25.052, 121.529], r: 900, style: 'offices' }
  ],
  places: [
    { id: 'tower', name: 'Taipei 101', sub: 'Xinyi', at: [25.033668, 121.56481], view: [25.0366, 121.5639] },
    { id: 'hall', name: 'Chiang Kai-shek Memorial Hall', sub: 'Liberty Square', at: [25.034637, 121.52182], view: [25.034, 121.524] },
    { id: 'ximen', name: 'Ximending', sub: 'Wanhua', at: [25.0421, 121.5081] },
    { id: 'station', name: 'Taipei Main Station', sub: 'Zhongzheng', at: [25.0478, 121.517] },
    { id: 'park', name: 'Daan Forest Park', sub: 'Daan', at: [25.031, 121.5358] },
    { id: 'arena', name: 'Taipei Arena', sub: 'Songshan', at: [25.051, 121.55] }
  ],
  landmarks: [
    { id: 'tower', at: [25.033668, 121.56481], r: 55 },
    { id: 'hall', at: [25.034637, 121.52182], r: 48 },
    { id: 'gate', at: [25.036653, 121.517717], r: 22 }
  ]
};
