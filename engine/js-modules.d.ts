declare module '@/engine/core/city-runtime.js' {
  import type { CreateCityWorld } from '@/engine/core/types';
  export const createCityWorld: CreateCityWorld;
}

declare module '@/engine/core/device.js' {
  export const PHONE: boolean;
  export const LIMITS: { lights: number; antialias: boolean };
}

declare module '@/engine/core/graphics-settings.js' {
  import type { GraphicsSettings } from '@/engine/core/types';
  export const GRAPHICS_PRESETS: Record<string, Omit<GraphicsSettings, 'exposureOffset' | 'wetness' | 'rain' | 'clouds' | 'fog' | 'snow' | 'snowfall' | 'wind' | 'storm' | 'dust' | 'rainbow'>>;
}

declare module '@/engine/shared/touch-controls.js' {
  export class TouchControls {
    constructor(controllerManager: unknown);
    /** Whether the city is being played by touch */
    available: boolean;
    onAvailabilityChange: ((available: boolean) => void) | null;
    setMode(mode: string): void;
    reset(): void;
  }
}

declare module '@/engine/shared/gamepad-controls.js' {
  export class GamepadControls {
    constructor(controllerManager: unknown, cameraSystem: unknown, callbacks: {
      onCycleMode?: (step: number) => void;
      onCycleCamera?: (step: number) => void;
      onToggleMap?: () => void;
      onCloseMap?: () => void;
      onAct?: () => void;
    });
    reset(): void;
    update(dt: number): void;
  }
}

declare module '@/cities/new-york/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/barcelona/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/singapore/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/shenzhen/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/taipei/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/macau/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/guangzhou/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/wuhan/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/xining/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/seoul/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/bangkok/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/dubai/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/nairobi/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/toronto/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/buenos-aires/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/auckland/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/seattle/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/hong-kong/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/london/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/paris/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/san-francisco/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/tokyo/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/sydney/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/amsterdam/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/shanghai/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/chicago/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/istanbul/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}

declare module '@/cities/rio/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
}
