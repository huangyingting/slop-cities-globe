import * as THREE from 'three/webgpu';
import { WALL_KINDS } from './tsl-materials.js';
import { polygonContains } from '../shared/building-collision.js';
import { groundAt } from '../shared/terrain.js';
import { shopsAlong, shopAt } from './building-details.js';

function partyWallHeight(record, a, b, neighbours) {
  const dx = b.x - a.x, dz = b.y - a.y, length = Math.hypot(dx, dz);
  let height = 0;
  // Sample along the wall so a single touching corner does not blank the entire facade.
  for (const t of [0.15, 0.5, 0.85]) {
    const x = a.x + dx * t - dz / length, z = a.y + dz * t + dx / length;
    let roof = 0;
    for (const n of neighbours) {
      if (n.polygons === record.polygons || n.height <= 0 ||
        x < n.x0 || x > n.x1 || z < n.z0 || z > n.z1) continue;
      if (n.polygons.some(p => polygonContains(p, x, z))) roof = Math.max(roof, n.height + (n.lift ?? 0) - (record.lift ?? 0));
    }
    if (!roof) return 0;
    height = Math.max(height, roof);
  }
  return height;
}

// One merged facade/roof mesh per facade material (`buckets`: { material, records, getNeighbours, groundFloor }) and
// 1 km cell. Explicit wall coordinates keep window bays metre-sized on any angle. With a `storefrontMaterial`, the
// ground floor of every shop wall (up to its bucket's `groundFloor` height) goes into one storefront mesh per cell
// instead, a quad per shop, so the facade shaders never run the shop fronts. Records list their `awnings`
// (building-details.js): the shops under them leave their names to the awnings. A record's `paint` ([r, g, b, finish])
// colours its walls where the material is painted, and one with a `base` hangs over the ground (m, its underside).
function createBuildingFootprints(buckets, storefrontMaterial = null) {
  const group = new THREE.Group();
  group.name = 'SurveyedBuildings';
  const pipelines = new Map();
  const addChunk = (name, material, attributes, indices) => {
    const geometry = new THREE.BufferGeometry();
    for (const [key, [array, size]] of Object.entries(attributes)) {
      geometry.setAttribute(key, new THREE.Float32BufferAttribute(array, size));
    }
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    // Most cells are too small for scene-culling.js to pick them as big casters on its own: opt in to its stand-ins.
    mesh.userData.shadowStandIn = true;
    if (pipelines.has(material)) mesh.userData.sharesPipelineWith = pipelines.get(material);
    else pipelines.set(material, mesh);
    group.add(mesh);
    return mesh;
  };
  const cellKey = record => Math.floor(record.cx / 1000) + ',' + Math.floor(record.cz / 1000);
  const shopCells = new Map();
  const lights = group.userData.shopLights = []; // x, z of every shop that stays lit at night

  for (const { material, records, getNeighbours, groundFloor = Infinity } of buckets) {
    const cells = new Map();
    records.forEach((record, index) => {
      if (!(record.height > 0)) return;
      const key = cellKey(record);
      let cell = cells.get(key);
      if (!cell) cells.set(key, (cell = { positions: [], normals: [], indices: [], boxes: [], walls: [], paints: [] }));
      const height = record.height, top = height + 0.22, foot = (record.base ?? 0) + 0.22;
      const paint = record.paint ?? [1, 1, 1, 0];
      const lift = record.lift ?? 0; // the height of the ground that it stands on
      const seed = Math.floor(record.seed ?? index * 29) % 1000 + 0.1 + 0.8 * (record.tone ?? 0.5);
      const neighbours = getNeighbours && height <= 60 ? getNeighbours(record) : [];
      const awningShops = new Set((record.awnings ?? []).map(a => a.shop));

      for (const polygon of record.polygons) {
        const rings = [polygon.outer, ...(polygon.holes || [])].map((ring, i) => {
          const points = ring.map(p => new THREE.Vector2(p.x, p.z));
          if (points.length > 1 && points[0].equals(points[points.length - 1])) points.pop();
          // Clockwise outer walls face away from the building; courtyard walls face into their holes.
          if (THREE.ShapeUtils.isClockWise(points) !== (i === 0)) points.reverse();
          return points;
        });
        if (rings[0].length < 3) continue;
        rings.forEach((ring, i) => {
          for (let j = 0; j < ring.length; j++) {
            const a = ring[j], b = ring[(j + 1) % ring.length];
            const dx = b.x - a.x, dz = b.y - a.y, width = Math.hypot(dx, dz);
            if (width === 0) continue;
            const nx = -dz / width, nz = dx / width;
            const offset = cell.positions.length / 3;
            const adjacentHeight = !i && neighbours.length ? partyWallHeight(record, a, b, neighbours) : 0;
            const kind = i ? WALL_KINDS.rear : adjacentHeight ? WALL_KINDS.lotLine
              : record.storefronts && !record.base ? WALL_KINDS.shop : WALL_KINDS.front;
            const exposedHeight = adjacentHeight ? Math.max(0, top - adjacentHeight) : height;
            // Match the positive-world-axis tangent used by the shared interior-map view ray.
            const reverse = (Math.abs(dz) >= Math.abs(dx) ? dz : dx) < 0;
            const shopFront = storefrontMaterial && kind === WALL_KINDS.shop && top > groundFloor;
            // On a slope a wall goes on down to the ground; under a shop, one of its own does
            const low = record.low < Infinity ? Math.min(groundAt(a.x, a.y), groundAt(b.x, b.y), groundAt((a.x + b.x) / 2, (a.y + b.y) / 2)) - lift - 0.3 : foot;
            const sunk = low < foot - 0.32;
            const bottom = shopFront ? groundFloor : sunk ? low : foot;
            cell.positions.push(a.x, bottom + lift, a.y, b.x, bottom + lift, b.y, a.x, top + lift, a.y, b.x, top + lift, b.y);
            for (let k = 0; k < 4; k++) {
              cell.normals.push(nx, 0, nz);
              // Footprint walls use the box's unused depth for the exposed height above adjoining roofs.
              cell.boxes.push(width, height, exposedHeight, seed);
              cell.paints.push(...paint);
              cell.walls.push(reverse ? 1 - k % 2 : k % 2, k < 2 ? top - bottom : 0, kind, lift);
            }
            cell.indices.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3);
            if (shopFront && sunk) {
              const under = cell.positions.length / 3, down = low + lift;
              cell.positions.push(a.x, down, a.y, b.x, down, b.y, a.x, foot + lift, a.y, b.x, foot + lift, b.y);
              for (let k = 0; k < 4; k++) {
                cell.normals.push(nx, 0, nz);
                cell.boxes.push(width, height, height, seed);
                cell.paints.push(...paint);
                cell.walls.push(reverse ? 1 - k % 2 : k % 2, top - foot + (k < 2 ? foot - low : 0), WALL_KINDS.lotLine, lift);
              }
              cell.indices.push(under, under + 1, under + 2, under + 2, under + 1, under + 3);
            }
            if (shopFront) {
              let shop = shopCells.get(key);
              if (!shop) shopCells.set(key, (shop = { positions: [], normals: [], indices: [], walls: [], shops: [] }));
              // One quad per shop, from a to b: left to right seen from the street
              const units = shopsAlong(width), shopWidth = width / units;
              for (let u = 0; u < units; u++) {
                const x0 = a.x + dx * u / units, z0 = a.y + dz * u / units;
                const x1 = a.x + dx * (u + 1) / units, z1 = a.y + dz * (u + 1) / units;
                const { shop: id, seed: shopSeed, namePick, lit } = shopAt((x0 + x1) / 2, (z0 + z1) / 2);
                if (lit) lights.push((x0 + x1) / 2, (z0 + z1) / 2);
                const o = shop.positions.length / 3;
                shop.positions.push(x0, 0.22 + lift, z0, x1, 0.22 + lift, z1, x0, bottom + lift, z0, x1, bottom + lift, z1);
                for (let k = 0; k < 4; k++) {
                  shop.normals.push(nx, 0, nz);
                  // Metres from the shop's left end, its width and the top of its front; who keeps it
                  shop.walls.push(k % 2 ? shopWidth : 0, shopWidth, bottom, lift);
                  shop.shops.push(shopSeed, namePick, lit ? 1 : 0, awningShops.has(id) ? 1 : 0);
                }
                shop.indices.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
              }
            }
          }
        });
        const triangles = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
        const points = rings.flat(), offset = cell.positions.length / 3;
        for (const p of points) {
          cell.positions.push(p.x, top + lift, p.y);
          cell.normals.push(0, 1, 0);
          cell.boxes.push(1, height, height, seed);
          cell.paints.push(...paint);
          cell.walls.push(0, 0, WALL_KINDS.front, lift);
        }
        for (const [a, b, c] of triangles) cell.indices.push(offset + a, offset + c, offset + b);
        if (record.base) {
          const under = cell.positions.length / 3;
          for (const p of points) {
            cell.positions.push(p.x, foot + lift, p.y);
            cell.normals.push(0, -1, 0);
            cell.boxes.push(1, height, height, seed);
            cell.paints.push(...paint);
            cell.walls.push(0, 0, WALL_KINDS.lotLine, lift);
          }
          for (const [a, b, c] of triangles) cell.indices.push(under + a, under + b, under + c);
        }
      }
    });
    for (const cell of cells.values()) {
      if (!cell.indices.length) continue;
      addChunk('SurveyedBuildingChunk', material, { position: [cell.positions, 3], normal: [cell.normals, 3],
        box: [cell.boxes, 4], facadeWall: [cell.walls, 4], ...(material.userData.painted && { wallPaint: [cell.paints, 4] }) }, cell.indices);
    }
  }

  for (const shop of shopCells.values()) {
    const mesh = addChunk('SurveyedStorefrontChunk', storefrontMaterial, { position: [shop.positions, 3],
      normal: [shop.normals, 3], shopWall: [shop.walls, 4], shop: [shop.shops, 4] }, shop.indices);
    // Shop floors line every street at eye level: drawn before the rest, they hide the walls behind them early
    mesh.renderOrder = -1;
  }
  return group;
}

export { createBuildingFootprints };
