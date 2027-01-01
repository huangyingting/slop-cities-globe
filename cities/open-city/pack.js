import { activateCity } from '../../engine/city/active-city.js';
import { canyonSkyAONode, cityUniforms } from '../../engine/city/tsl-materials.js';
import { createTrafficSystem, createHighwayTraffic } from '../../engine/city/traffic.js';
import { buildRoadPaint } from '../../engine/city/road-paint.js';
import { ThirdPersonControllerManager } from '../../engine/city/controllers.js';
import { CameraSystem } from '../../engine/city/cameras.js';
import { CityMapSystem } from '../../engine/city/city-map.js';
import { createOpenCityConfig } from './config.js';
import { buildGround } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildStreet } from './street.js';
import { buildSurroundings } from './surroundings.js';
import { createBoats } from './boats.js';
import { buildTracks } from './tracks.js';
import { buildRailways, trackFootprints } from './railways.js';
import { drapeGroup } from '../../engine/shared/terrain.js';

/**
 * A playable city from its OpenStreetMap geodata. `buildLandmarks(scene, config)` returns { colliders, footprints,
 * lots (rings), update(elapsed) }; `looks`: { palettes, street, outline } for its walls, streets and
 * surroundings; `boats`: those on its water (boats.js); `tracks`: its street railways (tracks.js);
 * `trains`: those on its railways (railways.js); `crowds`: where people gather, [[latitude, longitude, reach (m), how many times as many], ...];
 * `lanes(config)`: lanes of traffic on modelled bridges, [{ pts (y over the ground), speed }].
 */
export function createOpenCity({ geodata, vehicles, shops, cameras, lighting, looks, boats = [], tracks, trains, crowds, lanes, buildLandmarks, flight, scooters = false }) {
  const config = createOpenCityConfig(geodata, { vehicles, shops, cameras, tracks, crowds, scooters });
  const { CITY, places } = config;
  const [first] = places;
  const spawn = { x: first.arrival.x, z: first.arrival.z, heading: first.arrival.heading, curb: CITY.driveSide === 'left' ? -1 : 1 };
  if (flight) {
    const { x, z } = config.project(...flight.from), target = config.project(...flight.toward);
    spawn.helicopter = { x, z, y: flight.altitude, heading: Math.atan2(target.x - x, target.z - z) };
  }
  let landmarks;

  class CityMap extends CityMapSystem {
    constructor(options) {
      const [a, b] = [looks.outline.coasts, config.land];
      super({
        ...options,
        allBlocks: [...options.allBlocks, { footprints: landmarks.footprints }],
        geography: {
          roads: config.roads,
          blocks: config.BLOCKS,
          landmarks: places.map((p) => ({ id: p.id, name: p.name, short: p.name, x: p.x, z: p.z })),
          bounds: config.ISLAND_BOUNDS,
          getBoundsAtZ: config.getIslandBoundsAtZ,
          sea: config.extent,
          city: b.flatMap((l) => [l.outer, ...l.holes]),
          surroundings: a.map((ring) => ring.map(([lat, lon]) => config.project(lat, lon))),
          parks: geodata.parks,
          landmarkLots: landmarks.footprints.map((f) => f.pts),
          areaLabels: [
            ...geodata.labels.map((l) => [l.name.toUpperCase(), l.x, l.z, l.kind]),
            ...geodata.districts.map((d) => [d.name.toUpperCase(), d.x, d.z, 2])
          ],
          firstWaypoint: { x: places[1].x, z: places[1].z, name: places[1].name },
          getLocationLabel: config.getLocationLabel,
          isTypingInField: config.isTypingInField
        }
      });
    }
  }

  return {
    id: CITY.id,
    activate: () => activateCity(config),
    modes: [
      { id: 'person', label: 'Walk' },
      { id: 'car', label: 'Drive' },
      { id: 'cyclist', label: 'Cycle' },
      ...(scooters ? [{ id: 'scooter', label: 'Scoot' }] : []),
      { id: 'helicopter', label: 'Fly' }
    ],
    cameras: config.CAMERA_PRESETS,
    teleports: places.map((p) => ({ id: p.id, name: p.name, x: p.arrival.x, z: p.arrival.z, heading: p.arrival.heading })),
    getLocationLabel: config.getLocationLabel,
    spawn,
    context: { signalPhase: config.signalPhase, walkSignal: config.walkSignal, isTypingInField: config.isTypingInField },
    lighting,
    cityUniforms,
    distantVisibility: canyonSkyAONode,
    staticGroups: ['CityGrid', 'CityBlocks', 'StreetDetails', 'Landmarks', 'Boroughs', 'RoadMarkings', 'Tracks', 'Railways'],
    build: {
      cityGrid: (scene, street) => {
        const ground = buildGround(scene, config, looks.outline, street);
        return { ...ground, highwayLanes: [...ground.highwayLanes, ...(lanes?.(config) ?? [])], footprints: [...ground.footprints, ...trackFootprints(config)] };
      },
      surroundings: (scene) => buildSurroundings(scene, config, looks.outline),
      landmarks: (scene) => {
        const built = buildLandmarks(scene, config), sail = createBoats(scene, config, boats);
        const railways = geodata.rails && trains ? buildRailways(scene, config, trains) : null;
        landmarks = {
          ...built, colliders: [...built.colliders, ...(railways?.colliders ?? [])],
          update: (elapsed) => { built.update?.(elapsed); sail(elapsed); railways?.update(elapsed); }
        };
        return landmarks;
      },
      cityBlocks: (scene, colliders) => buildBuildings(scene, config, colliders, looks),
      streetDetails: (scene, colliders, renderer) => buildStreet(scene, renderer, config, colliders, looks.street),
      traffic: createTrafficSystem,
      highwayTraffic: createHighwayTraffic,
      roadPaint: (scene, ...rest) => {
        buildRoadPaint(scene, ...rest);
        drapeGroup(scene.getObjectByName('RoadMarkings'));
        if (CITY.tracks) drapeGroup(buildTracks(scene, CITY.tracks));
      },
      Controllers: ThirdPersonControllerManager,
      Cameras: CameraSystem,
      CityMap
    }
  };
}
