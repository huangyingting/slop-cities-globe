export default {
  id: 'guangzhou', name: 'Guangzhou', short: 'CAN',
  origin: { lat: 23.12, lon: 113.322, label: 'Zhujiang New Town' },
  detail: [23.095, 113.293, 23.148, 113.356],
  margin: 0.003, sidewalk: 4.3, strip: 4, driveSide: 'right',
  trees: { shape: 'evergreen', shapes: { Ficus: 'raintree', Arecaceae: 'palm' } },
  districts: [
    { name: 'Zhujiang New Town', at: [23.122, 113.324], r: 1300, style: 'glass-towers' },
    { name: 'Tianhe', at: [23.135, 113.324], r: 920, style: 'offices' },
    { name: 'Haizhu', at: [23.102, 113.318], r: 1500, style: 'housing' },
    { name: 'Liede', at: [23.118, 113.337], r: 740, style: 'housing' }
  ],
  places: [
    { id: 'canton', name: 'Canton Tower', at: [23.109018, 113.319145], view: [23.106, 113.32] },
    { id: 'ifc', name: 'Guangzhou IFC', at: [23.120252, 113.317856] },
    { id: 'ctf', name: 'CTF Finance Centre', at: [23.120201, 113.320562] },
    { id: 'square', name: 'Huacheng Square', at: [23.124, 113.3192] },
    { id: 'island', name: 'Haixinsha', at: [23.113, 113.325] },
    { id: 'stadium', name: 'Tianhe Stadium', at: [23.14, 113.319] }
  ],
  landmarks: [
    { id: 'canton', at: [23.109018, 113.319145], r: 36 },
    { id: 'ifc', at: [23.120252, 113.317856], r: 35 },
    { id: 'ctf', at: [23.120201, 113.320562], r: 42 }
  ],
  labels: [{ name: 'PEARL RIVER', at: [23.112, 113.314], kind: 1 }]
};
