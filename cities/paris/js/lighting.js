import { dayOf } from '../../open-city/lighting.js';

// The sun over Paris (48.9° N) in June, setting beyond the Arc de Triomphe
export const TIME_PRESETS = dayOf(
  { golden: [10, 294], midday: [63, 180], twilight: [-5, 311], midnight: [-17, 352] }, [[8, 128], [22, 172]],
  {
    golden: { lightColor: 0xffc48c, skyHorizon: 0xf2d6b6 },
    midday: { hemiGround: 0xb8a488 },
    twilight: { skyHorizon: 0xc4767a, glowHorizon: 0x3a3a62 },
    midnight: { glowHorizon: 0x5a4a36 }
  }
);
