import type { Object3D, PerspectiveCamera, Scene } from 'three/webgpu';

export type GraphicsSettings = {
  id: string;
  label: string;
  hint: string;
  renderScale: number;
  upscaler: 'fsr1' | 'none';
  shadowTile: number;
  ssr: boolean;
  gtao: boolean;
  godrays: boolean;
  bloom: boolean;
  dof: boolean;
  lensflare: boolean;
  chromatic: boolean;
  exposureOffset: number;
  wetness: number;
  rain: number;
  clouds: number;
  fog: number;
  snow: number;
  snowfall: number;
  wind: number;
  storm: number;
  dust: number;
  rainbow: number;
};

export type Teleport = { id: string; name: string; x: number; z: number; heading?: number };

export type CityPack = {
  id: string;
  modes: { id: string; label: string }[];
  cameras: { id: string; name: string; category: 'follow' | 'scenic' }[];
  teleports: Teleport[];
  getLocationLabel: (x: number, z: number) => string;
};

export type CityWorld = {
  camera: PerspectiveCamera;
  controllerManager: {
    activeMode: string;
    setMode: (mode: string) => void;
    getActiveEntity: () => Object3D & { speed: number; heading: number; label?: string };
    resetInput: () => void;
  };
  cameraSystem: {
    activePresetId: string;
    setCameraPreset: (id: string, snap?: boolean) => void;
    getActivePreset: () => { category: string };
  };
  lightingSystem: { activePresetId: string };
  audioSystem: { enabled: boolean; supported: boolean; setEnabled: (on: boolean) => void; honk: (entity: unknown) => void };
  mapSystem: { isFullMapOpen: boolean; toggleFullMap: (open: boolean) => void };
  play: { act: () => void; card: () => PlayCard | null };
  settings: GraphicsSettings;
  frame: (delta: number) => void;
  teleportTo: (x: number, z: number, heading?: number) => void;
  setGraphics: (patch: Partial<GraphicsSettings>) => void;
  setTime: (id: string) => void;
  setWeather: (id: string) => void;
  setSeason: (id: string) => void;
  /** `live`: what to say about the real weather, once it is known */
  sky: { weather: string; season: string; live: string | null };
  onResize: (width: number, height: number) => void;
  dispose: () => void;
};

export type CreateCityWorld = (options: {
  city: CityPack;
  place: { lat: number; lon: number; blossom?: number };
  renderer: unknown;
  scene: Scene;
  onProgress: (percent: number, message: string) => void;
  isCancelled: () => boolean;
}) => Promise<CityWorld | null>;

/** The fare being driven or the bus coming by (engine/play/), and what the action key does about it */
export type PlayCard = {
  kind: 'taxi' | 'ride';
  tone?: 'pickup' | 'ride' | 'paid';
  title: string | null;
  detail: string | null;
  bar?: number; // 0 to 1
  barLabel?: string;
  note?: string | null;
  action: string;
};

/** What the HUD shows, a few times a second */
export type HudState = {
  mode: string;
  camera: string;
  time: string;
  weather: string;
  season: string;
  live: string | null;
  place: string;
  speed: number; // km/h
  altitude: number; // m
  aircraft?: string;
  sound: boolean;
  mapOpen: boolean;
  card: PlayCard | null;
  touch: boolean; // played by touch, not with keyboard and mouse
  settings: GraphicsSettings;
  fps: number | null; // until measured
  resolution: string;
};

export type CityControls = {
  city: CityPack;
  setMode: (id: string) => void;
  setCamera: (id: string) => void;
  cycleCamera: (step: number) => void;
  setTime: (id: string) => void;
  setWeather: (id: string) => void;
  setSeason: (id: string) => void;
  teleport: (id: string) => void;
  toggleMap: (open?: boolean) => void;
  toggleSound: () => void;
  honk: () => void;
  act: () => void;
  setGraphics: (patch: Partial<GraphicsSettings>) => void;
};
