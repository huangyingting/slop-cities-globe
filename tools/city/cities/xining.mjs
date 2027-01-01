export default {
  id: 'xining', name: 'Xining', short: 'XNN',
  origin: { lat: 36.635, lon: 101.74, label: 'Wusi West Road' },
  detail: [36.611, 101.704, 36.657, 101.791],
  margin: 0.002, sidewalk: 4, strip: 4, driveSide: 'right',
  fillGaps: true,
  elevation: { source: 'terrarium', zoom: 15, sea: 2240, smooth: 3, credit: 'Mapzen terrain tiles' },
  trees: { shape: 'plane', shapes: { Pinus: 'conifer', Picea: 'conifer' } },
  districts: [
    { name: 'Haihu New District', at: [36.638, 101.72], r: 1200, style: 'glass-towers' },
    { name: 'Chengxi', at: [36.632, 101.76], r: 1600, style: 'housing' },
    { name: 'Xinning Square', at: [36.632, 101.752], r: 520, style: 'offices' }
  ],
  places: [
    { id: 'theatre', name: 'Qinghai Grand Theatre', at: [36.645881, 101.717026], view: [36.6439, 101.7164] },
    { id: 'haihu', name: 'Haihu Square', at: [36.645219, 101.713813] },
    { id: 'tangdao', name: 'Tangdao 637', at: [36.64242, 101.71643] },
    { id: 'museum', name: 'Qinghai Provincial Museum', at: [36.63028, 101.75405] },
    { id: 'square', name: 'Xinning Square', at: [36.63141, 101.7529] },
    { id: 'qilin', name: 'Qilin Bay', at: [36.6215, 101.769] }
  ],
  landmarks: [
    { id: 'theatre', hide: [946227177], at: [36.645881, 101.717026], r: 89 },
    { id: 'museum', hide: [55574906], at: [36.630325, 101.75399], r: 66 },
    { id: 'science', hide: [1175886235], at: [36.646979, 101.711723], r: 80 }
  ]
};
