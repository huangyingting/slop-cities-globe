import * as THREE from 'three/webgpu';

// Small geometries stay: some of them are kept from city to city, and uploaded again in the next one
const SMALL = 65536; // bytes

/**
 * Lets go of the geometry that never changes once the GPU has its copy: hundreds of megabytes in a city, of which a phone's
 * browser doesn't have many. The arrays are swapped for empty ones of their type, which the renderer still asks for.
 * `inUse`: attributes of geometries that something still reads (the relief of the facades nearby).
 */
export function releaseUploadedArrays(renderer, roots, inUse = []) {
  let bytes = 0;
  const release = (attribute) => {
    if (!(attribute?.array?.byteLength > SMALL) || attribute.isInterleavedBufferAttribute || attribute.isInstancedBufferAttribute || attribute.isStorageBufferAttribute) return;
    if (attribute.usage !== THREE.StaticDrawUsage || attribute.version > 1 || attribute.userData?.keep) return;
    if (!renderer.backend.has(attribute) || !renderer.backend.get(attribute).buffer) return;
    bytes += attribute.array.byteLength;
    attribute.array = new attribute.array.constructor(0);
  };
  for (const root of roots) {
    root.traverse(({ geometry }) => {
      if (!geometry?.attributes || inUse.some((name) => geometry.attributes[name])) return;
      // (three.js works this out from the arrays when it first needs it)
      if (!geometry.boundingSphere) return;
      release(geometry.index);
      for (const attribute of Object.values(geometry.attributes)) release(attribute);
    });
  }
  return bytes;
}
