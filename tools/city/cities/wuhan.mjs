export default {
  id: 'wuhan', name: 'Wuhan', short: 'WUH',
  origin: { lat: 30.58, lon: 114.288, label: 'Jianghan Road' },
  detail: [30.536, 114.256, 30.601, 114.337],
  margin: 0.003, sidewalk: 4, strip: 4, driveSide: 'right',
  trees: { shape: 'plane', shapes: { Ficus: 'raintree', Pinus: 'conifer' } },
  districts: [
    { name: 'Hankou', at: [30.582, 114.29], r: 1050, style: 'offices' },
    { name: 'Jianghan Road', at: [30.579, 114.291], r: 470, style: 'brick' },
    { name: 'Wuchang', at: [30.551, 114.311], r: 1500, style: 'housing' },
    { name: 'Hanyang', at: [30.55, 114.269], r: 1100, style: 'housing' }
  ],
  places: [
    { id: 'customs', name: 'Jianghan Customs House', at: [30.578578, 114.292001], view: [30.578, 114.293] },
    { id: 'crane', name: 'Yellow Crane Tower', at: [30.547078, 114.297047] },
    { id: 'bridge', name: 'Yangtze River Bridge', at: [30.548, 114.2936] },
    { id: 'tv', name: 'Tortoise Mountain TV Tower', at: [30.558018, 114.275082] },
    { id: 'road', name: 'Jianghan Road', at: [30.582, 114.287] },
    { id: 'temple', name: 'Guiyuan Temple', at: [30.548, 114.262] }
  ],
  landmarks: [
    { id: 'customs', hide: [128400530] },
    { id: 'crane', hide: [81641900] },
    { id: 'tv', hide: [99463468] }
  ],
  labels: [{ name: 'YANGTZE', at: [30.564, 114.297], kind: 1 }]
};
