import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from './pack.js';
import { fleet, streets, finishes, suburbs } from './pacific.js';
import { dayOf } from './lighting.js';
import { scenic, orbit } from './scenic.js';

// The first view looks at the flight destination. Start the helicopter off the camera axis.
export function cityCentre({ geodata, buildLandmarks, taxi, shops, sun, atmosphere, palettes, street, outline, views, drone, flight, ...options }) {
  const [lat, lon, look] = views[0].to;
  const cameras = (project) => [
    ...FOLLOW_CAMERAS,
    ...views.map((view) => scenic(project, view)),
    orbit(project, { id: 'drone', name: 'Auto drone', fov: 52, around: [lat, lon], look, ...drone })
  ];
  const vehicles = fleet(taxi);
  if (taxi.roof) vehicles.taxi.roof = taxi.roof;
  if (taxi.paints) vehicles.taxi.paints = taxi.paints;
  if (taxi.doorInk) vehicles.playerTaxi.door.ink = taxi.doorInk;
  return createOpenCity({
    geodata, buildLandmarks, vehicles, cameras, ...options,
    shops: shops.map((name) => Array.isArray(name) ? name : [name, name]),
    flight: { from: flight.slice(0, 2), altitude: flight[2], toward: [lat, lon] },
    lighting: dayOf(sun, [[12, 92], [sun.midday[0] - 8, 160]], atmosphere),
    looks: {
      palettes: { ...finishes, brickShare: 0.2, airConditioners: 0.28, pitchedShare: 0.15, ...palettes },
      street: streets(...street), outline: { ...suburbs, clusters: [], ...outline }
    }
  });
}

export function shopLights(shops, styles, font) {
  return {
    styles, font, high: 12, reach: 1,
    tall: shops.slice(0, 12).map(([name], i) => [name, ['#ad2226', '#163664', '#154738'][i % 3], ['#ffe159', '#ff85e0', '#e8ffff'][i % 3]]),
    wide: shops.slice(-6).map(([name, en], i) => [name, en, i % 2 ? '#862439' : '#142949', i % 2 ? '#ffe780' : '#63eaff'])
  };
}
