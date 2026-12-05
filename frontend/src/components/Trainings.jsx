import { useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useBooking } from '../lib/booking';
import { INTENSITY } from '../lib/format';
import { Plates } from './Plates';
import { Loading, ErrorState } from './States';

const PERSONAL_STEPS = [
  ['Знакомство', 'Тренер расспросит о цели, здоровье и опыте, проведёт замер состава тела.'],
  ['План на месяц', 'Получите программу тренировок и рекомендации по питанию в приложении.'],
  ['Тренировки', 'Занимаетесь 2–3 раза в неделю, тренер следит за техникой и нагрузкой.'],
  ['Контроль', 'Раз в 4 недели повторный замер и корректировка программы.'],
];

function GroupClasses() {
  const { data, error, loading, retry } = useApi(api.classes);
  const [level, setLevel] = useState(0);
  const list = data?.filter((c) => !level || c.intensity === level) ?? [];

  return (
    <div className="group">
      <div className="filters" role="group" aria-label="Фильтр по интенсивности">
        <button type="button" className={`chip${level === 0 ? ' is-active' : ''}`} aria-pressed={level === 0} onClick={() => setLevel(0)}>
          Все
        </button>
        {Object.entries(INTENSITY).map(([k, v]) => (
          <button
            key={k}
            type="button"
            className={`chip${level === Number(k) ? ' is-active' : ''}`}
            aria-pressed={level === Number(k)}
            onClick={() => setLevel(Number(k))}
          >
            <span className="chip__dot" style={{ background: v.color }} />
            {v.label}
          </button>
        ))}
      </div>
      {loading && <Loading rows={3} />}
      {error && <ErrorState error={error} onRetry={retry} />}
      <ul className="classes">
        {list.map((c) => (
          <li key={c.id} className="class-row">
            <div className="class-row__main">
              <h4>{c.title}</h4>
              <p>{c.description}</p>
            </div>
            <dl className="class-row__meta">
              <div>
                <dt>Длительность</dt>
                <dd>{c.duration_min} мин</dd>
              </div>
              <div>
                <dt>Зона</dt>
                <dd>{c.zone.name}</dd>
              </div>
              <div>
                <dt>Группа</dt>
                <dd>до {c.max_participants} чел.</dd>
              </div>
            </dl>
            <Plates level={c.intensity} />
          </li>
        ))}
      </ul>
      <a className="btn btn--ghost" href="#schedule">
        Выбрать время в расписании
      </a>
    </div>
  );
}

function Personal() {
  const openBooking = useBooking();
  return (
    <div className="personal">
      <div className="personal__intro">
        <p>
          Персональная тренировка длится 60 минут. Тренер строит программу под вашу цель: похудение, набор мышц, восстановление
          после травмы или подготовка к старту. Стоимость от 2 500 до 3 400 ₽ за занятие, в пакете из 10 тренировок скидка 15%.
        </p>
        <button type="button" className="btn btn--primary" onClick={() => openBooking({ type: 'personal' })}>
          Записаться к тренеру
        </button>
      </div>
      <ol className="steps">
        {PERSONAL_STEPS.map(([title, text], i) => (
          <li key={title}>
            <span className="steps__num">{i + 1}</span>
            <h4>{title}</h4>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Trainings() {
  const [tab, setTab] = useState('group');
  return (
    <section className="section section--paper" id="trainings" aria-labelledby="trainings-title">
      <div className="container">
        <div className="section__head">
          <h2 id="trainings-title">Тренировки</h2>
          <p>Занимайтесь в группе с друзьями или один на один с тренером. Интенсивность обозначена цветом блинов: от зелёного к красному.</p>
        </div>
        <div className="tabs" role="tablist" aria-label="Формат тренировок">
          <button role="tab" id="tab-group" aria-controls="panel-group" aria-selected={tab === 'group'} className="tabs__btn" onClick={() => setTab('group')}>
            Групповые
          </button>
          <button role="tab" id="tab-personal" aria-controls="panel-personal" aria-selected={tab === 'personal'} className="tabs__btn" onClick={() => setTab('personal')}>
            Персональные
          </button>
          <span className="tabs__ink" style={{ transform: `translateX(${tab === 'group' ? 0 : 100}%)` }} aria-hidden="true" />
        </div>
        <div role="tabpanel" id="panel-group" aria-labelledby="tab-group" hidden={tab !== 'group'}>
          <GroupClasses />
        </div>
        <div role="tabpanel" id="panel-personal" aria-labelledby="tab-personal" hidden={tab !== 'personal'}>
          <Personal />
        </div>
      </div>
    </section>
  );
}
