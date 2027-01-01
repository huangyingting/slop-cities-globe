export default {
  id: 'shenzhen', name: 'Shenzhen', short: 'SZX',
  origin: { lat: 22.536, lon: 113.999, label: 'Shennan Avenue' },
  detail: [22.508, 113.931, 22.558, 114.073],
  margin: 0.003, sidewalk: 4.4, strip: 5, driveSide: 'right',
  heights: true,
  fillGaps: true,
  trees: { shape: 'evergreen', shapes: { Arecaceae: 'palm', Ficus: 'raintree' } },
  districts: [
    { name: 'Futian CBD', at: [22.539, 114.056], r: 1500, style: 'glass-towers' },
    { name: 'Houhai', at: [22.519, 113.943], r: 1100, style: 'glass-towers' },
    { name: 'High-Tech Park', at: [22.541, 113.951], r: 1300, style: 'offices' },
    { name: 'Overseas Chinese Town', at: [22.538, 113.978], r: 1200, style: 'housing' },
    { name: 'Chegongmiao', at: [22.535, 114.024], r: 1200, style: 'offices' }
  ],
  places: [
    { id: 'pingan', name: 'Ping An Finance Center', sub: 'Futian', at: [22.53664, 114.050355], view: [22.537283, 114.047338] },
    { id: 'bamboo', name: 'China Resources Tower', sub: 'Houhai', at: [22.517785, 113.94161], view: [22.5206, 113.9428] },
    { id: 'civic', name: 'Civic Center', sub: 'Futian', at: [22.5463, 114.05452], view: [22.543, 114.0545] },
    { id: 'bay', name: 'Shenzhen Bay Park', sub: 'Mangroves', at: [22.526, 113.993] },
    { id: 'window', name: 'Window of the World', sub: 'Nanshan', at: [22.5373, 113.973] },
    { id: 'lotus', name: 'Lianhuashan Park', sub: 'Futian', at: [22.5503, 114.0578] }
  ],
  landmarks: [
    { id: 'pingan', at: [22.53664, 114.050355], r: 42 },
    { id: 'bamboo', at: [22.517785, 113.94161], r: 42 },
    ...[-2, -1, 0, 1, 2].map((i) => ({ id: `civic${i}`, at: [22.5463, 114.05452 + i * 0.00094], r: 87 }))
  ],
  labels: [{ name: 'SHENZHEN BAY', at: [22.514, 113.985], kind: 1 }]
};
