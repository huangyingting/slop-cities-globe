import type * as ThreeNS from 'three';
import type { OrbitControls as OrbitControlsT } from 'three/examples/jsm/controls/OrbitControls.js';

export const THREE_VERSION = '0.170.0';
const CDN = `https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}`;
export const TEXTURE_CDN = 'https://cdn.jsdelivr.net/npm/three-globe@2.31.0/example/img';

export type ThreeLib = {
  THREE: typeof ThreeNS;
  OrbitControls: typeof OrbitControlsT;
};

let cached: Promise<ThreeLib> | undefined;

/** three.js and its addons are downloaded at runtime from a CDN, not bundled. */
export function loadThree(): Promise<ThreeLib> {
  cached ??= (async () => {
    const importer = (u: string) => import(/* webpackIgnore: true */ u);
    const THREE = await importer(`${CDN}/build/three.module.js`);
    // The addon imports bare "three"; map it through an import map-free shim by fetching and rewriting.
    const src = await (await fetch(`${CDN}/examples/jsm/controls/OrbitControls.js`)).text();
    const threeUrl = URL.createObjectURL(
      new Blob([`export * from '${CDN}/build/three.module.js';`], { type: 'text/javascript' }),
    );
    const patched = src.replace(/from\s+['"]three['"]/g, `from '${threeUrl}'`);
    const blobUrl = URL.createObjectURL(new Blob([patched], { type: 'text/javascript' }));
    const { OrbitControls } = await importer(blobUrl);
    return { THREE, OrbitControls } as ThreeLib;
  })();
  cached.catch(() => (cached = undefined));
  return cached;
}
