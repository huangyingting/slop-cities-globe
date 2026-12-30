# Slop Cities

Spin the globe, pick a city, and walk, drive, cycle or fly through it. Live at
[huangyingting.github.io/slop-cities-globe](https://huangyingting.github.io/slop-cities-globe/).

New York, Barcelona, Singapore and Seattle run in this site's own engine; the other cities of
[zz85/slop-cities](https://github.com/zz85/slop-cities) open on their own sites, in a frame. The native cities need a
browser with WebGPU (current Chrome, Edge or Safari).

Built with Next.js (static export), React Three Fiber and three.js r188.

## How it fits together

- `app/`, `components/`: the city select screen, the in-game HUD and `components/ui/`, the site's own select, tooltip,
  slider and switch. `components/CityCanvas.tsx` connects a running city to React.
- `engine/core/city-runtime.js` builds any city pack into a running world. `graphics-settings.js` has the quality presets.
- `engine/render/`: the shared pipeline. G-buffer, GTAO, screen-space and traced building reflections, deferred lighting,
  sky and bounce light in the streets, soft sun shadows, auto exposure, AgX grading and FSR 1 upscaling.
- `engine/city/`: what cities have in common. Vehicles, people, traffic and its road network, facades and shopfronts, road
  markings, cameras, the player and the map. They read the city being played through `active-city.js`.
- `engine/shared/`: physics, controls, sound, trees and the map's theme.
- `cities/<city>/city-pack.js`: what the runtime needs to know of a city. Register new ones in `cities/registry.ts`.
  Large geodata streams from the original projects' sites at runtime.

`python3 scripts/sync-new-york.py` refreshes New York's streets and landmarks from a pinned commit of the original. The
rest is maintained here.

## Cities from OpenStreetMap

Singapore and Seattle are built by `cities/open-city/` from OpenStreetMap: real footprints, heights, wall colours, roofs
and ages where they are mapped (and plausible ones for the neighbourhood where not), shops, traffic signals, piers and
trees. A city adds its landmarks, palettes, lighting and coasts. To add one, or to refresh the data:

```bash
node tools/city/fetch.mjs <city>   # OpenStreetMap layers, into tools/city/data/ (not committed)
node --max-old-space-size=8192 tools/city/build.mjs <city>   # writes cities/<city>/js/geodata.js
```

Each has its configuration in `tools/city/cities/<city>.mjs`: the area, neighbourhoods and their building styles, places
to visit and the outlines that modelled landmarks replace. These cities are flat: Seattle's hills are not modelled.

## Develop

```bash
npm install
npm run dev
npm run build        # static site in ./out
```

## Deploy to GitHub Pages

Set the repo's Pages source to **GitHub Actions**; `.github/workflows/deploy.yml` builds with `NEXT_PUBLIC_BASE_PATH=/<repo-name>` and publishes `out/`. For a user/org root site, leave `NEXT_PUBLIC_BASE_PATH` empty.

## Credits

All MIT licensed (see `THIRD_PARTY_NOTICES.md`):

- New York, and most of what the cities share: [mrdoob/slop-newyork](https://github.com/mrdoob/slop-newyork)
- Barcelona: [biko8/slop-barcelona](https://github.com/biko8/slop-barcelona)
- Singapore, and the tools for cities from OpenStreetMap: [zz85/slop-singapore](https://github.com/zz85/slop-singapore)
- Seattle's landmarks: [treycausey/slop-seattle](https://github.com/treycausey/slop-seattle)

Map data for Barcelona, Singapore and Seattle © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
under the ODbL. Singapore's trees: Trees.sg © National Parks Board, via
[cheeaun/sgtreesdata](https://github.com/cheeaun/sgtreesdata).
