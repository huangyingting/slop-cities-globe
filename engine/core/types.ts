import type { UnifiedEngineState, UnifiedGraphicsSettings } from '@/lib/data';

export type CityModeDef = { id: string; label: string; key?: string };
export type CityCameraDef = { id: string; name: string; category?: string; fov?: number };
export type CityTeleportDef = { id?: string; name: string; x: number; z: number; heading?: number };

export type CityWorld = {
  controllerManager: {
    activeMode: string;
    setMode: (mode: string) => void;
    getActiveEntity: () => { position?: { x: number; y: number; z: number }; speed?: number; heading?: number } | null;
    teleportActiveTo: (x: number, z: number, heading?: number, y?: number) => void;
    dispose?: () => void;
  };
  cameraSystem: {
    camera: unknown;
    activePresetId: string;
    setPreset: (id: string) => void;
    onResize?: (w: number, h: number) => void;
    snapToActive?: () => void;
    dispose?: () => void;
  };
  lightingSystem: {
    activePresetId: string;
    sunLight?: unknown;
    applyPreset?: (id: string) => void;
    transitionToPreset?: (id: string) => void;
  };
  audioSystem: {
    enabled: boolean;
    ready?: boolean;
    setEnabled?: (v: boolean) => void;
    dispose?: () => void;
  };
  mapSystem: {
    isFullMapOpen?: boolean;
    toggleFullMap?: (open: boolean) => void;
    update: () => void;
    dispose?: () => void;
  };
  getLocationLabel?: (x: number, z: number) => string;
  savePlayerState?: () => void;
  teleportTo?: (dest: CityTeleportDef) => void;
  update: (dt: number, elapsed: number, now: number) => void;
  dispose?: () => void;
};

export type CityPack = {
  id: string;
  name: string;
  subtitle?: string;
  upstream?: string;
  modes: CityModeDef[];
  cameras: CityCameraDef[];
  times: string[];
  teleports: CityTeleportDef[];
  init: (ctx: {
    renderer: unknown;
    scene: unknown;
    onProgress: (pct: number, msg: string) => void;
  }) => Promise<CityWorld>;
};

export type UnifiedCityController = {
  setMode: (mode: string) => void;
  setCamera: (presetId: string) => void;
  cycleCamera: () => void;
  setTime: (presetId: string) => void;
  teleport: (index: number) => void;
  toggleMap: (force?: boolean) => void;
  setMinimapVisible: (visible: boolean) => void;
  toggleAudio: () => void;
  setGraphicsPreset: (presetId: string) => void;
  updateGraphics: (patch: Partial<UnifiedGraphicsSettings>) => void;
  focusCanvas: () => void;
};

export type UnifiedCityCallbacks = {
  onProgress: (pct: number, status: string) => void;
  onState: (state: UnifiedEngineState) => void;
  onReady: (state: UnifiedEngineState) => void;
  onError: (title: string, detail: string) => void;
  onToggleGraphicsPanel: () => void;
  onToggleHud: () => void;
};
