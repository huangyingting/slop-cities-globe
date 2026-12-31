// Istanbul: the old city's mosques, Galata and Beyoğlu across the Golden Horn, and the Bosphorus, from OpenStreetMap
export default {
  id: 'istanbul',
  name: 'Istanbul',
  short: 'IST',
  origin: { lat: 41.0170, lon: 28.9750, label: 'Eminönü' },
  bearing: 0,
  detail: [41.0005, 28.9490, 41.0430, 29.0130],
  margin: 0.003,
  sidewalk: 2.4,
  strip: 2,
  driveSide: 'right',
  elevation: { source: 'terrarium', zoom: 14, sea: 0.5, percentile: 0.3, reach: 24, smooth: 2, credit: 'Mapzen terrain tiles' },
  heights: true,
  minarets: true,
  districts: [
    { name: 'Sultanahmet', at: [41.0068, 28.9775], r: 440, style: 'ottoman' },
    { name: 'Eminönü', at: [41.0160, 28.9715], r: 380, style: 'beyoglu' },
    { name: 'Grand Bazaar', at: [41.0106, 28.9680], r: 360, style: 'ottoman' },
    { name: 'Süleymaniye', at: [41.0165, 28.9625], r: 430, style: 'ottoman' },
    { name: 'Sirkeci', at: [41.0135, 28.9770], r: 330, style: 'beyoglu' },
    { name: 'Cankurtaran', at: [41.0048, 28.9820], r: 380, style: 'ottoman' },
    { name: 'Kumkapı', at: [41.0050, 28.9645], r: 430, style: 'ottoman' },
    { name: 'Karaköy', at: [41.0235, 28.9765], r: 360, style: 'beyoglu' },
    { name: 'Galata', at: [41.0265, 28.9735], r: 330, style: 'beyoglu' },
    { name: 'Beyoğlu', at: [41.0325, 28.9765], r: 480, style: 'beyoglu' },
    { name: 'Cihangir', at: [41.0320, 28.9840], r: 420, style: 'beyoglu' },
    { name: 'Taksim', at: [41.0375, 28.9850], r: 360, style: 'offices' },
    { name: 'Tarlabaşı', at: [41.0360, 28.9760], r: 380, style: 'beyoglu' },
    { name: 'Kabataş', at: [41.0365, 28.9925], r: 420, style: 'beyoglu' }
  ],
  places: [
    { id: 'eminonu', name: 'Eminönü', sub: 'Golden Horn', at: [41.0170, 28.9740] },
    { id: 'sofia', name: 'Hagia Sophia', sub: 'Sultanahmet', at: [41.00858, 28.98017], view: [41.0076, 28.9785] },
    { id: 'blue', name: 'Blue Mosque', sub: 'Sultanahmet', at: [41.00540, 28.97680], view: [41.0068, 28.9790] },
    { id: 'galata', name: 'Galata Tower', sub: 'Galata', at: [41.02564, 28.97417], view: [41.0250, 28.9735] },
    { id: 'bridge', name: 'Galata Bridge', sub: 'Golden Horn', at: [41.0200, 28.9732] },
    { id: 'suleymaniye', name: 'Süleymaniye Mosque', sub: 'Süleymaniye', at: [41.01615, 28.96395], view: [41.0150, 28.9625] },
    { id: 'bazaar', name: 'Grand Bazaar', sub: 'Beyazıt', at: [41.0107, 28.9680], view: [41.0098, 28.9700] },
    { id: 'taksim', name: 'Taksim Square', sub: 'Beyoğlu', at: [41.0370, 28.9850] },
    { id: 'cihangir', name: 'Cihangir', sub: 'Beyoğlu', at: [41.0318, 28.9830] },
    { id: 'dolmabahce', name: 'Dolmabahçe Palace', sub: 'Bosphorus', at: [41.0390, 28.9985], view: [41.0382, 28.9965] },
    { id: 'kennedy', name: 'Seraglio Point', sub: 'Bosphorus', at: [41.0165, 28.9850] }
  ],
  trees: { shape: 'plane', shapes: { Platanus: 'plane', Cupressus: 'conifer', Pinus: 'conifer', Cercis: 'locust', needleleaved: 'conifer', palm: 'palm' } },
  landmarks: [
    { id: 'sofia', at: [41.00851, 28.98000], r: 80 },
    { id: 'blue', at: [41.00541, 28.97665], r: 72 },
    { id: 'suleymaniye', at: [41.01624, 28.96382], r: 66 },
    { id: 'beyazit', at: [41.01279, 28.96490], r: 10 },
    { id: 'yeni', at: [41.01695, 28.97208], r: 40 },
    { id: 'galata', at: [41.02564, 28.97417], r: 14 }
  ],
  labels: [
    { name: 'GOLDEN HORN', at: [41.0215, 28.9680], kind: 1 },
    { name: 'BOSPHORUS', at: [41.0270, 28.9960], kind: 1 },
    { name: 'GÜLHANE PARK', at: [41.0132, 28.9815], kind: 0 }
  ]
};
