// The bodies of the world's cabs, as design tables for cars.js (see BODY_SPECS there). A city names its own in
// CITY.vehicles.taxi.body (liveries.js); New York's Crown Victoria, `crownVic`, is in cars.js.

/** `sedan` & `crownVic`: the specs that these start from */
export function createTaxiBodies(sedan, crownVic) {
  const cab = (base, own) => ({ ...base, ...own, name: 'taxi', sign: true });
  return {
    crownVic,
    sedan: cab(sedan, {}),

    // Hong Kong's: an upright three-box saloon of the 1990s, all straight lines, thin pillars and chrome
    comfort: cab(crownVic, {
      zFront: 2.28,
      zRear: -2.36,
      wheelRadius: 0.33,
      wheelZ: 1.36,
      wheelX: 0.75,
      archFlare: 0.008,
      tuck: 0.05,
      halfWidth: [[2.28, 0.85], [1.4, 0.865], [0, 0.87], [-1.4, 0.867], [-2.36, 0.855]],
      sill: [[2.28, 0.3], [1.2, 0.27], [-1.2, 0.27], [-2.36, 0.32]],
      shoulder: [[2.28, 0.72], [1.75, 0.77], [1.4, 0.78], [0, 0.79], [-1.4, 0.795], [-2.36, 0.77]],
      edge: [[2.18, 0.915], [1.6, 0.945], [0.85, 0.97], [0.3, 0.978], [-0.4, 0.985], [-1.2, 0.992], [-1.55, 0.995], [-2.26, 0.98]],
      crown: [[2.18, 0.02], [0.95, 0.022], [0.76, 0.004], [-1.4, 0.004], [-1.56, 0.01], [-2.36, 0.008]],
      tumble: [[2.28, 0.075], [0.9, 0.07], [-1.6, 0.07], [-2.36, 0.075]],
      nose: { halfWidth: [0.16, 0.77, 3], edge: [0.07, 0.885, 3], crown: [0.07, 0.01, 2], sill: [0.12, 0.34, 2], shoulder: [0.14, 0.66, 2.8] },
      tail: { halfWidth: [0.16, 0.77, 3], edge: [0.06, 0.955, 3], crown: [0.06, 0.006, 2], sill: [0.12, 0.37, 2], shoulder: [0.14, 0.7, 2.8] },
      noseRake: { length: 0.4, y: [[0.28, 0.03], [0.38, 0], [0.56, 0], [0.62, 0.03], [0.75, 0.035], [0.9, 0.06]], plan: 0.03 },
      tailRake: { length: 0.36, y: [[0.3, 0.04], [0.42, 0], [0.58, 0], [0.64, 0.025], [0.78, 0.03], [0.97, 0.05]], plan: 0.03 },
      cabin: {
        cowl: 0.86, roofFront: 0.22, roofRear: -1.18, deck: -1.58,
        roofY: [[0.22, 1.475], [-0.5, 1.505], [-1.18, 1.475]],
        rail: [0.665, 0.65], inset: 0.025, bulge: 0.008, roofEdge: 0.045, roofCrown: 0.03, roofRound: 5,
        pillars: [-0.36], glassEnd: -1.36, quarterGlass: false
      },
      doors: [0.82, -0.36, -1.04],
      handles: [-0.2, -0.9],
      front: {
        lamp: { inner: [0.42, 0.69, 0.81], outer: [0.96, 0.69, 0.81], round: 0.008, drl: 'none', projectors: [0.4, 0.7], bowls: true, turn: 'inner' },
        hood: 0.845,
        grille: { outline: [[0, 0.68], [0.39, 0.68], [0.39, 0.825], [0, 0.825]], round: 0.008, mesh: 'bars', frame: 0.018, emblem: [0.05, 0.03] },
        intake: { outline: [[0, 0.37], [0.5, 0.37], [0.5, 0.44], [0, 0.44]], round: 0.01 },
        crease: 0.55
      },
      rear: {
        lamp: { inner: [0.47, 0.72, 0.855], outer: [0.97, 0.72, 0.855], round: 0.008, led: 'ribs', turn: 'amber' },
        lid: [0.72, 0.66],
        chromeStrip: [0.655, 0.675],
        emblem: [0.9, 0.05, 0.02],
        crease: [0.6, 0.46],
        diffuser: 0.4,
        exhaust: [0.5, 0.38, 0.03, 0.02]
      },
      plates: [0.5, 0.77]
    }),

    // London's black cab: tall enough for a bowler hat, with a round nose, a proud chrome grille and a long roof
    cab: cab(crownVic, {
      zFront: 2.26,
      zRear: -2.36,
      wheelRadius: 0.345,
      wheelZ: 1.44,
      wheelX: 0.79,
      archFlare: 0.03,
      tuck: 0.06,
      halfWidth: [[2.26, 0.86], [1.44, 0.89], [0, 0.895], [-1.44, 0.89], [-2.36, 0.865]],
      sill: [[2.26, 0.33], [1.2, 0.29], [-1.2, 0.29], [-2.36, 0.35]],
      shoulder: [[2.26, 0.76], [1.7, 0.84], [1.4, 0.85], [0, 0.86], [-1.4, 0.87], [-2.36, 0.85]],
      edge: [[2.06, 0.99], [1.6, 1.055], [1.06, 1.1], [0.4, 1.115], [-0.6, 1.125], [-1.5, 1.13], [-2.05, 1.12], [-2.26, 1.08]],
      crown: [[2.06, 0.06], [1.3, 0.05], [0.98, 0.006], [-1.98, 0.004], [-2.36, 0.012]],
      tumble: [[2.26, 0.17], [1.0, 0.12], [-1.6, 0.11], [-2.36, 0.14]],
      nose: { halfWidth: [0.44, 0.6, 2.3], edge: [0.24, 0.84, 2.2], crown: [0.24, 0.02, 2], sill: [0.18, 0.39, 2], shoulder: [0.3, 0.66, 2.2] },
      tail: { halfWidth: [0.34, 0.68, 2.4], edge: [0.12, 1.02, 2.6], crown: [0.12, 0.006, 2], sill: [0.16, 0.42, 2], shoulder: [0.24, 0.76, 2.4] },
      noseRake: { length: 0.55, y: [[0.32, 0.045], [0.44, 0], [0.6, 0.01], [0.8, 0.03], [0.95, 0.08]], plan: 0.09 },
      tailRake: { length: 0.42, y: [[0.34, 0.06], [0.46, 0], [0.62, 0], [0.8, 0.03], [1.1, 0.07]], plan: 0.06 },
      cabin: {
        cowl: 1.05, roofFront: 0.5, roofRear: -1.72, deck: -2.16,
        roofY: [[0.5, 1.775], [-0.5, 1.84], [-1.2, 1.825], [-1.72, 1.755]],
        rail: [0.69, 0.655], inset: 0.03, bulge: 0.016, roofEdge: 0.085, roofCrown: 0.05, roofRound: 3,
        pillars: [0.02, -1.06], glassEnd: -1.72
      },
      doors: [1.0, 0.02, -1.06],
      handles: [0.16, -0.12], // the passengers' doors open backwards
      front: {
        lamp: { inner: [0.47, 0.735, 0.9], outer: [0.8, 0.735, 0.9], round: 0.078, drl: 'none', projectors: [0.5], bowls: true },
        hood: 0.965,
        grille: { outline: [[0, 0.57], [0.23, 0.57], [0.3, 0.72], [0.27, 0.92], [0, 0.93]], round: 0.03, mesh: 'bars', frame: 0.034 },
        intake: { outline: [[0, 0.38], [0.44, 0.38], [0.44, 0.46], [0, 0.46]], round: 0.02 },
        fogs: [0.6, 0.45, 0.045, 0.04],
        crease: 0.53
      },
      rear: {
        lamp: { inner: [0.66, 0.72, 0.95], outer: [0.92, 0.72, 0.95], round: 0.04, led: 'ribs', turn: 'amber' },
        lid: [0.6, 0.62],
        emblem: [1.0, 0.05, 0.03],
        crease: 0.56,
        diffuser: 0.44
      },
      plates: [0.47, 0.82],
      chrome: true,
      interior: { seats: [0.12, -1.5] }
    }),

    // A hybrid hatchback: a short nose and one long arch from the bonnet to the tail
    hatch: cab(sedan, {
      zFront: 2.2,
      zRear: -2.26,
      wheelZ: 1.36,
      halfWidth: [[2.2, 0.86], [1.4, 0.885], [0, 0.89], [-1.4, 0.885], [-2.26, 0.865]],
      wheelX: 0.775,
      shoulder: [[2.2, 0.68], [1.6, 0.77], [0, 0.8], [-1.4, 0.83], [-2.26, 0.82]],
      edge: [[2.05, 0.8], [1.6, 0.9], [1.2, 0.965], [0.4, 1.0], [-0.5, 1.03], [-1.3, 1.07], [-1.9, 1.1], [-2.18, 1.08]],
      crown: [[2.05, 0.04], [1.3, 0.03], [1.12, 0.004], [-2.26, 0.004]],
      nose: { halfWidth: [0.4, 0.6, 2.5], edge: [0.18, 0.72, 2.4], crown: [0.18, 0.012, 2], sill: [0.16, 0.31, 2], shoulder: [0.24, 0.6, 2.4] },
      tail: { halfWidth: [0.24, 0.74, 2.8], edge: [0.06, 1.04, 3], crown: [0.06, 0.004, 2], sill: [0.16, 0.38, 2], shoulder: [0.2, 0.76, 2.6] },
      cabin: {
        cowl: 1.2, roofFront: 0.12, roofRear: -0.95, deck: -2.04,
        roofY: [[0.12, 1.44], [-0.35, 1.49], [-0.95, 1.44]],
        rail: [0.61, 0.575], inset: 0.03, bulge: 0.014, roofEdge: 0.055, roofCrown: 0.035, roofRound: 4,
        pillars: [-0.3], glassEnd: -1.72
      },
      doors: [0.92, -0.3, -1.0],
      handles: [-0.14, -0.84],
      front: {
        lamp: { inner: [0.44, 0.655, 0.73], outer: [1.02, 0.7, 0.84], round: 0.02, drl: 'under', projectors: [0.35] },
        hood: 0.75,
        grille: { outline: [[0, 0.66], [0.3, 0.66], [0.34, 0.7], [0, 0.7]], round: 0.015, mesh: 'bars', frame: 0.008 },
        intake: { outline: [[0, 0.34], [0.46, 0.34], [0.52, 0.52], [0, 0.52]], round: 0.05 },
        fogs: [0.72, 0.42, 0.045, 0.03]
      },
      rear: {
        lamp: { inner: [0.6, 0.82, 1.02], outer: [1.0, 0.8, 1.03], round: 0.025, led: 'outline' },
        lid: [0.62, 0.64],
        emblem: [0.96, 0.045, 0.032],
        reflector: [0.74, 0.46, 0.05, 0.012],
        diffuser: 0.43
      },
      plates: [0.44, 0.76],
      chrome: false,
      rearWiper: true,
      interior: { seats: [-0.34, -1.18] }
    }),

    // Barcelona's: a family liftback, its roof running down to a high, short tail
    liftback: cab(sedan, {
      edge: [[2.08, 0.82], [1.55, 0.88], [0.82, 0.955], [0.3, 0.975], [-0.4, 0.995], [-1.2, 1.015], [-1.75, 1.03], [-2.14, 1.02]],
      tail: { halfWidth: [0.26, 0.76, 2.8], edge: [0.07, 0.99, 3], crown: [0.07, 0.006, 2], sill: [0.16, 0.36, 2], shoulder: [0.2, 0.74, 2.6] },
      cabin: { ...sedan.cabin, roofFront: 0.02, roofRear: -1.1, deck: -2.04, roofY: [[0.02, 1.43], [-0.5, 1.465], [-1.1, 1.43]], glassEnd: -1.6 },
      front: {
        ...sedan.front,
        lamp: { inner: [0.43, 0.65, 0.775], outer: [0.98, 0.67, 0.79], round: 0.012, drl: 'l', projectors: [0.32, 0.62] },
        grille: { outline: [[0, 0.6], [0.34, 0.6], [0.41, 0.775], [0, 0.79]], round: 0.02, mesh: 'bars', frame: 0.016 }
      },
      rear: { ...sedan.rear, lamp: { inner: [0.5, 0.77, 0.91], outer: [1.0, 0.77, 0.91], round: 0.016, led: 'c' }, lid: [0.62, 0.6], emblem: [0.9, 0.045, 0.034] },
      plates: [0.46, 0.7]
    }),

    // Paris's: a long, low executive saloon with narrow lamps
    saloon: cab(sedan, {
      zFront: 2.36,
      zRear: -2.46,
      wheelZ: 1.44,
      halfWidth: [[2.36, 0.9], [1.44, 0.925], [0, 0.932], [-1.44, 0.93], [-2.46, 0.91]],
      sill: [[2.36, 0.255], [1.2, 0.235], [-1.2, 0.235], [-2.46, 0.28]],
      shoulder: [[2.36, 0.68], [1.75, 0.76], [1.4, 0.775], [0, 0.785], [-1.4, 0.8], [-2.46, 0.78]],
      edge: [[2.2, 0.825], [1.6, 0.885], [0.9, 0.94], [0.3, 0.955], [-0.4, 0.97], [-1.2, 0.99], [-1.7, 1.0], [-2.1, 0.985], [-2.3, 0.965]],
      cabin: { ...sedan.cabin, cowl: 0.92, roofFront: -0.02, roofRear: -1.16, deck: -2.02, roofY: [[-0.02, 1.4], [-0.55, 1.44], [-1.16, 1.395]], glassEnd: -1.66 },
      doors: [0.86, -0.36, -1.04],
      handles: [-0.2, -0.9],
      front: {
        lamp: { inner: [0.47, 0.7, 0.765], outer: [1.0, 0.715, 0.785], round: 0.012, drl: 'clamp', projectors: [0.3, 0.6] },
        hood: 0.8,
        grille: { outline: [[0, 0.5], [0.42, 0.5], [0.46, 0.62], [0.4, 0.76], [0, 0.76]], round: 0.03, mesh: 'honeycomb', frame: 0.014 },
        intake: { outline: [[0, 0.33], [0.5, 0.33], [0.54, 0.42], [0, 0.42]], round: 0.03 }
      },
      rear: { ...sedan.rear, lamp: { inner: [0.36, 0.83, 0.905], outer: [1.02, 0.825, 0.91], round: 0.014, led: 'c' }, emblem: [0.77, 0.045, 0.03] },
      plates: [0.42, 0.64]
    })
  };
}
