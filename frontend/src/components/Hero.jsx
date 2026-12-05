import { useMemo } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useBooking } from '../lib/booking';
import { isoDay, DAYS } from '../lib/format';
import { Plates } from './Plates';

function Barbell() {
  // Единственная «большая» анимация на странице: блины по очереди надеваются на гриф
  const plates = [
    { h: 150, w: 26, c: 'var(--plate-red)' },
    { h: 130, w: 22, c: 'var(--plate-blue)' },
    { h: 110, w: 18, c: 'var(--plate-yellow)' },
    { h: 90, w: 14, c: 'var(--plate-green)' },
  ];
  let x = 0;
  const left = plates.map((p, i) => {
    const el = { ...p, x: 230 - x - p.w, i };
    x += p.w + 4;
    return el;
  });
  return (
    <svg className="barbell" viewBox="0 0 640 200" aria-hidden="true">
      <rect x="20" y="94" width="600" height="12" rx="6" fill="var(--steel)" />
      <rect x="236" y="88" width="10" height="24" rx="3" fill="var(--ink)" />
      <rect x="394" y="88" width="10" height="24" rx="3" fill="var(--ink)" />
      {left.map((p) => (
        <g key={p.i}>
          <rect
            className="barbell__plate barbell__plate--l"
            style={{ '--d': `${p.i * 110}ms` }}
            x={p.x}
            y={100 - p.h / 2}
            width={p.w}
            height={p.h}
            rx="5"
            fill={p.c}
          />
          <rect
            className="barbell__plate barbell__plate--r"
            style={{ '--d': `${p.i * 110}ms` }}
            x={640 - p.x - p.w}
            y={100 - p.h / 2}
            width={p.w}
            height={p.h}
            rx="5"
            fill={p.c}
          />
        </g>
      ))}
    </svg>
  );
}

function TodayBoard() {
  const { data, loading } = useApi(api.schedule);
  const today = isoDay();
  const upcoming = useMemo(() => {
    if (!data) return { label: '', items: [] };
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todays = data.filter((s) => s.day_of_week === today && s.start_time >= hhmm);
    if (todays.length) return { label: 'Сегодня в клубе', items: todays.slice(0, 4) };
    const tomorrow = (today % 7) + 1;
    return { label: `Завтра, ${DAYS[tomorrow - 1].toLowerCase()}`, items: data.filter((s) => s.day_of_week === tomorrow).slice(0, 4) };
  }, [data, today]);

  return (
    <aside className="today" aria-label="Ближайшие групповые тренировки">
      <div className="today__head">
        <span className="today__title">{upcoming.label || 'Сегодня в клубе'}</span>
        <a href="#schedule">Всё расписание</a>
      </div>
      {loading && <p className="today__empty">Загружаем расписание…</p>}
      {!loading && !upcoming.items?.length && <p className="today__empty">Расписание временно недоступно</p>}
      <ul>
        {upcoming.items?.map((s) => (
          <li key={s.id}>
            <time>{s.start_time}</time>
            <span className="today__name">
              {s.title}
              <small>{s.zone_name}</small>
            </span>
            <Plates level={s.intensity} showLabel={false} />
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function Hero() {
  const openBooking = useBooking();
  return (
    <section className="hero" id="top">
      <div className="container hero__grid">
        <div className="hero__copy">
          <h1 className="hero__title">
            <span className="reveal" style={{ '--d': '0ms' }}>Тренируйся</span>
            <span className="reveal" style={{ '--d': '90ms' }}>у дома,</span>
            <span className="reveal" style={{ '--d': '180ms' }}>расти каждую</span>
            <span className="reveal" style={{ '--d': '270ms' }}>неделю</span>
          </h1>
          <p className="hero__lead">
            Клуб на 1600 м² с бассейном, семью зонами и 34 групповыми тренировками в неделю. Первое занятие с тренером бесплатно:
            покажем зал, замерим состав тела и составим план.
          </p>
          <div className="hero__cta">
            <button type="button" className="btn btn--primary btn--lg" onClick={() => openBooking({ type: 'trial' })}>
              Записаться на пробную
            </button>
            <a className="btn btn--ghost btn--lg" href="#memberships">
              Выбрать абонемент
            </a>
          </div>
          <dl className="hero__facts">
            <div>
              <dt>Открыто</dt>
              <dd>06:00–24:00</dd>
            </div>
            <div>
              <dt>Тренеров</dt>
              <dd>8</dd>
            </div>
            <div>
              <dt>Бассейн</dt>
              <dd>25 м</dd>
            </div>
          </dl>
        </div>
        <TodayBoard />
      </div>
      <Barbell />
    </section>
  );
}
