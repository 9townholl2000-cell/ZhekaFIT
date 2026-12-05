import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useBooking } from '../lib/booking';
import { initials, rub, plural } from '../lib/format';
import { Loading, ErrorState } from './States';

const TONES = ['var(--plate-red)', 'var(--plate-blue)', 'var(--plate-yellow)', 'var(--plate-green)'];

export function Trainers() {
  const { data, error, loading, retry } = useApi(api.trainers);
  const openBooking = useBooking();

  return (
    <section className="section section--paper" id="trainers" aria-labelledby="trainers-title">
      <div className="container">
        <div className="section__head">
          <h2 id="trainers-title">Тренеры</h2>
          <p>У каждого тренера профильное образование и не меньше пяти лет практики. Выберите тренера и запишитесь на персональную тренировку.</p>
        </div>
        {loading && <Loading rows={2} />}
        {error && <ErrorState error={error} onRetry={retry} />}
        <div className="trainers">
          {data?.map((t, i) => (
            <article key={t.id} className="trainer">
              <div className="trainer__avatar" style={{ '--tone': TONES[i % TONES.length] }} aria-hidden="true">
                {initials(t.full_name)}
              </div>
              <div className="trainer__body">
                <h3>{t.full_name}</h3>
                <p className="trainer__spec">{t.specialization}</p>
                <p className="trainer__bio">{t.bio}</p>
                <ul className="trainer__certs">
                  {t.certificates.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <dl className="trainer__stats">
                  <div>
                    <dt>Стаж</dt>
                    <dd>
                      {t.experience_years} {plural(t.experience_years, 'год', 'года', 'лет')}
                    </dd>
                  </div>
                  <div>
                    <dt>Рейтинг</dt>
                    <dd>{Number(t.rating).toFixed(1)} из 5</dd>
                  </div>
                  <div>
                    <dt>Занятие</dt>
                    <dd>{rub(t.personal_price)}</dd>
                  </div>
                </dl>
                <button type="button" className="btn btn--ghost btn--sm" aria-label={`Записаться к тренеру: ${t.full_name}`} onClick={() => openBooking({ type: 'personal', trainerId: t.id })}>
                  Записаться к тренеру
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
