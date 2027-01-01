export default {
  id: 'nairobi', name: 'Nairobi', short: 'NBO',
  origin: { lat: -1.285, lon: 36.817, label: 'Kenyatta Avenue' },
  detail: [-1.304, 36.791, -1.263, 36.839],
  margin: 0.003, sidewalk: 3.6, strip: 4, driveSide: 'left', heights: true,
  elevation: { source: 'terrarium', zoom: 15, sea: 1620, smooth: 5, credit: 'Mapzen terrain tiles' },
  trees: { shape: 'evergreen', shapes: { Jacaranda: 'plane', Arecaceae: 'palm' } },
  districts: [
    { name: 'City Square', at: [-1.288, 36.822], r: 720, style: 'offices' },
    { name: 'Central Business District', at: [-1.282, 36.82], r: 680, style: 'midrise' },
    { name: 'Upper Hill', at: [-1.299, 36.812], r: 960, style: 'glass-towers' },
    { name: 'Westlands', at: [-1.268, 36.807], r: 980, style: 'glass-towers' },
    { name: 'Ngara', at: [-1.274, 36.829], r: 810, style: 'housing' }
  ],
  places: [
    { id: 'kicc', name: 'Kenyatta International Convention Centre', at: [-1.288727, 36.82305], view: [-1.290131, 36.822026] },
    { id: 'times', name: 'Times Tower', at: [-1.290516, 36.8239] },
    { id: 'britam', name: 'Britam Tower', at: [-1.300017, 36.813216] },
    { id: 'uhuru', name: 'Uhuru Park', at: [-1.2901, 36.817] },
    { id: 'museum', name: 'Nairobi National Museum', at: [-1.2743, 36.8143] },
    { id: 'station', name: 'Nairobi Central Station', at: [-1.2919, 36.8286] },
    { id: 'market', name: 'City Market', at: [-1.2823, 36.8191] }
  ],
  landmarks: [
    { id: 'kicc', at: [-1.288727, 36.82305], r: 34, hide: [123414930, 1553682723, 1577485374] },
    { id: 'times', at: [-1.290516, 36.8239], r: 25 },
    { id: 'britam', at: [-1.300017, 36.813216], r: 21 }
  ]
};
