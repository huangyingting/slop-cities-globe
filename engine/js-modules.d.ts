declare module '@/engine/core/unified-renderer.js' {
  import type { UnifiedGraphicsSettings } from '@/lib/data';

  export const GRAPHICS_PRESETS: Record<string, UnifiedGraphicsSettings>;
  export class UnifiedRenderer {
    isWebGPU: boolean;
    settings: UnifiedGraphicsSettings;
    constructor(
      renderer: unknown,
      scene: unknown,
      camera: unknown,
      lightingSystem: unknown,
      options?: { preset?: string },
    );
    resize(): void;
    applyPreset(presetId: string): void;
    updateSettings(patch: Partial<UnifiedGraphicsSettings>): void;
    getSettings(): UnifiedGraphicsSettings;
    getInternalResolution(): string;
    updatePerFrame(dt: number, focusTarget?: unknown): void;
    render(): void;
  }
}

declare module '@/engine/core/weather.js' {
  export class WeatherSystem {
    constructor(scene: unknown);
    setWetness(val: number): void;
    setRain(val: number): void;
    update(dt: number, camera: unknown): void;
    dispose(): void;
  }
}

declare module '@/engine/shared/touch-controls.js' {
  export class TouchControls {
    constructor(controllerManager: unknown);
    setMode(mode: string): void;
    reset(): void;
  }
}

declare module '@/engine/shared/gamepad-controls.js' {
  export class GamepadControls {
    constructor(
      controllerManager: unknown,
      cameraSystem: unknown,
      callbacks?: {
        onModeChange?: (mode: string) => void;
        onCameraChange?: (id: string) => void;
        onToggleMap?: () => void;
      },
    );
    reset(): void;
    update(dt: number): void;
  }
}

declare module '@/cities/new-york/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
  export default CITY_PACK;
}

declare module '@/cities/barcelona/city-pack.js' {
  import type { CityPack } from '@/engine/core/types';
  export const CITY_PACK: CityPack;
  export default CITY_PACK;
}
