import { FOLLOW_CAMERAS } from '../../../engine/city/cameras.js';
import { bryantParkLawn } from './landmarks.js';

// New York's fixed-location and aerial cameras, after the ones that follow the player

export const CAMERA_PRESETS = [
  ...FOLLOW_CAMERAS,
  {
    id: 'centralPark', name: 'Central Park Oasis', category: 'scenic', fov: 52,
    place(elapsed, position, lookAt) {
      // Above the southern canopy, looking across The Pond toward the park and skyline.
      const sway = Math.sin(elapsed * 0.22) * 3.5;
      position.set(-70.0 + sway, 26.0, -1425.0);
      lookAt.set(-250.0, 6.5, -1690.0);
    }
  },
  {
    id: 'fifthAve', name: '5th Ave & Empire State', category: 'scenic', fov: 48,
    place(elapsed, position, lookAt) {
      // 5th Avenue & 42nd St looking South down the 5th Ave canyon toward the Empire State Building
      const sway = Math.sin(elapsed * 0.25) * 1.8;
      position.set(0.0 + sway, 6.5, -20.0);
      lookAt.set(-60.0, 150.0, 686.0);
    }
  },
  {
    id: 'timesSquare', name: 'Times Square Crossroads', category: 'scenic', fov: 58,
    place(elapsed, position, lookAt) {
      // Times Square & Broadway looking across Duffy Square red steps and One Times Square billboards
      const sway = Math.sin(elapsed * 0.3) * 3.0;
      position.set(-603.0 + sway, 5.5, -290.0);
      lookAt.set(-566.0, 40.0, -40.0);
    }
  },
  {
    id: 'chryslerGCT', name: '42nd St · Chrysler & GCT', category: 'scenic', fov: 50,
    place(elapsed, position, lookAt) {
      // Park Ave & 42nd St intersection looking straight at Grand Central, MetLife, and Chrysler Building Crown
      const sway = Math.cos(elapsed * 0.22) * 2.5;
      position.set(300.0 + sway, 9.5, 95.0);
      lookAt.set(470.0, 120.0, -50.0);
    }
  },
  {
    id: 'observatory', name: 'Empire State 86th Deck', category: 'scenic', fov: 52,
    place(elapsed, position, lookAt) {
      // Empire State Building 86th Floor Deck looking North-East across Midtown skyline
      const pan = Math.sin(elapsed * 0.18) * 80.0;
      position.set(-58.0, 322.0, 660.0);
      lookAt.set(420.0 + pan, 150.0, -200.0);
    }
  },
  {
    id: 'bryantPark', name: 'Bryant Park & NYPL', category: 'scenic', fov: 52,
    place(elapsed, position, lookAt) {
      // Inside Bryant Park Great Lawn looking East toward NYPL portico, One Vanderbilt & Chrysler Building
      const sway = Math.sin(elapsed * 0.25) * 1.5;
      const lawn = bryantParkLawn || { minX: -260, maxX: -150, minZ: 40, maxZ: 120, top: 1.3 };
      const lz = (lawn.minZ + lawn.maxZ) * 0.5;
      position.set(lawn.minX + 18.0, lawn.top + 1.7, lz + sway);
      lookAt.set(lawn.maxX + 260.0, 70.0, lz - 60.0);
    }
  },
  {
    id: 'waterfront', name: 'East River & Skyline', category: 'scenic', fov: 46,
    place(elapsed, position, lookAt) {
      // Over the shimmering East River looking across the FDR Drive, Queensboro Bridge & Midtown Skyline
      const drift = Math.sin(elapsed * 0.15) * 40.0;
      position.set(1640.0, 60.0, 60.0 + drift);
      lookAt.set(150.0, 150.0, -150.0);
    }
  },
  {
    id: 'drone', name: 'Auto-Director Aerial', category: 'scenic', fov: 50,
    place(elapsed, position, lookAt) {
      const angle = elapsed * 0.07 + 0.65;
      const radius = 720.0 + Math.sin(elapsed * 0.23) * 140.0;
      const alt = 330.0 + Math.cos(elapsed * 0.19) * 90.0;
      position.set(
        Math.cos(angle) * radius + 60.0,
        alt,
        Math.sin(angle) * radius + 250.0
      );
      lookAt.set(60.0, 160.0, 250.0);
    }
  }
];
