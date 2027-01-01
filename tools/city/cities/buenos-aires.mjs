export default {
  id: 'buenos-aires', name: 'Buenos Aires', short: 'BUE',
  origin: { lat: -34.604, lon: -58.381, label: 'Avenida 9 de Julio' },
  detail: [-34.623, -58.406, -34.583, -58.356],
  margin: 0.003, sidewalk: 4, strip: 4, driveSide: 'right', heights: true,
  trees: { shape: 'plane', shapes: { Ficus: 'raintree', Arecaceae: 'palm' } },
  districts: [
    { name: 'San Nicolás', at: [-34.6037, -58.3816], r: 950, style: 'midrise' },
    { name: 'Puerto Madero', at: [-34.609, -58.362], r: 1200, style: 'glass-towers' },
    { name: 'Monserrat', at: [-34.611, -58.379], r: 680, style: 'offices' },
    { name: 'San Telmo', at: [-34.62, -58.372], r: 790, style: 'brick' },
    { name: 'Recoleta', at: [-34.59, -58.393], r: 1190, style: 'housing' }
  ],
  places: [
    { id: 'obelisco', name: 'Obelisco', at: [-34.603709, -58.38163], view: [-34.6032, -58.3851] },
    { id: 'rosada', name: 'Casa Rosada', at: [-34.60817, -58.370269], view: [-34.6083, -58.3735] },
    { id: 'congreso', name: 'Congreso Nacional', at: [-34.609771, -58.392558] },
    { id: 'colon', name: 'Teatro Colón', at: [-34.601, -58.3831] },
    { id: 'puente', name: 'Puente de la Mujer', at: [-34.6081, -58.3649] },
    { id: 'retiro', name: 'Retiro', at: [-34.5914, -58.3744] }
  ],
  landmarks: [
    { id: 'obelisco', at: [-34.603709, -58.38163], r: 10 },
    { id: 'rosada', at: [-34.60817, -58.370269], r: 54 },
    { id: 'congreso', at: [-34.609771, -58.392558], r: 62 }
  ]
};
