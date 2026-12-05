import { cloneElement, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { DAYS, rub, toIsoDate, nextDateForDay, formatPhoneInput, humanDate } from '../lib/format';

const TYPES = [
  ['trial', 'Пробная'],
  ['group', 'Групповая'],
  ['personal', 'Персональная'],
  ['membership', 'Абонемент'],
];

const TITLES = {
  trial: 'Запись на пробную тренировку',
  group: 'Запись на групповую тренировку',
  personal: 'Запись на персональную тренировку',
  membership: 'Заявка на абонемент',
};

const SUBMIT = {
  trial: 'Записаться на пробную',
  group: 'Записаться на занятие',
  personal: 'Записаться к тренеру',
  membership: 'Оставить заявку',
};

const loadOptions = () => Promise.all([api.schedule(), api.trainers(), api.memberships()]);

const emptyForm = (preset = {}) => ({
  type: preset.type || 'trial',
  scheduleId: preset.scheduleId ? String(preset.scheduleId) : '',
  trainerId: preset.trainerId ? String(preset.trainerId) : '',
  membershipId: preset.membershipId ? String(preset.membershipId) : '',
  preferredDate: preset.preferredDate || toIsoDate(new Date(Date.now() + 86400000)),
  fullName: '',
  phone: '',
  email: '',
  comment: '',
  consent: false,
});

function Field({ id, label, error, hint, children }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
      })}
      {error ? (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      ) : (
        hint && (
          <p className="field__hint" id={`${id}-hint`}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function BookingModal({ preset, onClose }) {
  const dialogRef = useRef(null);
  const { data, error: loadError, retry } = useApi(loadOptions);
  const [schedule, trainers, memberships] = data ?? [[], [], []];
  const [form, setForm] = useState(() => emptyForm(preset));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    const onCancel = (e) => {
      e.preventDefault();
      onClose();
    };
    dialog.addEventListener('cancel', onCancel);
    return () => dialog.removeEventListener('cancel', onCancel);
  }, [onClose]);

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: key === 'phone' ? formatPhoneInput(value) : value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  // Для групповой тренировки дата — ближайшие 4 дня недели, в которые проходит занятие
  const slot = schedule.find((s) => String(s.id) === form.scheduleId);
  const slotDates = useMemo(() => {
    if (!slot) return [];
    const first = nextDateForDay(slot.day_of_week);
    return Array.from({ length: 4 }, (_, i) => {
      const d = new Date(first);
      d.setDate(d.getDate() + i * 7);
      return toIsoDate(d);
    });
  }, [slot]);

  useEffect(() => {
    if (form.type === 'group' && slotDates.length && !slotDates.includes(form.preferredDate)) {
      setForm((f) => ({ ...f, preferredDate: slotDates[0] }));
    }
  }, [form.type, form.preferredDate, slotDates]);

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = 'Укажите имя, минимум 2 буквы';
    if (form.phone.replace(/\D/g, '').length !== 11) e.phone = 'Введите номер полностью: 10 цифр после +7';
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = 'Проверьте адрес почты';
    if (form.type === 'group' && !form.scheduleId) e.scheduleId = 'Выберите занятие';
    if (form.type === 'personal' && !form.trainerId) e.trainerId = 'Выберите тренера';
    if (form.type === 'membership' && !form.membershipId) e.membershipId = 'Выберите абонемент';
    if (!form.preferredDate) e.preferredDate = 'Выберите дату';
    if (!form.consent) e.consent = 'Без согласия мы не сможем вам перезвонить';
    return e;
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      dialogRef.current.querySelector(`#bk-${first}`)?.focus();
      return;
    }
    setStatus({ state: 'sending' });
    try {
      const res = await api.createBooking({
        ...form,
        scheduleId: form.scheduleId || null,
        trainerId: form.trainerId || null,
        membershipId: form.membershipId || null,
      });
      setStatus({ state: 'done', code: res.code });
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.fields || {}).map(([k, v]) => [k, v])));
      setStatus({ state: 'error', message: err.message });
    }
  };

  const today = toIsoDate(new Date());
  const maxDate = toIsoDate(new Date(Date.now() + 60 * 86400000));

  return (
    <dialog ref={dialogRef} className="modal" aria-labelledby="booking-title" onClick={(e) => e.target === dialogRef.current && onClose()}>
      <div className="modal__box">
        <button type="button" className="modal__close" onClick={onClose} aria-label="Закрыть форму">
          ×
        </button>

        {status.state === 'done' ? (
          <div className="success">
            <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
              <circle cx="32" cy="32" r="30" fill="var(--plate-green)" />
              <path className="success__tick" d="M19 33l9 9 17-19" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h2 id="booking-title">Заявка принята</h2>
            <p>Администратор позвонит в течение часа с 08:00 до 22:00 и подтвердит запись.</p>
            <p className="success__code">
              Код заявки: <strong>{status.code}</strong>
            </p>
            <p className="field__hint">Сохраните код, по нему можно проверить статус в разделе «Моя заявка».</p>
            <button type="button" className="btn btn--primary" onClick={onClose}>
              Готово
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="booking-title">{TITLES[form.type]}</h2>

            {loadError && (
              <p className="form-error" role="alert">
                Не удалось загрузить списки занятий и тренеров.{' '}
                <button type="button" className="plan__more" onClick={retry}>
                  Повторить
                </button>
              </p>
            )}

            <div className="segmented" role="radiogroup" aria-label="Что хотите оформить">
              {TYPES.map(([value, label]) => (
                <label key={value} className={form.type === value ? 'is-active' : ''}>
                  <input type="radio" name="type" value={value} checked={form.type === value} onChange={set('type')} />
                  {label}
                </label>
              ))}
            </div>

            {form.type === 'trial' && (
              <p className="modal__note">
                Пробная тренировка бесплатна и проходит с тренером: экскурсия по клубу, замер состава тела и занятие 45 минут.
              </p>
            )}

            {form.type === 'group' && (
              <Field id="bk-scheduleId" label="Занятие" error={errors.scheduleId}>
                <select id="bk-scheduleId" value={form.scheduleId} onChange={set('scheduleId')}>
                  <option value="">Выберите занятие</option>
                  {DAYS.map((d, i) => (
                    <optgroup key={d} label={d}>
                      {schedule
                        .filter((s) => s.day_of_week === i + 1)
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.start_time}, {s.title} ({s.trainer_name})
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </Field>
            )}

            {form.type === 'personal' && (
              <Field id="bk-trainerId" label="Тренер" error={errors.trainerId}>
                <select id="bk-trainerId" value={form.trainerId} onChange={set('trainerId')}>
                  <option value="">Выберите тренера</option>
                  {trainers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}: {t.specialization.toLowerCase()}, {rub(t.personal_price)}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {form.type === 'membership' && (
              <Field id="bk-membershipId" label="Абонемент" error={errors.membershipId}>
                <select id="bk-membershipId" value={form.membershipId} onChange={set('membershipId')}>
                  <option value="">Выберите абонемент</option>
                  {memberships.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}, {rub(m.price)}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {form.type === 'group' && slotDates.length > 0 ? (
              <Field id="bk-preferredDate" label="Дата" error={errors.preferredDate}>
                <select id="bk-preferredDate" value={form.preferredDate} onChange={set('preferredDate')}>
                  {slotDates.map((d) => (
                    <option key={d} value={d}>
                      {humanDate(new Date(`${d}T00:00:00`))}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              form.type !== 'group' && (
                <Field
                  id="bk-preferredDate"
                  label={form.type === 'membership' ? 'Дата начала' : 'Удобная дата'}
                  error={errors.preferredDate}
                >
                  <input id="bk-preferredDate" type="date" min={today} max={maxDate} value={form.preferredDate} onChange={set('preferredDate')} />
                </Field>
              )
            )}

            <div className="form-row">
              <Field id="bk-fullName" label="Имя и фамилия" error={errors.fullName}>
                <input id="bk-fullName" autoComplete="name" value={form.fullName} onChange={set('fullName')} />
              </Field>
              <Field id="bk-phone" label="Телефон" error={errors.phone}>
                <input
                  id="bk-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+7 (999) 123-45-67"
                  value={form.phone}
                  onChange={set('phone')}
                 
                />
              </Field>
            </div>

            <Field id="bk-email" label="Email (необязательно)" error={errors.email}>
              <input id="bk-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
            </Field>

            <Field id="bk-comment" label="Комментарий (необязательно)" error={errors.comment} hint="Например, удобное время звонка или цель тренировок">
              <textarea id="bk-comment" rows="2" maxLength={500} value={form.comment} onChange={set('comment')} />
            </Field>

            <div className={`checkbox${errors.consent ? ' has-error' : ''}`}>
              <input id="bk-consent" type="checkbox" checked={form.consent} onChange={set('consent')} />
              <label htmlFor="bk-consent">Согласен на обработку персональных данных</label>
              {errors.consent && <p className="field__error">{errors.consent}</p>}
            </div>

            {status.state === 'error' && (
              <p className="form-error" role="alert">
                {status.message}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={status.state === 'sending'}>
              {status.state === 'sending' ? 'Отправляем…' : SUBMIT[form.type]}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
