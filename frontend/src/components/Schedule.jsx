import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useBooking } from '../lib/booking';
import { DAYS, DAYS_SHORT, isoDay, nextDateForDay, toIsoDate, humanDate } from '../lib/format';
import { Plates } from './Plates';
import { Loading, ErrorState } from './States';

export function Schedule() {
  const { data, error, loading, retry } = useApi(api.schedule);
  const openBooking = useBooking();
  const [day, setDay] = useState(isoDay());
  const [zone, setZone] = useState('all');
  const [load, setLoad] = useState({});

  const date = useMemo(() => nextDateForDay(day), [day]);

  useEffect(() => {
    let alive = true;
    api
      .scheduleLoad(toIsoDate(date))
      .then((res) => alive && setLoad(res))
      .catch(() => alive && setLoad({}));
    return () => {
      alive = false;
    };
  }, [date]);

  const zones = useMemo(() => {
    const map = new Map();
    data?.forEach((s) => map.set(s.zone_slug, s.zone_name));
    return [...map];
  }, [data]);

  const now = new Date();
  const isToday = toIsoDate(date) === toIsoDate(now);
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dateLabel = humanDate(date);

  const items = (data ?? []).filter((s) => s.day_of_week === day && (zone === 'all' || s.zone_slug === zone));

  return (
    <section className="section" id="schedule" aria-labelledby="schedule-title">
      <div className="container">
        <div className="section__head">
          <h2 id="schedule-title">Расписание групповых тренировок</h2>
          <p>Выберите день и запишитесь на занятие. Количество свободных мест обновляется сразу после каждой записи.</p>
        </div>

        <div className="days" role="tablist" aria-label="День недели">
          {DAYS_SHORT.map((d, i) => (
            <button
              key={d}
              role="tab"
              aria-selected={day === i + 1}
              className="days__btn"
              onClick={() => setDay(i + 1)}
            >
              <span>{d}</span>
              <small>{nextDateForDay(i + 1).getDate()}</small>
            </button>
          ))}
        </div>

        <div className="schedule__toolbar">
          <p className="schedule__date">{dateLabel[0].toUpperCase() + dateLabel.slice(1)}</p>
          <label className="select">
            <span className="sr-only">Зона</span>
            <select value={zone} onChange={(e) => setZone(e.target.value)}>
              <option value="all">Все зоны</option>
              {zones.map(([slug, name]) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading && <Loading rows={4} />}
        {error && <ErrorState error={error} onRetry={retry} />}
        {data && !items.length && (
          <p className="empty">
            В {DAYS[day - 1].toLowerCase()} по этой зоне занятий нет. Выберите другую зону или день.
          </p>
        )}
        <ul className="slots" key={`${day}-${zone}`}>
          {items.map((s) => {
            const free = s.max_participants - (load[s.id] || 0);
            const full = free <= 0;
            const past = isToday && s.start_time <= nowHHMM;
            return (
              <li key={s.id} className="slot">
                <time className="slot__time">{s.start_time}</time>
                <div className="slot__info">
                  <h3>{s.title}</h3>
                  <p>
                    {s.trainer_name}, {s.zone_name.toLowerCase()}, {s.duration_min} мин
                  </p>
                </div>
                <Plates level={s.intensity} />
                <p className={`slot__seats${free <= 3 && !past ? ' is-low' : ''}`}>
                  {past ? 'Занятие уже началось' : full ? 'Мест нет' : `Свободно ${free} из ${s.max_participants}`}
                </p>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={full || past}
                  aria-label={`Записаться: ${s.title}, ${s.start_time}`}
                  onClick={() => openBooking({ type: 'group', scheduleId: s.id, preferredDate: toIsoDate(date) })}
                >
                  Записаться
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
