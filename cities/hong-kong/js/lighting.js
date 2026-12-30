import { dayOf } from '../../open-city/lighting.js';

// The sun over Hong Kong (22.3° N) in October, through the warm haze over the harbour
export const TIME_PRESETS = dayOf(
  { golden: [11, 258], midday: [60, 183], twilight: [-5, 266], midnight: [-40, 340] }, [[10, 92], [48, 160]],
  {
    golden: { fogDensity: 0.00024, mieCoefficient: 0.034, hemiGround: 0xb58a66 },
    midday: { fogDensity: 0.0002, mieCoefficient: 0.026, skyHorizon: 0xd2e0ea },
    twilight: { fogDensity: 0.0003, skyHorizon: 0xc06a78, interiorGlow: 1.35 },
    midnight: { interiorGlow: 1.6, glowHorizon: 0x5c4a50, glowZenith: 0x1b1a24 }
  }
);
