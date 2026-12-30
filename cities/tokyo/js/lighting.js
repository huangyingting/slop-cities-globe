import { dayOf } from '../../open-city/lighting.js';

// The sun over Tokyo (35.7° N) in late October, when the air is clear enough to see Mount Fuji
export const TIME_PRESETS = dayOf(
  { golden: [9, 247], midday: [42, 176], twilight: [-5, 256], midnight: [-45, 340] }, [[12, 90], [46, 165]],
  {
    golden: { fogDensity: 0.00014, mieCoefficient: 0.024 },
    midday: { fogDensity: 0.00011, mieCoefficient: 0.017 },
    twilight: { fogDensity: 0.0002, skyHorizon: 0xc0707a, interiorGlow: 1.4 },
    midnight: { interiorGlow: 1.65, glowHorizon: 0x54485c, glowZenith: 0x1a1826 }
  }
);
