// The city being built or played, for the modules in engine/city/ that every city shares. Its configuration
// (cities/<id>/js/city-config.js) is switched in with activateCity() before a world is built, and read through these
// live bindings: read them inside functions, never while a module loads.

import { activateTerrain } from '../shared/terrain.js';

export let GEO; // roadGraph: { nodes, links, names, classes }
export let CITY; // { id, open: built from OpenStreetMap, driveSide, vehicles }
export let ISLAND_BOUNDS;
export let getIslandBoundsAtZ;
export let onGround; // (x, z) => land or a playable bridge deck
export let BLOCKS;
export let blockAt;
export let ALL_AVENUES;
export let ALL_STREETS;
export let signalPhase;
export let walkSignal;
export let isTypingInField;
export let CENTRAL_PARK_BOUNDS;
export let NJ_SHORELINE_POLYGON;
export let LONG_ISLAND_POLYGONS;
export let streetZ;
export let raisedGroundAt; // (x, z) => the height of a raised lawn or terrace there, or null
export let PLAYER_START; // { x, z }
export let CAMERA_PRESETS; // { id, name, category: 'follow' | 'scenic', fov, place?(elapsed, position, lookAt) }

// (one assignment each: Turbopack takes bindings only assigned by destructuring for constants)
export function activateCity(config) {
  GEO = config.GEO;
  CITY = config.CITY;
  ISLAND_BOUNDS = config.ISLAND_BOUNDS;
  getIslandBoundsAtZ = config.getIslandBoundsAtZ;
  onGround = config.onGround;
  BLOCKS = config.BLOCKS;
  blockAt = config.blockAt;
  ALL_AVENUES = config.ALL_AVENUES;
  ALL_STREETS = config.ALL_STREETS;
  signalPhase = config.signalPhase;
  walkSignal = config.walkSignal;
  isTypingInField = config.isTypingInField;
  CENTRAL_PARK_BOUNDS = config.CENTRAL_PARK_BOUNDS;
  NJ_SHORELINE_POLYGON = config.NJ_SHORELINE_POLYGON;
  LONG_ISLAND_POLYGONS = config.LONG_ISLAND_POLYGONS;
  streetZ = config.streetZ;
  raisedGroundAt = config.raisedGroundAt;
  PLAYER_START = config.PLAYER_START;
  CAMERA_PRESETS = config.CAMERA_PRESETS;
  activateTerrain(config.terrain ?? null);
}
