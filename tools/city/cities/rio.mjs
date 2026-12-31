// Rio de Janeiro: Copacabana, Botafogo and Urca between the Sugarloaf and the Corcovado, from OpenStreetMap
export default {
  id: 'rio',
  name: 'Rio de Janeiro',
  short: 'RIO',
  origin: { lat: -22.9650, lon: -43.1800, label: 'Copacabana' },
  bearing: 0,
  detail: [-22.9890, -43.2130, -22.9410, -43.1530],
  margin: 0.003,
  sidewalk: 3.2,
  strip: 3,
  driveSide: 'right',
  elevation: { source: 'terrarium', zoom: 14, sea: 0.5, percentile: 0.5, reach: 10, smooth: 1, bank: 2.2, plain: [4, 60],
    peaks: [[-22.94890, -43.15660, 396, 205, 2.7], [-22.95205, -43.16470, 224, 190, 2.2], [-22.95192, -43.21049, 704, 560, 1.05]], credit: 'Mapzen terrain tiles' },
  heights: true,
  surveyed: true,
  fillGaps: true,
  beaches: true,
  districts: [
    { name: 'Babilônia', at: [-22.9598, -43.1722], r: 230, style: 'favela' },
    { name: 'Santa Marta', at: [-22.9477, -43.1938], r: 230, style: 'favela' },
    { name: 'Cantagalo', at: [-22.9795, -43.1960], r: 300, style: 'favela' },
    { name: 'Tabajaras', at: [-22.9612, -43.1925], r: 230, style: 'favela' },
    { name: 'Copacabana', at: [-22.9705, -43.1860], r: 900, style: 'carioca' },
    { name: 'Leme', at: [-22.9640, -43.1715], r: 430, style: 'carioca' },
    { name: 'Arpoador', at: [-22.9860, -43.1940], r: 430, style: 'carioca' },
    { name: 'Ipanema', at: [-22.9845, -43.2050], r: 600, style: 'carioca' },
    { name: 'Lagoa', at: [-22.9700, -43.2060], r: 640, style: 'carioca' },
    { name: 'Botafogo', at: [-22.9510, -43.1855], r: 640, style: 'carioca' },
    { name: 'Humaitá', at: [-22.9560, -43.1980], r: 430, style: 'carioca' },
    { name: 'Urca', at: [-22.9480, -43.1650], r: 520, style: 'houses' },
    { name: 'Cosme Velho', at: [-22.9430, -43.2030], r: 430, style: 'favela' }
  ],
  places: [
    { id: 'copacabana', name: 'Copacabana', sub: 'Avenida Atlântica', at: [-22.9695, -43.1805] },
    { id: 'palace', name: 'Copacabana Palace', sub: 'Avenida Atlântica', at: [-22.96715, -43.17910], view: [-22.9680, -43.1784] },
    { id: 'sugarloaf', name: 'Sugarloaf cable car', sub: 'Praia Vermelha', at: [-22.95540, -43.16690], view: [-22.9548, -43.1672] },
    { id: 'christ', name: 'Christ the Redeemer', sub: 'From the Lagoa', at: [-22.95192, -43.21049], view: [-22.9630, -43.2039] },
    { id: 'botafogo', name: 'Botafogo Beach', sub: 'Botafogo', at: [-22.9437, -43.1820] },
    { id: 'leme', name: 'Leme', sub: 'Avenida Atlântica', at: [-22.9640, -43.1705] },
    { id: 'arpoador', name: 'Arpoador', sub: 'Ipanema', at: [-22.9875, -43.1925] },
    { id: 'ipanema', name: 'Ipanema', sub: 'Avenida Vieira Souto', at: [-22.9870, -43.2040] },
    { id: 'santamarta', name: 'Santa Marta', sub: 'Botafogo', at: [-22.9497, -43.1935] },
    { id: 'urca', name: 'Urca', sub: 'Avenida Portugal', at: [-22.9512, -43.1684] },
    { id: 'lagoa', name: 'Lagoa', sub: 'Rodrigo de Freitas', at: [-22.9660, -43.2042] }
  ],
  trees: { shape: 'evergreen', shapes: { Terminalia: 'raintree', Cocos: 'palm', Roystonea: 'palm', palm: 'palm', broadleaved: 'raintree', needleleaved: 'conifer' } },
  landmarks: [
    { id: 'christ', at: [-22.95192, -43.21049], r: 30 },
    { id: 'palace', at: [-22.96715, -43.17910], r: 40 },
    { id: 'urca', at: [-22.95265, -43.16505], r: 26 },
    { id: 'sugarloaf', at: [-22.94890, -43.15660], r: 40 }
  ],
  labels: [
    { name: 'COPACABANA', at: [-22.9725, -43.1800], kind: 1 },
    { name: 'BOTAFOGO BAY', at: [-22.9440, -43.1720], kind: 1 },
    { name: 'LAGOA RODRIGO DE FREITAS', at: [-22.9730, -43.2110], kind: 1 }
  ]
};
