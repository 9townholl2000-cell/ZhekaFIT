import { useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { Loading, ErrorState } from './States';

const CELL = 50;
const FLOOR = { 0: 'Цокольный этаж', 1: '1 этаж', 2: '2 этаж' };

export function Zones() {
  const { data, error, loading, retry } = useApi(api.zones);
  const [activeSlug, setActiveSlug] = useState('gym');
  const active = data?.find((z) => z.slug === activeSlug) ?? data?.[0];
  const ready = Boolean(data?.length && active);

  return (
    <section className="section" id="zones" aria-labelledby="zones-title">
      <div className="container">
        <div className="section__head">
          <h2 id="zones-title">Зоны клуба</h2>
          <p>Нажмите на зону на схеме, чтобы узнать, что в ней есть.</p>
        </div>
        {loading && <Loading rows={3} />}
        {error && <ErrorState error={error} onRetry={retry} />}
        {ready && (
          <div className="zones">
            <svg className="floorplan" viewBox={`0 0 ${12 * CELL} ${8 * CELL}`} role="group" aria-label="Схема клуба">
              {data.map((z) => {
                const isActive = z.slug === active.slug;
                return (
                  <g
                    key={z.id}
                    className={`floorplan__zone${isActive ? ' is-active' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isActive}
                    aria-label={z.name}
                    onClick={() => setActiveSlug(z.slug)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveSlug(z.slug);
                      }
                    }}
                  >
                    <rect
                      x={z.plan_x * CELL + 3}
                      y={z.plan_y * CELL + 3}
                      width={z.plan_w * CELL - 6}
                      height={z.plan_h * CELL - 6}
                      rx="10"
                    />
                    <text x={z.plan_x * CELL + 16} y={z.plan_y * CELL + 32}>
                      {z.name.split(/[ -]/)[0]}
                    </text>
                    <text className="floorplan__area" x={z.plan_x * CELL + 16} y={(z.plan_y + z.plan_h) * CELL - 18}>
                      {z.area_m2} м²
                    </text>
                  </g>
                );
              })}
            </svg>

            <article className="zone-card" key={active.slug} aria-live="polite">
              <p className="zone-card__floor">{FLOOR[active.floor]}, {active.area_m2} м²</p>
              <h3>{active.name}</h3>
              <p>{active.description}</p>
              <ul>
                {active.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </article>
          </div>
        )}
      </div>
    </section>
  );
}
