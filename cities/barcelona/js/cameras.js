import { FOLLOW_CAMERAS } from '../../../engine/city/cameras.js';
import { CITY_LANDMARKS } from './city-config.js';

// Barcelona's fixed-location and aerial cameras, after the ones that follow the player

const SITE = Object.fromEntries(CITY_LANDMARKS.map((l) => [l.id, l]));

export const CAMERA_PRESETS = [
  ...FOLLOW_CAMERAS,
  {
    id: 'sagrada', name: 'Sagrada Família', category: 'scenic', fov: 50,
    place(elapsed, position, lookAt) {
      // From Plaça de Gaudí's pond across Carrer de Marina, up the Nativity facade to the towers
      const sway = Math.sin(elapsed * 0.22) * 4.0;
      const sf = SITE.sagrada;
      position.set(sf.x + 175.0 + sway, 12.0, sf.z - 40.0);
      lookAt.set(sf.x, 85.0, sf.z + 4.0);
    }
  },
  {
    id: 'gracia', name: 'Passeig de Gràcia', category: 'scenic', fov: 48,
    place(elapsed, position, lookAt) {
      // Down Passeig de Gràcia from La Pedrera toward Casa Batlló & Plaça de Catalunya
      const sway = Math.sin(elapsed * 0.25) * 1.8;
      const pe = SITE.pedrera;
      position.set(pe.x - 60.0 + sway, 7.5, pe.z + 40.0);
      lookAt.set(SITE.batllo.x - 30.0, 22.0, SITE.batllo.z + 120.0);
    }
  },
  {
    id: 'rambla', name: 'La Rambla', category: 'scenic', fov: 56,
    place(elapsed, position, lookAt) {
      // Under the plane trees of La Rambla by the Liceu, looking down toward the port
      const sway = Math.sin(elapsed * 0.3) * 2.0;
      const r = SITE.rambla;
      position.set(r.x - 10.0 + sway, 5.0, r.z - 60.0);
      lookAt.set(r.x + 40.0, 12.0, r.z + 260.0);
    }
  },
  {
    id: 'catalunya', name: 'Plaça de Catalunya', category: 'scenic', fov: 52,
    place(elapsed, position, lookAt) {
      // Over Plaça de Catalunya's fountains, the Eixample's cornice line beyond
      const pan = Math.sin(elapsed * 0.16) * 60.0;
      const c = SITE.catalunya;
      position.set(c.x + 60.0, 38.0, c.z + 140.0);
      lookAt.set(c.x + pan, 10.0, c.z - 160.0);
    }
  },
  {
    id: 'glories', name: 'Torre Glòries & Diagonal', category: 'scenic', fov: 50,
    place(elapsed, position, lookAt) {
      // Up Avinguda Diagonal to Torre Glòries
      const sway = Math.cos(elapsed * 0.22) * 2.5;
      const g = SITE.glories;
      position.set(g.x - 420.0 + sway, 16.0, g.z - 160.0);
      lookAt.set(g.x, 70.0, g.z);
    }
  },
  {
    id: 'port', name: 'Port Vell & Colom', category: 'scenic', fov: 50,
    place(elapsed, position, lookAt) {
      // Over the Port Vell's water, Colom's column against the old town & Montjuïc
      const drift = Math.sin(elapsed * 0.15) * 30.0;
      const c = SITE.colom;
      position.set(c.x + 260.0 + drift, 30.0, c.z + 260.0);
      lookAt.set(c.x, 30.0, c.z);
    }
  },
  {
    id: 'beach', name: 'Barceloneta Beach', category: 'scenic', fov: 46,
    place(elapsed, position, lookAt) {
      // Out over the sea off the Barceloneta's beach: the W's sail, the old fishermen's quarter, the Olympic towers
      const drift = Math.sin(elapsed * 0.12) * 60.0;
      const b = SITE.barceloneta;
      position.set(b.x + 240.0 + drift, 45.0, b.z + 560.0);
      lookAt.set(b.x + 120.0, 40.0, b.z);
    }
  },
  {
    id: 'drone', name: 'Auto drone', category: 'scenic', fov: 50,
    place(elapsed, position, lookAt) {
      const angle = elapsed * 0.07 + 0.65;
      const radius = 720.0 + Math.sin(elapsed * 0.23) * 140.0;
      const alt = 330.0 + Math.cos(elapsed * 0.19) * 90.0;
      // circling over the Eixample between Plaça de Catalunya & the Sagrada Família
      position.set(
        Math.cos(angle) * radius + 700.0,
        alt,
        Math.sin(angle) * radius - 500.0
      );
      lookAt.set(700.0, 60.0, -500.0);
    }
  }
];
