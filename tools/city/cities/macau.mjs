export default {
  id: 'macau', name: 'Macau', short: 'MFM',
  origin: { lat: 22.19, lon: 113.548, label: 'Avenida de Lisboa' },
  detail: [22.138, 113.527, 22.213, 113.581],
  margin: 0.002, sidewalk: 3, strip: 3, driveSide: 'left',
  elevation: { source: 'terrarium', zoom: 15, sea: 3, smooth: 2, credit: 'Mapzen terrain tiles' },
  trees: { shape: 'evergreen', shapes: { Ficus: 'raintree', Arecaceae: 'palm' } },
  districts: [
    { name: 'Sé', at: [22.19, 113.548], r: 670, style: 'offices' },
    { name: 'Historic Centre', at: [22.195, 113.54], r: 620, style: 'shophouses' },
    { name: 'NAPE', at: [22.189, 113.556], r: 750, style: 'glass-towers' },
    { name: 'Taipa', at: [22.157, 113.555], r: 880, style: 'housing' },
    { name: 'Cotai', at: [22.146, 113.563], r: 1050, style: 'glass-towers' }
  ],
  places: [
    { id: 'lisboa', name: 'Grand Lisboa', at: [22.190997, 113.543371], view: [22.19, 113.5434] },
    { id: 'paul', name: 'Ruins of St. Paul’s', at: [22.197457, 113.54086] },
    { id: 'tower', name: 'Macau Tower', at: [22.179809, 113.536797] },
    { id: 'senado', name: 'Senado Square', at: [22.193, 113.54] },
    { id: 'taipa', name: 'Taipa Village', at: [22.153, 113.557] },
    { id: 'cotai', name: 'Cotai Strip', at: [22.146, 113.563] },
    { id: 'parisian', name: 'Parisian Eiffel Tower', at: [22.143582, 113.562831], view: [22.1447, 113.5634] }
  ],
  landmarks: [
    { id: 'lisboa', hide: [192182404, 192182405] },
    { id: 'paul', hide: [192183185] },
    { id: 'tower', at: [22.179809, 113.536797], r: 24 },
    { id: 'parisian', at: [22.143582, 113.562831], r: 36 }
  ]
};
