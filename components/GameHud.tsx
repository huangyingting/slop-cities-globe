'use client';

import {
  ArrowLeft, Bike, BusFront, CarTaxiFront, CloudFog, CloudLightning, CloudRain, CloudSnow, Cloudy, Ellipsis, Eye, EyeOff, Flower2, Footprints, Helicopter, Leaf, LocateFixed, Map as MapIcon, MapPin,
  Maximize, Minimize, Minus, MoonStar, Plus, Radio, Scan, Scooter, Search, SlidersHorizontal, Snowflake, Sun, Sunset, SunDim, Tornado, TreeDeciduous, Video, Volume2, VolumeX, X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CityControls, GraphicsSettings, HudState } from '@/engine/core/types';
import { GRAPHICS_PRESETS } from '@/engine/core/graphics-settings.js';
import Select from '@/components/ui/Select';
import Slider from '@/components/ui/Slider';
import Switch from '@/components/ui/Switch';
import Tooltip from '@/components/ui/Tooltip';

const MODE_ICONS: Record<string, ReactNode> = {
  person: <Footprints />, car: <CarTaxiFront />, cyclist: <Bike />, scooter: <Scooter />, helicopter: <Helicopter />,
};
const TIMES = [
  { value: 'golden', label: 'Golden hour', icon: <Sunset /> },
  { value: 'midday', label: 'Midday', icon: <Sun /> },
  { value: 'twilight', label: 'Twilight', icon: <SunDim /> },
  { value: 'midnight', label: 'Midnight', icon: <MoonStar /> },
];
const WEATHERS = [
  { value: 'clear', label: 'Clear', icon: <Sun /> },
  { value: 'cloudy', label: 'Overcast', icon: <Cloudy /> },
  { value: 'rain', label: 'Rain', icon: <CloudRain /> },
  { value: 'storm', label: 'Thunderstorm', icon: <CloudLightning /> },
  { value: 'fog', label: 'Fog', icon: <CloudFog /> },
  { value: 'snow', label: 'Snow', icon: <Snowflake /> },
  { value: 'blizzard', label: 'Blizzard', icon: <CloudSnow /> },
];
const SEASONS = [
  { value: 'spring', label: 'Spring', icon: <Flower2 /> },
  { value: 'summer', label: 'Summer', icon: <TreeDeciduous /> },
  { value: 'autumn', label: 'Autumn', icon: <Leaf /> },
  { value: 'winter', label: 'Winter', icon: <Snowflake /> },
];
const KEYS: Record<string, [string, string][]> = {
  person: [['W S', 'Walk'], ['A D', 'Turn'], ['Space', 'Jump'], ['F', 'Catch a bus or tram']],
  car: [['W S', 'Drive'], ['A D', 'Steer'], ['Space', 'Handbrake'], ['F', 'Passengers'], ['B', 'Horn']],
  cyclist: [['W S', 'Pedal'], ['A D', 'Turn'], ['Space', 'Brake']],
  scooter: [['W S', 'Ride'], ['A D', 'Turn']],
  helicopter: [['Space', 'Up'], ['Q', 'Down'], ['W S', 'Forward / back'], ['A D', 'Turn']],
};
const COMMON_KEYS: [string, string][] = [
  ['Drag', 'Look around'], ['Wheel', 'Chase zoom'], ['V', 'Next follow camera'], ['T', 'Time of day'], ['M', 'Map'], ['H', 'Hide interface'],
];
const EFFECTS: { key: keyof GraphicsSettings; label: string; detail: string }[] = [
  { key: 'ssr', label: 'Reflections', detail: 'Wet streets, glass and car paint' },
  { key: 'gtao', label: 'Contact shadows', detail: 'Under cars and along walls' },
  { key: 'godrays', label: 'Sun rays', detail: 'Light between the buildings' },
  { key: 'bloom', label: 'Glow', detail: 'Around lamps and signs' },
  { key: 'dof', label: 'Depth of field', detail: 'Blurs the distance' },
  { key: 'lensflare', label: 'Lens flare', detail: 'From very bright lights' },
  { key: 'chromatic', label: 'Lens fringing', detail: 'Color at the picture’s edges' },
];
const HINT_TIME = 6000; // ms

const percent = (v: number) => `${Math.round(v * 100)}%`;
const splitPlace = (place: string) => {
  const [name, streets] = place.split(' · ');
  return { name, streets };
};

function toggleFullscreen() {
  // The whole page, so that menus and tooltips come along
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

export function FullscreenButton() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  return (
    <Tooltip label={on ? 'Leave full screen' : 'Full screen'}>
      <button type="button" className="chip chip-icon" onClick={toggleFullscreen} aria-label="Full screen">
        {on ? <Minimize /> : <Maximize />}
      </button>
    </Tooltip>
  );
}

type Props = { cityName: string; hud: HudState; controls: CityControls; onExit: () => void };

export default function GameHud({ cityName, hud, controls, onExit }: Props) {
  const { city } = controls;
  const { settings } = hud;
  const [panel, setPanel] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showFps, setShowFps] = useState(false);
  const [hintFor, setHintFor] = useState<string | null>(hud.mode);

  // How to climb isn't obvious: the helicopter's keys stay up until the player has done it once
  const takeoff = useRef<number | null>(null);
  const [climbed, setClimbed] = useState(false);
  useEffect(() => {
    if (hud.mode !== 'helicopter') return;
    takeoff.current ??= hud.altitude;
    if (hud.altitude > takeoff.current + 8) setClimbed(true);
  }, [hud.mode, hud.altitude]);

  useEffect(() => {
    setHintFor(hud.mode);
    if (hud.mode === 'helicopter' && !climbed) return;
    const timer = setTimeout(() => setHintFor(null), HINT_TIME);
    return () => clearTimeout(timer);
  }, [hud.mode, climbed]);

  useEffect(() => {
    const next = (values: string[], current: string, step: number) =>
      values[(values.indexOf(current) + step + values.length) % values.length];
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement;
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing) return;
      const digit = Number(e.code.replace('Digit', ''));
      if (city.modes[digit - 1]) controls.setMode(city.modes[digit - 1].id);
      else if (e.code === 'KeyV') controls.cycleCamera(e.shiftKey ? -1 : 1);
      else if (e.code === 'KeyT') controls.setTime(next(TIMES.map((t) => t.value), hud.time, 1));
      else if (e.code === 'KeyN') controls.toggleSound();
      else if (e.code === 'KeyB') controls.honk();
      else if (e.code === 'KeyF') controls.act();
      else if (e.code === 'KeyH') setHidden((h) => !h);
      else if (e.code === 'KeyG') setPanel((p) => !p);
      else if (e.code === 'Escape' && !hud.mapOpen && !document.fullscreenElement) {
        if (panel) setPanel(false);
        else if (hidden) setHidden(false);
        else onExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [city, controls, hud.camera, hud.time, hud.mapOpen, panel, hidden, onExit]);

  // Space and Enter belong to the game: a button that was clicked must not keep them
  const releaseFocus = (e: React.MouseEvent) => {
    if (e.detail > 0) (e.target as Element).closest('button')?.blur();
  };

  const { name, streets } = splitPlace(hud.place);
  const views = (category: 'follow' | 'scenic') => city.cameras
    .filter((c) => c.category === category).map((c) => ({ value: c.id, label: c.name }));
  const scenic = views('scenic');
  const landmark = scenic.find((c) => c.value === hud.camera);
  const { touch } = hud;
  const { card } = hud;
  const readout = (
    <span className="hud-readout">
      <span><b>{hud.speed}</b> km/h</span>
      {hud.mode === 'helicopter' && <span><b>{hud.altitude}</b> m</span>}
    </span>
  );
  const time = <Select label="Time of day" value={hud.time} options={TIMES} onChange={controls.setTime} />;
  const weather = (
    <Select
      label="Weather" value={hud.weather} options={WEATHERS} onChange={controls.setWeather} className="hud-weather"
      display={hud.weather === 'live' ? `Live · ${hud.live ?? '…'}` : hud.weather === 'dust' ? 'Dust storm' : hud.weather === 'custom' ? 'Custom' : undefined}
      icon={hud.weather === 'live' ? <Radio /> : hud.weather === 'dust' ? <Tornado /> : undefined}
    />
  );
  const season = <Select label="Season" value={hud.season} options={SEASONS} onChange={controls.setSeason} />;
  const camera = <Select label="Follow camera" value={hud.camera} options={views('follow')} display={landmark?.label} onChange={controls.setCamera} icon={<Video />} className="hud-camera" />;
  const map = (
    <Tooltip label="Map" keys="M">
      <button type="button" className="chip chip-icon" onClick={() => controls.toggleMap(true)} aria-label="Map"><MapIcon /></button>
    </Tooltip>
  );
  const panelName = touch ? 'Options' : 'Views, weather and graphics';

  return (
    <div className="hud" data-touch={touch} data-hidden={hidden} data-map={hud.mapOpen} onClick={releaseFocus}>
      <div className="hud-top">
        <div className="hud-where">
          <Tooltip label="Back to the globe" keys="Esc">
            <button type="button" className="chip chip-icon" onClick={onExit} aria-label="Back to the globe"><ArrowLeft /></button>
          </Tooltip>
          <div className="hud-place">
            <strong>{name}</strong>
            <span>{hud.aircraft ?? (streets ? `${streets}, ${cityName}` : cityName)}</span>
          </div>
        </div>
        <div className="hud-tools">
          {showFps && hud.fps !== null && <span className="hud-fps">{Math.round(hud.fps)} fps</span>}
          {touch ? (
            <>
              {map}
              <button type="button" className="chip chip-icon" onClick={() => setPanel((p) => !p)} aria-label="Options" aria-expanded={panel}><Ellipsis /></button>
            </>
          ) : (
            <>
              {time}
              {weather}
              {camera}
              {map}
              <Tooltip label={hud.sound ? 'Mute' : 'Turn sound on'} keys="N">
                <button type="button" className="chip chip-icon" onClick={controls.toggleSound} aria-label="Sound" aria-pressed={hud.sound}>
                  {hud.sound ? <Volume2 /> : <VolumeX />}
                </button>
              </Tooltip>
              <Tooltip label={panelName} keys="G">
                <button type="button" className="chip chip-icon" onClick={() => setPanel((p) => !p)} aria-label={panelName} aria-expanded={panel}>
                  <SlidersHorizontal />
                </button>
              </Tooltip>
              <FullscreenButton />
            </>
          )}
        </div>
      </div>

      <div className="hud-bottom">
        {touch ? (
          <div className="hud-modes">
            <Select
              label="How to get around" value={hud.mode} onChange={controls.setMode}
              options={city.modes.map((mode) => ({ value: mode.id, label: mode.label, icon: MODE_ICONS[mode.id] }))}
            />
            {readout}
          </div>
        ) : (
          <div className="hud-modes" role="radiogroup" aria-label="How to get around">
            {city.modes.map((mode, i) => {
              const on = hud.mode === mode.id;
              return (
                <Tooltip key={mode.id} label={mode.label} keys={String(i + 1)} side="top">
                  <button type="button" role="radio" aria-checked={on} aria-label={mode.label} onClick={() => controls.setMode(mode.id)}>
                    {MODE_ICONS[mode.id]}
                    {on && <span>{mode.label}</span>}
                    {on && readout}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        )}
      </div>

      <div className="hud-hint" data-visible={hintFor === hud.mode && !hud.mapOpen && !touch}>
        {(KEYS[hud.mode] || []).map(([key, action]) => <span key={key}><kbd>{key}</kbd> {action}</span>)}
      </div>

      {card && (
        <section className="job" data-tone={card.tone} aria-label={card.kind === 'taxi' ? 'Taxi' : 'Public transport'}>
          {card.title && <strong role="status">{card.title}</strong>}
          {card.detail && <span>{card.detail}</span>}
          {card.bar !== undefined && (
            <>
              <div className="job-bar"><div style={{ transform: `scaleX(${card.bar})` }} /></div>
              <small>{card.barLabel}</small>
            </>
          )}
          {card.note && <small>{card.note}</small>}
          <button type="button" onClick={controls.act}>{card.kind === 'taxi' ? <CarTaxiFront /> : <BusFront />}{card.action}{!touch && <kbd>F</kbd>}</button>
        </section>
      )}

      {panel && (
        <aside className="panel" aria-label={panelName}>
          <header>
            <h2>{panelName}</h2>
            <button type="button" className="icon-button" onClick={() => setPanel(false)} aria-label="Close"><X /></button>
          </header>
          <div className="panel-body">
            {touch && (
              <section className="panel-view">
                <div>{time}{camera}</div>
                <div>{weather}</div>
                <Switch label="Sound" checked={hud.sound} onChange={controls.toggleSound} />
                <div>
                  <button type="button" className="chip" onClick={() => { setPanel(false); setHidden(true); }}><EyeOff /> Hide interface</button>
                  <FullscreenButton />
                </div>
              </section>
            )}
            {scenic.length > 0 && (
              <section className="panel-season">
                <span>Sightseeing</span>
                <Select label="Sightseeing" value={hud.camera} options={scenic} display={landmark ? undefined : 'Choose view'}
                  onChange={(id) => { controls.setCamera(id); setPanel(false); }} />
              </section>
            )}
            <section>
              <Switch label="Live conditions" detail="Local time, weather and season. Manual changes stop sync."
                checked={hud.weather === 'live'} onChange={(on) => controls.setWeather(on ? 'live' : 'custom')} />
              {hud.weather === 'live' && (
                <p className="readout">{hud.live ?? 'Asking…'} · Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></p>
              )}
              <div className="panel-season"><span>Trees</span>{season}</div>
              <Switch label="Dust storm" detail="Special weather effect" checked={hud.weather === 'dust'}
                onChange={(on) => controls.setWeather(on ? 'dust' : 'clear')} />
              <Slider label="Rain" value={settings.rain} min={0} max={1} step={0.05} format={percent} onChange={(rain) => controls.setGraphics({ rain })} />
              <Slider label="Wind" value={settings.wind} min={0} max={1} step={0.05} format={percent} onChange={(wind) => controls.setGraphics({ wind })} />
              <Slider label="Fog" value={settings.fog} min={0} max={1} step={0.05} format={percent} onChange={(fog) => controls.setGraphics({ fog })} />
              <Slider label="Wet streets" value={settings.wetness} min={0} max={1} step={0.05} format={percent} onChange={(wetness) => controls.setGraphics({ wetness })} />
              <Slider
                label="Brightness" value={settings.exposureOffset} min={-1} max={1} step={0.1}
                format={(v) => (v === 0 ? 'Auto' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`)}
                onChange={(exposureOffset) => controls.setGraphics({ exposureOffset })}
              />
            </section>
            <section>
              <h3>Quality</h3>
              <div className="presets" role="radiogroup" aria-label="Quality">
                {Object.values(GRAPHICS_PRESETS).map((preset) => (
                  <button key={preset.id} type="button" role="radio" aria-checked={settings.id === preset.id} onClick={() => controls.setGraphics(preset)}>
                    <b>{preset.label}</b>
                    <small>{preset.hint}</small>
                  </button>
                ))}
              </div>
              <p className="readout">
                {hud.fps === null ? 'Measuring…' : `${hud.fps < 10 ? hud.fps.toFixed(1) : Math.round(hud.fps)} fps`} at {hud.resolution}
              </p>
              <Slider label="Resolution" value={settings.renderScale} min={0.5} max={2} step={0.05} format={percent} onChange={(renderScale) => controls.setGraphics({ renderScale })} />
              <Switch label="Sharp upscaling" detail="FidelityFX Super Resolution 1" checked={settings.upscaler === 'fsr1'} onChange={(on) => controls.setGraphics({ upscaler: on ? 'fsr1' : 'none' })} />
              {EFFECTS.map(({ key, label, detail }) => (
                <Switch key={key} label={label} detail={detail} checked={Boolean(settings[key])} onChange={(on) => controls.setGraphics({ [key]: on })} />
              ))}
              <Switch label="Show frame rate" checked={showFps} onChange={setShowFps} />
            </section>
            {!touch && (
              <section>
                <h3>Keys</h3>
                <dl className="keys">
                  {[...(KEYS[hud.mode] || []), ...COMMON_KEYS].map(([key, action]) => (
                    <div key={key}><dt><kbd>{key}</kbd></dt><dd>{action}</dd></div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        </aside>
      )}

      {hidden && (
        <Tooltip label="Show the interface" keys="H">
          <button type="button" className="chip chip-icon hud-show" onClick={() => setHidden(false)} aria-label="Show the interface"><Eye /></button>
        </Tooltip>
      )}
      {panel && !hidden && !touch && (
        <button type="button" className="chip hud-hide" onClick={() => { setPanel(false); setHidden(true); }}><EyeOff /> Hide interface</button>
      )}
    </div>
  );
}

/** What the city's map system and the touch controls draw in. They find these by id, before the city is ready. */
export function GameSurfaces({ controls, cityName }: { controls: CityControls | null; cityName: string }) {
  return (
    <>
      <button type="button" id="minimap-card" className="minimap" aria-label="Open the map">
        <canvas id="minimap-canvas" />
        <span id="minimap-street-label" hidden />
      </button>

      <div id="fullmap-modal" className="map hidden" role="dialog" aria-label={`Map of ${cityName}`}>
        <aside className="map-side">
          <header>
            <h2>{cityName}</h2>
            <p id="fullmap-player-info" />
          </header>
          <label className="search">
            <Search aria-hidden />
            <input id="fullmap-search" type="text" autoComplete="off" aria-label="Find a street or landmark" />
          </label>
          <ul className="map-places">
            {controls?.city.teleports.map((t) => (
              <li key={t.id}><button type="button" onClick={() => controls.teleport(t.id)}><MapPin /> {t.name}</button></li>
            ))}
          </ul>
          <p id="fullmap-counts" className="map-counts" />
        </aside>
        <div id="fullmap-canvas-wrap" className="map-canvas">
          <canvas id="fullmap-canvas" />
          <p id="fullmap-hover-info" className="map-hover">Click anywhere to go there</p>
          <div className="map-tools">
            <Tooltip label="Zoom in" side="left"><button type="button" id="map-zoom-in" className="chip chip-icon" aria-label="Zoom in"><Plus /></button></Tooltip>
            <Tooltip label="Zoom out" side="left"><button type="button" id="map-zoom-out" className="chip chip-icon" aria-label="Zoom out"><Minus /></button></Tooltip>
            <Tooltip label="Where I am" side="left"><button type="button" id="map-center-player" className="chip chip-icon" aria-label="Where I am"><LocateFixed /></button></Tooltip>
            <Tooltip label="Whole city" side="left"><button type="button" id="map-view-all" className="chip chip-icon" aria-label="Whole city"><Scan /></button></Tooltip>
          </div>
          <Tooltip label="Close the map" keys="M" side="left">
            <button type="button" id="close-fullmap-btn" className="chip chip-icon map-close" aria-label="Close the map"><X /></button>
          </Tooltip>
        </div>
      </div>

      <section id="touch-controls" aria-label="Touch controls" hidden suppressHydrationWarning>
        <div id="touch-stick" role="group"><span id="touch-stick-knob" /></div>
        <div className="touch-actions">
          {['backward', 'forward', 'down', 'up'].map((action) => (
            <button key={action} type="button" data-touch-action={action} hidden />
          ))}
        </div>
      </section>
    </>
  );
}
