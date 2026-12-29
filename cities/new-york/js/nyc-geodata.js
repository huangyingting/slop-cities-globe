// Dynamically streamed from mrdoob/slop-newyork at runtime (never bundled into static output)
const loadRemote = new Function('u', 'return import(u)');
const mod = await loadRemote('https://mrdoob.github.io/slop-newyork/js/nyc-geodata.js');
export const GEO = mod.GEO;
