import { dayOf } from '../../open-city/lighting.js';

// The sun over Rio (23° S) in April: at noon it stands in the north, in the evening behind the Corcovado
export const TIME_PRESETS = dayOf(
  { golden: [13, 286], midday: [57, 8], twilight: [-5, 277], midnight: [-52, 190] }, [[14, 85], [55, 20]],
  {
    golden: { fogDensity: 0.00014, mieCoefficient: 0.026 },
    midday: { fogDensity: 0.00011, mieCoefficient: 0.016, skyTop: 0x1f63b4 },
    twilight: { fogDensity: 0.0002, skyHorizon: 0xd0705a },
    midnight: { glowHorizon: 0x54483a }
  }
);
