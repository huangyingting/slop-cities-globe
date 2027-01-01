import { FOLLOW_CAMERAS } from '../../engine/city/cameras.js';
import { createOpenCity } from './pack.js';
import { fleet, streets, finishes, suburbs } from './pacific.js';
import { dayOf } from './lighting.js';
import { scenic, orbit } from './scenic.js';
import { coffeeCart, curbRailing, marketStall, sharedBikes, vendingMachines } from './furniture.js';

function neighbourhood(geo, street) {
  const look = streets(...street), city = geo.city;
  const mainland = ['guangzhou', 'wuhan', 'xining'].includes(city);
  const market = city === 'bangkok' || city === 'macau';
  if (mainland) look.furniture.push({ geometry: sharedBikes, share: 0.11, half: 1.2, height: 1.1 });
  if (city === 'seoul') look.furniture.push({ geometry: vendingMachines, share: 0.045, half: 1.4, height: 1.9 });
  look.furniture.push(
    { geometry: coffeeCart, share: 0.012, half: 0.9, height: 2.8, styles: { offices: 0.05, neon: 0.055 } },
    { geometry: marketStall, share: market ? 0.04 : 0.01, half: 1.1, height: 2.4, styles: { shophouses: 0.12, brick: 0.06, 'glass-towers': 0 } },
    { geometry: curbRailing, share: city === 'macau' ? 0.19 : 0.08, half: 0.2, height: 1.05 }
  );
  look.parkTrees.density = city === 'xining' ? 0.54 : 0.68;
  if (geo.terrain) look.hillTrees = { density: city === 'xining' ? 0.22 : 0.68, species: street[1] };
  return look;
}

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
  const signs = shops.map((name) => Array.isArray(name) ? name : [name, name]);
  const neon = shopLights(signs, ['offices', 'brick', 'shophouses', 'neon', 'glass-towers'], '"Noto Sans SC", "Microsoft YaHei", sans-serif');
  return createOpenCity({
    geodata, buildLandmarks, vehicles, cameras, ...options,
    shops: signs,
    flight: { from: flight.slice(0, 2), altitude: flight[2], toward: [lat, lon] },
    lighting: dayOf(sun, [[12, 92], [sun.midday[0] - 8, 160]], atmosphere),
    looks: {
      palettes: { ...finishes, neon, brickShare: 0.2, airConditioners: 0.28, pitchedShare: 0.15, ...palettes },
      street: neighbourhood(geodata, street), outline: { ...suburbs, clusters: [], ...outline }
    }
  });
}

export function shopLights(shops, styles, font) {
  return {
    styles, font, high: 12, reach: 1,
    tall: shops.slice(0, 12).map(([name], i) => [name, ['#ad2226', '#163664', '#154738'][i % 3], ['#ffe159', '#ff85e0', '#e8ffff'][i % 3]]),
    wide: shops.slice(-6).map(([name, en], i) => [name, name === en ? '' : en, i % 2 ? '#862439' : '#142949', i % 2 ? '#ffe780' : '#63eaff'])
  };
}
