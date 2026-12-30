'use client';

import { ArrowLeft } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import type { CityEvents } from '@/components/CityCanvas';
import GameHud, { GameSurfaces } from '@/components/GameHud';
import type { CityControls, HudState } from '@/engine/core/types';
import { cityImage, type City } from '@/lib/data';

const CityCanvas = dynamic(() => import('@/components/CityCanvas'), { ssr: false });

export default function GameView({ city, onExit }: { city: City; onExit: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState({ percent: 0, message: 'Starting the engine' });
  const [controls, setControls] = useState<CityControls | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [error, setError] = useState<{ reason: 'webgpu' | 'gpu-lost' | 'failed'; detail: string } | null>(null);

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
        <CityCanvas cityId={city.id} place={city} events={events} />
        <GameSurfaces controls={controls} cityName={city.name} />
      </div>
      {!loading && <GameHud cityName={city.name} hud={hud} controls={controls} onExit={onExit} />}
      {loading && !error && (
        <div className="loader" style={{ backgroundImage: `url(${cityImage(city)})` }}>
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
          <h1>{error.reason === 'webgpu' ? 'This city needs WebGPU' : error.reason === 'gpu-lost' ? 'The graphics gave up' : `${city.name} didn’t load`}</h1>
          <p>
            {error.reason === 'webgpu'
              ? 'Your browser doesn’t offer it. Open this page in a current version of Chrome, Edge or Safari.'
              : error.reason === 'gpu-lost'
                ? 'This device ran out of memory for the city. Close other tabs and try again, or pick another city.'
                : `Something went wrong: ${error.detail}`}
          </p>
          <div className="notice-actions">
            {error.reason !== 'webgpu' && <button type="button" className="play" onClick={retry}>Try again</button>}
            <button type="button" className="button" onClick={onExit}>Back to the globe</button>
          </div>
        </div>
      )}
    </div>
  );
}
