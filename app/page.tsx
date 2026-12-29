'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import GameView from '@/components/GameView';
import {
  allTakes,
  getUnifiedCityPack,
  isUnifiedPlace,
  loadPlaces,
  playable,
  screenshotUrl,
  UNIFIED_CITY_PACKS,
  type Place,
} from '@/lib/data';

const Globe = dynamic(() => import('@/components/Globe'), { ssr: false });

type Route = { id: string; take: number } | null;

const parseHash = (): Route => {
  const m = location.hash.match(/^#\/([^/]+)\/(\d+)$/);
  return m ? { id: decodeURIComponent(m[1]), take: Number(m[2]) } : null;
};

export default function Home() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [route, setRoute] = useState<Route>(null);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('All');
  const [unifiedOnly, setUnifiedOnly] = useState(false);
  const [listOpen, setListOpen] = useState(false);

  useEffect(() => {
    loadPlaces().then((d) => {
      setPlaces(d.places);
      setBlocked(d.blocked);
    }, () => setError(true));
  }, []);

  useEffect(() => {
    const sync = () => setRoute(parseHash());
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const enter = useCallback((id: string, take: number) => {
    location.hash = `/${encodeURIComponent(id)}/${take}`;
  }, []);
  const exit = useCallback(() => {
    history.pushState(null, '', location.pathname + location.search);
    setRoute(null);
  }, []);

  const regions = useMemo(() => ['All', ...Array.from(new Set(places.map((p) => p.region))).sort()], [places]);
  const unifiedCount = Object.keys(UNIFIED_CITY_PACKS).length;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places
      .filter((p) => !unifiedOnly || isUnifiedPlace(p.id))
      .filter((p) => region === 'All' || p.region === region)
      .filter((p) => !q || `${p.city} ${p.country}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const ua = isUnifiedPlace(a.id) ? 0 : 1;
        const ub = isUnifiedPlace(b.id) ? 0 : 1;
        return ua !== ub ? ua - ub : a.city.localeCompare(b.city);
      });
  }, [places, query, region, unifiedOnly]);

  const place = places.find((p) => p.id === selected) ?? null;
  const gamePlace = route ? places.find((p) => p.id === route.id) : null;
  const totalTakes = places.reduce((n, p) => n + allTakes(p).filter(playable).length, 0);

  const choose = (id: string) => {
    setSelected(id);
    setListOpen(false);
  };

  return (
    <main>
      {places.length > 0 && <Globe places={places} selectedId={selected} paused={!!route} onSelect={choose} />}

      <header className="top">
        <h1>🌍 Slop Cities</h1>
        <span className="count">
          {places.length
            ? `${unifiedCount} unified r188 cities · ${places.length} on globe · ${totalTakes} playable`
            : error
              ? 'Failed to load'
              : 'Loading…'}
        </span>
        <button className="listtoggle" onClick={() => setListOpen((o) => !o)}>☰ Cities</button>
      </header>

      <aside className={`list ${listOpen ? 'open' : ''}`}>
        <div className="filter-tabs">
          <button className={!unifiedOnly ? 'active' : ''} onClick={() => setUnifiedOnly(false)}>
            All ({places.length})
          </button>
          <button className={unifiedOnly ? 'active' : ''} onClick={() => setUnifiedOnly(true)}>
            ⚡ Unified r188 ({unifiedCount})
          </button>
        </div>
        <input placeholder="Search city or country…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region">
          {regions.map((r) => <option key={r}>{r}</option>)}
        </select>
        <ul>
          {filtered.map((p) => {
            const unified = isUnifiedPlace(p.id);
            return (
              <li key={p.id}>
                <button className={`${p.id === selected ? 'active' : ''} ${unified ? 'unified-row' : ''}`} onClick={() => choose(p.id)}>
                  <span>
                    {unified && <em className="r188-tag">⚡ r188</em>}
                    {p.city}
                  </span>
                  <small>{p.country} · {allTakes(p).filter(playable).length}</small>
                </button>
              </li>
            );
          })}
          {!filtered.length && <li className="empty">No matches</li>}
        </ul>
      </aside>

      {place && !route && (
        <section className="detail">
          <button className="close" onClick={() => setSelected(null)} aria-label="Close">×</button>
          <h2>{place.city}</h2>
          <p className="sub">{place.country} · {place.region}</p>
          <div className="takes">
            {allTakes(place).map((t, i) => {
              const ok = playable(t);
              const shot = screenshotUrl(t.screenshot);
              const pack = getUnifiedCityPack(place.id, i);
              return (
                <article key={i} className={`${ok ? '' : 'disabled'} ${pack ? 'unified-card' : ''}`}>
                  {shot && <img src={shot} alt="" loading="lazy" />}
                  <div className="body">
                    {pack && (
                      <div className="unified-pill">
                        ⚡ UNIFIED THREE.JS r188 WEBGPU ENGINE · FSR1 · SSR · GTAO · SSGI
                      </div>
                    )}
                    <h3>
                      {t.title}
                      {t.pick && <span title="Featured"> ⭐</span>}
                    </h3>
                    <p>{t.desc}</p>
                    <div className="meta">
                      {t.author && <span>{t.author}</span>}
                      {pack && pack.highlights.map((h) => <span className="flag flag-r188" key={h}>{h}</span>)}
                      {t.flags.map((f) => <span className="flag" key={f}>{f}</span>)}
                    </div>
                    {ok ? (
                      <button className="primary" onClick={() => enter(place.id, i)}>
                        {pack ? '⚡ Launch Unified r188 Engine' : '▶ Enter city (External)'}
                      </button>
                    ) : (
                      <a className="btn" href={t.links.source} target="_blank" rel="noopener noreferrer">Source only ↗</a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {gamePlace && route && allTakes(gamePlace)[route.take]?.links.play && (
        <GameView
          place={gamePlace}
          takeIndex={route.take}
          blocked={blocked}
          onTake={(i) => enter(gamePlace.id, i)}
          onExit={exit}
        />
      )}
    </main>
  );
}
