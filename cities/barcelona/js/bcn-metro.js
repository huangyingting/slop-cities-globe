// Dynamically streamed from biko8/slop-barcelona at runtime (never bundled into static output)
const loadRemote = new Function('u', 'return import(u)');
const mod = await loadRemote('https://biko8.github.io/slop-barcelona/js/bcn-metro.js');
export const METRO_BUILDINGS = mod.METRO_BUILDINGS;
