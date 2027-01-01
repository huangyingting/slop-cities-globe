export default {
  id: 'dubai', name: 'Dubai', short: 'DXB',
  origin: { lat: 25.209, lon: 55.278, label: 'Sheikh Zayed Road' },
  detail: [25.178, 55.25, 25.241, 55.309],
  margin: 0.003, sidewalk: 4, strip: 4, driveSide: 'right', heights: true,
  trees: { shape: 'palm', shapes: { Ficus: 'evergreen' } },
  districts: [
    { name: 'Downtown Dubai', at: [25.196, 55.275], r: 1250, style: 'glass-towers' },
    { name: 'Business Bay', at: [25.185, 55.266], r: 1250, style: 'glass-towers' },
    { name: 'DIFC', at: [25.213, 55.281], r: 1400, style: 'glass-towers' },
    { name: 'Al Satwa', at: [25.222, 55.271], r: 850, style: 'housing' },
    { name: 'Trade Centre', at: [25.226, 55.287], r: 950, style: 'offices' }
  ],
  places: [
    { id: 'burj', name: 'Burj Khalifa', at: [25.19722, 55.274155], view: [25.200816, 55.277099] },
    { id: 'future', name: 'Museum of the Future', at: [25.219106, 55.2818], view: [25.218, 55.281] },
    { id: 'frame', name: 'Dubai Frame', at: [25.235456, 55.300367] },
    { id: 'mall', name: 'Dubai Mall', at: [25.198, 55.2795], view: [25.201, 55.279] },
    { id: 'opera', name: 'Dubai Opera', at: [25.1956, 55.2727] },
    { id: 'bay', name: 'Business Bay', at: [25.1855, 55.266] }
  ],
  landmarks: [
    { id: 'burj', at: [25.19722, 55.274155], r: 76 },
    { id: 'future', at: [25.219106, 55.2818], r: 54 },
    { id: 'frame', at: [25.235456, 55.300367], r: 50 }
  ]
};
