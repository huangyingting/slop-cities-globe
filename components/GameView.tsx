'use client';

import { ArrowLeft, ExternalLink, RotateCw } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import type { CityEvents } from '@/components/CityCanvas';
import GameHud, { FullscreenButton, GameSurfaces } from '@/components/GameHud';
import Select from '@/components/ui/Select';
import Tooltip from '@/components/ui/Tooltip';
import type { CityControls, HudState } from '@/engine/core/types';
import { allTakes, getNativeCity, normalize, placeImage, playable, type Place } from '@/lib/data';

const CityCanvas = dynamic(() => import('@/components/CityCanvas'), { ssr: false });

type Props = {
  place: Place;
  takeIndex: number;
  blocked: Set<string>;
  onTake: (i: number) => void;
  onExit: () => void;
};

export default function GameView(props: Props) {
  const city = getNativeCity(props.place.id, props.takeIndex);
  return city ? <NativeCity key={city.cityId} city={city} {...props} /> : <ExternalCity key={props.takeIndex} {...props} />;
}

function NativeCity({ city, place, takeIndex, onExit }: Props & { city: { cityId: string; name: string } }) {
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState({ percent: 0, message: 'Starting the engine' });
  const [controls, setControls] = useState<CityControls | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [error, setError] = useState<{ reason: 'webgpu' | 'failed'; detail: string } | null>(null);
  const original = allTakes(place)[takeIndex].links.play;

  const events = useMemo<CityEvents>(() => ({
    onProgress: (percent, message) => setProgress({ percent, message }),
    onReady: setControls,
    onHud: setHud,
    onError: (reason, detail) => setError({ reason, detail }),
  }), []);

  const loading = !controls || !hud;
  useEffect(() => {
    if (!loading) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.fullscreenElement && onExit();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loading, onExit]);

  const retry = () => {
    setError(null);
    setControls(null);
    setHud(null);
    setAttempt((n) => n + 1);
  };

  return (
    <div className="game">
      <div className="game-stage" key={attempt} data-ready={!loading}>
        <CityCanvas cityId={city.cityId} events={events} />
        <GameSurfaces controls={controls} cityName={city.name} />
      </div>
      {!loading && <GameHud cityName={city.name} hud={hud} controls={controls} onExit={onExit} />}
      {loading && !error && (
        <div className="loader" style={{ backgroundImage: `url(${placeImage(place)})` }}>
          <button type="button" className="chip chip-icon loader-back" onClick={onExit} aria-label="Back to the globe"><ArrowLeft /></button>
          <div className="loader-text">
            <h1>{city.name}</h1>
            <p role="status">{progress.message}</p>
            <div className="loader-bar" role="progressbar" aria-label="Loading" aria-valuenow={Math.round(progress.percent)} aria-valuemin={0} aria-valuemax={100}>
              <div style={{ transform: `scaleX(${progress.percent / 100})` }} />
            </div>
          </div>
        </div>
      )}
      {error && (
        <div className="notice">
          <h1>{error.reason === 'webgpu' ? 'This city needs WebGPU' : `${city.name} didn’t load`}</h1>
          <p>
            {error.reason === 'webgpu'
              ? 'Your browser doesn’t offer it. Open this page in a current version of Chrome, Edge or Safari.'
              : `Something went wrong: ${error.detail}`}
          </p>
          <div className="notice-actions">
            {error.reason === 'failed' && <button type="button" className="play" onClick={retry}>Try again</button>}
            <button type="button" className="button" onClick={onExit}>Back to the globe</button>
            {original && <a className="button" href={original} target="_blank" rel="noopener noreferrer">Open the original <ExternalLink /></a>}
          </div>
        </div>
      )}
    </div>
  );
}

function ExternalCity({ place, takeIndex, blocked, onTake, onExit }: Props) {
  const takes = allTakes(place);
  const take = takes[takeIndex];
  const url = take.links.play!;
  const isBlocked = blocked.has(normalize(url));
  const [reloads, setReloads] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(timer);
  }, [url, reloads]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.fullscreenElement && onExit();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  const versions = takes.flatMap((t, i) => (playable(t) ? [{ value: String(i), label: t.title, detail: t.author }] : []));

  return (
    <div className="game external">
      <div className="external-bar">
        <Tooltip label="Back to the globe" keys="Esc">
          <button type="button" className="chip chip-icon" onClick={onExit} aria-label="Back to the globe"><ArrowLeft /></button>
        </Tooltip>
        <strong className="external-title">{place.city}</strong>
        {versions.length > 1 && <Select label="Version" value={String(takeIndex)} options={versions} onChange={(v) => onTake(Number(v))} />}
        <div className="external-tools">
          <Tooltip label="Reload"><button type="button" className="chip chip-icon" onClick={() => setReloads((n) => n + 1)} aria-label="Reload"><RotateCw /></button></Tooltip>
          <Tooltip label="Open in a new tab"><a className="chip chip-icon" href={url} target="_blank" rel="noopener noreferrer" aria-label="Open in a new tab"><ExternalLink /></a></Tooltip>
          <FullscreenButton />
        </div>
      </div>
      <div className="external-stage">
        {isBlocked ? (
          <div className="notice">
            <h1>{take.title}</h1>
            <p>This city’s site can’t be shown inside another page.</p>
            <a className="play" href={url} target="_blank" rel="noopener noreferrer">Play in a new tab <ExternalLink /></a>
          </div>
        ) : (
          <>
            <iframe
              key={`${url}-${reloads}`}
              src={url}
              aria-label={take.title}
              allow="fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write; xr-spatial-tracking"
              referrerPolicy="no-referrer"
              onLoad={() => setLoaded(true)}
            />
            {!loaded && (
              <div className="external-loading" role="status">
                Loading {take.title}
                {slow && <a href={url} target="_blank" rel="noopener noreferrer">Taking too long? Open it in a new tab</a>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
