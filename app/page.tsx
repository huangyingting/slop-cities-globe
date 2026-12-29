'use client';

import { ChevronLeft, ChevronRight, ExternalLink, Play, Search, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameView from '@/components/GameView';
import Select from '@/components/ui/Select';
import Tooltip from '@/components/ui/Tooltip';
import { allTakes, getNativeCity, isNativePlace, loadPlaces, placeImage, playable, type Place } from '@/lib/data';

const Globe = dynamic(() => import('@/components/Globe'), { ssr: false });

type Route = { id: string; take: number } | null;

const parseHash = (): Route => {
  const m = location.hash.match(/^#\/([^/]+)\/(\d+)$/);
  return m ? { id: decodeURIComponent(m[1]), take: Number(m[2]) } : null;
};
const firstPlayable = (place: Place) => Math.max(0, allTakes(place).findIndex(playable));
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export default function Home() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState('new-york');
  const [take, setTake] = useState(0);
  const [route, setRoute] = useState<Route>(null);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('all');
  const strip = useRef<HTMLUListElement>(null);

  useEffect(() => {
    loadPlaces().then((data) => {
      setPlaces(data.places);
      setBlocked(data.blocked);
    }, () => setFailed(true));
  }, []);

  useEffect(() => {
    const sync = () => setRoute(parseHash());
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const play = useCallback((id: string, index: number) => {
    location.hash = `/${encodeURIComponent(id)}/${index}`;
  }, []);
  const exit = useCallback(() => {
    history.pushState(null, '', location.pathname + location.search);
    setRoute(null);
  }, []);

  const regions = useMemo(() => [
    { value: 'all', label: 'Everywhere' },
    ...[...new Set(places.map((p) => p.region))].sort().map((r) => ({ value: r, label: r })),
  ], [places]);
  const shown = useMemo(() => {
    const q = fold(query.trim());
    return places
      .filter((p) => (region === 'all' || p.region === region) && (!q || fold(`${p.city} ${p.country}`).includes(q)))
      .sort((a, b) => Number(isNativePlace(b.id)) - Number(isNativePlace(a.id)) || a.city.localeCompare(b.city));
  }, [places, query, region]);

  const place = places.find((p) => p.id === selected) ?? null;
  const choose = useCallback((id: string) => {
    setSelected(id);
    const next = places.find((p) => p.id === id);
    if (next) setTake(firstPlayable(next));
  }, [places]);

  // Searching or filtering selects the first match, so that Enter plays it
  useEffect(() => {
    if (shown.length && !shown.some((p) => p.id === selected)) choose(shown[0].id);
  }, [shown, selected, choose]);

  useEffect(() => {
    const card = strip.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    card?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selected, shown]);

  const step = useCallback((by: number) => {
    if (!shown.length) return;
    const at = shown.findIndex((p) => p.id === selected);
    choose(shown[(at + by + shown.length) % shown.length].id);
  }, [shown, selected, choose]);

  const current = place ? allTakes(place)[take] : null;
  useEffect(() => {
    if (route) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const typing = e.target instanceof HTMLInputElement;
      const onControl = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement;
      if (e.key === 'ArrowRight' && !(typing && query)) step(1);
      else if (e.key === 'ArrowLeft' && !(typing && query)) step(-1);
      else if (e.key === 'Enter' && !onControl && place && current && playable(current)) play(place.id, take);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [route, query, step, place, current, take, play]);

  const gamePlace = route ? places.find((p) => p.id === route.id) : null;
  if (route && gamePlace && allTakes(gamePlace)[route.take]?.links.play) {
    return <GameView place={gamePlace} takeIndex={route.take} blocked={blocked} onTake={(i) => play(gamePlace.id, i)} onExit={exit} />;
  }

  const takes = place ? allTakes(place) : [];
  const native = place && getNativeCity(place.id, take);
  const versions = takes.map((t, i) => ({
    value: String(i), label: t.title, detail: playable(t) ? t.author : 'Source code only',
    group: place && isNativePlace(place.id) ? (getNativeCity(place.id, i) ? 'In this game' : 'On their own sites') : undefined,
  }));

  return (
    <main className="home">
      {places.length > 0 && <Globe places={places} selectedId={selected} onSelect={choose} />}

      <p className="wordmark">Slop Cities</p>

      {place && current && (
        <section className="city" key={place.id} aria-live="polite">
          <p className="city-country">{place.country}</p>
          <h1 data-long={place.city.length > 12}>{place.city}</h1>
          <p className="city-text">{current.desc}</p>
          {versions.length > 1 && (
            <Select label="Version" value={String(take)} options={versions} onChange={(v) => setTake(Number(v))} className="city-version" />
          )}
          <div className="city-actions">
            {playable(current) ? (
              <button type="button" className="play" onClick={() => play(place.id, take)}><Play aria-hidden /> Play</button>
            ) : (
              <a className="play" href={current.links.source} target="_blank" rel="noopener noreferrer">View source <ExternalLink aria-hidden /></a>
            )}
            {current.author && (
              <p className="city-by">
                {native ? 'Based on the city by ' : 'By '}
                {current.authorUrl ? <a href={current.authorUrl} target="_blank" rel="noopener noreferrer">{current.author}</a> : current.author}
              </p>
            )}
          </div>
        </section>
      )}
      {!places.length && <p className="home-status" role="status">{failed ? 'The list of cities didn’t load. Reload the page to try again.' : 'Loading cities'}</p>}

      <section className="picker" aria-label="Cities">
        <div className="picker-bar">
          <label className="search">
            <Search aria-hidden />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a city" aria-label="Find a city" autoComplete="off" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear"><X /></button>}
          </label>
          <Select label="Region" value={region} options={regions} onChange={setRegion} />
          <span className="picker-count">{shown.length} {shown.length === 1 ? 'city' : 'cities'}</span>
          <div className="picker-steps">
            <Tooltip label="Previous city" keys="←" side="top"><button type="button" className="chip chip-icon" onClick={() => step(-1)} aria-label="Previous city"><ChevronLeft /></button></Tooltip>
            <Tooltip label="Next city" keys="→" side="top"><button type="button" className="chip chip-icon" onClick={() => step(1)} aria-label="Next city"><ChevronRight /></button></Tooltip>
          </div>
        </div>
        <ul className="cards" ref={strip}>
          {shown.map((p) => (
            <li key={p.id}>
              <button type="button" className="card" aria-pressed={p.id === selected} data-native={isNativePlace(p.id)} onClick={() => choose(p.id)} onDoubleClick={() => playable(allTakes(p)[firstPlayable(p)]) && play(p.id, firstPlayable(p))}>
                {placeImage(p) ? <img src={placeImage(p)} alt="" loading="lazy" /> : <span className="card-blank" aria-hidden>{p.city[0]}</span>}
                <span className="card-name">{p.city}</span>
              </button>
            </li>
          ))}
          {places.length > 0 && !shown.length && <li className="cards-empty">No city matches “{query}”.</li>}
        </ul>
      </section>
    </main>
  );
}
