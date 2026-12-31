// What a city's taxis, buses and plates look like: New York's, which a city's config may override part by part
// (CITY.vehicles, see active-city.js).

const NEW_YORK_VEHICLES = {
  labels: { car: 'Yellow cab', cyclist: 'Bicycle' },
  // body: one of taxi-bodies.js; roofBox: the colour of a lit box across the roof, instead of New York's advertising
  // topper, `box` its size (m), `ink` its letters and signAt where it stands (0 the front of the roof, 1 its rear);
  // roof, doors, stripe (along the sides): painted so; badge: the letters of a dark plate on the doors, or null for none
  taxi: { body: 'crownVic', roofBox: null, box: null, ink: '#15171a', signAt: 0.45, roof: null, doors: null, stripe: null, paints: [0xffbe14], player: 0xffbe14, badge: 0xffbe14, numbers: ['5J22', '7Y48'], tours: 'SEE NEW YORK FROM THE TOP' },
  boroTaxis: true,
  pickups: true,
  // stripe & pin: the lines along the sides, or `checks` instead; lights: the light bar's halves, each [lens, light]
  police: { stripe: 0x1b3d8a, pin: 0x6ba5dc, checks: null, lights: [[0x8e0d14, 0xff1820], [0x0f3c9a, 0x286eff]] },
  plates: {
    rear: null, // the colour of the plates behind, where it is another
    region: 'NEW YORK',
    bus: { plate: 0xf2b518, ink: 0x182648 },
    // A cab's, a for-hire vehicle's and three passenger plates
    rows: [
      { bg: '#f0b416', bar: '#14233c', fg: '#14233c', label: '5J22', footer: 'NYC TAXI' },
      { bg: '#f0b416', bar: '#14233c', fg: '#14233c', label: 'T748219C' },
      { bg: '#f2b718', bar: '#14233c', fg: '#14233c', label: 'HXL-2506' },
      { bg: '#e8edf2', bar: '#162b4c', fg: '#162b4c', label: 'JTR-8319' },
      { bg: '#f2b718', bar: '#14233c', fg: '#14233c', label: 'KBM-4728' }
    ]
  },
  playerTaxi: {
    door: { bg: '#ffbe14', ink: '#111317', emblem: 'T', title: 'NYC TAXI', lines: ['7Y48 · MEDALLION', '$3.00 INITIAL FARE'] },
    plate: { bg: '#ffb81c', band: '#0d2244', ink: '#0d2244', top: 'NEW YORK', number: '7Y48', bottom: 'NYC T&LC' }
  },
  bus: {
    decks: 1,
    bikeRack: true,
    plain: null, // else up to three { body, stripe, ribbon } the fleet is painted in
    // Eight destination signs: route, destination, badge, lettering
    routes: [
      ['M101', '3 AV / HARLEM', '#0058b8', '#ff9d1c'],
      ['M15', '+SELECT BUS / SOUTH FERRY', '#009ad6', '#46d8ff'],
      ['M42', '42 ST PIER / UN', '#0058b8', '#ff9d1c'],
      ['M1', '5 AV / HARLEM', '#0058b8', '#ff9d1c'],
      ['M7', 'COLUMBUS AV / 14 ST', '#0058b8', '#ff9d1c'],
      ['M60', '+SBS / LAGUARDIA', '#009ad6', '#46d8ff'],
      ['M4', 'MADISON AV / CLOISTERS', '#0058b8', '#ff9d1c'],
      ['M104', 'BROADWAY / TIMES SQ', '#0058b8', '#ff9d1c']
    ]
  }
};

function cityVehicles(own = {}) {
  const base = NEW_YORK_VEHICLES;
  return {
    ...base, ...own,
    labels: { ...base.labels, ...own.labels },
    taxi: { ...base.taxi, ...own.taxi },
    police: { ...base.police, ...own.police },
    plates: { ...base.plates, ...own.plates },
    playerTaxi: {
      door: { ...base.playerTaxi.door, ...own.playerTaxi?.door },
      plate: { ...base.playerTaxi.plate, ...own.playerTaxi?.plate }
    },
    bus: { ...base.bus, ...own.bus }
  };
}

export { cityVehicles };
