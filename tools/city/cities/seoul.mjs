export default {
  id: 'seoul', name: 'Seoul', short: 'SEL',
  origin: { lat: 37.506, lon: 127.05, label: 'Teheran-ro' },
  detail: [37.49, 127.021, 37.528, 127.111],
  margin: 0.002, sidewalk: 4, strip: 4, driveSide: 'right',
  elevation: {
    source: 'terrarium', zoom: 15, sea: 8, smooth: 3, credit: 'Mapzen terrain tiles',
    flats: [[37.515857, 127.07279, 24, 164, 90]]
  },
  trees: { shape: 'plane', shapes: { Pinus: 'conifer', Acer: 'plane' } },
  districts: [
    { name: 'Gangnam', at: [37.499, 127.028], r: 750, style: 'neon' },
    { name: 'Yeoksam', at: [37.5, 127.04], r: 900, style: 'offices' },
    { name: 'Samseong', at: [37.51, 127.06], r: 950, style: 'glass-towers' },
    { name: 'Jamsil', at: [37.513, 127.101], r: 800, style: 'glass-towers' }
  ],
  places: [
    { id: 'lotte', name: 'Lotte World Tower', at: [37.512541, 127.10266], view: [37.513, 127.098] },
    { id: 'coex', name: 'Trade Tower', at: [37.510307, 127.06099] },
    { id: 'gangnam', name: 'Gangnam Station', at: [37.498, 127.028] },
    { id: 'stadium', name: 'Olympic Stadium', at: [37.515857, 127.07279], view: [37.5168, 127.077] },
    { id: 'temple', name: 'Bongeunsa', at: [37.515, 127.057] },
    { id: 'park', name: 'Seokchon Lake', at: [37.509, 127.101] }
  ],
  landmarks: [
    { id: 'lotte', at: [37.512541, 127.10266], r: 47 },
    { id: 'coex', at: [37.510307, 127.06099], r: 30 },
    { id: 'stadium', at: [37.515857, 127.07279], r: 120 }
  ]
};
