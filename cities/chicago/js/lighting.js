import { dayOf } from '../../open-city/lighting.js';

// The sun over Chicago (41.9° N) in late September, setting at the end of its east-west streets
export const TIME_PRESETS = dayOf(
  { golden: [9, 262], midday: [46, 182], twilight: [-5, 272], midnight: [-48, 350] }, [[12, 96], [44, 165]],
  {
    golden: { fogDensity: 0.00013, mieCoefficient: 0.022 },
    midday: { fogDensity: 0.0001, mieCoefficient: 0.015 },
    twilight: { fogDensity: 0.00019, skyHorizon: 0xc4705c, interiorGlow: 1.35 },
    midnight: { interiorGlow: 1.6, glowHorizon: 0x5a4636 }
  }
);
