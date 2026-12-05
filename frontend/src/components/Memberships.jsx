import { useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useBooking } from '../lib/booking';
import { rub, plural } from '../lib/format';
import { Loading, ErrorState } from './States';

function MembershipCard({ m, onPick }) {
  const [open, setOpen] = useState(false);
  const perMonth = Math.round(m.price / m.duration_months);
  return (
    <article className={`plan${m.is_popular ? ' plan--popular' : ''}`}>
      {m.is_popular && <span className="plan__badge">Выбирают чаще всего</span>}
      <h3 className="plan__name">{m.name}</h3>
      <p className="plan__tagline">{m.tagline}</p>

      <div className="plan__price">
        <strong>{rub(perMonth)}</strong>
        <span>в месяц</span>
      </div>
      <p className="plan__total">
        {m.duration_months === 1
          ? 'Оплата помесячно'
          : `${rub(m.price)} за ${m.duration_months} ${plural(m.duration_months, 'месяц', 'месяца', 'месяцев')}`}
      </p>

      <p className="plan__hours">{m.access_hours}</p>

      <ul className="plan__features">
        {m.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>

      <button
        type="button"
        className="plan__more"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Свернуть описание' : 'Подробнее об абонементе'}
      </button>
      <div className={`plan__details${open ? ' is-open' : ''}`}>
        <div>
          <p>{m.description}</p>
          <p className="plan__zones">
            Зоны: {m.zones.map((z) => z.name).join(', ')}
          </p>
          {m.freeze_days > 0 && <p className="plan__zones">Заморозка: до {m.freeze_days} дней</p>}
        </div>
      </div>

      <button
        type="button"
        className={`btn ${m.is_popular ? 'btn--light' : 'btn--primary'} plan__cta`}
        aria-label={`Оформить абонемент «${m.name}»`}
        onClick={() => onPick(m)}
      >
        Оформить
      </button>
    </article>
  );
}

export function Memberships() {
  const { data, error, loading, retry } = useApi(api.memberships);
  const openBooking = useBooking();

  return (
    <section className="section" id="memberships" aria-labelledby="memberships-title">
      <div className="container">
        <div className="section__head">
          <h2 id="memberships-title">Абонементы</h2>
          <p>
            Все абонементы включают раздевалку с полотенцем, вводный инструктаж и приложение с расписанием. Оставьте заявку, и
            администратор подберёт удобную дату начала.
          </p>
        </div>
        {loading && <Loading rows={2} />}
        {error && <ErrorState error={error} onRetry={retry} />}
        {data && (
          <div className="plans">
            {data.map((m) => (
              <MembershipCard key={m.id} m={m} onPick={(x) => openBooking({ type: 'membership', membershipId: x.id })} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
