import { dayOf } from '../../open-city/lighting.js';

// The sun over Shanghai (31.2° N) in October, through a little of the delta's haze
export const TIME_PRESETS = dayOf(
  { golden: [10, 252], midday: [48, 178], twilight: [-5, 260], midnight: [-48, 345] }, [[12, 92], [48, 160]],
  {
    golden: { fogDensity: 0.00021, mieCoefficient: 0.032 },
    midday: { fogDensity: 0.00016, mieCoefficient: 0.024 },
    twilight: { fogDensity: 0.00026, skyHorizon: 0xc4727c, interiorGlow: 1.4 },
    midnight: { interiorGlow: 1.65, glowHorizon: 0x5c4a56, glowZenith: 0x1c1824 }
  }
);
