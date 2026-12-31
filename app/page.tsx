'use client';

import { ChevronLeft, ChevronRight, ExternalLink, Play } from 'lucide-react';
import dynamic from 'next/dynamic';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import GameView from '@/components/GameView';
import Tooltip from '@/components/ui/Tooltip';
import { CITIES, MORE_CITIES, cityImage, playableCity } from '@/lib/data';

const Globe = dynamic(() => import('@/components/Globe'), { ssr: false });

// #/new-york (and #/new-york/0, as links to this site used to be)
const cityInHash = () => playableCity(decodeURIComponent(location.hash.match(/^#\/([^/]+)/)?.[1] ?? ''));

export default function Home() {
  const [selected, setSelected] = useState(CITIES[0].id);
  const [playing, setPlaying] = useState<ReturnType<typeof playableCity>>(null);
  const strip = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const sync = () => {
      const city = cityInHash();
      setPlaying(city);
      if (city) setSelected(city.id);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const play = useCallback((id: string) => {
    if (playableCity(id)) location.hash = `/${id}`;
  }, []);
  const exit = useCallback(() => {
    history.pushState(null, '', location.pathname + location.search);
    setPlaying(null);
  }, []);
  const step = useCallback((by: number) => {
    setSelected((id) => CITIES[(CITIES.findIndex((c) => c.id === id) + by + CITIES.length) % CITIES.length].id);
  }, []);

  useEffect(() => {
    const card = strip.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    card?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selected, playing]);

  useEffect(() => {
    if (playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const onControl = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement;
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Enter' && !onControl) play(selected);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, selected, step, play]);

  if (playing) return <GameView key={playing.id} city={playing} onExit={exit} />;

  const city = CITIES.find((c) => c.id === selected)!;

  return (
    <main className="home">
      <Globe cities={CITIES} selectedId={selected} onSelect={setSelected} />

      <p className="wordmark">Slop Cities</p>
      <a className="chip home-more" href={MORE_CITIES} target="_blank" rel="noopener noreferrer">More Slop Cities <ExternalLink aria-hidden /></a>

      <section className="city" key={city.id} aria-live="polite">
        <p className="city-country">{city.country}</p>
        <h1 data-long={city.name.length > 12}>{city.name}</h1>
        <p className="city-text">{city.text}</p>
        <div className="city-actions">
          {city.soon
            ? <p className="soon">Coming soon</p>
            : <button type="button" className="play" onClick={() => play(city.id)}><Play aria-hidden /> Play</button>}
          <p className="city-by">
            {city.credit && <>Based on the city by <a href={city.credit.url} target="_blank" rel="noopener noreferrer">{city.credit.name}</a></>}
            {city.credit && city.osm && <br />}
            {city.osm && <>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></>}
            {city.data?.map((source) => <Fragment key={source.url}>, <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a></Fragment>)}
          </p>
        </div>
      </section>

      <section className="picker" aria-label="Cities">
        <div className="picker-steps">
          <Tooltip label="Previous city" keys="←" side="top"><button type="button" className="chip chip-icon" onClick={() => step(-1)} aria-label="Previous city"><ChevronLeft /></button></Tooltip>
          <Tooltip label="Next city" keys="→" side="top"><button type="button" className="chip chip-icon" onClick={() => step(1)} aria-label="Next city"><ChevronRight /></button></Tooltip>
        </div>
        <ul className="cards" ref={strip}>
          {CITIES.map((c) => (
            <li key={c.id}>
              <button type="button" className="card" aria-pressed={c.id === selected} data-soon={c.soon} onClick={() => setSelected(c.id)} onDoubleClick={() => play(c.id)}>
                {c.soon ? <span className="card-blank" aria-hidden>{c.name[0]}</span> : <img src={cityImage(c)} alt="" loading="lazy" />}
                <span className="card-name">{c.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
