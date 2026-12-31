// The graphics presets. All of them draw the same city: they differ in the resolution before FSR 1 upscales it and in
// which screen-space effects run, and in how much stands out of the walls nearby (`relief`, facade-relief.js).
// `renderScale` is in pixels per CSS pixel.
import { PHONE } from './device.js';

// (a phone has one of its own, and no choice: see device.js)
export const GRAPHICS_PRESETS = PHONE ? {
  phone: {
    id: 'phone', label: 'Phone', hint: 'Made for small GPUs',
    renderScale: 0.8, upscaler: 'fsr1', shadowTile: 512, relief: 0,
    ssr: false, gtao: false, godrays: false, bloom: true, dof: false, lensflare: false, chromatic: false,
  },
} : {
  eco: {
    id: 'eco', label: 'Eco', hint: 'Integrated GPUs',
    renderScale: 0.55, upscaler: 'fsr1', shadowTile: 1024, relief: 0.15,
    ssr: false, gtao: false, godrays: false, bloom: true, dof: false, lensflare: false, chromatic: false,
  },
  balanced: {
    id: 'balanced', label: 'Balanced', hint: 'Recent laptops',
    renderScale: 0.7, upscaler: 'fsr1', shadowTile: 2048, relief: 0.6,
    ssr: true, gtao: true, godrays: false, bloom: true, dof: false, lensflare: false, chromatic: false,
  },
  high: {
    id: 'high', label: 'High', hint: 'Dedicated GPUs',
    renderScale: 1.0, upscaler: 'fsr1', shadowTile: 2048, relief: 1,
    ssr: true, gtao: true, godrays: true, bloom: true, dof: false, lensflare: false, chromatic: false,
  },
  ultra: {
    id: 'ultra', label: 'Ultra', hint: 'Everything on',
    renderScale: 1.5, upscaler: 'fsr1', shadowTile: 3072, relief: 1,
    ssr: true, gtao: true, godrays: true, bloom: true, dof: true, lensflare: true, chromatic: true,
  },
};

const STORAGE_KEY = 'slop-cities:graphics';
const COMPOSED = ['upscaler', 'ssr', 'gtao', 'godrays', 'bloom', 'dof', 'lensflare', 'chromatic'];
const WEATHER = { exposureOffset: 0, wetness: 0, rain: 0, clouds: 0, fog: 0, snow: 0, snowfall: 0, wind: 0, storm: 0, dust: 0, rainbow: 0 };
const LIGHT = ['wetness', 'rain', 'clouds', 'fog', 'snow', 'dust', 'rainbow'];

function defaultPreset() {
  if (PHONE) return 'phone';
  const mobile = matchMedia('(pointer: coarse)').matches;
  return mobile || (navigator.hardwareConcurrency || 4) <= 4 ? 'eco' : 'balanced';
}

export function loadGraphicsSettings() {
  let id = null;
  try { id = localStorage.getItem(STORAGE_KEY); } catch { /* Storage is optional. */ }
  return { ...(GRAPHICS_PRESETS[id] || GRAPHICS_PRESETS[defaultPreset()]), ...WEATHER };
}

/** Changes `settings` in place, which the render pipeline reads, and brings the passes up to date with them */
export function applyGraphics(patch, { settings, rendering, lightingSystem }) {
  const changed = Object.keys(patch).filter((key) => settings[key] !== patch[key]);
  Object.assign(settings, patch);
  if (patch.id) {
    try { localStorage.setItem(STORAGE_KEY, patch.id); } catch { /* Storage is optional. */ }
  }
  if (changed.some((key) => COMPOSED.includes(key))) rendering.compose();
  else if (changed.includes('renderScale')) rendering.updateResolution();
  if (changed.includes('shadowTile')) setShadowTile(lightingSystem, settings.shadowTile);
  if (changed.includes('exposureOffset')) rendering.colorGrade.trim.value = 2 ** settings.exposureOffset;
  if (changed.some((key) => LIGHT.includes(key))) lightingSystem.setWeather(settings);
}

export function setShadowTile({ sunLight }, tile) {
  sunLight.shadow.mapSize.set(tile, tile);
  sunLight.shadow.map?.dispose();
  sunLight.shadow.map = null;
}
