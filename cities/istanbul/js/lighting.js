import { dayOf } from '../../open-city/lighting.js';

// The sun over Istanbul (41° N) in late September, going down behind the old city
export const TIME_PRESETS = dayOf(
  { golden: [9, 261], midday: [48, 182], twilight: [-5, 271], midnight: [-49, 350] }, [[12, 95], [44, 165]],
  {
    golden: { fogDensity: 0.00015, mieCoefficient: 0.026, lightColor: 0xffb878 },
    midday: { fogDensity: 0.00011, mieCoefficient: 0.017 },
    twilight: { fogDensity: 0.00022, skyHorizon: 0xcc7358 },
    midnight: { glowHorizon: 0x58462f }
  }
);
