'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  allTakes,
  BASE_PATH,
  getUnifiedCityPack,
  normalize,
  playable,
  type Place,
  type Take,
  type UnifiedEngineState,
  type UnifiedGraphicsSettings,
} from '@/lib/data';

type Props = {
  place: Place;
  takeIndex: number;
  blocked: Set<string>;
  onTake: (i: number) => void;
  onExit: () => void;
};

const TIME_META: Record<string, { icon: string; label: string }> = {
  golden: { icon: '🌅', label: 'Golden' },
  midday: { icon: '☀️', label: 'Midday' },
  twilight: { icon: '🌆', label: 'Twilight' },
  midnight: { icon: '🌙', label: 'Midnight' },
};

const MODE_ICON: Record<string, string> = {
  person: '🚶',
  car: '🚕',
  cyclist: '🚲',
  scooter: '🛴',
  helicopter: '🚁',
};

export default function GameView({ place, takeIndex, blocked, onTake, onExit }: Props) {
  const takes = allTakes(place);
  const take: Take = takes[takeIndex];
  const unifiedPack = getUnifiedCityPack(place.id, takeIndex);
  const externalUrl = take.links.play!;
  const isBlocked = !unifiedPack && blocked.has(normalize(externalUrl));

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [hideHud, setHideHud] = useState(false);
  const [graphicsOpen, setGraphicsOpen] = useState(false);
  const [teleportsOpen, setTeleportsOpen] = useState(false);
  const [scenicOpen, setScenicOpen] = useState(false);
  const [engineState, setEngineState] = useState<UnifiedEngineState | null>(null);
  const [engineError, setEngineError] = useState<{ title: string; detail: string } | null>(null);

  const iframeSrc = unifiedPack
    ? `${BASE_PATH}/engine/runner.html?city=${encodeURIComponent(unifiedPack.cityId)}`
    : externalUrl;

  const sendEngine = useCallback((cmd: string, value?: unknown) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { target: 'SLOP_UNIFIED_ENGINE', cmd, value },
        '*',
      );
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    setEngineState(null);
    setEngineError(null);
    setGraphicsOpen(false);
    setTeleportsOpen(false);
    setScenicOpen(false);
    const t = setTimeout(() => setSlow(true), 18000);
    return () => clearTimeout(t);
  }, [iframeSrc, nonce]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const msg = ev.data;
      if (!msg || msg.source !== 'SLOP_UNIFIED_ENGINE') return;
      if (msg.type === 'state') {
        setEngineState(msg as UnifiedEngineState);
      } else if (msg.type === 'ready') {
        setLoaded(true);
      } else if (msg.type === 'error') {
        setEngineError({ title: msg.title || 'Engine Error', detail: msg.detail || '' });
      } else if (msg.type === 'toggle-graphics-panel') {
        setGraphicsOpen((o) => !o);
        setTeleportsOpen(false);
      } else if (msg.type === 'toggle-hud') {
        setHideHud((h) => !h);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (graphicsOpen || teleportsOpen || scenicOpen) {
          setGraphicsOpen(false);
          setTeleportsOpen(false);
          setScenicOpen(false);
          return;
        }
        if (!document.fullscreenElement && !engineState?.fullMapOpen) onExit();
      } else if (unifiedPack && e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey) {
        setGraphicsOpen((o) => !o);
        setTeleportsOpen(false);
      } else if (unifiedPack && e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey) {
        setHideHud((h) => !h);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit, unifiedPack, graphicsOpen, teleportsOpen, scenicOpen, engineState?.fullMapOpen]);

  const toggleFs = () =>
    document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen();

  const patchGraphics = (patch: Partial<UnifiedGraphicsSettings>) => {
    sendEngine('update-graphics', patch);
  };

  // Unified r188 Engine View + Recreated Control HUD
  if (unifiedPack) {
    const g = engineState?.graphics;
    const tel = engineState?.telemetry;
    const fps = tel?.fps ?? 0;
    const fpsClass = fps >= 50 ? 'fps-good' : fps >= 30 ? 'fps-mid' : 'fps-low';
    const followCams = (engineState?.cameras || []).filter((c) => c.category === 'follow');
    const scenicCams = (engineState?.cameras || []).filter((c) => c.category !== 'follow');
    const activeCamObj = (engineState?.cameras || []).find((c) => c.id === engineState?.camera);

    return (
      <div className="game unified-stage" ref={stage}>
        <iframe
          ref={iframeRef}
          key={`${iframeSrc}-${nonce}`}
          src={iframeSrc}
          title={`${place.city} — Unified Three.js r188 Engine`}
          allow="fullscreen; autoplay; gamepad; accelerometer; gyroscope"
          onLoad={() => {
            setLoaded(true);
            iframeRef.current?.focus();
          }}
        />

        {/* Top Unified HUD Bar */}
        <div className={`uhud-top ${hideHud ? 'uhud-hidden' : ''}`}>
          <div className="uhud-group">
            <button className="uhud-btn" onClick={onExit} title="Back to 3D Globe (Esc)">
              ← Globe
            </button>
            <div className="uhud-city">
              <div className="uhud-city-row">
                <strong>{unifiedPack.label}</strong>
                <span className="uhud-badge">⚡ r188 {engineState?.backend || 'WebGPU'}</span>
              </div>
              <span className="uhud-loc">{engineState?.location || unifiedPack.subtitle}</span>
            </div>
          </div>

          <div className="uhud-group">
            {tel && (
              <button
                className={`uhud-telemetry ${fpsClass}`}
                onClick={() => {
                  setGraphicsOpen((o) => !o);
                  setTeleportsOpen(false);
                }}
                title="Open r188 Graphics & iGPU Settings [G]"
              >
                <span className="dot" />
                <strong>{tel.fps} FPS</strong>
                <span>{tel.frameMs}ms</span>
                <span className="res-tag">
                  {tel.internalRes} · {g?.upscaler?.toUpperCase() || 'FSR1'}
                </span>
              </button>
            )}

            <button
              className={`uhud-btn ${graphicsOpen ? 'active' : ''}`}
              onClick={() => {
                setGraphicsOpen((o) => !o);
                setTeleportsOpen(false);
                setScenicOpen(false);
              }}
              title="Three.js r188 Graphics & Weather [G]"
            >
              ✨ Graphics
            </button>
            <button
              className={`uhud-btn ${teleportsOpen ? 'active' : ''}`}
              onClick={() => {
                setTeleportsOpen((o) => !o);
                setGraphicsOpen(false);
                setScenicOpen(false);
              }}
              title="Teleport to Landmarks"
            >
              📍 Landmarks
            </button>
            <button
              className={`uhud-btn ${engineState?.fullMapOpen ? 'active' : ''}`}
              onClick={() => sendEngine('toggle-map')}
              title="Interactive Street Atlas [M]"
            >
              🗺 Atlas
            </button>
            <button
              className={`uhud-btn ${!engineState?.muted ? 'active' : ''}`}
              onClick={() => sendEngine('toggle-audio')}
              title="Toggle Spatial City Audio [N]"
            >
              {engineState?.muted ? '🔇' : '🔊'}
            </button>
            <button className="uhud-btn" onClick={toggleFs} title="Fullscreen">
              ⛶
            </button>
            <a
              className="uhud-btn"
              href={unifiedPack.upstream}
              target="_blank"
              rel="noopener noreferrer"
              title="Original upstream slop-city"
            >
              ↗
            </a>
            <button className="uhud-btn" onClick={() => setHideHud(true)} title="Hide HUD [H]">
              👁
            </button>
          </div>
        </div>

        {hideHud && (
          <button className="barshow" onClick={() => setHideHud(false)} title="Show HUD [H]">
            ▼ Show HUD [H]
          </button>
        )}

        {/* Slide-Out: Three.js r188 Graphics & Weather Panel */}
        {graphicsOpen && g && !hideHud && (
          <aside className="uhud-drawer">
            <div className="drawer-head">
              <div>
                <h3>✨ Three.js r188 Render Engine</h3>
                <p>Unified WebGPU/TSL Pipeline · iGPU Optimized</p>
              </div>
              <button className="uhud-btn" onClick={() => setGraphicsOpen(false)}>✕</button>
            </div>

            <div className="drawer-section">
              <div className="section-label">GPU Preset</div>
              <div className="preset-grid">
                {(engineState?.presets || []).map((p) => (
                  <button
                    key={p.id}
                    className={`preset-chip ${g.id === p.id ? 'active' : ''}`}
                    onClick={() => sendEngine('set-graphics-preset', p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="drawer-section">
              <div className="slider-row">
                <label>Render Scale (with FSR1 Upscale)</label>
                <strong>{Math.round(g.renderScale * 100)}%</strong>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                step={5}
                value={Math.round(g.renderScale * 100)}
                onChange={(e) => patchGraphics({ renderScale: Number(e.target.value) / 100 })}
              />

              <div className="inline-row">
                <span>Upscaler / AA</span>
                <div className="seg-group">
                  {(['fsr1', 'fxaa', 'none'] as const).map((u) => (
                    <button
                      key={u}
                      className={g.upscaler === u ? 'active' : ''}
                      onClick={() => patchGraphics({ upscaler: u })}
                    >
                      {u.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inline-row">
                <span>Shadow Map Tile</span>
                <div className="seg-group">
                  {[512, 1024, 2048].map((tile) => (
                    <button
                      key={tile}
                      className={g.shadowTile === tile ? 'active' : ''}
                      onClick={() => patchGraphics({ shadowTile: tile })}
                    >
                      {tile}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="drawer-section">
              <div className="section-label">Three.js r188 TSL Post-Processing</div>
              <div className="toggle-grid">
                <label className="toggle-item">
                  <input type="checkbox" checked={g.ssr} onChange={(e) => patchGraphics({ ssr: e.target.checked })} />
                  <span>SSR Reflections</span>
                </label>
                <label className="toggle-item">
                  <input type="checkbox" checked={g.gtao} onChange={(e) => patchGraphics({ gtao: e.target.checked })} />
                  <span>GTAO + Denoise</span>
                </label>
                <label className="toggle-item">
                  <input type="checkbox" checked={g.ssgi} onChange={(e) => patchGraphics({ ssgi: e.target.checked })} />
                  <span>SSGI Bounce (r188)</span>
                </label>
                <label className="toggle-item">
                  <input type="checkbox" checked={g.godrays} onChange={(e) => patchGraphics({ godrays: e.target.checked })} />
                  <span>Volumetric Sun</span>
                </label>
                <label className="toggle-item">
                  <input type="checkbox" checked={g.bloom} onChange={(e) => patchGraphics({ bloom: e.target.checked })} />
                  <span>HDR Bloom + AgX</span>
                </label>
                <label className="toggle-item">
                  <input type="checkbox" checked={g.lensflare} onChange={(e) => patchGraphics({ lensflare: e.target.checked })} />
                  <span>Lensflare (r188)</span>
                </label>
                <label className="toggle-item">
                  <input type="checkbox" checked={g.dof} onChange={(e) => patchGraphics({ dof: e.target.checked })} />
                  <span>Auto-Focus DoF</span>
                </label>
                <label className="toggle-item">
                  <input type="checkbox" checked={g.chromatic} onChange={(e) => patchGraphics({ chromatic: e.target.checked })} />
                  <span>Chromatic Edge</span>
                </label>
              </div>
            </div>

            <div className="drawer-section">
              <div className="section-label">Dynamic Weather & Film Grade</div>
              <div className="slider-row">
                <label>🌧 Wet Roads (SSR Sheen)</label>
                <strong>{Math.round((g.wetness || 0) * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round((g.wetness || 0) * 100)}
                onChange={(e) => patchGraphics({ wetness: Number(e.target.value) / 100 })}
              />

              <div className="slider-row">
                <label>☔ 3D Rain Intensity</label>
                <strong>{Math.round((g.rain || 0) * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round((g.rain || 0) * 100)}
                onChange={(e) => patchGraphics({ rain: Number(e.target.value) / 100 })}
              />

              <div className="slider-row">
                <label>☀ Exposure Trim</label>
                <strong>{(g.exposureOffset || 0) >= 0 ? `+${(g.exposureOffset || 0).toFixed(2)}` : (g.exposureOffset || 0).toFixed(2)}</strong>
              </div>
              <input
                type="range"
                min={-40}
                max={50}
                step={5}
                value={Math.round((g.exposureOffset || 0) * 100)}
                onChange={(e) => patchGraphics({ exposureOffset: Number(e.target.value) / 100 })}
              />
            </div>

            {tel && (
              <div className="drawer-foot">
                <span>Draws: {tel.drawCalls}</span>
                <span>Tris: {(tel.triangles / 1000).toFixed(0)}k</span>
                <button
                  className="uhud-mini-btn"
                  onClick={() => sendEngine('set-minimap', !engineState?.minimapVisible)}
                >
                  {engineState?.minimapVisible ? 'Hide Minimap' : 'Show Minimap'}
                </button>
              </div>
            )}
          </aside>
        )}

        {/* Slide-Out: Landmark Teleport Drawer */}
        {teleportsOpen && !hideHud && (
          <aside className="uhud-drawer uhud-drawer-narrow">
            <div className="drawer-head">
              <div>
                <h3>📍 Landmark Teleports</h3>
                <p>Instant travel across {unifiedPack.label}</p>
              </div>
              <button className="uhud-btn" onClick={() => setTeleportsOpen(false)}>✕</button>
            </div>
            <div className="teleport-list">
              {(engineState?.teleports || []).map((tp, idx) => (
                <button
                  key={tp.name}
                  className="teleport-item"
                  onClick={() => {
                    sendEngine('teleport', idx);
                    setTeleportsOpen(false);
                    iframeRef.current?.focus();
                  }}
                >
                  <span>{tp.name}</span>
                  <small>Go →</small>
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Bottom Unified Control Dock */}
        {engineState && !hideHud && (
          <div className="uhud-bottom">
            {/* Speed / Altitude Telemetry */}
            <div className="uhud-pill uhud-speed">
              <div>
                <strong>{engineState.speedKmh}</strong>
                <span>km/h</span>
              </div>
              {engineState.mode === 'helicopter' && (
                <div className="alt-chip">
                  <strong>{engineState.altitudeM}</strong>
                  <span>m alt</span>
                </div>
              )}
            </div>

            {/* Vehicle / Mode Switcher */}
            <div className="uhud-pill uhud-modes" role="group" aria-label="Control Mode">
              {engineState.modes.map((m) => (
                <button
                  key={m.id}
                  className={engineState.mode === m.id ? 'active' : ''}
                  onClick={() => {
                    sendEngine('set-mode', m.id);
                    iframeRef.current?.focus();
                  }}
                >
                  <span>{MODE_ICON[m.id] || '●'}</span>
                  <span>{m.label}</span>
                  {m.key && <kbd>{m.key}</kbd>}
                </button>
              ))}
            </div>

            {/* Camera Switcher + Scenic Popover */}
            <div className="uhud-pill uhud-cams">
              {followCams.map((c) => (
                <button
                  key={c.id}
                  className={engineState.camera === c.id ? 'active' : ''}
                  onClick={() => {
                    sendEngine('set-camera', c.id);
                    setScenicOpen(false);
                    iframeRef.current?.focus();
                  }}
                  title={c.name}
                >
                  {c.id === 'chase' ? 'Chase' : c.id === 'action' ? 'Action' : 'POV'}
                </button>
              ))}
              <div className="scenic-wrap">
                <button
                  className={activeCamObj && activeCamObj.category !== 'follow' ? 'active' : ''}
                  onClick={() => setScenicOpen((o) => !o)}
                  title="Scenic & Drone Cameras [V]"
                >
                  🎥 {activeCamObj && activeCamObj.category !== 'follow' ? activeCamObj.name.slice(0, 14) : 'Scenic'} ▾
                </button>
                {scenicOpen && (
                  <div className="scenic-pop">
                    {scenicCams.map((c) => (
                      <button
                        key={c.id}
                        className={engineState.camera === c.id ? 'active' : ''}
                        onClick={() => {
                          sendEngine('set-camera', c.id);
                          setScenicOpen(false);
                          iframeRef.current?.focus();
                        }}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Time of Day */}
            <div className="uhud-pill uhud-times" role="group" aria-label="Time of Day">
              {engineState.times.map((t) => {
                const meta = TIME_META[t] || { icon: '☀', label: t };
                return (
                  <button
                    key={t}
                    className={engineState.time === t ? 'active' : ''}
                    onClick={() => {
                      sendEngine('set-time', t);
                      iframeRef.current?.focus();
                    }}
                    title={meta.label}
                  >
                    {meta.icon}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Controls Keybind Hint Strip */}
        {engineState && !hideHud && (
          <div className="uhud-hint">
            WASD Move · Shift Boost · Drag Orbit · Scroll Zoom · [1-{engineState.modes.length}] Mode · [V] Camera · [M] Atlas · [G] r188 Graphics
          </div>
        )}

        {engineError && (
          <div className="overlay">
            <h2>{engineError.title}</h2>
            <p>{engineError.detail}</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="primary" onClick={() => setNonce((n) => n + 1)}>⟳ Retry</button>
              <a className="btn" href={unifiedPack.upstream} target="_blank" rel="noopener noreferrer">
                Open Original Upstream ↗
              </a>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Fallback external preview for unported cities
  return (
    <div className="game" ref={stage}>
      <div className={`gamebar ${hideHud ? 'hidden' : ''}`}>
        <button onClick={onExit} title="Back to globe (Esc)">← Globe</button>
        <div className="gametitle">
          <strong>{place.city}</strong>
          <span>{place.country} · External Preview</span>
        </div>
        <select value={takeIndex} onChange={(e) => onTake(Number(e.target.value))} aria-label="Choose version">
          {takes.map((t, i) =>
            playable(t) ? (
              <option key={i} value={i}>
                {t.title}
                {t.author ? ` · ${t.author}` : ''}
              </option>
            ) : null,
          )}
        </select>
        <div className="spacer" />
        <button onClick={() => setNonce((n) => n + 1)} title="Reload">⟳</button>
        <button onClick={toggleFs} title="Fullscreen">⛶</button>
        {take.links.source && (
          <a className="btn" href={take.links.source} target="_blank" rel="noopener noreferrer">Source</a>
        )}
        <a className="btn" href={externalUrl} target="_blank" rel="noopener noreferrer">Open ↗</a>
        <button onClick={() => setHideHud(true)} title="Hide bar">▲</button>
      </div>
      {hideHud && (
        <button className="barshow" onClick={() => setHideHud(false)} title="Show controls">▼</button>
      )}

      {isBlocked ? (
        <div className="overlay">
          <h2>{take.title}</h2>
          <p>This city’s site doesn’t allow embedding in other pages.</p>
          <a className="btn primary" href={externalUrl} target="_blank" rel="noopener noreferrer">Play in a new tab ↗</a>
        </div>
      ) : (
        <>
          <iframe
            key={`${externalUrl}-${nonce}`}
            src={externalUrl}
            title={`${place.city} – ${take.title}`}
            allow="fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write; xr-spatial-tracking; web-share; geolocation; microphone"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
          />
          {!loaded && (
            <div className="overlay translucent">
              <div className="spinner" />
              <p>Loading {take.title}…</p>
              {slow && (
                <p className="hint">
                  Taking long, or blank? The site may block embedding.{' '}
                  <a href={externalUrl} target="_blank" rel="noopener noreferrer">Open it in a new tab ↗</a>
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

